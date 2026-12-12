"use client";

import { SIcon, type SIconName } from "@/components/ui/smartisan/s-icon";
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GlassCard } from "@/components/GlassCard";
import { useGlucoFitStore, useSortedBodyRecords } from "@/lib/storage";
import {
  analyzeComposition,
  analyzeInsulinSensitivity,
} from "@/lib/scoring";
import { cn, fmtNum } from "@/lib/utils";
import type { BodyCompositionRecord } from "@/types";

const EPSILON = 0.05;

interface PrimaryMetric {
  key: "weightKg" | "bmi" | "bodyFatRate" | "fatMassKg";
  label: string;
  unit: string;
  icon: SIconName;
  iconClass: string;
  digits: number;
  lowerIsBetter: boolean;
}

const PRIMARY_METRICS: PrimaryMetric[] = [
  { key: "weightKg", label: "体重", unit: "kg", icon: "dumbbell", iconClass: "text-s-accent-text", digits: 1, lowerIsBetter: true },
  { key: "bmi", label: "BMI", unit: "", icon: "scales", iconClass: "text-s-accent-text", digits: 1, lowerIsBetter: true },
  { key: "bodyFatRate", label: "体脂率", unit: "%", icon: "activity", iconClass: "text-s-accent-text", digits: 1, lowerIsBetter: true },
  { key: "fatMassKg", label: "脂肪量", unit: "kg", icon: "trend-down", iconClass: "text-s-accent-text", digits: 1, lowerIsBetter: true },
];

interface SecondaryMetric {
  key: "waterWeightKg" | "proteinWeightKg" | "boneMassKg" | "bodyScore";
  label: string;
  unit: string;
  icon: SIconName;
  iconClass: string;
  digits: number;
}

const SECONDARY_METRICS: SecondaryMetric[] = [
  { key: "waterWeightKg", label: "体水分量", unit: "kg", icon: "drop", iconClass: "text-s-accent-text", digits: 1 },
  { key: "proteinWeightKg", label: "蛋白质量", unit: "kg", icon: "dumbbell", iconClass: "text-s-accent-text", digits: 1 },
  { key: "boneMassKg", label: "骨盐量", unit: "kg", icon: "bone", iconClass: "text-s-accent-text", digits: 1 },
  { key: "bodyScore", label: "身体得分", unit: "分", icon: "target", iconClass: "text-s-accent-text", digits: 0 },
];

function DeltaChip({
  current,
  previous,
  digits,
  unit,
  lowerIsBetter,
}: {
  current: number;
  previous?: number;
  digits: number;
  unit: string;
  lowerIsBetter?: boolean;
}) {
  if (previous == null) {
    return <span className="text-[11px] text-s-grey-700">首次记录</span>;
  }
  const delta = current - previous;
  if (Math.abs(delta) <= EPSILON) {
    return <span className="text-[11px] text-s-grey-700">较上次持平</span>;
  }
  const improved = lowerIsBetter ? delta < 0 : delta > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 whitespace-nowrap text-[11px] font-medium tabular-nums",
        // 语义着色：改善（脂肪/体重下降）= 绿，变差 = 橙提醒，不一律红
        improved ? "text-s-success-text" : "text-s-orange"
      )}
    >
      {delta < 0 ? <SIcon name="trend-down" size={12} /> : <SIcon name="trend-up" size={12} />}
      较上次 {delta > 0 ? "+" : ""}
      {fmtNum(delta, digits)}
      {unit ? ` ${unit}` : ""}
    </span>
  );
}

export function BodyMetricsCard() {
  const records = useSortedBodyRecords();
  const mealLogs = useGlucoFitStore((s) => s.mealLogs);

  const latest = records[records.length - 1] as BodyCompositionRecord | undefined;
  const previous = records[records.length - 2] as BodyCompositionRecord | undefined;

  const compositionInsights = analyzeComposition(previous, latest);
  const insulinInsight = analyzeInsulinSensitivity(mealLogs);

  return (
    <GlassCard>
      <CardHeader className="flex-row items-start justify-between space-y-0 pb-1">
        <div className="flex min-w-0 items-start gap-3">
          <div aria-hidden className="s-icon-tile mt-0.5">
            <SIcon name="scales" size={18} />
          </div>
          <div className="min-w-0 space-y-1">
            <CardTitle>体脂秤最新状态</CardTitle>
            <CardDescription className="line-clamp-2">
              {latest
                ? `BIA 体成分报告 · ${latest.date}${latest.notes ? ` · ${latest.notes}` : ""}`
                : "暂无称重记录，点击右下角「录体脂」开始追踪"}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-1">
        {latest ? (
          <>
            {/* 核心指标 */}
            <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
              {PRIMARY_METRICS.map((m) => {
                const value = latest[m.key];
                return (
                  <div key={m.key} className="s-tile min-h-[84px] min-w-0 p-2">
                    <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium leading-tight text-s-grey-700">
                      <SIcon name={m.icon} size={16} className={cn("shrink-0", m.iconClass)} />
                      <span className="truncate">{m.label}</span>
                    </div>
                    <div className="mt-0.5 text-xl font-semibold leading-tight tabular-nums tracking-tight text-s-grey-900">
                      {fmtNum(value, m.digits)}
                      {m.unit && (
                        <span className="ml-1 text-xs font-medium text-s-grey-700">{m.unit}</span>
                      )}
                    </div>
                    <div className="mt-0.5 leading-tight">
                      <DeltaChip
                        current={value}
                        previous={previous?.[m.key]}
                        digits={m.digits}
                        unit={m.unit}
                        lowerIsBetter={m.lowerIsBetter}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[var(--s-mat-hairline)] -mx-5 sm:-mx-6" />

            {/* 次级体成分指标 */}
            {/* 次级块与上方同一种瓷砖：同材质/圆角/图标行，仅数值字号小一档 */}
            <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
              {SECONDARY_METRICS.map((m) => {
                const value = latest[m.key];
                return (
                  <div key={m.key} className="s-tile min-h-[84px] min-w-0 p-2">
                    <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium leading-tight text-s-grey-700">
                      <SIcon name={m.icon} size={16} className={cn("shrink-0", m.iconClass)} />
                      <span className="truncate">{m.label}</span>
                    </div>
                    <div className="mt-0.5 truncate text-xl font-semibold leading-tight tabular-nums tracking-tight text-s-grey-900">
                      {value != null ? (
                        <>
                          {fmtNum(value, m.digits)}
                          <span className="ml-1 text-xs font-medium text-s-grey-700">{m.unit}</span>
                        </>
                      ) : (
                        "—"
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 代谢导向提示 (4.2) */}
            {(compositionInsights.length > 0 || insulinInsight) && (
              <div className="space-y-1">
                {[...compositionInsights, ...(insulinInsight ? [insulinInsight] : [])].map((insight) => (
                  <div
                    key={insight.id}
                    className={cn(
                      "s-insight break-words",
                      insight.tone === "good" && "s-insight-green",
                      insight.tone === "warn" && "s-insight-orange"
                      // info 用 .s-insight 默认 accent tint
                    )}
                    // 紧凑内边距：洞察块在初始视口内，默认 12/14 会把卡底推出视口
                    style={{ padding: "6px 10px", fontSize: 12.5, gap: 8 }}
                  >
                    <SIcon
                      name={
                        insight.tone === "good"
                          ? "check-circle"
                          : insight.tone === "warn"
                            ? "warning"
                            : "info"
                      }
                      size={16}
                      className={cn(
                        "mt-0.5 shrink-0",
                        insight.tone === "good" && "text-s-success-text",
                        insight.tone === "warn" && "text-s-orange",
                        insight.tone === "info" && "text-s-accent-text"
                      )}
                    />
                    <span className="min-w-0">
                      <span className="font-semibold">{insight.title}：</span>
                      {insight.description}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="s-empty">
            <div className="s-empty-icon">
              <SIcon name="scales" size={24} />
            </div>
            <div className="s-empty-title">暂无体成分记录</div>
            <p className="s-empty-desc">录入体脂秤数据，开始追踪脂肪量与蛋白质量变化</p>
          </div>
        )}
      </CardContent>
    </GlassCard>
  );
}
