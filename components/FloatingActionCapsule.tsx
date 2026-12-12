"use client";

import { useEffect, useState } from "react";
import {
  GlassOrb,
  GlassSurface,
} from "@pavlonekrasov/liquid-glass-web";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { useIsDark } from "@/lib/use-is-dark";

/**
 * Smartisan 底部动作条（B1 决策 5）的液态玻璃版：
 * 放在 <GlassStage.Chrome> 的视口浮层里（自身不再 fixed 定位，由浮层定位）。
 *
 * 底部 Dock 是一整块 GlassSurface（单胶囊条），四个操作是里面的普通按钮，
 * 不是四个 GlassButton：GlassContainer 的 smin 融合在 Chromium Tier 1 下即使
 * mergeRadius 32 + gap 4px，肉眼仍是四颗独立胶囊（马鞍处的边缘光圈把每颗
 * 的轮廓都描了出来）；单块玻璃面从结构上保证无接缝，同时把本 stage 的
 * 玻璃面从 6 面降到 3 面（顶栏 1 + Dock 1 + 回到顶部 Orb 1），加 4 张玻璃卡
 * 共 7 面，弹窗打开时 8 面，刚好在 skill 的单 stage 8 面预算内。
 * 回到顶部是独立的 GlassOrb（滚动 400px 后出现，接近页脚时隐藏，见下）。
 * 内容卡片、图表、弹窗保持实色，未做玻璃。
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
  const isDark = useIsDark();
  const glassTint = isDark ? "#171f35" : "#ffffff";

  useEffect(() => {
    const onScroll = () => {
      // 接近页脚时隐藏回到顶部：它与居中的页脚文字重叠（实测滚动到底部时
      // Orb 会压在“控糖理念”一行中间，遮住“散步 / 提踵”附近文字）。
      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 200;
      setShowTop(window.scrollY > 400 && !nearBottom);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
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
          frost={16}
          optics={{ tintColor: glassTint, bodyOpacity: 0.56, edgeRingAlpha: 0.35, specular: 0.9, foreground: isDark ? "light" : "dark", shadeAlpha: 0.06 }}
          onClick={scrollToTop}
          title="回到顶部"
          aria-label="回到顶部"
        >
          <span className="text-s-grey-900">
            <SIcon name="arrow-up" size={16} />
          </span>
        </GlassOrb>
      )}

      {/* 底部 Dock：单块玻璃胶囊条，四个操作是条内的普通按钮（按压时给淡底反馈）。
          录体脂最宽（flex-[1.4]）以突出主操作；各按钮内容与之前一致。 */}
      <GlassSurface
        variant="regular"
        applyScrim={false}
        radius={28}
        refraction={1.25}
        frost={16}
        optics={{ tintColor: glassTint, bodyOpacity: 0.56, edgeRingAlpha: 0.35, specular: 0.9, foreground: isDark ? "light" : "dark", shadeAlpha: 0.06 }}
        className="flex h-[60px] w-full max-w-[520px] items-stretch gap-1 overflow-hidden p-1.5"
        role="group"
        aria-label="快捷操作"
      >
        <button
          type="button"
          onClick={onOpenSos}
          title="嘴馋急救 SOS"
          aria-label="嘴馋急救 SOS"
          className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[22px] text-s-danger-text transition-[background-color,transform] duration-150 hover:bg-[var(--s-accent-soft)] active:scale-[0.96] active:bg-[var(--s-accent-soft-strong)]"
        >
          <SIcon name="zap" size={18} />
          <span className="text-[11px] font-semibold leading-none">SOS</span>
        </button>

        <button
          type="button"
          onClick={onOpenMeal}
          title="记饮食"
          aria-label="记饮食"
          className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[22px] text-s-grey-900 transition-[background-color,transform] duration-150 hover:bg-[var(--s-accent-soft)] active:scale-[0.96] active:bg-[var(--s-accent-soft-strong)]"
        >
          <SIcon name="utensils" size={18} />
          <span className="text-[11px] font-semibold leading-none">记饮食</span>
        </button>

        <button
          type="button"
          onClick={onOpenExercise}
          title="记运动"
          aria-label="记运动"
          className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[22px] text-s-grey-900 transition-[background-color,transform] duration-150 hover:bg-[var(--s-accent-soft)] active:scale-[0.96] active:bg-[var(--s-accent-soft-strong)]"
        >
          <SIcon name="dumbbell" size={18} />
          <span className="text-[11px] font-semibold leading-none">记运动</span>
        </button>

        <button
          type="button"
          onClick={onOpenBody}
          title="录入体脂秤数据"
          aria-label="录体脂"
          className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[22px] text-s-grey-900 transition-[background-color,transform] duration-150 hover:bg-[var(--s-accent-soft)] active:scale-[0.96] active:bg-[var(--s-accent-soft-strong)]"
        >
          <SIcon name="scales" size={18} />
<span className="whitespace-nowrap text-[11px] font-semibold leading-none">录体脂</span>
        </button>
      </GlassSurface>
    </div>
  );
}
