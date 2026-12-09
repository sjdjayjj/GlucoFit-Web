import * as React from "react";
import { cn } from "@/lib/utils";

export interface ToastProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: "default" | "danger";
}

/**
 * Smartisan Toast（40:1076）：
 * 218×41，内边距 12/16，圆角 6，暖黄渐变 + 0.4px #d2b89c，14px 700 #ad8a67。
 */
export const Toast = React.forwardRef<HTMLDivElement, ToastProps>(
  ({ className, tone = "default", ...props }, ref) => (
    <div
      ref={ref}
      role="status"
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-s-md border-s-xs px-4 py-3 text-sm font-bold",
        tone === "default"
          ? "border-s-toast-border bg-s-toast-bg text-s-toast-text"
          : "border-s-danger-border bg-s-danger-bg text-s-danger-text",
        className
      )}
      {...props}
    />
  )
);
Toast.displayName = "Toast";

/** 固定底部导航上方 78px、水平居中。 */
export function ToastHost({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-[calc(4.875rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4",
        className
      )}
      {...props}
    />
  );
}
