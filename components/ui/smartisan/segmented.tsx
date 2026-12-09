import * as React from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption {
  value: string;
  label: React.ReactNode;
}

export interface SegmentedProps {
  options: SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  /** grey = R2 分段 Tab（内凹灰）；blue = Kit 分段按钮（蓝渐变）。 */
  variant?: "grey" | "blue";
  className?: string;
}

/**
 * Smartisan 分段控件：
 * - grey（默认，R2 Tab）：白→#f4f4f4 外框，选中段内凹 #b2b2b2、白字；
 * - blue（Kit .s-segmented）：选中段 #4878f0→#6997f4、白字。
 * 不是 Material 下划线 Tab。
 */
export function Segmented({
  options,
  value,
  onChange,
  variant = "grey",
  className,
}: SegmentedProps) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex h-[30px] items-center rounded-s-md border-s-xs border-s-grey-400 bg-s-grey-100 p-[2px]",
        className
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex h-full flex-1 items-center justify-center whitespace-nowrap rounded-s-segment px-3 text-sm font-bold",
              selected
                ? variant === "blue"
                  ? "s-grad-segment border-s-xs border-s-segment-border text-white"
                  : "bg-s-segment-selected text-white shadow-s-inset-tab"
                : "text-s-grey-800 active:text-s-grey-900"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
