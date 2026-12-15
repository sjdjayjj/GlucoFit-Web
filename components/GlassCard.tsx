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
 * tint 按主题分档：上游 tint 同时覆盖深浅色，上一轮 0.80 把深色也压成
 * 近不透明、只剩边缘高光；现浅色 0.52 / 深色 0.40（比表面层 .60 更透，
 * 背景氛围光透得过来、折射看得见），blur 10→6 减少磨砂糊感，
 * tintColor 对齐全站色板（白 / #171f35），长文本靠氛围底色柔和保可读。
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
      tint={isDark ? 0.4 : 0.52}
      blur={6}
      optics={{
        tintColor: isDark ? "#171f35" : "#ffffff",
        saturation: 1.7,
        dark: { tintColor: "#171f35", tint: 0.4 },
      }}
      className={cn(
        "rounded-[24px] bg-white/55 text-s-grey-900 backdrop-blur-[14px] backdrop-saturate-[1.7] dark:bg-[#1a2238]/45",
        className
      )}
    >
      {children}
    </LiquidGlassCard>
  );
}
