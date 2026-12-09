"use client";

import { useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { useSortedBodyRecords } from "@/lib/storage";
import {
  chartTooltipLabelStyle,
  chartTooltipStyle,
  useChartTheme,
  useIsNarrow,
} from "@/lib/chart-theme";
import { analyzeHydration, VERDICT_STYLE } from "@/lib/bodyCompAnalyzer";
import type { BodyCompAnalysis } from "@/types/v3";
import { cn, daysAgoDateStr, shortDate } from "@/lib/utils";

type RangeDays = 7 | 30;

const RANGE_OPTIONS: Array<{ value: RangeDays; label: string }> = [
  { value: 7, label: "近 7 天" },
  { value: 30, label: "近 30 天" },
];

/** 结论条统一走 Chip 五色 token：燃脂/改善→blue，水分→grey，糖原→yellow，增脂→red */
const VERDICT_CHIP_CLASS: Record<BodyCompAnalysis["verdict"], string> = {
  fat_loss: "border-s-chip-blue-border bg-s-chip-blue-bg text-s-chip-blue-text",
  water_retention: "border-s-chip-grey-border bg-s-chip-grey-bg text-s-chip-grey-text",
  glycogen_refill: "border-s-chip-yellow-border bg-s-chip-yellow-bg text-s-chip-yellow-text",
  fat_gain: "border-s-chip-red-border bg-s-chip-red-bg text-s-chip-red-text",
};

export function CompositionCharts() {
  const records = useSortedBodyRecords();
  const chartTheme = useChartTheme();
  const narrow = useIsNarrow();
  const [range, setRange] = useState<RangeDays>(7);

  // v3.0 水合解耦：剥离水分噪音，解读最近一次体重波动
  const hydration = useMemo(() => analyzeHydration(records), [records]);

  const data = useMemo(() => {
    const cutoff = daysAgoDateStr(range - 1);
    return records
      .filter((r) => r.date >= cutoff)
      .map((r) => ({
        date: shortDate(r.date),
        weight: r.weightKg,
        bodyFatRate: r.bodyFatRate,
        fatMass: r.fatMassKg,
        protein: r.proteinWeightKg ?? null,
      }));
  }, [records, range]);

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 space-y-0">
        <div className="flex items-start gap-3">
          <div
            aria-hidden
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-s-blue-100 text-s-info-text"
          >
            <SIcon name="chart-line" size={16} />
          </div>
          <div className="space-y-1">
            <CardTitle>体成分多维趋势</CardTitle>
            <CardDescription>关注脂肪量下降与蛋白质量维持，判断减重是否掉肌</CardDescription>
          </div>
        </div>
        <div className="flex w-full gap-1 rounded-s-md bg-s-grey-100 p-1 sm:w-auto">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRange(opt.value)}
              className={cn(
                "min-h-10 flex-1 whitespace-nowrap rounded-s-sm px-2 py-1 text-xs font-medium sm:flex-none sm:px-2.5",
                range === opt.value
                  ? "bg-s-white text-s-grey-900 shadow-s-card-sm"
                  : "text-s-grey-700 active:bg-s-grey-200 active:text-s-grey-900"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {data.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-sm text-s-grey-700">
            该周期内暂无体成分记录
          </div>
        ) : (
          <>
            {/* v3.0 水合解耦诊断胶囊 */}
            {hydration && (
              <div
                className={cn(
                  "flex items-start gap-2.5 rounded-s-md border-s-xs p-3 text-xs leading-relaxed break-words",
                  VERDICT_CHIP_CLASS[hydration.verdict]
                )}
              >
                <SIcon name="drop" size={16} className="mt-0.5 shrink-0" />
                <div className="space-y-0.5">
                  <div className="font-semibold">
                    {VERDICT_STYLE[hydration.verdict].icon}{" "}
                    {VERDICT_STYLE[hydration.verdict].label}
                    <span className="ml-2 font-normal opacity-80">
                      账面 {hydration.rawWeightDelta > 0 ? "+" : ""}
                      {hydration.rawWeightDelta.toFixed(1)} kg
                      {hydration.waterWeightDelta != null && (
                        <>
                          {" · "}水分 {hydration.waterWeightDelta > 0 ? "+" : ""}
                          {hydration.waterWeightDelta.toFixed(1)} kg
                        </>
                      )}
                      {" · "}真实脂肪 {hydration.trueFatDelta > 0 ? "+" : ""}
                      {hydration.trueFatDelta.toFixed(1)} kg
                    </span>
                  </div>
                  <div className="leading-relaxed opacity-90">{hydration.explanation}</div>
                </div>
              </div>
            )}

            {/* 图表 1：体重 + 体脂率 双轴 */}
            <div>
              <div className="mb-2 text-[11px] font-semibold tracking-wider text-s-grey-700">
                体重 (kg) 与 体脂率 (%) 走势
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <ComposedChart
                  data={data}
                  margin={{ top: 8, right: narrow ? 0 : 8, bottom: 0, left: narrow ? 0 : -8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: narrow ? 10 : 11, fill: chartTheme.axis }}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={6}
                    interval="preserveStartEnd"
                    minTickGap={range === 30 ? (narrow ? 40 : 24) : 16}
                  />
                  <YAxis
                    yAxisId="weight"
                    domain={["dataMin - 0.5", "dataMax + 0.5"]}
                    width={narrow ? 38 : 60}
                    tick={{ fontSize: narrow ? 10 : 11, fill: chartTheme.axis }}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={4}
                  />
                  <YAxis
                    yAxisId="fatRate"
                    orientation="right"
                    domain={["dataMin - 0.5", "dataMax + 0.5"]}
                    width={narrow ? 28 : 60}
                    tick={{ fontSize: narrow ? 10 : 11, fill: chartTheme.axis }}
                    tickFormatter={(value: number) => (narrow ? String(Math.round(value)) : String(value))}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={4}
                  />
                  <Tooltip
                    contentStyle={chartTooltipStyle(chartTheme)}
                    labelStyle={chartTooltipLabelStyle(chartTheme)}
                    itemStyle={{ color: chartTheme.tooltipText }}
                    cursor={{ stroke: chartTheme.grid }}
                    formatter={(value: number | string, name: string) => [
                      typeof value === "number" ? value.toFixed(1) : value,
                      name === "weight" ? "体重 (kg)" : "体脂率 (%)",
                    ]}
                  />
                  <Legend
                    iconSize={narrow ? 8 : 10}
                    formatter={(value: string) => (value === "weight" ? "体重 (kg)" : "体脂率 (%)")}
                    wrapperStyle={{ fontSize: narrow ? 11 : 12, color: chartTheme.legend, paddingBottom: 2 }}
                  />
                  <Line
                    yAxisId="weight"
                    type="monotone"
                    dataKey="weight"
                    name="weight"
                    stroke={chartTheme.series.blue}
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: chartTheme.series.blue }}
                    activeDot={{ r: 4, fill: chartTheme.series.blue, stroke: chartTheme.surface }}
                  />
                  <Line
                    yAxisId="fatRate"
                    type="monotone"
                    dataKey="bodyFatRate"
                    name="bodyFatRate"
                    stroke={chartTheme.series.red}
                    strokeWidth={1.5}
                    dot={{ r: 2.5, fill: chartTheme.series.red }}
                    activeDot={{ r: 4, fill: chartTheme.series.red, stroke: chartTheme.surface }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* 图表 2：脂肪量 vs 蛋白质量 */}
            <div>
              <div className="mb-2 text-[11px] font-semibold tracking-wider text-s-grey-700">
                脂肪量 vs 蛋白质量 (kg) — 减重是否掉肌
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <ComposedChart
                  data={data}
                  margin={{ top: 8, right: narrow ? 0 : 8, bottom: 0, left: narrow ? 0 : -8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: narrow ? 10 : 11, fill: chartTheme.axis }}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={6}
                    interval="preserveStartEnd"
                    minTickGap={range === 30 ? (narrow ? 40 : 24) : 16}
                  />
                  <YAxis
                    domain={["dataMin - 0.5", "dataMax + 0.5"]}
                    width={narrow ? 38 : 60}
                    tick={{ fontSize: narrow ? 10 : 11, fill: chartTheme.axis }}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={4}
                  />
                  <Tooltip
                    contentStyle={chartTooltipStyle(chartTheme)}
                    labelStyle={chartTooltipLabelStyle(chartTheme)}
                    itemStyle={{ color: chartTheme.tooltipText }}
                    cursor={{ stroke: chartTheme.grid }}
                    formatter={(value: number | string, name: string) => [
                      typeof value === "number" ? value.toFixed(1) : value,
                      name === "fatMass" ? "脂肪量 (kg)" : "蛋白质量 (kg)",
                    ]}
                  />
                  <Legend
                    iconSize={narrow ? 8 : 10}
                    formatter={(value: string) => (value === "fatMass" ? "脂肪量 (kg)" : "蛋白质量 (kg)")}
                    wrapperStyle={{ fontSize: narrow ? 11 : 12, color: chartTheme.legend, paddingBottom: 2 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="fatMass"
                    name="fatMass"
                    stroke={chartTheme.series.red}
                    strokeWidth={2}
                    fill={chartTheme.series.red}
                    fillOpacity={0.15}
                    activeDot={{ r: 4, fill: chartTheme.series.red, stroke: chartTheme.surface }}
                  />
                  <Line
                    type="monotone"
                    dataKey="protein"
                    name="protein"
                    stroke={chartTheme.series.blue}
                    strokeWidth={1.5}
                    dot={{ r: 2.5, fill: chartTheme.series.blue }}
                    activeDot={{ r: 4, fill: chartTheme.series.blue, stroke: chartTheme.surface }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
