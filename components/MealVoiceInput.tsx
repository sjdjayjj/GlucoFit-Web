"use client";

import { useEffect, useRef, useState } from "react";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/smartisan/chip";
import { useAISettingsStore } from "@/lib/storage";
import type { EnergyReaction, MealType } from "@/types";
import { cn } from "@/lib/utils";

// ---------- Web Speech API 最小类型声明 ----------

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechRecognitionResultLike };
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

// ---------- 语音解析结果 ----------

export interface VoiceMealParse {
  mealType: MealType;
  foodSummary: string;
  followedSequence: boolean;
  avoidedRefinedCarb: boolean;
  postMealActivity: boolean;
  energyReaction: EnergyReaction;
  calories: number;
  carbsG: number;
  proteinG: number;
  fatG: number;
}

/**
 * 语音快记 (v2.2)：
 * 浏览器 Web Speech API 实时转写（zh-CN）→ /api/ai/voice-parse 解析为结构化餐食字段。
 * 不支持的浏览器自动隐藏降级为普通输入。
 */
export function MealVoiceInput({
  onParsed,
}: {
  onParsed: (result: VoiceMealParse) => void;
}) {
  const aiSettings = useAISettingsStore((s) => s.aiSettings);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSupported(getSpeechRecognition() !== null);
    return () => recognitionRef.current?.abort();
  }, []);

  const parseTranscript = async (text: string) => {
    if (!aiSettings.baseUrl || !aiSettings.apiKey || !aiSettings.model) {
      setError("请先在设置中配置 AI 模型后再使用语音解析");
      return;
    }
    setParsing(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/voice-parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          baseUrl: aiSettings.baseUrl,
          apiKey: aiSettings.apiKey,
          model: aiSettings.model,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        parsed?: VoiceMealParse;
        error?: string;
      } | null;
      if (!res.ok || !data?.parsed) {
        throw new Error(data?.error || "解析失败，请重试");
      }
      onParsed(data.parsed);
      setTranscript("");
    } catch (e) {
      setError((e as Error).message || "解析失败，请重试");
    } finally {
      setParsing(false);
    }
  };

  const startListening = () => {
    const Ctor = getSpeechRecognition();
    if (!Ctor) return;
    setError(null);
    setTranscript("");

    const recognition = new Ctor();
    recognitionRef.current = recognition;
    recognition.lang = "zh-CN";
    recognition.continuous = false;
    recognition.interimResults = true;

    let finalText = "";
    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) finalText += text;
        else interim += text;
      }
      setTranscript(finalText || interim);
    };
    recognition.onerror = (event) => {
      setListening(false);
      const code = event.error;
      if (code === "not-allowed" || code === "service-not-allowed") {
        setError("麦克风权限被拒绝，请在浏览器设置中允许后重试");
      } else if (code === "no-speech") {
        setError("没有识别到语音，请靠近麦克风再说一次");
      } else {
        setError("语音识别出错，请重试");
      }
    };
    recognition.onend = () => {
      setListening(false);
      // 结束后若有最终文本 → 交给 LLM 解析
      if (finalText.trim()) void parseTranscript(finalText.trim());
    };

    setListening(true);
    recognition.start();
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
  };

  if (!supported) return null;

  const busy = listening || parsing;

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          size="icon"
          variant={listening ? "destructive" : "default"}
          onClick={listening ? stopListening : startListening}
          disabled={parsing}
          aria-label={listening ? "停止录音" : "语音快记"}
          className={cn(
            "h-12 w-12 shrink-0 rounded-s-pill",
            listening && "animate-pulse"
          )}
        >
          {parsing ? (
            <SIcon name="loader" size={20} className="animate-spin" />
          ) : listening ? (
            <SIcon name="stop" size={20} />
          ) : (
            <SIcon name="mic" size={20} />
          )}
        </Button>
        <div className="min-w-0 flex-1 space-y-1">
          {listening ? (
            <Chip
              color="red"
              tabIndex={-1}
              className="pointer-events-none h-[20px] min-w-0 px-2 text-[11px]"
            >
              录音中
            </Chip>
          ) : parsing ? (
            <Chip
              color="blue"
              tabIndex={-1}
              className="pointer-events-none h-[20px] min-w-0 px-2 text-[11px]"
            >
              转写中
            </Chip>
          ) : error ? (
            <Chip
              color="red"
              tabIndex={-1}
              className="pointer-events-none h-[20px] min-w-0 px-2 text-[11px]"
            >
              识别失败
            </Chip>
          ) : null}
          <p className="break-words text-[11px] leading-relaxed text-s-grey-700">
            {listening
              ? "正在听…例如：中午吃了一大碗牛肉面，吃完特别困，没去散步"
              : parsing
                ? "AI 解析中…"
                : "说一句话，AI 自动填好整张打卡表单"}
          </p>
        </div>
      </div>

      {transcript && (
        <div className="flex min-w-0 items-start gap-2 rounded-s-md border-s-xs border-s-grey-200 bg-s-grey-100 p-2.5 text-xs text-s-grey-800">
          <SIcon name="sparkles" size={16} className="mt-0.5 shrink-0 text-s-blue-600" />
          <span className="line-clamp-2 min-w-0 break-words leading-snug">{transcript}</span>
        </div>
      )}

      {error && <p className="break-words text-xs text-s-danger-text">{error}</p>}
    </div>
  );
}
