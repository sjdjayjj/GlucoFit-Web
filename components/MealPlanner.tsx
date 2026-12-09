"use client";

import { useMemo, useState } from "react";
import { SIcon, type SIconName } from "@/components/ui/smartisan/s-icon";
import { MEAL_TYPE_LABEL, type MealRecommendation } from "@/types";
import { useAISettingsStore, useGlucoFitStore, useSortedBodyRecords } from "@/lib/storage";
import { generateMealPlan, isAIConfigured } from "@/lib/ai-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Chip } from "@/components/ui/smartisan/chip";
import {
  ACTIVITY_LEVELS,
  NET_CARB_BUDGET_G,
  TARGET_DEFICIT,
  calcCalorieBudget,
  sumDayNutrition,
} from "@/lib/nutrition";
import { fmtDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

function BudgetBar({
  label,
  icon,
  value,
  max,
  unit,
  overWarn,
}: {
  label: string;
  icon: SIconName;
  value: number;
  max: number;
  unit: string;
  overWarn?: boolean;
}) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
  const over = value > max;
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span className="flex min-w-0 flex-1 items-center gap-1.5 font-medium text-s-grey-900">
          <SIcon
            name={icon}
            size={16}
            className={cn(
              "shrink-0",
              over && overWarn ? "text-s-danger-text" : "text-s-blue-600"
            )}
          />
          <span className="min-w-[140px] break-words leading-snug">{label}</span>
        </span>
        <span
          className={cn(
            "ml-auto shrink-0 tabular-nums",
            over && overWarn
              ? "font-semibold text-s-danger-text"
              : "text-s-grey-700"
          )}
        >
          {Math.round(value)} / {Math.round(max)} {unit}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-s-pill bg-s-grey-200">
        <div
          className={cn(
            "h-full rounded-s-pill transition-all duration-700",
            over && overWarn ? "bg-s-red-500" : "bg-s-blue-500"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function MealPlanner({
  onAdopt,
  onOpenSettings,
}: {
  onAdopt: (rec: MealRecommendation) => void;
  onOpenSettings: () => void;
}) {
  const records = useSortedBodyRecords();
  const mealLogs = useGlucoFitStore((s) => s.mealLogs);
  const goal = useGlucoFitStore((s) => s.goal);
  const activityFactor = useGlucoFitStore((s) => s.activityFactor);
  const setActivityFactor = useGlucoFitStore((s) => s.setActivityFactor);
  const aiSettings = useAISettingsStore((s) => s.aiSettings);

  const [preferences, setPreferences] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<MealRecommendation[] | null>(null);

  const latest = records[records.length - 1];
  const budget = useMemo(
    () => calcCalorieBudget(latest, activityFactor),
    [latest, activityFactor]
  );

  const todaySummary = useMemo(() => {
    const today = fmtDate(new Date());
    const todayLogs = mealLogs.filter(
      (l) => fmtDate(new Date(l.timestamp)) === today
    );
    return sumDayNutrition(todayLogs);
  }, [mealLogs]);

  const configured = isAIConfigured(aiSettings);
  const remainingCalories = budget
    ? Math.max(250, Math.round(budget.targetIntake - todaySummary.calories))
    : 0;
  const remainingNetCarbs = Math.max(
    10,
    NET_CARB_BUDGET_G - todaySummary.netCarbsG
  );

  const handleGenerate = async () => {
    if (!latest || !budget) {
      setError("请先录入体脂秤数据以计算 TDEE 热量预算");
      return;
    }
    if (!configured) {
      setError("请先在「AI 模型设置」中配置 API Key");
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const recs = await generateMealPlan(aiSettings, {
        remainingCalories,
        targetIntake: budget.targetIntake,
        consumedCalories: Math.round(todaySummary.calories),
        remainingNetCarbs,
        weightKg: latest.weightKg,
        fatMassKg: latest.fatMassKg,
        goalWeightKg: goal.targetWeightKg,
        goalBodyFatRate: goal.targetBodyFatRate,
        preferences: preferences.trim() || undefined,
      });
      setRecommendations(recs);
    } catch (e) {
      setError((e as Error).message || "生成失败，请重试");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 space-y-0">
        <div className="flex items-start gap-3">
          <div
            aria-hidden
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-s-md bg-s-blue-100 text-s-blue-600"
          >
            <SIcon name="chef-hat" size={16} />
          </div>
          <div className="min-w-0 space-y-1">
            <CardTitle className="break-words">今日热量预算与 AI 控糖三餐推荐</CardTitle>
            <CardDescription className="break-words tabular-nums">
              {budget
                ? `Katch-McArdle：去脂体重 ${budget.ffmKg.toFixed(1)}kg · BMR ${Math.round(budget.bmr)} · TDEE ${Math.round(budget.tdee)} kcal，赤字 ${TARGET_DEFICIT} kcal`
                : "录入体脂秤数据后自动计算动态 TDEE（Katch-McArdle 公式）"}
            </CardDescription>
          </div>
        </div>
        <div className="flex w-full gap-1 rounded-s-md border-s-xs border-s-grey-200 bg-s-grey-100 p-1 sm:w-auto">
          {ACTIVITY_LEVELS.map((a) => (
            <button
              key={a.value}
              type="button"
              onClick={() => setActivityFactor(a.value)}
              className={cn(
                "min-h-10 flex-1 whitespace-nowrap rounded-s-sm px-2 py-1 text-xs font-medium sm:flex-none sm:px-2.5",
                activityFactor === a.value
                  ? "bg-s-white text-s-grey-900 shadow-s-card-sm"
                  : "text-s-grey-700 active:bg-s-grey-200"
              )}
            >
              {a.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* 热量与碳水双轨面板 */}
        {budget ? (
          <div className="grid gap-4">
            <BudgetBar
              label="今日热量预算（含赤字控制）"
              icon="flame"
              value={todaySummary.calories}
              max={budget.targetIntake}
              unit="kcal"
            />
            <div className="min-w-0">
              <BudgetBar
                label="净碳水警戒线（总碳水 - 纤维）"
                icon="plant"
                value={todaySummary.netCarbsG}
                max={NET_CARB_BUDGET_G}
                unit="g"
                overWarn
              />
              {todaySummary.refinedExposureCount > 0 && (
                <Chip
                  color="yellow"
                  className="mt-2 h-7 min-w-0 max-w-full px-2.5 text-[11px] font-medium"
                >
                  今日已有 {todaySummary.refinedExposureCount} 次精制碳水暴露
                </Chip>
              )}
            </div>
          </div>
        ) : (
          <p className="rounded-s-sm border-s-xs border-dashed border-s-grey-400 p-3 text-xs leading-relaxed break-words text-s-grey-700">
            暂无体成分数据：录入体脂秤数据后，将基于去脂体重（FFM）计算基础代谢与今日热量预算。
          </p>
        )}

        {/* AI 生成区 */}
        <div className="space-y-2">
          <Textarea
            placeholder="忌口 / 现有食材 / 偏好（选填）：如 家里有鸡胸肉、西兰花、藜麦；不吃海鲜"
            value={preferences}
            onChange={(e) => setPreferences(e.target.value)}
            className="min-h-[52px]"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={handleGenerate} disabled={generating}>
              {generating ? (
                <SIcon name="loader" size={16} className="animate-spin" />
              ) : recommendations ? (
                <SIcon name="refresh" size={16} />
              ) : (
                <SIcon name="sparkles" size={16} />
              )}
              {generating
                ? "AI 正在搭配三餐…"
                : recommendations
                  ? "重新生成今日食谱"
                  : "AI 生成今日控糖三餐"}
            </Button>
            {!configured && (
              <Button variant="ghost" onClick={onOpenSettings}>
                <SIcon name="sliders" size={16} />
                前往配置 AI
              </Button>
            )}
            {error && (
              <span className="flex min-w-0 items-start gap-1 text-xs leading-relaxed break-words text-s-danger-text">
                <SIcon name="warning" size={16} className="mt-px shrink-0" />
                {error}
              </span>
            )}
          </div>
        </div>

        {/* 推荐结果 */}
        {recommendations && (
          <div className="-mx-5 divide-y divide-s-grey-200 border-t border-s-grey-200 sm:-mx-6">
            {recommendations.map((rec, i) => (
              <div
                key={`${rec.mealType}-${i}`}
                className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-start sm:gap-4 sm:px-6"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <Chip color="blue" className="h-6 min-w-0 px-2 text-[11px] font-medium">
                      {MEAL_TYPE_LABEL[rec.mealType]}
                    </Chip>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-s-grey-900">
                      {Math.round(rec.estimatedCalories)} kcal
                    </span>
                  </div>
                  <h4 className="truncate text-sm font-semibold leading-snug text-s-grey-900">
                    {rec.title}
                  </h4>
                  <p className="text-[11px] tabular-nums text-s-grey-700">
                    碳水 {Math.round(rec.macros.carbs)}g · 蛋白 {Math.round(rec.macros.protein)}g · 脂肪 {Math.round(rec.macros.fat)}g
                  </p>
                  <p className="line-clamp-2 break-words text-xs leading-relaxed text-s-grey-700">
                    <span className="font-medium text-s-grey-900">食材：</span>
                    {Array.isArray(rec.ingredients) ? rec.ingredients.join("、") : rec.ingredients}
                  </p>
                  <p className="line-clamp-2 break-words text-[11px] leading-relaxed text-s-grey-700">
                    <span className="font-semibold text-s-blue-600">顺序：</span>
                    {rec.recommendedSequence}
                  </p>
                </div>
                <Button
                  size="sm"
                  className="w-full shrink-0 sm:w-auto"
                  onClick={() => onAdopt(rec)}
                >
                  <SIcon name="sparkles" size={16} />
                  采纳并打卡
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
