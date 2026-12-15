"use client";

import * as React from "react";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { useIsDark } from "@/lib/use-is-dark";
import { cn } from "@/lib/utils";

/**
 * Liquid Glass 输入框（liquidglass.onemorethink.dev GlassInput）：
 * 磨砂玻璃字段，按压处亮起；文本类字段带液滴清除钮（从字段末端捏出、
 * 清空后融回——清除钮在框外右侧是上游液滴设计，非错位）。
 * 数字/密码字段关掉清除钮，避免误清录入数据。
 * 高度 44（lg 48 档下调），与原 s-field 一致，布局不跳。
 * tint 按主题分档：引擎按宿主背后的快照取色，弹窗里背后是压暗遮罩，
 * 浅色 tint 0.52 时字段被采样成中灰不透明底、占位字（上游
 * placeholder:text-current/50 跟随引擎 tone）几乎看不清；现浅色 tint
 * 抬到 0.82 以白为主色调（与「吃前规划」Textarea 磨砂白统一），
 * 深色 0.38 + 全站色板 tintColor。文字/占位色在 inputClassName 里
 * 用 important 锁定，不随引擎 tone 漂移。
 * className 同时给宿主（宽度）和内层 input（对齐/字重等）。
 */
const CLEARABLE_TYPES = new Set(["text", "email", "search", "url", "tel", undefined]);

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, size: _size, value, defaultValue, ...props }, ref) => {
    const isDark = useIsDark();
    return (
      <GlassInput
        ref={ref as never}
        type={type}
        size="lg"
        clearable={CLEARABLE_TYPES.has(type)}
        clearLabel="清除"
        tint={isDark ? 0.55 : 0.82}
        blur={8}
        optics={{
          tintColor: isDark ? "#35508c" : "#ffffff",
          dark: { tintColor: "#35508c", tint: 0.55 },
        }}
        className={cn(
          "h-11 w-full bg-white/80 backdrop-blur-[14px] backdrop-saturate-[1.7] dark:bg-[#35508c]/60 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]",
          className
        )}
        inputClassName={cn(
          "tabular-nums !text-s-grey-900 placeholder:!text-[#5b6577] dark:!text-white dark:placeholder:!text-white/60",
          className
        )}
        value={value === undefined ? undefined : String(value)}
        defaultValue={defaultValue === undefined ? undefined : String(defaultValue)}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
