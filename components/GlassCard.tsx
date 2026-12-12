import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * 内容卡片外壳（第八轮材质一致性）：
 * 与全站内容卡同一表面层配方（--s-mat-surface，alpha .64 + blur16 + 高光边），
 * 不再用真玻璃 GlassSurface——真玻璃只留控制层（顶栏/Dock/弹窗/回顶球），
 * 其 bodyOpacity/frost 已调到与本表面层同等奶感，全站看起来是同一种玻璃。
 * 玻璃面常驻 3（顶栏/Dock/Orb）+ 弹窗 1，远在 skill ≤8 预算内。
 */
export function GlassCard({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("s-mat-card rounded-[24px] text-s-grey-900", className)}>
      {children}
    </div>
  );
}
