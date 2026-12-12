"use client";

import { useEffect, useMemo, useState } from "react";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GlassCard } from "@/components/GlassCard";
import { useGlucoFitStore } from "@/lib/storage";
import { cn } from "@/lib/utils";
import {
  effectiveFastingProtocol,
  PROTOCOL_LABEL,
  PROTOCOL_WINDOW_HOURS,
} from "@/lib/metabolic-sim";

const PROTOCOL_OPTIONS = ["16:8", "14:10", "12:12"] as const;
const START_HOUR_OPTIONS = [8, 9, 10, 11, 12];

const RING_RADIUS = 47;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function fmtCountdown(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h} 小时 ${String(m).padStart(2, "0")} 分`;
}

function fmtClock(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function FastingTracker() {
  const goal = useGlucoFitStore((s) => s.goal);
  const weeklySchedule = useGlucoFitStore((s) => s.weeklySchedule);
  const startHour = useGlucoFitStore((s) => s.eatingWindowStartHour);
  const updateGoal = useGlucoFitStore((s) => s.updateGoal);
  const setStartHour = useGlucoFitStore((s) => s.setEatingWindowStartHour);

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // v3.0 双模引擎：工作日严格 / 周末弹性自动切换（关闭时回退手动协议）
  const { protocol, isWeekendMode } = useMemo(
    () => effectiveFastingProtocol(weeklySchedule, now, goal.fastingProtocol),
    [weeklySchedule, now, goal.fastingProtocol]
  );
  const windowHours = PROTOCOL_WINDOW_HOURS[protocol];

  const phase = useMemo(() => {
    const todayStart = new Date(now);
    todayStart.setHours(startHour, 0, 0, 0);
    const todayEnd = new Date(todayStart.getTime() + windowHours * 3600_000);

    if (now >= todayStart && now < todayEnd) {
      // 进食窗口中
      return {
        eating: true,
        progress: (now.getTime() - todayStart.getTime()) / (windowHours * 3600_000),
        remaining: todayEnd.getTime() - now.getTime(),
        windowLabel: `${fmtClock(startHour)} — ${fmtClock((startHour + windowHours) % 24)}`,
      };
    }
    // 断食期（低胰岛素消脂维护期）
    const fastStart = now < todayStart ? new Date(todayEnd.getTime() - 24 * 3600_000) : todayEnd;
    const fastEnd = now < todayStart ? todayStart : new Date(todayStart.getTime() + 24 * 3600_000);
    return {
      eating: false,
      progress: (now.getTime() - fastStart.getTime()) / (fastEnd.getTime() - fastStart.getTime()),
      remaining: fastEnd.getTime() - now.getTime(),
      windowLabel: `${fmtClock(startHour)} — ${fmtClock((startHour + windowHours) % 24)}`,
    };
  }, [now, startHour, windowHours]);

  const progress = Math.min(1, Math.max(0, phase.progress));

  return (
    <GlassCard className="flex flex-col">
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div className="flex min-w-0 items-start gap-3">
          <div aria-hidden className="s-icon-tile mt-0.5">
            <SIcon name="timer" size={18} />
          </div>
          <div className="min-w-0 space-y-1.5">
            <CardTitle>断食进度</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-1.5">
              {PROTOCOL_LABEL[protocol]} 间歇断食
              {weeklySchedule?.enabled && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-s-pill border border-[var(--s-mat-hairline)] px-2 py-0.5 text-[11px] font-medium leading-none",
                    isWeekendMode
                      ? "bg-[var(--s-orange-soft)] text-s-warning-text"
                      : "bg-s-accent-soft text-s-accent-text"
                  )}
                >
                  <SIcon name="calendar" size={14} />
                  {isWeekendMode ? "周末防御模式" : "工作日自动驾驶"}
                </span>
              )}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col items-center justify-center gap-1">
        {/* 进度环 */}
        <div className="relative">
          <svg width={116} height={116} viewBox="0 0 116 116" className="-rotate-90">
            {/* 环语言与能量卡一致：浅色轨道 + accent 弧 + 圆角端点，线宽 9 */}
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
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
              style={{ stroke: "var(--s-accent)", transition: "stroke-dashoffset 0.6s ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {phase.eating ? (
              <SIcon name="utensils" size={18} className="text-s-accent-text" />
            ) : (
              <SIcon name="waves" size={18} className="text-s-accent-text" />
            )}
            {/* 环中心文字：两行排布 + 限宽，避免 10 个字一排贴到圆环弧线（第三轮） */}
            <div
              className={cn(
                "mt-0.5 max-w-[88px] px-1 text-center text-[11px] font-semibold leading-tight tracking-wide",
                phase.eating ? "text-s-grey-700" : "text-s-accent-text"
              )}
            >
              {phase.eating ? (
                "进食窗口"
              ) : (
                <>
                  <span className="block">低胰岛素</span>
                  <span className="block">消脂维护期</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 倒计时移出环心（第四轮）：环内 4 行叠起来太高，倒计时底部会压到环形
            弧线（实测超出内沿 6.8px）；改放环下方一行，标签 + 时间，彻底避开弧线 */}
        <div className="text-center text-xs">
          <span className="text-s-grey-700">
            {phase.eating ? "距窗口关闭 " : "距开窗进食 "}
          </span>
          <span className="font-semibold tabular-nums tracking-tight text-s-grey-900">
            {fmtCountdown(phase.remaining)}
          </span>
        </div>

        <p className="text-center text-xs text-s-grey-700">
          今日进食窗口{" "}
          <span className="font-semibold tabular-nums text-s-grey-900">{phase.windowLabel}</span>
          ，断食 {24 - windowHours} 小时有助胰岛素基线回落
        </p>

        <div className="self-stretch border-t border-[var(--s-mat-hairline)] -mx-5 sm:-mx-6" />

        {/* 模式与窗口时间设置 */}
        <div className="w-full min-w-0 space-y-1.5">
          {weeklySchedule?.enabled ? (
            <div className="s-tile p-2.5 text-center text-xs leading-relaxed text-s-grey-700 break-words">
              双模引擎已开启：工作日{" "}
              <span className="font-semibold text-s-grey-900">{weeklySchedule.weekdayProtocol}</span>
              {" · "}周末{" "}
              <span className="font-semibold text-s-grey-900">
                {weeklySchedule.weekendProtocol === "flexible" ? "弹性" : weeklySchedule.weekendProtocol}
              </span>
              ，当前自动切换为{" "}
              <span className="font-semibold text-s-accent-text">{PROTOCOL_LABEL[protocol]}</span>
            </div>
          ) : (
            <div className="s-seg w-full" role="group" aria-label="断食方案">
              {PROTOCOL_OPTIONS.map((p) => {
                const selected = goal.fastingProtocol === p;
                return (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={selected}
                    data-selected={selected ? "true" : undefined}
                    onClick={() => updateGoal({ fastingProtocol: p })}
                    className="s-seg-item min-w-0 flex-1 tabular-nums"
                    style={{ paddingInline: 4 }}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          )}
          <div className="s-seg w-full" role="group" aria-label="进食窗口开始时间">
            {START_HOUR_OPTIONS.map((h) => {
              const selected = startHour === h;
              return (
                <button
                  key={h}
                  type="button"
                  aria-pressed={selected}
                  data-selected={selected ? "true" : undefined}
                  onClick={() => setStartHour(h)}
                  className="s-seg-item min-w-0 flex-1 tabular-nums"
                  style={{ paddingInline: 4 }}
                >
                  {fmtClock(h)}
                </button>
              );
            })}
          </div>
        </div>
      </CardContent>
    </GlassCard>
  );
}
