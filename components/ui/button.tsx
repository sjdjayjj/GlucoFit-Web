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
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s-blue-200 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-30 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "s-grad-primary rounded-s-lg border-s-md border-s-blue-500 text-white shadow-s-btn active:bg-none active:bg-s-blue-700 active:border-s-blue-600",
        destructive:
          "s-grad-danger rounded-s-lg border-s-md border-s-red-border-strong text-white active:bg-none active:bg-s-red-pressed active:border-s-red-600",
        outline:
          "rounded-s-sm border-s-sm border-s-grey-400 bg-transparent text-s-grey-800 active:bg-s-grey-200",
        secondary:
          "s-grad-white s-grad-white-press rounded-s-lg border-s-md border-s-grey-400 text-s-grey-800",
        ghost:
          "rounded-s-md text-s-grey-700 active:bg-s-grey-200 active:text-s-grey-900",
        dialog:
          "rounded-s-md border-s-md border-s-blue-500 bg-s-dialog-action-text text-white shadow-none active:bg-s-dialog-action-pressed active:border-s-grey-400",
        link: "text-s-blue-400 underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2 text-sm",
        sm: "hit-target h-[30px] rounded-s-sm px-3 text-[13px] border-s-xs",
        lg: "hit-target h-[60px] px-[22px] text-base",
        icon: "hit-target h-10 w-10",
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
