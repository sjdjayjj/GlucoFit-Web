"use client";

import { useMemo } from "react";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GlassCard } from "@/components/GlassCard";
import { Chip } from "@/components/ui/smartisan/chip";
import { useGlucoFitStore, useSortedBodyRecords } from "@/lib/storage";
import { useProfileStore, calcBaseline } from "@/lib/profile";
import { TARGET_DEFICIT, sumDayNutrition } from "@/lib/nutrition";
import { EXERCISE_CATEGORY_LABEL } from "@/types";
import { cn, fmtDate, shortTime } from "@/lib/utils";

const RING_RADIUS = 56;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/** 运动消耗过大预警阈值：警惕反跳性碳水渴望 */
const OVERBURN_WARN_KCAL = 600;

export function EnergyBalanceCard() {
  const mealLogs = useGlucoFitStore((s) => s.mealLogs);
  const exerciseLogs = useGlucoFitStore((s) => s.exerciseLogs);
  const activityFactor = useGlucoFitStore((s) => s.activityFactor);
  const deleteExerciseLog = useGlucoFitStore((s) => s.deleteExerciseLog);
  const profile = useProfileStore((s) => s.profile);
  const records = useSortedBodyRecords();

  const today = fmtDate(new Date());

  const data = useMemo(() => {
    const todayMeals = mealLogs.filter(
      (l) => fmtDate(new Date(l.timestamp)) === today
    );
    const todayExercises = exerciseLogs
      .filter((l) => fmtDate(new Date(l.timestamp)) === today)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    const intake = Math.round(sumDayNutrition(todayMeals).calories);
    const activeBurn = Math.round(
      todayExercises.reduce((s, l) => s + (l.caloriesBurned || 0), 0)
    );
    const baseline = calcBaseline(profile, records[records.length - 1], activityFactor);
    const tdee = baseline ? Math.round(baseline.tdee) : null;
    const net = tdee != null ? intake - (tdee + activeBurn) : null;

    return { intake, activeBurn, tdee, net, baseline, todayExercises, loggedCount: todayMeals.length };
  }, [mealLogs, exerciseLogs, today, profile, records, activityFactor]);

  const { intake, activeBurn, tdee, net, baseline, todayExercises } = data;

  // 环形进度：赤字达成度（相对 400 kcal 目标）；盈余时展示摄入占消耗比
  const deficit = net != null ? -net : 0;
  const inDeficit = deficit >= 0;
  const ringProgress =
    net == null
      ? 0
      : inDeficit
        ? Math.min(1, deficit / TARGET_DEFICIT)
        : Math.min(1, intake / (tdee! + activeBurn || 1));

  const centerLabel =
    net == null
      ? "—"
      : inDeficit
        ? `赤字 ${deficit}`
        : `盈余 ${-deficit}`;

  return (
    <GlassCard className="flex flex-col">
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div className="flex min-w-0 items-start gap-3">
          <div
            aria-hidden
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-s-md bg-s-blue-100 text-s-blue-600"
          >
            <SIcon name="wallet" size={16} />
          </div>
          <div className="min-w-0 space-y-1">
            <CardTitle>今日热量收支</CardTitle>
            <CardDescription>净热量 = 摄入 − (静态 TDEE + 运动消耗)</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        {baseline == null && (
          <div className="flex min-w-0 items-start gap-2 rounded-s-md border-s-xs border-s-warning-border bg-s-chip-yellow-bg p-2.5 text-[11px] leading-relaxed text-s-warning-text break-words">
            <SIcon name="info" size={16} className="mt-0.5 shrink-0" />
            暂无代谢基准：请完成初始档案建档或录入一次体脂秤数据，即可计算 BMR/TDEE 与净热量平衡。
          </div>
        )}

        <div className="flex items-center gap-4">
          {/* 收支环 */}
          <div className="relative shrink-0">
            <svg width={130} height={130} viewBox="0 0 130 130" className="-rotate-90">
              <circle
                cx="65"
                cy="65"
                r={RING_RADIUS}
                fill="none"
                className="stroke-s-grey-400"
                strokeWidth={10}
              />
              <circle
                cx="65"
                cy="65"
                r={RING_RADIUS}
                fill="none"
                className={cn(
                  net == null
                    ? "stroke-s-grey-400"
                    : inDeficit
                      ? "stroke-s-blue-500"
                      : "stroke-s-warning-text"
                )}
                strokeWidth={10}
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE * (1 - ringProgress)}
                style={{ transition: "stroke-dashoffset 0.6s ease" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div
                className={cn(
                  "text-lg font-semibold tabular-nums tracking-tight",
                  net == null
                    ? "text-s-grey-700"
                    : inDeficit
                      ? "text-s-blue-600"
                      : "text-s-warning-text"
                )}
              >
                {centerLabel}
              </div>
              <div className="text-[10px] font-medium text-s-grey-700">
                {inDeficit ? `目标赤字 ${TARGET_DEFICIT}` : "kcal"}
              </div>
            </div>
          </div>

          {/* 三项结算 */}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <StatRow label="饮食摄入" value={intake} unit="kcal" />
            <StatRow
              label={`静态 TDEE${baseline ? (baseline.formula === "katch_mcardle" ? " (Katch-McArdle)" : " (Mifflin)") : ""}`}
              value={tdee}
              unit="kcal"
            />
            <StatRow label="运动消耗" value={activeBurn} unit="kcal" accent />
          </div>
        </div>

        {activeBurn > OVERBURN_WARN_KCAL && (
          <p className="flex min-w-0 items-start gap-1.5 rounded-s-md border-s-xs border-s-warning-border bg-s-chip-yellow-bg p-2.5 text-[11px] leading-relaxed text-s-warning-text break-words">
            <SIcon name="flame" size={16} className="mt-0.5 shrink-0" />
            今日运动消耗已超 {OVERBURN_WARN_KCAL} kcal，注意热量补给与睡眠，防范剧烈代偿性食欲（反跳性碳水渴望）。
          </p>
        )}

        <div className="border-t border-s-grey-200 -mx-5 sm:-mx-6" />

        {/* 当日运动记录 */}
        <div className="min-w-0 flex-1">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-s-grey-700">
            当日运动 ({todayExercises.length})
          </div>
          {todayExercises.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-s-md border-s-xs border-dashed border-s-grey-400 py-6 text-center">
              <SIcon name="flame" size={24} className="text-s-icon" />
              <p className="text-xs text-s-grey-700">
                还没有运动记录，餐后散步 15 分钟即可激活 GLUT4
              </p>
            </div>
          ) : (
            <div className="-mx-5 divide-y divide-s-grey-200 sm:-mx-6">
              {todayExercises.map((l) => (
                <div
                  key={l.id}
                  className="flex min-h-[52px] items-center gap-2 px-5 py-2 sm:px-6"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-s-grey-900">
                      <span className="truncate">{EXERCISE_CATEGORY_LABEL[l.category]}</span>
                      {l.isPostMeal && (
                        <Chip
                          color="blue"
                          className="h-[18px] min-w-0 shrink-0 px-1.5 text-[10px] font-medium leading-none"
                        >
                          餐后
                        </Chip>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-s-grey-700">
                      {shortTime(l.timestamp)} · {l.durationMinutes} 分钟
                      {l.muscleFeel?.length ? ` · ${l.muscleFeel.join("/")}` : ""}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-s-blue-600">
                    {Math.round(l.caloriesBurned)} kcal
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteExerciseLog(l.id)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-s-md text-s-icon active:bg-s-chip-red-bg active:text-s-danger-text"
                    aria-label="删除运动记录"
                  >
                    <SIcon name="trash" size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </GlassCard>
  );
}

function StatRow({
  label,
  value,
  unit,
  accent,
}: {
  label: string;
  value: number | null;
  unit: string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="min-w-0 flex-1 break-words text-[11px] leading-snug text-s-grey-700">{label}</span>
      <span
        className={cn(
          "shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums tracking-tight",
          accent ? "text-s-blue-600" : "text-s-grey-900"
        )}
      >
        {value == null ? "—" : value}
        <span className="ml-0.5 text-[10px] font-normal text-s-grey-700">{unit}</span>
      </span>
    </div>
  );
}
