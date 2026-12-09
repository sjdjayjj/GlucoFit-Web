"use client";

import { useEffect, useRef, useState } from "react";
import { SIcon, type SIconName } from "@/components/ui/smartisan/s-icon";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Chip } from "@/components/ui/smartisan/chip";
import {
  ENERGY_REACTION_LABEL,
  SATIETY_DURATION_LABEL,
  type EnergyReaction,
  type MealLog,
  type MealLogPrefill,
  type MealType,
  type NutritionSummary,
  type SatietyDuration,
} from "@/types";
import { computeMealScore, getScoreTone } from "@/lib/scoring";
import { useAISettingsStore, useGlucoFitStore } from "@/lib/storage";
import { analyzeMealPhoto, estimateMealNutrition } from "@/lib/ai-client";
import { downscaleDataUrl, downscaleImageFile } from "@/lib/image";
import { deleteFullImage, putFullImage } from "@/lib/image-idb";
import { MealVoiceInput, type VoiceMealParse } from "@/components/MealVoiceInput";
import { PreMealRadar } from "@/components/PreMealRadar";
import { cn, uid } from "@/lib/utils";

const MEAL_TYPE_OPTIONS: Array<{ value: MealType; label: string; icon: SIconName }> = [
  { value: "breakfast", label: "早餐", icon: "sunrise" },
  { value: "lunch", label: "午餐", icon: "bread" },
  { value: "dinner", label: "晚餐", icon: "moon" },
  { value: "snack", label: "加餐", icon: "cookie" },
];

const ENERGY_OPTIONS: Array<{ value: EnergyReaction; label: string; activeClass: string }> = [
  {
    value: "energetic",
    label: "精力充沛",
    activeClass: "border-s-blue-500 bg-s-blue-100 text-s-blue-700",
  },
  {
    value: "normal",
    label: "正常平稳",
    activeClass: "border-s-grey-400 bg-s-grey-100 text-s-grey-800",
  },
  {
    value: "food_coma",
    label: "明显嗜睡脑雾",
    activeClass: "border-s-danger-border bg-s-danger-bg text-s-danger-text",
  },
];

const SATIETY_OPTIONS: Array<{ value: SatietyDuration; label: string }> = [
  { value: "under_2h", label: "< 2 小时" },
  { value: "2_to_4h", label: "2 - 4 小时" },
  { value: "over_4h", label: "> 4 小时" },
];

const NUTRITION_FIELDS: Array<{ key: keyof NutritionSummary; label: string; unit: string }> = [
  { key: "calories", label: "热量", unit: "kcal" },
  { key: "carbsG", label: "碳水", unit: "g" },
  { key: "proteinG", label: "蛋白质", unit: "g" },
  { key: "fatG", label: "脂肪", unit: "g" },
  { key: "fiberG", label: "纤维", unit: "g" },
];

/** 按当前时间猜测用餐时段 */
function guessMealType(): MealType {
  const h = new Date().getHours();
  if (h < 11) return "breakfast";
  if (h < 15) return "lunch";
  if (h < 21) return "dinner";
  return "snack";
}

function SegmentedButton({
  selected,
  onClick,
  activeClass,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  activeClass?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-s-md border-s-md px-2 py-2 text-[13px] font-medium tabular-nums",
        selected
          ? activeClass ?? "border-s-blue-500 bg-s-blue-100 text-s-blue-700"
          : "border-s-grey-400 bg-s-white text-s-grey-700 active:bg-s-grey-100"
      )}
    >
      {children}
    </button>
  );
}

/** 仅用 AI 结果填充用户未手动修改过的字段 */
function mergeEstimatedNutrition(
  prev: NutritionSummary | null,
  ai: NutritionSummary,
  touched: Set<keyof NutritionSummary>
): NutritionSummary {
  const base: NutritionSummary = prev ?? {
    calories: 0,
    carbsG: 0,
    proteinG: 0,
    fatG: 0,
    fiberG: 0,
  };
  const next: NutritionSummary = { ...base };
  for (const key of NUTRITION_FIELDS) {
    if (!touched.has(key.key)) next[key.key] = ai[key.key] ?? 0;
  }
  return next;
}

export function MealLogDialog({
  open,
  onOpenChange,
  prefill,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefill?: MealLogPrefill | null;
}) {
  const addMealLog = useGlucoFitStore((s) => s.addMealLog);
  const updateMealLog = useGlucoFitStore((s) => s.updateMealLog);
  const aiSettings = useAISettingsStore((s) => s.aiSettings);
  const fileRef = useRef<HTMLInputElement>(null);

  // v3.0：吃前规划（排雷） / 餐后打卡 双模式
  const [mode, setMode] = useState<"plan" | "log">("log");

  const [mealType, setMealType] = useState<MealType>("lunch");
  const [followedSequence, setFollowedSequence] = useState(true);
  const [avoidedRefinedCarb, setAvoidedRefinedCarb] = useState(true);
  const [postMealActivity, setPostMealActivity] = useState(false);
  const [energyReaction, setEnergyReaction] = useState<EnergyReaction>("normal");
  const [satietyDuration, setSatietyDuration] = useState<SatietyDuration | null>(null);
  const [foodSummary, setFoodSummary] = useState("");
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [nutrition, setNutrition] = useState<NutritionSummary | null>(null);
  const [sequenceAdvice, setSequenceAdvice] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [textEstimating, setTextEstimating] = useState(false);
  const [textEstimateError, setTextEstimateError] = useState<string | null>(null);
  const estimatedTextRef = useRef<string | null>(null);
  /** 本次记录的 id：图片原图以该 id 存入 IndexedDB */
  const recordIdRef = useRef<string>(uid());
  /** 用户手动编辑过的营养字段，AI 返回时不再覆盖 */
  const touchedNutritionRef = useRef<Set<keyof NutritionSummary>>(new Set());
  /** 文本估算请求序号与取消控制器 */
  const estimateSeqRef = useRef(0);
  const estimateAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open) {
      recordIdRef.current = prefill?.id ?? uid();
      touchedNutritionRef.current = new Set();
      estimateSeqRef.current += 1;
      estimateAbortRef.current?.abort();
      estimateAbortRef.current = null;
      setMode("log");
      setMealType(prefill?.mealType ?? guessMealType());
      setFollowedSequence(prefill?.followedSequence ?? true);
      setAvoidedRefinedCarb(prefill?.avoidedRefinedCarb ?? true);
      setPostMealActivity(prefill?.postMealActivity ?? false);
      setEnergyReaction(prefill?.energyReaction ?? "normal");
      setSatietyDuration(prefill?.satietyDuration ?? null);
      setFoodSummary(prefill?.foodSummary ?? "");
      setNutrition(prefill?.nutrition ?? null);
      setImageUrl(prefill?.imageUrl);
      setSequenceAdvice(prefill?.sourceNote ?? null);
      setAnalyzing(false);
      setAnalysisError(null);
      setTextEstimating(false);
      setTextEstimateError(null);
      // 预填已带营养数据（推荐方案/编辑含营养记录）时跳过文字自动估算；
      // 编辑无营养的历史记录则允许估算补齐热量
      estimatedTextRef.current =
        prefill?.nutrition != null ? (prefill?.foodSummary ?? "").trim() : null;
    }
  }, [open, prefill]);

  const runAnalysis = async (dataUrl: string) => {
    if (!aiSettings.baseUrl || !aiSettings.apiKey) {
      throw new Error("请先在右上角「AI 模型设置」中配置 API");
    }
    if (!aiSettings.visionModel) {
      throw new Error("当前未配置视觉模型，请在设置中补充后重试");
    }
    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const result = await analyzeMealPhoto(aiSettings, dataUrl);
      estimatedTextRef.current = result.foodSummary;
      setFoodSummary(result.foodSummary);
      setNutrition({
        calories: result.calories,
        carbsG: result.carbsG,
        proteinG: result.proteinG,
        fatG: result.fatG,
        fiberG: result.fiberG ?? 0,
      });
      setAvoidedRefinedCarb(!result.hasRefinedCarb);
      if (result.sequenceAdvice) setSequenceAdvice(result.sequenceAdvice);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setAnalysisError(null);
    try {
      const dataUrl = await downscaleImageFile(file);
      // 原图转存 IndexedDB，store 只保留缩略图（IDB 不可用时降级为原始 Base64）
      const thumb = await downscaleDataUrl(dataUrl, 160, 0.6).catch(() => undefined);
      const storedOnIdb = thumb
        ? await putFullImage(recordIdRef.current, dataUrl)
        : false;
      setImageUrl(storedOnIdb && thumb ? thumb : dataUrl);
      // 新照片识别结果视为新的 AI 估算，清除手填标记
      touchedNutritionRef.current = new Set();
      await runAnalysis(dataUrl);
    } catch (e) {
      setAnalysisError((e as Error).message || "照片识别失败，请重试");
    }
  };

  /** 语音解析结果自动预填表单 */
  const applyVoiceParse = (r: VoiceMealParse) => {
    setMealType(r.mealType);
    estimatedTextRef.current = (r.foodSummary || "").trim();
    setFoodSummary(r.foodSummary);
    setFollowedSequence(r.followedSequence);
    setAvoidedRefinedCarb(r.avoidedRefinedCarb);
    setPostMealActivity(r.postMealActivity);
    setEnergyReaction(r.energyReaction);
    setNutrition((n) => ({
      calories: r.calories || n?.calories || 0,
      carbsG: r.carbsG || n?.carbsG || 0,
      proteinG: r.proteinG || n?.proteinG || 0,
      fatG: r.fatG || n?.fatG || 0,
      fiberG: n?.fiberG ?? 0,
    }));
  };

  /** 简记文字防抖触发 AI 热量估算；已带营养数据时跳过，返回时只填用户未改的字段 */
  useEffect(() => {
    if (!open || mode !== "log") return;
    const text = foodSummary.trim();
    if (text.length < 4 || text === estimatedTextRef.current) return;
    if (!aiSettings.baseUrl || !aiSettings.apiKey || !aiSettings.model) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      estimateAbortRef.current?.abort();
      estimateAbortRef.current = controller;
      const seq = estimateSeqRef.current + 1;
      estimateSeqRef.current = seq;
      estimatedTextRef.current = text;
      setTextEstimating(true);
      setTextEstimateError(null);
      estimateMealNutrition(aiSettings, text, controller.signal)
        .then((result) => {
          if (seq !== estimateSeqRef.current) return;
          // 用户已手填的字段保留，不覆盖
          setNutrition((prev) =>
            mergeEstimatedNutrition(prev, result, touchedNutritionRef.current)
          );
        })
        .catch((e) => {
          if (controller.signal.aborted || seq !== estimateSeqRef.current) return;
          setTextEstimateError(
            (e as Error).message || "热量估算失败，可手动填写营养数据"
          );
        })
        .finally(() => {
          if (seq === estimateSeqRef.current) setTextEstimating(false);
        });
    }, 1200);
    return () => {
      // 关闭弹窗 / 修改文本 / 卸载时中止在途请求
      clearTimeout(timer);
      controller.abort();
    };
  }, [foodSummary, open, mode, aiSettings]);

  const score = computeMealScore({
    followedSequence,
    avoidedRefinedCarb,
    postMealActivity,
    energyReaction,
  });
  const tone = getScoreTone(score);

  const handleSave = () => {
    const log: MealLog = {
      id: recordIdRef.current,
      timestamp: prefill?.timestamp ?? new Date().toISOString(),
      mealType,
      followedSequence,
      avoidedRefinedCarb,
      postMealActivity,
      energyReaction,
      satietyDuration: satietyDuration ?? undefined,
      score,
      foodSummary: foodSummary.trim() || "未记录",
      imageUrl,
      nutrition: nutrition ?? undefined,
    };
    if (prefill?.id) {
      updateMealLog(prefill.id, log);
    } else {
      addMealLog(log);
    }
    onOpenChange(false);
  };

  const sectionTitle = "text-[13px] font-medium text-s-grey-700";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{prefill?.id ? "编辑打卡记录" : "控糖饮食打卡"}</DialogTitle>
          <DialogDescription>
            吃前排雷规划，或拍照识别热量宏量记录进食行为与餐后反应
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
        {/* v3.0 模式切换：灰底轨道 + 规范蓝选中 */}
        <div className="flex gap-1 rounded-s-md bg-s-grey-100 p-1">
          {(
            [
              { key: "plan", label: "吃前规划 · 排雷" },
              { key: "log", label: "餐后打卡" },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setMode(t.key)}
              className={cn(
                "flex-1 rounded-s-sm px-2 py-1.5 text-[13px] font-medium transition-colors",
                mode === t.key
                  ? "s-grad-primary text-white"
                  : "text-s-grey-700 active:bg-s-grey-200"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {mode === "plan" ? (
          <PreMealRadar />
        ) : (
          <div className="min-w-0 space-y-3">
            {/* 基础信息 */}
            <section className="space-y-2">
              <h3 className={sectionTitle}>基础信息</h3>

              <div className="space-y-1.5">
                <Label>用餐时段</Label>
                <div className="flex gap-2">
                  {MEAL_TYPE_OPTIONS.map((opt) => (
                    <SegmentedButton
                      key={opt.value}
                      selected={mealType === opt.value}
                      onClick={() => setMealType(opt.value)}
                    >
                      <SIcon name={opt.icon} size={16} />
                      {opt.label}
                    </SegmentedButton>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="meal-summary">餐食简记</Label>
                <Input
                  id="meal-summary"
                  placeholder="如：牛肉菠菜糙米饭"
                  value={foodSummary}
                  onChange={(e) => setFoodSummary(e.target.value)}
                />
                {textEstimating && (
                  <div className="flex items-center gap-1.5">
                    <SIcon name="loader" size={16} className="shrink-0 animate-spin text-s-icon" />
                    <Chip
                      color="grey"
                      disabled
                      className="pointer-events-none h-7 min-w-0 max-w-full px-2.5 text-[11px] font-medium"
                    >
                      AI 正在估算热量与宏量营养素…
                    </Chip>
                  </div>
                )}
                {textEstimateError && !textEstimating && (
                  <Chip
                    color="red"
                    disabled
                    className="pointer-events-none h-auto min-w-0 max-w-full items-start whitespace-normal px-2.5 py-1 text-left text-[11px] font-medium leading-snug [&>span]:whitespace-normal"
                  >
                    {textEstimateError}
                  </Chip>
                )}
              </div>
            </section>

            {/* 食物与营养 */}
            {nutrition && (
              <section className="space-y-2 border-t border-s-grey-200 pt-3">
                <h3 className={sectionTitle}>食物与营养</h3>
                <div className="space-y-1.5">
                  <Label>热量与宏量营养素 (AI 估算，可修正)</Label>
                  <div className="grid grid-cols-3 gap-2 xs:grid-cols-5">
                    {NUTRITION_FIELDS.map((f) => (
                      <div key={String(f.key)} className="min-w-0">
                        <div className="mb-1 truncate text-center text-xs font-medium text-s-grey-700">
                          {f.label}
                        </div>
                        <Input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          className="h-9 px-1 text-center text-xs tabular-nums"
                          value={nutrition[f.key] ?? 0}
                          onChange={(e) => {
                            touchedNutritionRef.current.add(f.key);
                            setNutrition((n) =>
                              n
                                ? { ...n, [f.key]: Number(e.target.value) || 0 }
                                : n
                            );
                          }}
                        />
                        <div className="mt-0.5 text-center text-[11px] text-s-grey-700">
                          {f.unit}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* 餐后反应 */}
            <section className="space-y-2 border-t border-s-grey-200 pt-3">
              <h3 className={sectionTitle}>餐后反应</h3>

              <div className="space-y-2">
                <Label>行为自检</Label>
                {[
                  {
                    checked: followedSequence,
                    onChange: setFollowedSequence,
                    title: "进食顺序达标",
                    desc: "蔬菜/纤维 → 蛋白质/脂肪 → 碳水主食",
                  },
                  {
                    checked: avoidedRefinedCarb,
                    onChange: setAvoidedRefinedCarb,
                    title: "规避精制碳水",
                    desc: "无白米面、无游离糖与含糖饮料",
                  },
                  {
                    checked: postMealActivity,
                    onChange: setPostMealActivity,
                    title: "餐后肌肉泵激活",
                    desc: "餐后 30 分钟内散步 / 提踵 10-15 分钟 (GLUT4)",
                  },
                ].map((row) => (
                  <div
                    key={row.title}
                    className="flex min-h-[56px] items-center justify-between gap-3 rounded-s-md border border-s-grey-200 bg-s-white px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-s-grey-900">{row.title}</div>
                      <div className="mt-0.5 break-words text-xs leading-snug text-s-grey-700">
                        {row.desc}
                      </div>
                    </div>
                    <Switch checked={row.checked} onCheckedChange={row.onChange} />
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label>餐后精力水平</Label>
                <div className="flex gap-2">
                  {ENERGY_OPTIONS.map((opt) => (
                    <SegmentedButton
                      key={opt.value}
                      selected={energyReaction === opt.value}
                      onClick={() => setEnergyReaction(opt.value)}
                      activeClass={opt.activeClass}
                    >
                      {opt.label}
                    </SegmentedButton>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>
                  抗饿预期时长{" "}
                  <span className="text-xs font-normal text-s-grey-700">(选填)</span>
                </Label>
                <div className="flex gap-2">
                  {SATIETY_OPTIONS.map((opt) => (
                    <SegmentedButton
                      key={opt.value}
                      selected={satietyDuration === opt.value}
                      onClick={() =>
                        setSatietyDuration(satietyDuration === opt.value ? null : opt.value)
                      }
                    >
                      {opt.label}
                    </SegmentedButton>
                  ))}
                </div>
              </div>

              {/* 实时稳糖分 */}
              <div className="flex min-h-[52px] items-center justify-between gap-3 rounded-s-md border border-s-grey-200 bg-s-grey-100 px-3 py-2.5">
                <div className="min-w-0 break-words text-xs leading-snug text-s-grey-700">
                  单餐稳糖得分实时预估（顺序 30 · 控碳 30 · 餐后活动 20 · 神经状态 20）
                </div>
                <Chip
                  color={tone === "good" ? "blue" : tone === "warn" ? "yellow" : "red"}
                  disabled
                  className="pointer-events-none h-9 min-w-[44px] shrink-0 px-3 text-base font-bold tabular-nums"
                >
                  {score}
                </Chip>
              </div>
            </section>

            {/* 图片与语音 */}
            <section className="space-y-2 border-t border-s-grey-200 pt-3">
              <h3 className={sectionTitle}>图片与语音</h3>

              <div className="space-y-2">
                <Label>
                  餐食照片{" "}
                  <span className="text-xs font-normal text-s-grey-700">
                    (拍照后 AI 自动估算热量与宏量)
                  </span>
                </Label>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                {imageUrl ? (
                  <div className="flex min-w-0 items-center gap-3 rounded-s-md border border-s-grey-200 bg-s-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl}
                      alt="餐食照片"
                      className="h-16 w-16 shrink-0 rounded-s-sm object-cover"
                    />
                    <div className="min-w-0 flex-1 text-xs text-s-grey-700">
                      {analyzing ? (
                        <div className="flex items-center gap-1.5">
                          <SIcon name="loader" size={16} className="shrink-0 animate-spin text-s-blue-600" />
                          <Chip
                            color="blue"
                            disabled
                            className="pointer-events-none h-7 min-w-0 max-w-full px-2.5 text-[11px] font-medium"
                          >
                            AI 正在分析菜品与热量…
                          </Chip>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="flex items-center gap-1 font-medium text-s-blue-600 transition-colors duration-s-press active:opacity-60"
                          onClick={() => fileRef.current?.click()}
                        >
                          <SIcon name="image-plus" size={16} />
                          重新选择照片
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label="移除照片"
                      className="-m-1 shrink-0 rounded-s-sm p-1 text-s-icon transition-colors duration-s-press active:bg-s-grey-100"
                      onClick={() => {
                        setImageUrl(undefined);
                        setAnalysisError(null);
                        void deleteFullImage(recordIdRef.current);
                      }}
                    >
                      <SIcon name="close" size={16} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => fileRef.current?.click()}
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-s-md border-s-md border-dashed border-s-blue-200 bg-s-white px-4 py-3 text-sm font-medium text-s-blue-600 active:bg-s-blue-100 disabled:opacity-40"
                  >
                    <SIcon name="camera" size={16} />
                    拍摄 / 上传餐食照片
                  </button>
                )}
                {analysisError && (
                  <Chip
                    color="red"
                    disabled
                    className="pointer-events-none h-auto min-w-0 max-w-full items-start whitespace-normal px-2.5 py-1 text-left text-[11px] font-medium leading-snug [&>span]:whitespace-normal"
                  >
                    {analysisError}
                  </Chip>
                )}
              </div>

              {sequenceAdvice && (
                <div className="flex min-w-0 items-start gap-2 rounded-s-md border border-s-blue-200 bg-s-blue-100 p-3 text-xs text-s-grey-900">
                  <SIcon name="sparkles" size={16} className="mt-0.5 shrink-0 text-s-blue-600" />
                  <span className="min-w-0 break-words">
                    <span className="font-semibold text-s-blue-600">进食顺序建议：</span>
                    {sequenceAdvice}
                  </span>
                </div>
              )}

              {/* 语音快记：口语一句话 → AI 预填表单 */}
              <MealVoiceInput onParsed={applyVoiceParse} />
            </section>
          </div>
        )}
        </DialogBody>

        {mode === "log" && (
          <DialogFooter>
            <Button
              variant="ghost"
              className="w-full sm:w-auto"
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            <Button
              variant="dialog"
              className="w-full sm:w-auto"
              onClick={handleSave}
            >
              <SIcon name="confirm" size={16} />
              {prefill?.id ? "保存修改" : "完成打卡"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
