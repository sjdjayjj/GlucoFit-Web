"use client";

import {
  GlassTabs as LiquidGlassTabs,
  type GlassTabsProps,
} from "@/components/liquid-glass/glass-tabs";
import { cn } from "@/lib/utils";

/**
 * 分段控件（Liquid Glass 透镜滑动）：选中透镜统一 accent 蓝玻璃，
 * 与 .s-chip-btn[data-selected] 同色（浅 #3563e8 / 深 #4a72c9），
 * 不再用上游默认的白 / neutral-700（深色下呈棕灰，与亮蓝 chip 两套材质）。
 * 选中文字转白由 globals.css .lg-tabs-accent 覆盖（上游选中文字为深色）。
 */
export function GlassTabs<T extends string>({
  className,
  highlightClassName,
  ...props
}: GlassTabsProps<T>) {
  return (
    <LiquidGlassTabs
      {...props}
      highlightClassName={
        highlightClassName ??
        "bg-[linear-gradient(180deg,#3d6ef0,#3563e8)] shadow-[0_4px_12px_rgba(53,99,232,0.3),inset_0_1px_0_rgba(255,255,255,0.35)] dark:bg-[linear-gradient(180deg,#527bd6,#4a72c9)]"
      }
      className={cn("lg-tabs-accent", className)}
    />
  );
}
