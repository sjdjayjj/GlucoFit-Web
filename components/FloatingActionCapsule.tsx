"use client";

import { useEffect, useState } from "react";
import {
  GlassButton,
  GlassContainer,
  GlassOrb,
} from "@pavlonekrasov/liquid-glass-web";
import { SIcon } from "@/components/ui/smartisan/s-icon";

/**
 * Smartisan 底部动作条（B1 决策 5）的液态玻璃版：
 * 放在 <GlassStage.Chrome> 的视口浮层里（自身不再 fixed 定位，由浮层定位），
 * 四个按钮融合成一条玻璃胶囊
 * （一个 GlassContainer，玻璃预算 4 个 surface），回到顶部是独立的 GlassOrb
 * （滚动 400px 后出现）。内容卡片、图表、弹窗保持实色，不做玻璃。
 * 墨色：按钮内容显式用 text-s-grey-900（浅 #333 / 深 #e8e8e8），
 * 因为库的 adaptiveContrast 在本页浅色背景上仍判为 light（白字），白字在浅灰玻璃体上
 * 只有 1.4:1 对比度；显式 token 色在双主题下都大于 4.5:1。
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
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-50 flex flex-col items-center gap-3 px-3 pb-[max(14px,env(safe-area-inset-bottom))]">
      {/* 回到顶部：滚动 400px 后出现在动作条上方（独立玻璃面，不参与胶囊融合） */}
      {showTop && (
        <GlassOrb
          type="button"
          size="sm"
          onClick={scrollToTop}
          title="回到顶部"
          aria-label="回到顶部"
        >
          <span className="text-s-grey-900">
            <SIcon name="arrow-up" size={16} />
          </span>
        </GlassOrb>
      )}

      <GlassContainer
        id="quick-actions"
        mergeRadius={22}
        className="flex w-full max-w-[560px] gap-2"
      >
        <GlassButton
          type="button"
          onClick={onOpenSos}
          title="嘴馋急救 SOS"
          aria-label="嘴馋急救 SOS"
          optics={{ tintColor: "var(--s-warning-bg)" }}
          className="h-14 min-w-0 flex-1"
        >
          <span className="flex flex-col items-center justify-center gap-0.5 text-s-grey-900">
            <SIcon name="zap" size={18} />
            <span className="text-[10px] font-bold leading-none">SOS</span>
          </span>
        </GlassButton>

        <GlassButton
          type="button"
          onClick={onOpenMeal}
          title="记饮食"
          aria-label="记饮食"
          className="h-14 min-w-0 flex-1"
        >
          <span className="flex flex-col items-center justify-center gap-0.5 text-s-grey-900">
            <SIcon name="utensils" size={18} />
            <span className="text-[10px] font-medium leading-none">记饮食</span>
          </span>
        </GlassButton>

        <GlassButton
          type="button"
          onClick={onOpenExercise}
          title="记运动"
          aria-label="记运动"
          className="h-14 min-w-0 flex-1"
        >
          <span className="flex flex-col items-center justify-center gap-0.5 text-s-grey-900">
            <SIcon name="dumbbell" size={18} />
            <span className="text-[10px] font-medium leading-none">记运动</span>
          </span>
        </GlassButton>

        <GlassButton
          type="button"
          onClick={onOpenBody}
          title="录入体脂秤数据"
          aria-label="录体脂"
          variant="tinted"
          optics={{ tintColor: "var(--s-blue-500)" }}
          className="h-14 min-w-0 flex-[1.4]"
        >
          <span className="flex items-center justify-center gap-1.5 text-s-grey-900">
            <SIcon name="scales" size={18} />
            <span className="whitespace-nowrap text-xs font-bold leading-none">
              录体脂
            </span>
          </span>
        </GlassButton>
      </GlassContainer>
    </div>
  );
}
