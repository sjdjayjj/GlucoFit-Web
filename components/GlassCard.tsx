"use client";

import type { ReactNode } from "react";
import { GlassCard as LiquidGlassCard } from "@/components/liquid-glass/glass-card";
import { cn } from "@/lib/utils";

/**
 * 内容卡片外壳（Liquid Glass 真折射层）：
 * 关键卡片（潮汐/断食/能量/体成分）用 liquidglass.onemorethink.dev 的
 * WebGL2 真折射 GlassCard——边缘折射背景、动态高光，静止时渲染循环停止，
 * 无 WebGL2 时退回下面的 CSS 磨砂兜底（bg + backdrop-blur，玻璃绘制后
 * 引擎会自动清掉宿主背景，不会双层叠色）。
 * tint/blur 与全站材质档对齐：浅色 0.80 白 / 深色引擎自带 0.62 深灰，
 * blur 10 比默认 3 更磨砂，保证长文本可读（上游建议长文本卡提高 tint）。
 * 顶栏/Dock/弹窗保留原有引擎真玻璃，同一表面不混两套。
 */
export function GlassCard({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <LiquidGlassCard
      tint={0.8}
      blur={10}
      className={cn(
        "rounded-[24px] bg-white/70 text-s-grey-900 backdrop-blur-[16px] backdrop-saturate-[1.6] dark:bg-[#1a2238]/60",
        className
      )}
    >
      {children}
    </LiquidGlassCard>
  );
}
