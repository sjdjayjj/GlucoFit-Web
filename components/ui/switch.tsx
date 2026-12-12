"use client";

import * as React from "react";
import * as SwitchPrimitives from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";

/**
 * Smartisan 开关（Switch 42:1333）：
 * 白色内凹凹槽里一颗白色拨钮，另一侧露出小圆点指示：
 * 关 = 拨钮在左、右侧灰点；开 = 拨钮在右、左侧蓝点。归位线性移动。
 */
const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      "group peer relative hit-target inline-flex h-8 w-[52px] shrink-0 cursor-pointer items-center rounded-s-pill border border-[var(--s-mat-hairline)] bg-[var(--s-ring-track)] transition-colors duration-200 data-[state=checked]:border-transparent data-[state=checked]:bg-s-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s-blue-200 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb
      className={cn(
        "pointer-events-none ml-[3px] block h-[26px] w-[26px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.25)] transition-transform duration-200 ease-out data-[state=checked]:translate-x-5"
      )}
    />
  </SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
