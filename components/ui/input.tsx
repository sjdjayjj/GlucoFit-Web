import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Smartisan Text Field（172:455）：
 * 白底 + 0.8px #e2e2e2 描边 + 6px 圆角 + 内凹阴影；
 * 聚焦只把描边变 #93b2f7，无外发光。
 */
const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "s-field flex h-11 disabled:cursor-not-allowed disabled:opacity-40",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
