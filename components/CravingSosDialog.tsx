"use client";

import { useEffect, useState } from "react";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/smartisan/chip";
import { useGlucoFitStore } from "@/lib/storage";

type SosStep = "triage" | "fake_hunger" | "real_hunger" | "countdown" | "countdown_done";

const COUNTDOWN_SECONDS = 10 * 60;

/**
 * v3.0 嘴馋急救 SOS：3 分钟多巴胺阻断交互。
 * 生理鉴别 → 替代处方 → 10 分钟冲动延迟（80% 的冲动会在 10 分钟内消退）。
 */
export function CravingSosDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const goal = useGlucoFitStore((s) => s.goal);
  const updateGoal = useGlucoFitStore((s) => s.updateGoal);
  const [step, setStep] = useState<SosStep>("triage");
  const [remaining, setRemaining] = useState(COUNTDOWN_SECONDS);
  const [adjusted, setAdjusted] = useState(false);

  useEffect(() => {
    if (open) {
      setStep("triage");
      setRemaining(COUNTDOWN_SECONDS);
      setAdjusted(false);
    }
  }, [open]);

  useEffect(() => {
    if (step !== "countdown") return;
    const timer = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(timer);
          setStep("countdown_done");
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [step]);

  // 放宽明日断食窗口（次日可手动切回）
  const relaxTomorrowWindow = () => {
    updateGoal({ fastingProtocol: "14:10" });
    setAdjusted(true);
  };

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const progress = 1 - remaining / COUNTDOWN_SECONDS;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-s-md bg-s-danger-bg text-s-danger-text"
            >
              <SIcon name="lightbulb" size={16} />
            </span>
            嘴馋急救
            <Chip
              color="red"
              tabIndex={-1}
              className="pointer-events-none h-[22px] min-w-0 px-2 text-[11px]"
            >
              SOS
            </Chip>
          </DialogTitle>
          <DialogDescription>
            不讲大道理 · 3 分钟多巴胺阻断交互，80% 的冲动会在 10 分钟内自行消退
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
        {step === "triage" && (
          <div className="space-y-4">
            <div className="rounded-s-md border-s-xs border-s-grey-200 bg-s-grey-100 p-4 text-sm text-s-grey-800">
              <div className="mb-2 flex items-center gap-1.5">
                <SIcon name="brain" size={16} className="shrink-0 text-s-blue-600" />
                <Chip
                  color="blue"
                  tabIndex={-1}
                  className="pointer-events-none h-[20px] min-w-0 px-2 text-[11px]"
                >
                  第 1 步 · 生理鉴别
                </Chip>
              </div>
              <p>
                现在端给你一盘<span className="font-medium text-s-grey-900">水煮鸡胸肉 + 西兰花</span>，
                你想吃吗？（不想吃 = 多巴胺假性饥饿；想吃 = 真低血糖）
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="dialog" className="w-full" onClick={() => setStep("fake_hunger")}>
                不想吃
              </Button>
              <Button variant="secondary" className="w-full" onClick={() => setStep("real_hunger")}>
                真的想吃
              </Button>
            </div>
          </div>
        )}

        {step === "fake_hunger" && (
          <div className="space-y-4">
            <div className="break-words rounded-s-md border-s-xs border-s-grey-200 bg-s-grey-100 p-4 text-sm text-s-grey-800">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <SIcon name="wind" size={16} className="shrink-0 text-s-blue-600" />
                <span className="font-semibold text-s-grey-900">鉴别结果：</span>
                <Chip
                  color="grey"
                  tabIndex={-1}
                  className="pointer-events-none h-[20px] min-w-0 px-2 text-[11px]"
                >
                  多巴胺假性饥饿
                </Chip>
              </div>
              <p>这不是身体需要能量，是大脑在索要即时奖赏。执行下方替代处方：</p>
            </div>

            <div className="overflow-hidden rounded-s-md border-s-xs border-s-grey-200 bg-s-white">
              <div className="divide-y divide-s-grey-200">
                <PrescriptionRow
                  icon={<SIcon name="coffee" size={16} className="text-s-blue-600" />}
                  title="先喝 300ml 气泡水 / 零卡电解质水"
                  desc="胃部机械扩张即可消除约一半假性食欲；想喝甜饮时选零卡电解质水或黑咖啡"
                />
                <PrescriptionRow
                  icon={<SIcon name="carrot" size={16} className="text-s-blue-600" />}
                  title="嚼 5 颗巴旦木（约 35 kcal）"
                  desc="咀嚼动作 + 脂肪香气可诱导饱腹信号，给大脑 10 分钟缓冲"
                />
              </div>
            </div>

            {/* 60 秒呼吸节律动画 */}
            <div className="flex flex-col items-center gap-2 rounded-s-md border-s-xs border-s-grey-200 bg-s-grey-100 p-4">
              <div className="relative flex h-20 w-20 items-center justify-center">
                <span className="absolute h-16 w-16 animate-ping rounded-full bg-s-blue-200 opacity-30" />
                <span className="absolute h-12 w-12 animate-breathe rounded-full bg-s-blue-400 opacity-40" />
                <SIcon name="wind" size={20} className="text-s-blue-600" />
              </div>
              <p className="text-center text-xs text-s-grey-700">
                60 秒呼吸节律：吸气 4 秒 → 屏息 2 秒 → 缓慢呼气 6 秒，跟随圆圈脉动
              </p>
            </div>

            <Button variant="dialog" className="w-full" onClick={() => setStep("countdown")}>
              <SIcon name="hourglass" size={16} />
              进入 10 分钟冲动延迟
            </Button>
          </div>
        )}

        {step === "real_hunger" && (
          <div className="space-y-4">
            <div className="break-words rounded-s-md border-s-xs border-s-grey-200 bg-s-grey-100 p-4 text-sm text-s-grey-800">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <SIcon name="fork-knife" size={16} className="shrink-0 text-s-warning-text" />
                <span className="font-semibold text-s-grey-900">鉴别结果：</span>
                <Chip
                  color="yellow"
                  tabIndex={-1}
                  className="pointer-events-none h-[20px] min-w-0 px-2 text-[11px]"
                >
                  真低血糖 / 真饥饿
                </Chip>
              </div>
              <p>
                真饥饿无需压抑——压抑会引发报复性暴食。选择低胰岛素负荷食物，
                正常计入今日进食窗口即可。
              </p>
            </div>
            <div className="overflow-hidden rounded-s-md border-s-xs border-s-grey-200 bg-s-white">
              <div className="divide-y divide-s-grey-200">
                <PrescriptionRow
                  icon={<SIcon name="fork-knife" size={16} className="text-s-warning-text" />}
                  title="首选：2 个水煮蛋 / 无糖希腊酸奶"
                  desc="蛋白质 20g 内、几乎不升胰岛素，直接关闭饥饿素"
                />
                <PrescriptionRow
                  icon={<SIcon name="carrot" size={16} className="text-s-warning-text" />}
                  title="次选：一小把原味坚果 + 黑咖啡"
                  desc="脂肪供能缓释，咖啡因可轻度抑制食欲与提升代谢"
                />
              </div>
            </div>
            <Button variant="dialog" className="w-full" onClick={() => onOpenChange(false)}>
              <SIcon name="check-circle" size={16} />
              已执行，关闭急救箱
            </Button>
          </div>
        )}

        {step === "countdown" && (
          <div className="flex flex-col items-center gap-4 py-2">
            <div className="relative flex h-32 w-32 items-center justify-center">
              <svg className="absolute -rotate-90" width={128} height={128}>
                <circle className="text-s-grey-200" cx="64" cy="64" r="56" fill="none" stroke="currentColor" strokeWidth={8} />
                <circle
                  className="text-s-blue-500"
                  cx="64"
                  cy="64"
                  r="56"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={8}
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 56}
                  strokeDashoffset={2 * Math.PI * 56 * (1 - progress)}
                  style={{ transition: "stroke-dashoffset 1s linear" }}
                />
              </svg>
              <span className="text-2xl font-bold tabular-nums tracking-tight text-s-blue-600">
                {mm}:{ss}
              </span>
            </div>
            <p className="text-center text-sm text-s-grey-700">
              冲动正在消退中…去喝水、刷牙或走动一下。
              <br />
              如果 10 分钟后你依然极度想吃，系统允许你
              <span className="font-medium text-s-grey-900">无罪恶感地吃一小份</span>。
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => onOpenChange(false)}
            >
              我已经不想吃了
            </Button>
          </div>
        )}

        {step === "countdown_done" && (
          <div className="space-y-4">
            <div className="break-words rounded-s-md border-s-xs border-s-grey-200 bg-s-grey-100 p-4 text-sm text-s-grey-800">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <SIcon name="check-circle" size={16} className="shrink-0 text-s-blue-600" />
                <Chip
                  color="blue"
                  tabIndex={-1}
                  className="pointer-events-none h-[20px] min-w-0 px-2 text-[11px]"
                >
                  10 分钟已到
                </Chip>
                <span className="font-semibold text-s-grey-900">冲动大概率已消退</span>
              </div>
              <p>
                若仍极度想吃：允许你无罪恶感地吃一小份（约 150 kcal），
                系统将帮你把明天的断食窗口放宽至 <span className="font-semibold text-s-grey-900">14:10</span>，
                以缓冲今日额外摄入。
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" className="w-full" onClick={() => onOpenChange(false)}>
                冲动已消退
              </Button>
              <Button
                variant="dialog"
                className="w-full"
                onClick={relaxTomorrowWindow}
                disabled={adjusted}
              >
                {adjusted ? "明日已放宽" : "放宽明日窗口"}
              </Button>
            </div>
            {adjusted && (
              <p className="text-center text-xs text-s-grey-700">
                已将断食协议临时调整为 {goal.fastingProtocol}，次日可在断食卡片手动切回。
              </p>
            )}
          </div>
        )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

function PrescriptionRow({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex min-h-[56px] min-w-0 items-start gap-3 px-3 py-3">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <div className="text-sm font-medium text-s-grey-900">{title}</div>
        <div className="mt-0.5 text-xs leading-relaxed text-s-grey-700">{desc}</div>
      </div>
    </div>
  );
}
