"use client";

import { useMemo } from "react";
import { SIcon, type SIconName } from "@/components/ui/smartisan/s-icon";
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GlassCard } from "@/components/GlassCard";
import { useGlucoFitStore, useSortedBodyRecords } from "@/lib/storage";
import { useProfileStore, calcBaseline } from "@/lib/profile";
import { TARGET_DEFICIT, sumDayNutrition } from "@/lib/nutrition";
import { EXERCISE_CATEGORY_LABEL } from "@/types";
import { cn, fmtDate, shortTime } from "@/lib/utils";

const RING_RADIUS = 47;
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
          <div aria-hidden className="s-icon-tile mt-0.5">
            <SIcon name="wallet" size={18} />
          </div>
          <div className="min-w-0 space-y-1">
            <CardTitle>今日热量收支</CardTitle>
            <CardDescription>净热量 = 摄入 − (静态 TDEE + 运动消耗)</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        {baseline == null && (
          <div className="s-insight s-insight-orange break-words">
            <SIcon name="info" size={16} className="mt-0.5 shrink-0 text-s-orange" />
            <span>暂无代谢基准：请完成初始档案建档或录入一次体脂秤数据，即可计算 BMR/TDEE 与净热量平衡。</span>
          </div>
        )}

        <div className="flex items-center gap-4">
          {/* 收支环 */}
          <div className="relative shrink-0">
            {/* 环语言与断食环一致：浅色轨道 + accent 弧（盈余转橙）+ 圆角端点，线宽 9 */}
            <svg width={116} height={116} viewBox="0 0 116 116" className="-rotate-90">
              <circle
                cx="58"
                cy="58"
                r={RING_RADIUS}
                fill="none"
                strokeWidth={10}
                strokeLinecap="round"
                style={{ stroke: "var(--s-ring-track)" }}
              />
              <circle
                cx="58"
                cy="58"
                r={RING_RADIUS}
                fill="none"
                strokeWidth={10}
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE * (1 - ringProgress)}
                style={{
                  stroke:
                    net == null
                      ? "var(--s-ring-track)"
                      : inDeficit
                        ? "var(--s-accent)"
                        : "var(--s-orange)",
                  transition: "stroke-dashoffset 0.6s ease",
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div
                className={cn(
                  "text-base font-semibold tabular-nums tracking-tight",
                  // 赤字 = 达成目标（绿），盈余才橙提醒
                  net == null
                    ? "text-s-grey-700"
                    : inDeficit
                      ? "text-s-success-text"
                      : "text-s-orange"
                )}
              >
                {centerLabel}
              </div>
              {/* 环内弦宽有限：两行排布，避免「目标赤字 400 kcal」单行两端被环压住 */}
              <div className="text-center text-[10px] font-medium leading-tight tabular-nums text-s-grey-700">
                <div>目标赤字</div>
                <div>{TARGET_DEFICIT} kcal</div>
              </div>
            </div>
          </div>

          {/* 三项结算 */}
          <div className="flex min-w-0 flex-1 flex-col divide-y divide-[var(--s-mat-hairline)]">
            <StatRow icon="utensils" iconClass="text-s-accent-text" label="饮食摄入" value={intake} unit="kcal" />
            <StatRow
              icon="activity"
              iconClass="text-s-accent-text"
              label={`静态 TDEE${baseline ? (baseline.formula === "katch_mcardle" ? " (Katch-McArdle)" : " (Mifflin)") : ""}`}
              value={tdee}
              unit="kcal"
            />
            <StatRow icon="flame" iconClass="text-s-accent-text" label="运动消耗" value={activeBurn} unit="kcal" />
          </div>
        </div>

        {activeBurn > OVERBURN_WARN_KCAL && (
          <div className="s-insight s-insight-orange break-words">
            <SIcon name="flame" size={16} className="mt-0.5 shrink-0 text-s-orange" />
            <span>
              今日运动消耗已超 {OVERBURN_WARN_KCAL} kcal，注意热量补给与睡眠，防范剧烈代偿性食欲（反跳性碳水渴望）。
            </span>
          </div>
        )}

        <div className="border-t border-[var(--s-mat-hairline)] -mx-5 sm:-mx-6" />

        {/* 当日运动记录 */}
        <div className="min-w-0 flex-1">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-s-grey-700">
            当日运动 ({todayExercises.length})
          </div>
          {todayExercises.length === 0 ? (
            <div className="s-empty" style={{ padding: "20px 16px" }}>
              <div className="s-empty-icon">
                <SIcon name="flame" size={24} />
              </div>
              <div className="s-empty-title">还没有运动记录</div>
              <p className="s-empty-desc">餐后散步 15 分钟即可激活 GLUT4</p>
            </div>
          ) : (
            <div className="-mx-5 divide-y divide-[var(--s-mat-hairline)] sm:-mx-6">
              {todayExercises.map((l) => (
                <div
                  key={l.id}
                  className="flex min-h-[56px] items-center gap-2.5 px-5 py-1.5 sm:px-6"
                >
                  <div
                    aria-hidden
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-[var(--s-mat-hairline)] bg-s-accent-soft text-s-accent-text shadow-[var(--s-mat-highlight)]"
                  >
                    <SIcon name="flame" size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-s-grey-900">
                      <span className="truncate">{EXERCISE_CATEGORY_LABEL[l.category]}</span>
                      {l.isPostMeal && (
                        <span className="inline-flex shrink-0 items-center rounded-s-pill border border-[var(--s-mat-hairline)] bg-s-accent-soft px-1.5 py-0.5 text-[11px] font-medium leading-none text-s-accent-text">
                          餐后
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-s-grey-700">
                      {shortTime(l.timestamp)} · {l.durationMinutes} 分钟
                      {l.muscleFeel?.length ? ` · ${l.muscleFeel.join("/")}` : ""}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-s-grey-900">
                    {Math.round(l.caloriesBurned)}
                    <span className="ml-1 text-[11px] font-normal text-s-grey-700">kcal</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteExerciseLog(l.id)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-s-pill border border-[var(--s-mat-hairline)] bg-[var(--s-mat-panel)] text-s-grey-700 shadow-[var(--s-mat-highlight)] transition hover:bg-[var(--s-red-soft)] hover:text-s-danger-text active:scale-95"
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
  icon,
  iconClass,
  label,
  value,
  unit,
}: {
  icon: SIconName;
  iconClass: string;
  label: string;
  value: number | null;
  unit: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-1.5 first:pt-0 last:pb-0">
      <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[11px] leading-snug text-s-grey-700">
        <SIcon name={icon} size={16} className={cn("shrink-0", iconClass)} />
        <span className="min-w-0 break-words">{label}</span>
      </span>
      {/* 数值统一中性色（含 0 kcal），语义色只用于环心结论 */}
      <span className="shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums tracking-tight text-s-grey-900">
        {value == null ? "—" : value}
        <span className="ml-1 text-[11px] font-normal text-s-grey-700">{unit}</span>
      </span>
    </div>
  );
}
