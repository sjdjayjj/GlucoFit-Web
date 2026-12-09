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
          "s-inset-field flex h-10 w-full rounded-s-md border-s-md border-s-grey-400 bg-s-white px-3 py-2 text-sm text-s-grey-900 placeholder:text-s-text-placeholder focus-visible:border-s-blue-200 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40",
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
