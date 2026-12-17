import {
  assertSafeUpstreamUrl,
  upstreamFetchForm,
  upstreamFetchJson,
} from "@/lib/upstream-fetch";
import { extractJson } from "@/lib/ai-client";

export const runtime = "nodejs";
import { VOICE_PARSE_PROMPT } from "../voice-parse/route";

/**
 * 语音餐食 AI 转写+解析：App 录音（WAV）→ 用户 BYOK 的 OpenAI 兼容服务。
 * 策略链（共用现有 baseUrl/apiKey/model/visionModel 配置，不新增配置项）：
 * 1) /audio/transcriptions 转写（Whisper 类）→ 文本走既有 voice-parse prompt 解析；
 * 2) chat/completions input_audio 多模态（visionModel 优先）一步转写+解析。
 * 音频只转发给用户自己配置的 AI 服务，服务器不留存。
 */

const AUDIO_PARSE_PROMPT = `${VOICE_PARSE_PROMPT}
输入是一段中文语音，请先在心里转写，再按上面规范输出 JSON，并额外包含 "transcript" 字段（转写原文）。`;

interface Body {
  audioBase64?: string;
  format?: string;
  baseUrl?: string;
  apiKey?: string;
  model?: string;
  visionModel?: string;
}

function baseOf(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "").replace(/\/chat\/completions$/, "");
}

async function parseText(
  base: string,
  apiKey: string,
  model: string,
  text: string
): Promise<Record<string, unknown> | null> {
  const res = await upstreamFetchJson(`${base}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: VOICE_PARSE_PROMPT },
        { role: "user", content: text },
      ],
      temperature: 0.1,
    }),
    timeoutMs: 120_000,
  });
  if (!res.ok) return null;
  const data = res.data as {
    choices?: Array<{ message?: { content?: string } }>;
  } | null;
  return extractJson<Record<string, unknown>>(
    data?.choices?.[0]?.message?.content ?? ""
  );
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as Body | null;
    if (!body?.audioBase64) {
      return Response.json({ error: "缺少录音数据" }, { status: 400 });
    }
    if (!body.baseUrl || !body.apiKey || !body.model) {
      return Response.json(
        { error: "请先在设置中配置 AI 模型后再使用语音解析" },
        { status: 400 }
      );
    }
    const format = (body.format || "wav").toLowerCase();
    const audio = Buffer.from(body.audioBase64, "base64");
    if (audio.length < 1000) {
      return Response.json({ error: "录音太短，请再说一次" }, { status: 400 });
    }
    if (audio.length > 10 * 1024 * 1024) {
      return Response.json({ error: "录音过长，请控制在一分钟内" }, { status: 400 });
    }
    const base = baseOf(String(body.baseUrl));
    try {
      await assertSafeUpstreamUrl(base);
    } catch (e) {
      return Response.json({ error: (e as Error).message }, { status: 400 });
    }
    const errors: string[] = [];

    // 策略 1：/audio/transcriptions（Whisper 类转写接口）
    const transcribeModels = base.includes("siliconflow")
      ? ["FunAudioLLM/SenseVoiceSmall", "whisper-1"]
      : ["whisper-1"];
    for (const tm of transcribeModels) {
      try {
        const form = new FormData();
        form.append(
          "file",
          new Blob([new Uint8Array(audio)], { type: `audio/${format}` }),
          `voice.${format}`
        );
        form.append("model", tm);
        form.append("language", "zh");
        const res = await upstreamFetchForm(`${base}/audio/transcriptions`, {
          headers: { Authorization: `Bearer ${body.apiKey}` },
          form,
          timeoutMs: 120_000,
        });
        const data = res.data as { text?: string; error?: { message?: string } } | null;
        if (res.ok && data?.text?.trim()) {
          const transcript = data.text.trim();
          const parsed = await parseText(base, body.apiKey, body.model, transcript);
          if (parsed?.foodSummary) {
            return Response.json({ parsed, transcript, via: `transcriptions:${tm}` });
          }
          errors.push("转写成功但解析失败");
        } else {
          errors.push(`转写接口(${tm}) ${res.status}`);
        }
      } catch (e) {
        errors.push(`转写接口(${tm}) ${(e as Error).message}`);
      }
    }

    // 策略 2：chat/completions input_audio 多模态一步到位
    const mmModel = body.visionModel?.trim() || body.model;
    try {
      const res = await upstreamFetchJson(`${base}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${body.apiKey}` },
        body: JSON.stringify({
          model: mmModel,
          messages: [
            { role: "system", content: AUDIO_PARSE_PROMPT },
            {
              role: "user",
              content: [
                { type: "text", text: "请转写这段语音并解析为餐食 JSON。" },
                {
                  type: "input_audio",
                  input_audio: { data: body.audioBase64, format },
                },
              ],
            },
          ],
          temperature: 0.1,
        }),
        timeoutMs: 120_000,
      });
      const data = res.data as {
        choices?: Array<{ message?: { content?: string } }>;
        error?: { message?: string };
      } | null;
      if (res.ok) {
        const parsed = extractJson<Record<string, unknown>>(
          data?.choices?.[0]?.message?.content ?? ""
        );
        if (parsed?.foodSummary) {
          const transcript =
            typeof parsed.transcript === "string" ? parsed.transcript : "";
          return Response.json({ parsed, transcript, via: `input_audio:${mmModel}` });
        }
        errors.push("多模态模型未返回餐食 JSON");
      } else {
        errors.push(
          `多模态(${mmModel}) ${res.status}${data?.error?.message ? " " + data.error.message.slice(0, 120) : ""}`
        );
      }
    } catch (e) {
      errors.push(`多模态 ${(e as Error).message}`);
    }

    return Response.json(
      {
        error:
          "当前 AI 服务商不支持语音转写（已试转写接口与多模态音频）。可换支持 Whisper/音频的服务商（如 OpenAI、硅基流动）或手动填写。详情：" +
          errors.join("；"),
      },
      { status: 422 } // 422 而非 502：Cloudflare 会吞掉源站 502 的 JSON 详情
    );
  } catch (e) {
    const err = e as { name?: string; message?: string };
    return Response.json(
      {
        error:
          err?.name === "TimeoutError"
            ? "AI 语音解析超时，请重试"
            : err?.message || "语音解析失败",
      },
      { status: 500 }
    );
  }
}
