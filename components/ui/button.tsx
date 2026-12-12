import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Smartisan 按钮（Elevated 18:7 / Small 147:413 / Outlined 26:13）：
 * 主按钮 = 纵向蓝渐变 + 0.8px 深蓝描边 + 短投影；按下瞬时变纯色 #4772e6。
 * 白色/描边按钮按下渐变上下反转（像被按进去）。无涟漪、无 hover 缩放。
 *
 * 尺寸约定：default 40（Web 过渡）/ sm 30（规范小按钮）/ lg 60（规范大按钮）。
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

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
