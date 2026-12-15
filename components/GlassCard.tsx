"use client";

import type { ReactNode } from "react";
import { GlassCard as LiquidGlassCard } from "@/components/liquid-glass/glass-card";
import { useIsDark } from "@/lib/use-is-dark";
import { cn } from "@/lib/utils";

/**
 * 内容卡片外壳（Liquid Glass 真折射层）：
 * 关键卡片（潮汐/断食/能量/体成分）用 liquidglass.onemorethink.dev 的
 * WebGL2 真折射 GlassCard——边缘折射背景、动态高光，静止时渲染循环停止，
 * 无 WebGL2 时退回下面的 CSS 磨砂兜底（bg + backdrop-blur，玻璃绘制后
 * 引擎会自动清掉宿主背景，不会双层叠色）。
 * tint 按主题分档：上游 tint 同时覆盖深浅色，0.80 把深色也压成近不透明；
 * 0.52 浅色线上复验仍近白磨砂、背景只能 faintly 透过。现浅色 0.34 /
 * 深色 0.30，blur 5 减少磨砂糊感，saturation 1.9 让透过来的氛围色更鲜活、
 * 边缘色晕更明显；tintColor 对齐全站色板（白 / #171f35），
 * 长文本靠氛围底色柔和 + 深字保可读（浅色底仍以白为主色调）。
 * 顶栏/Dock/弹窗保留原有引擎真玻璃，同一表面不混两套。
 */
export function GlassCard({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const isDark = useIsDark();
  return (
    <LiquidGlassCard
      tint={isDark ? 0.3 : 0.34}
      blur={5}
      optics={{
        tintColor: isDark ? "#171f35" : "#ffffff",
        saturation: 1.9,
        dark: { tintColor: "#171f35", tint: 0.3 },
      }}
      className={cn(
        "rounded-[24px] bg-white/40 text-s-grey-900 backdrop-blur-[14px] backdrop-saturate-[1.9] dark:bg-[#1a2238]/35",
        className
      )}
    >
      {children}
    </LiquidGlassCard>
  );
}
