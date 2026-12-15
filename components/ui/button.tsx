"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { cn } from "@/lib/utils";

/**
 * Liquid Glass 按钮（liquidglass.onemorethink.dev GlassButton）：
 * 主按钮 = 蓝色染色玻璃（tinted，色取宿主 bg），次按钮 = 清玻璃折射背景，
 * 按下膨胀、拖拽拉伸回弹。link 变体是纯文字链接，不上玻璃。
 * 尺寸约定不变：default 44 / sm 36 / lg 48 / icon 44 方。
 * buttonVariants 保留给 error.tsx 等需要纯 class 的场合（CSS 兜底外观）。
 */
const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-s-pill font-semibold transition-[background-color,transform,opacity] duration-150 hover:brightness-[1.04] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s-blue-200 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "s-btn-primary",
        destructive:
          "s-btn-danger shadow-[0_6px_16px_rgba(198,47,39,0.3)]",
        outline:
          "s-btn-secondary",
        secondary:
          "s-btn-secondary",
        ghost:
          "s-btn-text",
        dialog:
          "s-btn-primary",
        link: "text-s-accent-text underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 py-2 text-sm",
        sm: "hit-target h-9 px-4 text-[13px]",
        lg: "hit-target h-12 px-6 text-base",
        icon: "hit-target h-11 w-11 px-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const GLASS_SIZE = {
  default: "lg",
  sm: "md",
  lg: "lg",
  icon: "lg",
} as const;

const GLASS_CLASS: Record<string, string> = {
  default: "h-11 px-5 text-sm",
  sm: "hit-target h-9 px-4 text-[13px]",
  lg: "hit-target h-12 px-6 text-base",
  icon: "hit-target h-11 w-11 px-0",
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", type, onClick, ...props }, ref) => {
    if (variant === "link") {
      return (
        <button
          type={type}
          className={cn(buttonVariants({ variant, size, className }))}
          ref={ref}
          onClick={onClick}
          {...props}
        />
      );
    }
    const tinted = variant === "default" || variant === "dialog" || variant === "destructive";
    return (
      <GlassButton
        // React 19: ref 以 prop 形式透传给 UI SDK Button
        ref={ref as never}
        type={type}
        material={tinted ? "tinted" : "clear"}
        tint={variant === "ghost" ? 0.35 : 0.55}
        size={GLASS_SIZE[size ?? "default"]}
        className={cn(
          GLASS_CLASS[size ?? "default"],
          variant === "destructive" && "bg-[#cd3f3a] text-white",
          (variant === "default" || variant === "dialog") && "bg-[#3563e8] text-white",
          className
        )}
        onClick={onClick as never}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
