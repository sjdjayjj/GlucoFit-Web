"use client";

import { SIcon, type SIconName } from "@/components/ui/smartisan/s-icon";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  digits: number;
  lowerIsBetter: boolean;
}

const PRIMARY_METRICS: PrimaryMetric[] = [
  { key: "weightKg", label: "体重", unit: "kg", icon: "dumbbell", digits: 1, lowerIsBetter: true },
  { key: "bmi", label: "BMI", unit: "", icon: "scales", digits: 1, lowerIsBetter: true },
  { key: "bodyFatRate", label: "体脂率", unit: "%", icon: "activity", digits: 1, lowerIsBetter: true },
  { key: "fatMassKg", label: "脂肪量", unit: "kg", icon: "trend-down", digits: 1, lowerIsBetter: true },
];

interface SecondaryMetric {
  key: "waterWeightKg" | "proteinWeightKg" | "boneMassKg" | "bodyScore";
  label: string;
  unit: string;
  icon: SIconName;
  digits: number;
}

const SECONDARY_METRICS: SecondaryMetric[] = [
  { key: "waterWeightKg", label: "体水分量", unit: "kg", icon: "drop", digits: 1 },
  { key: "proteinWeightKg", label: "蛋白质量", unit: "kg", icon: "dumbbell", digits: 1 },
  { key: "boneMassKg", label: "骨盐量", unit: "kg", icon: "bone", digits: 1 },
  { key: "bodyScore", label: "身体得分", unit: "分", icon: "star-fill", digits: 0 },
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
        improved ? "text-s-blue-600" : "text-s-danger-text"
      )}
    >
      {delta < 0 ? <SIcon name="trend-down" size={12} /> : <SIcon name="trend-up" size={12} />}
      较上次 {delta > 0 ? "+" : ""}
      {fmtNum(delta, digits)}
      {unit}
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
          <div
            aria-hidden
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-s-md bg-s-blue-100 text-s-blue-600"
          >
            <SIcon name="scales" size={20} />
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
            <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
              {PRIMARY_METRICS.map((m) => {
                const value = latest[m.key];
                return (
                  <div
                    key={m.key}
                    className="s-panel-grey min-w-0 rounded-s-md border-s-md border-s-grey-400 p-2"
                  >
                    <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-s-grey-700">
                      <SIcon name={m.icon} size={16} className="shrink-0 text-s-icon" />
                      <span className="truncate">{m.label}</span>
                    </div>
                    <div className="mt-1 text-xl font-semibold tabular-nums tracking-tight text-s-grey-900">
                      {fmtNum(value, m.digits)}
                      <span className="ml-0.5 text-xs font-medium text-s-grey-700">
                        {m.unit}
                      </span>
                    </div>
                    <div className="mt-1">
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

            <div className="border-t border-s-grey-200 -mx-5 sm:-mx-6" />

            {/* 次级体成分指标 */}
            <div className="grid grid-cols-2 gap-2.5">
              {SECONDARY_METRICS.map((m) => {
                const value = latest[m.key];
                return (
                  <div
                    key={m.key}
                    className="s-panel-white flex min-w-0 items-center gap-2.5 rounded-s-md border-s-md border-s-grey-400 p-1.5"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-s-md bg-s-grey-200 text-s-blue-600">
                      <SIcon name={m.icon} size={16} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[11px] text-s-grey-700">{m.label}</div>
                      <div className="truncate text-sm font-semibold tabular-nums tracking-tight text-s-grey-900">
                        {value != null ? `${fmtNum(value, m.digits)} ${m.unit}` : "—"}
                      </div>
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
                      "rounded-s-md border-s-xs p-1 text-xs leading-relaxed break-words",
                      insight.tone === "good" &&
                        "border-s-chip-blue-border s-panel-blue text-s-blue-600 dark:text-s-info-text",
                      insight.tone === "warn" &&
                        "border-s-warning-border s-panel-yellow text-s-warning-text",
                      insight.tone === "info" &&
                        // 第四轮：good 语气文字再加深（text-s-info-text #3f6ad4 在 12px 下
                        // 仍显淡，改用 text-s-blue-600 #2f54d7，白底对比约 6.6:1）；盒子底色
                        // 由实色（白/#fafafa）改半透明 tint，不再是死白一块；同时收紧卡内
                        // 间距，让“优质减脂”行在初始视口不再紧贴底边
                        "border-s-grey-400 s-panel-grey text-s-grey-800"
                    )}
                  >
                    <span className="font-semibold">{insight.title}：</span>
                    {insight.description}
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-s-md border-s-xs border-dashed border-s-grey-400 py-10 text-center">
            <SIcon name="scales" size={28} className="text-s-icon" />
            <p className="text-sm text-s-grey-700">
              录入体脂秤数据，开始追踪脂肪量与蛋白质量变化
            </p>
          </div>
        )}
      </CardContent>
    </GlassCard>
  );
}
