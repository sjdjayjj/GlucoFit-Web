"use client";

import { useEffect, useMemo, useState } from "react";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Chip } from "@/components/ui/smartisan/chip";
import { useGlucoFitStore, useSortedBodyRecords } from "@/lib/storage";
import {
  EXERCISE_METS,
  estimateExerciseCalories,
} from "@/lib/profile";
import {
  EXERCISE_CATEGORY_DESC,
  EXERCISE_CATEGORY_LABEL,
  MUSCLE_FEEL_OPTIONS,
} from "@/types";
import type { ExerciseCategory, ExerciseLog } from "@/types";
import { uid } from "@/lib/utils";

function nowLocalInputValue(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

const CATEGORY_ORDER: ExerciseCategory[] = [
  "post_meal_walk",
  "resistance",
  "cardio",
  "other",
];

export function ExerciseLogDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const addExerciseLog = useGlucoFitStore((s) => s.addExerciseLog);
  const records = useSortedBodyRecords();
  const latestWeight = records[records.length - 1]?.weightKg;

  const [form, setForm] = useState({
    category: "post_meal_walk" as ExerciseCategory,
    startAt: nowLocalInputValue(),
    durationMinutes: "30",
    caloriesBurned: "",
    isPostMeal: true,
    muscleFeel: [] as string[],
    notes: "",
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm({
        category: "post_meal_walk",
        startAt: nowLocalInputValue(),
        durationMinutes: "30",
        caloriesBurned: "",
        isPostMeal: true,
        muscleFeel: [],
        notes: "",
      });
      setError(null);
    }
  }, [open]);

  const set = (partial: Partial<typeof form>) =>
    setForm((f) => ({ ...f, ...partial }));

  /** MET 估算辅助：MET × 当前最新体重 × 时长 */
  const estimated = useMemo(() => {
    const minutes = Number(form.durationMinutes);
    if (!latestWeight || !minutes || minutes <= 0) return null;
    return {
      kcal: estimateExerciseCalories(form.category, latestWeight, minutes),
      met: EXERCISE_METS[form.category],
      weightKg: latestWeight,
      minutes,
    };
  }, [form.category, form.durationMinutes, latestWeight]);

  const toggleFeel = (tag: string) =>
    set({
      muscleFeel: form.muscleFeel.includes(tag)
        ? form.muscleFeel.filter((t) => t !== tag)
        : [...form.muscleFeel, tag],
    });

  const handleSave = () => {
    const minutes = Number(form.durationMinutes);
    const kcal = Number(form.caloriesBurned);
    if (!form.startAt) {
      setError("请选择运动开始时间");
      return;
    }
    if (!(minutes > 0 && minutes <= 600)) {
      setError("请输入有效时长（1-600 分钟）");
      return;
    }
    if (form.caloriesBurned && !(kcal >= 0 && kcal <= 5000)) {
      setError("请输入有效消耗热量（0-5000 kcal）");
      return;
    }
    const log: ExerciseLog = {
      id: uid(),
      timestamp: new Date(form.startAt).toISOString(),
      category: form.category,
      durationMinutes: minutes,
      caloriesBurned: form.caloriesBurned ? Math.round(kcal) : (estimated?.kcal ?? 0),
      isPostMeal: form.isPostMeal,
      muscleFeel: form.muscleFeel.length ? form.muscleFeel : undefined,
      notes: form.notes.trim() || undefined,
    };
    addExerciseLog(log);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5">
            <span aria-hidden className="s-icon-tile">
              <SIcon name="dumbbell" size={20} />
            </span>
            记录运动
          </DialogTitle>
          <DialogDescription>
            抗阻增肌扩大肌糖原池、餐后肌肉泵激活 GLUT4
            非胰岛素依赖转位，消耗数据用于计算每日净热量平衡。
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
        <div className="space-y-4">
          {/* 运动类型 */}
          <div className="space-y-2">
            <div className="text-[13px] font-medium leading-none text-s-grey-700">运动类型 *</div>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_ORDER.map((c) => (
                <Chip
                  key={c}
                  data-selected={form.category === c}
                  aria-pressed={form.category === c}
                  className="min-h-11"
                  onClick={() => set({ category: c })}
                >
                  {EXERCISE_CATEGORY_LABEL[c]}
                </Chip>
              ))}
            </div>
            <p className="text-[11px] leading-relaxed text-s-grey-700">
              {EXERCISE_CATEGORY_DESC[form.category]}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.45fr_1fr]">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="ex-start">开始时间 *</Label>
              <Input
                id="ex-start"
                type="datetime-local"
                className="min-w-0 px-3 text-[13px] tabular-nums"
                value={form.startAt}
                onChange={(e) => set({ startAt: e.target.value })}
              />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="ex-duration">时长 (分钟) *</Label>
              <Input
                id="ex-duration"
                type="number"
                inputMode="numeric"
                min={1}
                max={600}
                className="tabular-nums"
                value={form.durationMinutes}
                onChange={(e) => set({ durationMinutes: e.target.value })}
              />
            </div>
          </div>

          {/* 消耗热量 + MET 估算辅助 */}
          <div className="space-y-1.5">
            <Label htmlFor="ex-kcal">消耗热量 (kcal)</Label>
            <div className="flex gap-2">
              {/* GlassInput 宿主自带 shrink-0 + w-full，直接放 flex 行会占满
                  整行把「填入估算」顶出容器（实测 +130px）；包一层
                  min-w-0 flex-1 让输入框吃剩余宽度。 */}
              <div className="min-w-0 flex-1">
                <Input
                  id="ex-kcal"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={5000}
                  className="min-w-0 tabular-nums"
                  placeholder={estimated ? `估算 ${estimated.kcal} kcal` : "手动输入"}
                  value={form.caloriesBurned}
                  onChange={(e) => set({ caloriesBurned: e.target.value })}
                />
              </div>
              {estimated && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="min-h-11 shrink-0 self-stretch"
                  onClick={() => set({ caloriesBurned: String(estimated.kcal) })}
                >
                  <SIcon name="zap" size={16} />
                  填入估算
                </Button>
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-s-grey-700 tabular-nums">
              {estimated
                ? `MET ${estimated.met} × ${estimated.weightKg.toFixed(1)} kg × ${(estimated.minutes / 60).toFixed(2)} h ≈ ${estimated.kcal} kcal，留空保存时自动采用`
                : "暂无体重数据，无法按 MET 估算，请手动输入"}
            </p>
          </div>

          {/* 是否餐后 */}
          <div className="s-tile flex min-h-[56px] items-center justify-between gap-3 p-3">
            <div className="min-w-0">
              <Label htmlFor="ex-post-meal" className="text-sm text-s-grey-900">
                紧邻餐后（30-45 分钟内）
              </Label>
              <p className="mt-0.5 text-[11px] text-s-grey-700">
                餐后肌肉泵计 入稳糖行为闭环
              </p>
            </div>
            <Switch
              id="ex-post-meal"
              checked={form.isPostMeal}
              onCheckedChange={(v) => set({ isPostMeal: v })}
            />
          </div>

          {/* 肌肉刺激体感 */}
          <div className="space-y-2">
            <div className="text-[13px] font-medium leading-none text-s-grey-700">肌肉刺激体感（可多选）</div>
            <div className="flex flex-wrap gap-2">
              {MUSCLE_FEEL_OPTIONS.map((tag) => (
                <Chip
                  key={tag}
                  data-selected={form.muscleFeel.includes(tag)}
                  aria-pressed={form.muscleFeel.includes(tag)}
                  className="min-h-11"
                  onClick={() => toggleFeel(tag)}
                >
                  {tag}
                </Chip>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ex-notes">备注</Label>
            <Textarea
              id="ex-notes"
              rows={2}
              placeholder="如：深蹲 4×12，硬拉 3×8"
              value={form.notes}
              onChange={(e) => set({ notes: e.target.value })}
            />
          </div>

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
          <Button className="w-full sm:w-auto" onClick={handleSave}>
            保存记录
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
