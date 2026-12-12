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
        data-variant={variant}
      className={cn(
        "s-seg",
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
            data-selected={selected}
            className={cn("s-seg-item flex-1 whitespace-nowrap")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
