"use client";

import * as React from "react";
import * as SwitchPrimitives from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";

/**
 * 开关（Liquid Glass 同族镜面磨砂）：
 * 关 = 磨砂轨道（mat-control + backdrop-blur）+ 白色玻璃拨钮（渐变+顶部高光）；
 * 开 = accent 渐变轨道 + 内高光。拨钮归位线性移动。
 */
const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      "group peer relative hit-target inline-flex h-8 w-[52px] shrink-0 cursor-pointer items-center rounded-s-pill border border-[var(--s-mat-hairline)] bg-[var(--s-mat-control)] shadow-[var(--s-mat-highlight)] backdrop-blur-[16px] backdrop-saturate-[1.6] transition-colors duration-200 data-[state=checked]:border-transparent data-[state=checked]:bg-[linear-gradient(180deg,#3d6ef0,#3563e8)] data-[state=checked]:shadow-[0_4px_12px_rgba(53,99,232,0.35),inset_0_1px_0_rgba(255,255,255,0.35)] dark:data-[state=checked]:bg-[linear-gradient(180deg,#527bd6,#4a72c9)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s-blue-200 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb
      className={cn(
        "pointer-events-none ml-[3px] block h-[26px] w-[26px] rounded-full bg-[linear-gradient(180deg,#ffffff,#e8edf7)] shadow-[0_2px_6px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.9)] transition-transform duration-200 ease-out data-[state=checked]:translate-x-5"
      )}
    />
  </SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
