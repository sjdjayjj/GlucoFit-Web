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
import { EmptyState } from "@/components/ui/smartisan/empty-state";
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

/** 结论条统一走 .s-insight 语义色：燃脂→绿，水分→accent，糖原→橙，增脂→红 */
const VERDICT_INSIGHT_CLASS: Record<BodyCompAnalysis["verdict"], string> = {
  fat_loss: "s-insight-green",
  water_retention: "",
  glycogen_refill: "s-insight-orange",
  fat_gain: "s-insight-red",
};
const VERDICT_ICON_CLASS: Record<BodyCompAnalysis["verdict"], string> = {
  fat_loss: "text-s-green",
  water_retention: "text-s-accent-text",
  glycogen_refill: "text-s-orange",
  fat_gain: "text-[var(--s-red)]",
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
          <div aria-hidden className="s-icon-tile mt-0.5">
            <SIcon name="chart-line" size={18} />
          </div>
          <div className="space-y-1">
            <CardTitle>体成分多维趋势</CardTitle>
            <CardDescription>关注脂肪量下降与蛋白质量维持，判断减重是否掉肌</CardDescription>
          </div>
        </div>
        <div className="s-seg w-full sm:w-auto" role="tablist" aria-label="趋势时间范围">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={range === opt.value}
              data-selected={range === opt.value}
              onClick={() => setRange(opt.value)}
              className="s-seg-item !min-h-11 flex-1 whitespace-nowrap sm:flex-none"
            >
              {opt.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {data.length === 0 ? (
          <EmptyState
            icon={<SIcon name="chart-line" size={24} />}
            title="该周期内暂无体成分记录"
            description="录入体脂秤数据后，这里会展示体重、体脂率与脂肪量趋势。"
          />
        ) : (
          <>
            {/* v3.0 水合解耦诊断胶囊 */}
            {hydration && (
              <div
                className={cn(
                  "s-insight break-words",
                  VERDICT_INSIGHT_CLASS[hydration.verdict]
                )}
              >
                <SIcon
                  name="drop"
                  size={18}
                  className={cn("mt-0.5 shrink-0", VERDICT_ICON_CLASS[hydration.verdict])}
                />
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
            <div className="s-tile p-3 sm:p-4">
              <div className="mb-2 text-[13px] font-semibold text-s-grey-900">
                体重 (kg) 与 体脂率 (%) 走势
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <ComposedChart
                  data={data}
                  margin={{ top: 8, right: narrow ? 0 : 8, bottom: 0, left: narrow ? 0 : -8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--s-mat-hairline)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: chartTheme.axis }}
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
                    tick={{ fontSize: 11, fill: chartTheme.axis }}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={4}
                  />
                  <YAxis
                    yAxisId="fatRate"
                    orientation="right"
                    domain={["dataMin - 0.5", "dataMax + 0.5"]}
                    width={narrow ? 28 : 60}
                    tick={{ fontSize: 11, fill: chartTheme.axis }}
                    tickFormatter={(value: number) => (narrow ? value.toFixed(1) : String(value))}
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
                    wrapperStyle={{ fontSize: 12, color: chartTheme.legend, paddingBottom: 2 }}
                  />
                  <Line
                    yAxisId="weight"
                    type="monotone"
                    dataKey="weight"
                    name="weight"
                    stroke="var(--s-accent)"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: "var(--s-accent)" }}
                    activeDot={{ r: 4, fill: "var(--s-accent)", stroke: chartTheme.surface }}
                  />
                  <Line
                    yAxisId="fatRate"
                    type="monotone"
                    dataKey="bodyFatRate"
                    name="bodyFatRate"
                    stroke="var(--s-violet)"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: "var(--s-violet)" }}
                    activeDot={{ r: 4, fill: "var(--s-violet)", stroke: chartTheme.surface }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* 图表 2：脂肪量 vs 蛋白质量 */}
            <div className="s-tile p-3 sm:p-4">
              <div className="mb-2 text-[13px] font-semibold text-s-grey-900">
                脂肪量 vs 蛋白质量 (kg) — 减重是否掉肌
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <ComposedChart
                  data={data}
                  margin={{ top: 8, right: narrow ? 0 : 8, bottom: 0, left: narrow ? 0 : -8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--s-mat-hairline)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: chartTheme.axis }}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={6}
                    interval="preserveStartEnd"
                    minTickGap={range === 30 ? (narrow ? 40 : 24) : 16}
                  />
                  <YAxis
                    domain={["dataMin - 0.5", "dataMax + 0.5"]}
                    width={narrow ? 38 : 60}
                    tick={{ fontSize: 11, fill: chartTheme.axis }}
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
                    wrapperStyle={{ fontSize: 12, color: chartTheme.legend, paddingBottom: 2 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="fatMass"
                    name="fatMass"
                    stroke="var(--s-violet)"
                    strokeWidth={2}
                    fill="var(--s-violet)"
                    fillOpacity={0.15}
                    activeDot={{ r: 4, fill: "var(--s-violet)", stroke: chartTheme.surface }}
                  />
                  <Line
                    type="monotone"
                    dataKey="protein"
                    name="protein"
                    stroke="var(--s-teal)"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: "var(--s-teal)" }}
                    activeDot={{ r: 4, fill: "var(--s-teal)", stroke: chartTheme.surface }}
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
