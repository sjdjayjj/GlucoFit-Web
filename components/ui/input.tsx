"use client";

import * as React from "react";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { cn } from "@/lib/utils";

/**
 * Liquid Glass 输入框（liquidglass.onemorethink.dev GlassInput）：
 * 磨砂玻璃字段，按压处亮起；文本类字段带液滴清除钮（从字段末端捏出、
 * 清空后融回）。数字/密码字段关掉清除钮，避免误清录入数据。
 * 高度 44（lg 48 档下调），与原 s-field 一致，布局不跳。
 * className 同时给宿主（宽度）和内层 input（对齐/字重等）。
 */
const CLEARABLE_TYPES = new Set(["text", "email", "search", "url", "tel", undefined]);

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, size: _size, value, defaultValue, ...props }, ref) => {
    return (
      <GlassInput
        ref={ref as never}
        type={type}
        size="lg"
        clearable={CLEARABLE_TYPES.has(type)}
        clearLabel="清除"
        className={cn("h-11 w-full", className)}
        inputClassName={cn("tabular-nums", className)}
        value={value === undefined ? undefined : String(value)}
        defaultValue={defaultValue === undefined ? undefined : String(defaultValue)}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
