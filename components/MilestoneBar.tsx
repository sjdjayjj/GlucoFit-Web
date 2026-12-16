"use client";

import { SIcon } from "@/components/ui/smartisan/s-icon";
import { CardContent } from "@/components/ui/card";
import { GlassCard } from "@/components/GlassCard";
import { useProfileStore } from "@/lib/profile";
import { useSortedBodyRecords } from "@/lib/storage";
import { calcMilestone } from "@/lib/profile";
import { cn } from "@/lib/utils";

/** 减重里程碑条：初始体重 → 当前 → 目标，全周期进度 (v2.1) */
export function MilestoneBar() {
  const profile = useProfileStore((s) => s.profile);
  const records = useSortedBodyRecords();
  if (!profile) return null;

  const latestWeight = records[records.length - 1]?.weightKg ?? profile.initialWeightKg;
  const m = calcMilestone(profile, latestWeight);
  const lost = m.lostKg >= 0;

  return (
    <GlassCard>
      <CardContent className="flex flex-col gap-2.5 px-5 py-4 sm:flex-row sm:items-center sm:gap-5 sm:px-6 sm:py-5">
        <div className="flex items-center gap-3">
          <div
            aria-hidden
            className="s-icon-tile"
          >
            <SIcon name="flag" size={18} />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-s-grey-900">
              {m.achieved ? "目标体重已达成" : "减重里程碑"}
            </div>
            <div className="text-[11px] tabular text-s-grey-700">
              初始 {m.initialWeightKg.toFixed(1)} kg → 目标 {m.targetWeightKg.toFixed(1)} kg
            </div>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-center gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-xs">
            <span
              className={cn(
                "flex items-center gap-1 font-semibold",
                lost ? "text-s-success-text" : "text-s-warning-text"
              )}
            >
              <SIcon name="trend-down" size={16} className={cn(!lost && "rotate-180")} />
              {lost ? "已减" : "较初始"} {Math.abs(m.lostKg).toFixed(1)} kg
            </span>
            <span className="text-sm font-semibold tabular tracking-tight text-s-grey-900">
              当前 {m.currentWeightKg.toFixed(1)} kg
            </span>
            <span className="text-s-grey-700">
              {m.achieved ? "已达标" : `距目标还差 ${m.remainingKg.toFixed(1)} kg`}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="s-progress relative flex-1">
              <div
                className="h-full rounded-s-pill"
                style={{ width: `${Math.max(2, m.progressPct)}%` }}
              />
            </div>
            <span className="shrink-0 whitespace-nowrap text-[11px] font-medium tabular text-s-grey-700">
              总进度 {m.progressPct.toFixed(0)}%
            </span>
          </div>
        </div>
      </CardContent>
    </GlassCard>
  );
}
