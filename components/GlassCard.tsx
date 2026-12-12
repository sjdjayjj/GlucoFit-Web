"use client";

import type { ReactNode } from "react";
import { GlassSurface } from "@pavlonekrasov/liquid-glass-web";
import { cn } from "@/lib/utils";

/**
 * 内容卡片的玻璃外壳（与实色卡片统一的视觉语言）：
 * - 与实色 Card 同为 24px 圆角（rounded-s-lg，第七轮圆角阶梯），圆角/间距/色调与实色卡片一致；
 * - 静止时也有可见玻璃质感：略降 bodyOpacity（去 milky 白）、加深 edge ring、
 *   折射 1.2；卡片内的图表、指标、列表等内容本身保持实色底座，不做玻璃。
 * - interactive={false}：内容卡片不是控件，滚动/点按时不触发触摸辉光与按压缩放。
 * - 玻璃预算：本页常驻玻璃面 = 顶栏 1 + 底部 Dock 1 + 回到顶部 Orb 1 + 玻璃卡 4
 *   = 7 面；弹窗打开时 +1 面 = 8 面，刚好在 skill 的单 stage 8 面预算内。
 */
export function GlassCard({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <GlassSurface
      variant="regular"
      adaptiveContrast
      interactive={false}
      radius={24}
      refraction={1.2}
      optics={{ bodyOpacity: 0.12, edgeRingAlpha: 0.25, specular: 0.85 }}
      // 与实色 Card 一致的默认墨色（Card 自带 text-s-grey-900，玻璃面不自带）
      className={cn("text-s-grey-900", className)}
    >
      {children}
    </GlassSurface>
  );
}
