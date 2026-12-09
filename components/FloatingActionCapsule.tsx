"use client";

import { useEffect, useState } from "react";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { cn } from "@/lib/utils";

/**
 * Smartisan 底部动作条（B1 决策 5）：
 * 移动端贴底白条 + 安全区；桌面端右下浮动卡片（10px 圆角 + 0.8px 描边）。
 * 集成【嘴馋急救 SOS】【记饮食】【记运动】【录体脂】与【回到顶部】。
 */
export function FloatingActionCapsule({
  onOpenMeal,
  onOpenExercise,
  onOpenBody,
  onOpenSos,
}: {
  onOpenMeal: () => void;
  onOpenExercise: () => void;
  onOpenBody: () => void;
  onOpenSos: () => void;
}) {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-s-grey-200 bg-s-white pb-[env(safe-area-inset-bottom)] lg:inset-x-auto lg:bottom-6 lg:right-6 lg:rounded-s-dialog lg:border-s-md lg:border-s-grey-400 lg:pb-0 lg:shadow-s-bar">
        <div className="mx-auto flex max-w-[560px] items-center gap-1 px-2 py-1.5 lg:gap-1.5">
          <button
            type="button"
            onClick={onOpenSos}
            title="嘴馋急救 SOS"
            aria-label="嘴馋急救 SOS"
            className="flex h-11 w-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-s-md border-s-xs border-s-warning-border bg-s-warning-bg text-s-warning-text transition-opacity duration-s-press active:opacity-80"
          >
            <SIcon name="zap" size={16} />
            <span className="text-[10px] font-bold leading-none">SOS</span>
          </button>

          <ActionButton
            label="记饮食"
            onClick={onOpenMeal}
            icon={<SIcon name="utensils" size={18} />}
          />
          <ActionButton
            label="记运动"
            onClick={onOpenExercise}
            icon={<SIcon name="dumbbell" size={18} />}
          />

          <button
            type="button"
            onClick={onOpenBody}
            title="录入体脂秤数据"
            className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-s-lg border-s-md border-s-blue-500 s-grad-primary px-3 text-xs font-bold text-white shadow-s-btn transition-colors duration-s-press active:bg-none active:bg-s-blue-700 active:border-s-blue-600 lg:flex-none lg:px-4"
          >
            <SIcon name="scales" size={18} />
            <span className="whitespace-nowrap">录体脂</span>
          </button>
        </div>
      </div>

      {/* 回到顶部：滚动 400px 后出现在动作条上方 */}
      {showTop && (
        <button
          type="button"
          onClick={scrollToTop}
          title="回到顶部"
          aria-label="回到顶部"
          className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex h-9 w-9 items-center justify-center rounded-full border-s-md border-s-grey-400 bg-s-white text-s-icon shadow-s-card transition-colors duration-s-press active:text-s-grey-800 lg:bottom-[7.5rem]"
        >
          <SIcon name="arrow-up" size={16} />
        </button>
      )}
    </>
  );
}

function ActionButton({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "flex h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-s-md text-[10px] font-medium text-s-grey-700 transition-colors duration-s-press active:bg-s-grey-200 active:text-s-grey-900"
      )}
    >
      <span className="text-s-icon [&_svg]:text-current">{icon}</span>
      <span className="whitespace-nowrap leading-none">{label}</span>
    </button>
  );
}
