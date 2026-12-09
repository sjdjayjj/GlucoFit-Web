"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Chip, type ChipColor } from "@/components/ui/smartisan/chip";
import { buildWeeklyStats } from "@/lib/scoring";
import { useAISettingsStore, useGlucoFitStore, useSortedBodyRecords } from "@/lib/storage";
import { useAuthStore } from "@/lib/auth-store";
import {
  generateWeeklyDiagnosis,
  isAIConfigured,
  normalizeDiagnosisResult,
  type DiagnosisResult,
  type PlateauStatus,
} from "@/lib/ai-client";
import { scopedKey } from "@/lib/persist-scope";
import type { CachedAIDiagnosis } from "@/types";
import { fmtDate, shortTime } from "@/lib/utils";

const PLATEAU_BADGE: Record<PlateauStatus, { label: string; color: ChipColor }> = {
  improving: {
    label: "代谢向好",
    color: "blue",
  },
  plateau: {
    label: "代谢平台期",
    color: "yellow",
  },
  regressing: {
    label: "代谢退步预警",
    color: "red",
  },
  insufficient_data: {
    label: "数据不足",
    color: "grey",
  },
};

const CACHE_BASE_KEY = "glucofit-ai-diagnosis-cache";
const ATTEMPT_BASE_KEY = "glucofit-ai-diagnosis-attempt";

/** 缓存 key 按账号作用域隔离 */
const cacheKey = () => scopedKey(CACHE_BASE_KEY);
const attemptKey = () => scopedKey(ATTEMPT_BASE_KEY);

/** 旧缓存缺字段/类型非法时归一化，避免渲染崩溃 */
function normalizeCacheEntry(raw: unknown): CachedAIDiagnosis | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  if (typeof data.content !== "string" || !data.content) return null;
  if (!normalizeDiagnosisResult(parseContent(data.content))) return null;
  const generatedAt =
    typeof data.generatedAt === "string" && data.generatedAt
      ? data.generatedAt
      : new Date().toISOString();
  const dateStr =
    typeof data.dateStr === "string" && data.dateStr
      ? data.dateStr
      : fmtDate(new Date(generatedAt));
  return { content: data.content, generatedAt, dateStr };
}

function readCache(): CachedAIDiagnosis | null {
  try {
    const raw = localStorage.getItem(cacheKey());
    return raw ? normalizeCacheEntry(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function writeCache(cache: CachedAIDiagnosis) {
  try {
    localStorage.setItem(cacheKey(), JSON.stringify(cache));
  } catch {
    /* 存储不可用时忽略 */
  }
}

function parseContent(content: string): DiagnosisResult | null {
  try {
    return normalizeDiagnosisResult(JSON.parse(content));
  } catch {
    return null;
  }
}

/**
 * AI 代谢诊断面板 (v2.2 缓存节流版)：
 * - 绝不自动随页面刷新调用 AI：优先展示上次缓存结果与生成时间
 * - 每日首次访问且今日尚未生成时，后台静默补生成一次
 * - 「重新评估」按钮支持手动强制刷新
 * - 登录后缓存双写云端（多端漫游）
 */
export function AIDiagnosisCard() {
  const records = useSortedBodyRecords();
  const mealLogs = useGlucoFitStore((s) => s.mealLogs);
  const goal = useGlucoFitStore((s) => s.goal);
  const aiSettings = useAISettingsStore((s) => s.aiSettings);
  const authUser = useAuthStore((s) => s.user);

  const stats = useMemo(() => buildWeeklyStats(records, mealLogs), [records, mealLogs]);
  const configured = isAIConfigured(aiSettings);

  const [cache, setCache] = useState<CachedAIDiagnosis | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justAutoRun, setJustAutoRun] = useState(false);
  /** 防止每日自动任务重复触发 */
  const autoRunStarted = useRef(false);

  const todayStr = fmtDate(new Date());
  const report = cache ? parseContent(cache.content) : null;

  const generate = useCallback(async () => {
    if (!stats || !configured) return;
    setGenerating(true);
    setError(null);
    try {
      const result = await generateWeeklyDiagnosis(aiSettings, stats, goal);
      const next: CachedAIDiagnosis = {
        content: JSON.stringify(result),
        generatedAt: new Date().toISOString(),
        dateStr: fmtDate(new Date()),
      };
      writeCache(next);
      setCache(next);
      return true;
    } catch (e) {
      setError((e as Error).message || "生成失败，请重试");
      return false;
    } finally {
      setGenerating(false);
    }
  }, [stats, configured, aiSettings, goal]);

  // 挂载：读本地缓存；登录态再拉云端缓存（时间新者胜）
  useEffect(() => {
    const local = readCache();
    setCache(local);
    if (!authUser) return;
    (async () => {
      try {
        const res = await fetch("/api/ai/diagnose", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json().catch(() => null)) as {
          record?: { content: string; generatedAt: string; dateStr: string } | null;
        } | null;
        const cloud = data?.record ? normalizeCacheEntry(data.record) : null;
        if (cloud && (!local || cloud.generatedAt > local.generatedAt)) {
          writeCache(cloud);
          setCache(cloud);
        }
      } catch {
        /* 云端缓存拉取失败不影响本地展示 */
      }
    })();
  }, [authUser]);

  // 每日首次访问自动补生成（静默后台，不重复尝试）
  useEffect(() => {
    if (autoRunStarted.current) return;
    if (!stats || !configured) return;
    const current = readCache();
    if (current?.dateStr === todayStr) return;
    let attempted = false;
    try {
      attempted = localStorage.getItem(attemptKey()) === todayStr;
    } catch {
      /* 忽略 */
    }
    if (attempted) return;
    autoRunStarted.current = true;
    (async () => {
      const ok = await generate();
      if (!ok) return; // 失败不写「已尝试」标记，下次进入可重试
      try {
        localStorage.setItem(attemptKey(), todayStr);
      } catch {
        /* 忽略 */
      }
      setJustAutoRun(true);
      // 登录态下双写云端
      const latest = readCache();
      if (authUser && latest) {
        void fetch("/api/ai/diagnose", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(latest),
        }).catch(() => null);
      }
    })();
  }, [stats, configured, todayStr, generate, authUser]);

  const handleManualRefresh = async () => {
    const ok = await generate();
    if (ok && authUser) {
      const latest = readCache();
      if (latest) {
        void fetch("/api/ai/diagnose", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(latest),
        }).catch(() => null);
      }
    }
  };

  const generatedLabel = cache
    ? `分析生成于：${cache.dateStr === todayStr ? "今天" : cache.dateStr} ${shortTime(cache.generatedAt)}`
    : null;

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 space-y-0">
        <div className="flex min-w-0 items-start gap-3">
          <div
            aria-hidden
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-s-md bg-s-blue-100 text-s-blue-600"
          >
            <SIcon name="bot" size={16} />
          </div>
          <div className="min-w-0 space-y-1">
            <CardTitle className="truncate">AI 代谢诊断</CardTitle>
            <CardDescription className="flex items-center gap-1.5">
              <SIcon name="clock" size={16} className="shrink-0" />
              <span className="truncate tabular-nums">
                {generating
                  ? "AI 正在分析近 7 天代谢数据…"
                  : generatedLabel ?? "暂无历史分析，可立即生成一次"}
              </span>
            </CardDescription>
          </div>
        </div>
        <Button
          className="shrink-0"
          variant="outline"
          onClick={handleManualRefresh}
          disabled={generating || !stats || !configured}
          title={!configured ? "请先在设置中配置 AI 模型" : "重新评估当前代谢状态"}
        >
          {generating ? (
            <SIcon name="loader" size={16} className="animate-spin" />
          ) : (
            <SIcon name="refresh" size={16} />
          )}
          重新评估
        </Button>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        {justAutoRun && !generating && (
          <p className="flex items-start gap-1.5 rounded-s-sm border-s-xs border-s-chip-blue-border bg-s-chip-blue-bg p-2 text-[11px] leading-relaxed break-words text-s-chip-blue-text">
            <SIcon name="badge-check" size={16} className="mt-px shrink-0" />
            今日代谢简报已就绪（每日仅自动生成一次）
          </p>
        )}

        {stats ? (
          <div className="grid grid-cols-2 gap-2">
            <MiniStat label="体重变化" value={fmtDelta(stats.weightDelta)} />
            <MiniStat label="脂肪量变化" value={fmtDelta(stats.fatDelta)} />
            <MiniStat
              label="肌肉/脂肪比"
              value={`${stats.muscleFatRatioStart.toFixed(2)} → ${stats.muscleFatRatioEnd.toFixed(2)}`}
            />
            <MiniStat label="7 天稳糖均分" value={`${stats.avgScore} 分 · 嗜睡 ${stats.foodComaCount} 次`} />
          </div>
        ) : (
          <div className="rounded-s-md border-s-xs border-dashed border-s-grey-400 p-6 text-center text-sm text-s-grey-700">
            近 7 天暂无记录，请先录入体脂秤数据与饮食打卡
          </div>
        )}

        {!configured && stats && (
          <p className="rounded-s-sm border-s-xs border-s-chip-yellow-border bg-s-chip-yellow-bg p-3 text-xs leading-relaxed break-words text-s-chip-yellow-text">
            请先在「设置 → AI 模型」中配置 API Key 后再生成诊断。
          </p>
        )}

        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-s-sm border-s-xs border-s-chip-red-border bg-s-chip-red-bg p-3 text-xs leading-relaxed break-words text-s-danger-text">
            <span className="flex min-w-0 items-start gap-1.5">
              <SIcon name="warning" size={16} className="mt-px shrink-0" />
              {error}
            </span>
            <Button size="sm" variant="outline" onClick={handleManualRefresh} disabled={generating}>
              重试
            </Button>
          </div>
        )}

        {/* 缓存的诊断报告 */}
        {report && !generating && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Chip
                color={PLATEAU_BADGE[report.plateauStatus].color}
                className="h-auto min-w-0 px-2.5 py-1 text-xs"
              >
                平台期诊断：{PLATEAU_BADGE[report.plateauStatus].label}
              </Chip>
            </div>

            <div className="-mx-5 divide-y divide-s-grey-200 border-t border-s-grey-200 sm:-mx-6">
              <div className="px-5 py-3 sm:px-6">
                <p className="text-sm leading-relaxed break-words text-s-grey-900">
                  {report.overall}
                </p>
              </div>

              {report.muscleStatus && (
                <div className="px-5 py-3 sm:px-6">
                  <div className="text-xs font-semibold text-s-warning-text">瘦体重 / 掉肌分析：</div>
                  <p className="mt-1 text-xs leading-relaxed break-words text-s-grey-700">
                    {report.muscleStatus}
                  </p>
                </div>
              )}
              {report.insulinStatus && (
                <div className="px-5 py-3 sm:px-6">
                  <div className="text-xs font-semibold text-s-blue-600">胰岛素敏感度：</div>
                  <p className="mt-1 text-xs leading-relaxed break-words text-s-grey-700">
                    {report.insulinStatus}
                  </p>
                </div>
              )}

              {report.actions.length > 0 && (
                <>
                  <div className="flex items-center gap-1.5 px-5 pb-2 pt-3 text-xs font-semibold text-s-grey-900 sm:px-6">
                    <SIcon name="waves" size={16} className="shrink-0 text-s-blue-600" />
                    本周行动建议
                  </div>
                  {report.actions.map((action, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 px-5 py-2.5 text-xs leading-relaxed break-words text-s-grey-800 sm:px-6"
                    >
                      <SIcon name="badge-check" size={16} className="mt-0.5 shrink-0 text-s-blue-600" />
                      <span className="min-w-0 break-words">{action}</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        )}

        {!report && !generating && !error && stats && configured && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-s-md border-s-xs border-dashed border-s-grey-400 py-8 text-center">
            <SIcon name="bot" size={28} className="text-s-icon" />
            <p className="text-sm text-s-grey-700">
              点击「重新评估」生成你的第一份周度代谢诊断
            </p>
          </div>
        )}

        <p className="mt-auto text-[10px] leading-relaxed break-words text-s-grey-700">
          诊断基于近 7 天体成分与稳糖行为数据；每日首次访问自动更新，其余时间仅读取缓存。
        </p>
      </CardContent>
    </Card>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-s-sm border-s-xs border-s-grey-200 bg-s-grey-100 p-2.5">
      <div className="truncate text-[11px] text-s-grey-700">{label}</div>
      <div className="mt-0.5 break-words text-sm font-semibold leading-snug tabular-nums text-s-grey-900">
        {value}
      </div>
    </div>
  );
}

function fmtDelta(v: number | null, digits = 1, unit = "kg") {
  return v == null ? "—" : `${v > 0 ? "+" : ""}${v.toFixed(digits)}${unit}`;
}
