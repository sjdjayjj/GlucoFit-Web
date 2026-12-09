import * as React from "react";
import { cn } from "@/lib/utils";

export interface SliderProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "onChange" | "defaultValue"
  > {
  value: number;
  min?: number;
  max?: number;
  onValueChange?: (value: number) => void;
}

/**
 * Smartisan Slide Bar（29:112/253:165）：
 * 4px 内凹轨道 + 蓝渐变已填充 + 20px 白旋钮。
 * 用 CSS 变量 --p 控制填充比例（见 globals.css .s-slider）。
 */
export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  ({ value, min = 0, max = 100, onValueChange, className, style, ...props }, ref) => {
    const percent = max === min ? 0 : ((value - min) / (max - min)) * 100;

    return (
      <input
        ref={ref}
        type="range"
        value={value}
        min={min}
        max={max}
        onChange={(event) => onValueChange?.(Number(event.target.value))}
        className={cn("s-slider", className)}
        style={{ "--p": `${percent}%`, ...style } as React.CSSProperties}
        {...props}
      />
    );
  }
);
Slider.displayName = "Slider";
