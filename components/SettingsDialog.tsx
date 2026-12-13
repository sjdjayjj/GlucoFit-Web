"use client";

import { useEffect, useState } from "react";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Chip } from "@/components/ui/smartisan/chip";
import { List } from "@/components/ui/smartisan/list";
import { useAISettingsStore, useGlucoFitStore } from "@/lib/storage";
import { useProfileStore } from "@/lib/profile";
import { useAuthStore } from "@/lib/auth-store";
import { testConnection } from "@/lib/ai-client";
import type { AISettings } from "@/types";
import type { WeeklyScheduleConfig } from "@/types/v3";
import { cn } from "@/lib/utils";

/** 常用 OpenAI 兼容服务商预设 */
const PROVIDER_PRESETS: Array<{
  label: string;
  baseUrl: string;
  model: string;
  visionModel: string;
  textModels?: string[]; // 可选的文本模型候选（渲染为 datalist 供下拉选择）
}> = [
  { label: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini", visionModel: "gpt-4o-mini" },
  { label: "DeepSeek", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat", visionModel: "" },
  { label: "通义千问 (百炼)", baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1", model: "qwen-plus", visionModel: "qwen-vl-max" },
  { label: "月之暗面 Kimi", baseUrl: "https://api.moonshot.cn/v1", model: "moonshot-v1-8k", visionModel: "moonshot-v1-8k-vision" },
  { label: "硅基流动", baseUrl: "https://api.siliconflow.cn/v1", model: "deepseek-ai/DeepSeek-V3", visionModel: "Qwen/Qwen2.5-VL-72B-Instruct" },
  {
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-3.8-flash",
    visionModel: "gemini-3.8-flash",
    textModels: [
      "gemini-3.8-flash",
      "gemini-3.7-flash",
      "gemini-3.6-flash",
      "gemini-3.5-flash",
    ],
  },
];

interface AsyncState {
  loading: boolean;
  ok: boolean | null;
  message: string | null;
}

const IDLE_ASYNC: AsyncState = { loading: false, ok: null, message: null };

export function SettingsDialog({
  open,
  onOpenChange,
  onOpenOnboarding,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenOnboarding?: () => void;
}) {
  // ---------- AI 模型设置 ----------
  const saved = useAISettingsStore((s) => s.aiSettings);
  const updateAISettings = useAISettingsStore((s) => s.updateAISettings);

  // ---------- 代谢档案 ----------
  const profile = useProfileStore((s) => s.profile);

  // ---------- v3.0 工作日/周末双模引擎 ----------
  const savedSchedule = useGlucoFitStore((s) => s.weeklySchedule);
  const setWeeklySchedule = useGlucoFitStore((s) => s.setWeeklySchedule);
  const [scheduleForm, setScheduleForm] = useState<WeeklyScheduleConfig>(
    savedSchedule ?? {
      enabled: false,
      weekdayProtocol: "16:8",
      weekendProtocol: "12:12",
      carbFistLimitPerMeal: 1,
    }
  );

  const [form, setForm] = useState<AISettings>(saved);
  const [showKey, setShowKey] = useState(false);
  const [aiTest, setAiTest] = useState<AsyncState>(IDLE_ASYNC);
  const [savingAI, setSavingAI] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(saved);
      setScheduleForm(
        savedSchedule ?? {
          enabled: false,
          weekdayProtocol: "16:8",
          weekendProtocol: "12:12",
          carbFistLimitPerMeal: 1,
        }
      );
      setShowKey(false);
      setAiTest(IDLE_ASYNC);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (partial: Partial<AISettings>) =>
    setForm((f) => ({ ...f, ...partial }));

  const handleTest = async () => {
    if (!form.baseUrl || !form.apiKey || !form.model) {
      setAiTest({ loading: false, ok: false, message: "请先填写 Base URL、API Key 与模型名" });
      return;
    }
    setAiTest({ loading: true, ok: null, message: null });
    const result = await testConnection(form);
    setAiTest({
      loading: false,
      ok: result.ok,
      message: result.ok ? `${result.message}（${result.latencyMs} ms）` : result.message,
    });
  };

  const handleSaveAI = async () => {
    if (!form.baseUrl.trim() || !form.apiKey.trim() || !form.model.trim()) {
      setError("Base URL、API Key 与模型名为必填项");
      return;
    }
    setError(null);
    const next: AISettings = {
      baseUrl: form.baseUrl.trim(),
      apiKey: form.apiKey.trim(),
      model: form.model.trim(),
      visionModel: form.visionModel.trim(),
      deepThinking: form.deepThinking === true,
      updatedAt: new Date().toISOString(),
    };
    // 先落本地（未登录也即时生效），云端保存失败时保留弹窗提示
    updateAISettings(next);
    // 已登录时同步上行至云端档案（按用户隔离，API Key 服务端加密落库）
    if (useAuthStore.getState().user) {
      setSavingAI(true);
      try {
        const res = await fetch("/api/ai-settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(next),
        });
        const data = (await res.json().catch(() => null)) as
          | { updatedAt?: string; error?: string }
          | null;
        if (!res.ok) {
          setError(data?.error || "AI 配置已保存到本机，但云端保存失败，可稍后点击顶栏同步重试");
          return;
        }
        // 以服务端返回的 updatedAt 收敛本地，避免下次同步误判新旧
        if (data?.updatedAt) {
          updateAISettings({ ...next, updatedAt: data.updatedAt });
        }
      } catch {
        setError("AI 配置已保存到本机，但云端保存失败，请检查网络后重试");
        return;
      } finally {
        setSavingAI(false);
      }
    }
    // v3.0：同步保存周期双模配置
    setWeeklySchedule(
      scheduleForm.enabled
        ? scheduleForm
        : null
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2.5">
            <span aria-hidden className="s-icon-tile">
              <SIcon name="gear" size={20} />
            </span>
            设置
          </DialogTitle>
          <DialogDescription>
            AI 模型采用 BYOK 模式：已登录用户的配置随账号云端存储（API Key 服务端加密落库、仅本人可读），换设备登录自动同步；未登录时仅保存在本浏览器。
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
        <div className="space-y-5">
          {/* ============ 代谢初始档案 ============ */}
          <section className="space-y-1.5">
            <h3 className="px-1 text-[13px] font-semibold text-s-grey-700">
              代谢初始档案
            </h3>
            <List className="rounded-2xl border-[color:var(--s-mat-hairline)] bg-[var(--s-mat-panel)] shadow-none">
              <div className="flex min-h-[56px] items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1 break-words text-sm leading-relaxed text-s-grey-700">
                  {profile
                    ? `${profile.gender === "male" ? "男" : "女"} · ${profile.heightCm} cm · 初始 ${profile.initialWeightKg} kg → 目标 ${profile.targetWeightKg} kg`
                    : "尚未建档：身高/初始体重/目标是 BMI、TDEE 与里程碑的计算基准"}
                </span>
                {onOpenOnboarding && (
                  <Button
                    variant="secondary"
                    size="sm"
                    className="min-h-11 shrink-0"
                    onClick={() => {
                      onOpenChange(false);
                      onOpenOnboarding();
                    }}
                  >
                    {profile ? "编辑档案" : "立即建档"}
                  </Button>
                )}
              </div>
            </List>
          </section>

          {/* ============ v3.0 工作日/周末双模引擎 ============ */}
          <section className="space-y-1.5">
            <h3 className="px-1 text-[13px] font-semibold text-s-grey-700">
              周期双模引擎
            </h3>
            <List className="rounded-2xl border-[color:var(--s-mat-hairline)] bg-[var(--s-mat-panel)] shadow-none">
              <div className="flex min-h-[56px] items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-sm font-medium text-s-grey-900">工作日/周末双模</p>
                  <p className="break-words text-xs leading-relaxed text-s-grey-700">
                    开启后工作日（周一至五）执行严格断食自动驾驶，周末/社交日自动切换为防御与平衡模式。
                  </p>
                </div>
                <Switch
                  checked={scheduleForm.enabled}
                  onCheckedChange={(v) => setScheduleForm((s) => ({ ...s, enabled: v }))}
                />
              </div>
              {scheduleForm.enabled && (
                <>
                  <div className="space-y-1.5 border-t border-[color:var(--s-mat-hairline)] px-4 py-3">
                    <div className="text-[13px] font-medium leading-none text-s-grey-700">工作日协议（严格）</div>
                    <div className="s-seg flex w-full">
                      {(["16:8", "18:6"] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          aria-pressed={scheduleForm.weekdayProtocol === p}
                          data-selected={scheduleForm.weekdayProtocol === p}
                          onClick={() => setScheduleForm((s) => ({ ...s, weekdayProtocol: p }))}
                          className="s-seg-item min-h-11 min-w-0 flex-1 px-2 tabular-nums"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5 border-t border-[color:var(--s-mat-hairline)] px-4 py-3">
                    <div className="text-[13px] font-medium leading-none text-s-grey-700">周末协议（弹性）</div>
                    <div className="s-seg flex w-full">
                      {(["14:10", "12:12", "flexible"] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          aria-pressed={scheduleForm.weekendProtocol === p}
                          data-selected={scheduleForm.weekendProtocol === p}
                          onClick={() => setScheduleForm((s) => ({ ...s, weekendProtocol: p }))}
                          className="s-seg-item min-h-11 min-w-0 flex-1 px-2 tabular-nums"
                        >
                          {p === "flexible" ? "弹性" : p}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </List>
          </section>

          {/* ============ AI 模型设置 ============ */}
          <section className="space-y-1.5">
            <h3 className="px-1 text-[13px] font-semibold text-s-grey-700">
              AI 模型 (BYOK)
            </h3>
            <List className="rounded-2xl border-[color:var(--s-mat-hairline)] bg-[var(--s-mat-panel)] shadow-none">
              <div className="space-y-2 px-4 py-3">
                <div className="text-[13px] font-medium leading-none text-s-grey-700">快速填充服务商预设</div>
                <div className="flex flex-wrap gap-1.5">
                  {PROVIDER_PRESETS.map((p) => (
                    <Chip
                      key={p.label}
                      data-selected={form.baseUrl === p.baseUrl}
                      aria-pressed={form.baseUrl === p.baseUrl}
                      className="min-h-11"
                      onClick={() =>
                        set({ baseUrl: p.baseUrl, model: p.model, visionModel: p.visionModel })
                      }
                    >
                      {p.label}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 border-t border-[color:var(--s-mat-hairline)] px-4 py-3">
                <Label htmlFor="ai-base-url">Base URL *</Label>
                <Input
                  id="ai-base-url"
                  placeholder="https://api.openai.com/v1"
                  value={form.baseUrl}
                  onChange={(e) => set({ baseUrl: e.target.value })}
                />
              </div>

              <div className="space-y-1.5 border-t border-[color:var(--s-mat-hairline)] px-4 py-3">
                <Label htmlFor="ai-api-key" className="flex items-center gap-1">
                  <SIcon name="key" size={16} />
                  API Key *
                </Label>
                <div className="relative">
                  <Input
                    id="ai-api-key"
                    type={showKey ? "text" : "password"}
                    placeholder="sk-..."
                    value={form.apiKey}
                    onChange={(e) => set({ apiKey: e.target.value })}
                    className="pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-s-grey-700 transition-opacity active:opacity-60"
                    aria-label={showKey ? "隐藏 Key" : "显示 Key"}
                  >
                    {showKey ? (
                      <SIcon name="eye-off" size={20} />
                    ) : (
                      <SIcon name="eye" size={20} />
                    )}
                  </button>
                </div>
              </div>

              <div className="border-t border-[color:var(--s-mat-hairline)] px-4 py-3">
                <div className="grid grid-cols-1 gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor="ai-model">文本模型 *</Label>
                    <Input
                      id="ai-model"
                      className="text-[13px]"
                      title={form.model}
                      placeholder="gpt-4o-mini / deepseek-chat"
                      list="ai-model-options"
                      value={form.model}
                      onChange={(e) => set({ model: e.target.value })}
                    />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor="ai-vision-model">视觉模型</Label>
                    <Input
                      id="ai-vision-model"
                      className="text-[13px]"
                      title={form.visionModel}
                      placeholder="gpt-4o / qwen-vl-max"
                      list="ai-model-options"
                      value={form.visionModel}
                      onChange={(e) => set({ visionModel: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <datalist id="ai-model-options">
                {PROVIDER_PRESETS.find((p) => p.baseUrl === form.baseUrl)?.textModels?.map(
                  (m) => (
                    <option key={m} value={m} />
                  )
                )}
              </datalist>

              <div className="flex min-h-[56px] items-center gap-3 border-t border-[color:var(--s-mat-hairline)] px-4 py-3">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <Label htmlFor="ai-deep-thinking">深度思考模式</Label>
                  <p className="break-words text-xs leading-relaxed text-s-grey-700">
                    开启后请求携带 enable_thinking 参数（Qwen3 / SiliconFlow
                    等支持的推理模型生效），响应更慢但推理更深，默认关闭
                  </p>
                </div>
                <Switch
                  id="ai-deep-thinking"
                  checked={form.deepThinking === true}
                  onCheckedChange={(v) => set({ deepThinking: v })}
                />
              </div>

              <div className="space-y-2 border-t border-[color:var(--s-mat-hairline)] px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-s-grey-700">一键 Ping 验证 API 可用性</span>
                  <Button variant="secondary" size="sm" className="min-h-11" onClick={handleTest} disabled={aiTest.loading}>
                    {aiTest.loading && (
                      <SIcon name="loader" size={16} className="animate-spin" />
                    )}
                    测试连接
                  </Button>
                </div>
                <AsyncMessage state={aiTest} />
              </div>
            </List>
          </section>

          {error && (
            <p className="s-insight s-insight-red break-words text-sm text-s-danger-text">
              {error}
            </p>
          )}
        </div>
        </DialogBody>

        <DialogFooter>
          <Button variant="secondary" className="w-full sm:w-auto" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button className="w-full sm:w-auto" onClick={handleSaveAI} disabled={savingAI}>
            {savingAI && <SIcon name="loader" size={16} className="animate-spin" />}
            保存设置
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** 异步操作结果消息行 */
function AsyncMessage({ state }: { state: AsyncState }) {
  if (!state.message) return null;
  return (
    <p
      className={cn(
        "s-insight break-words text-xs font-medium tabular-nums",
        state.ok ? "s-insight-green text-[color:var(--s-green)]" : "s-insight-red text-s-danger-text"
      )}
    >
      {state.ok && <SIcon name="badge-check" size={16} className="mt-px shrink-0" />}
      <span className="min-w-0">{state.message}</span>
    </p>
  );
}
