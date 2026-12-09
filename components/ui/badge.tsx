import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Smartisan Chip（253:2478）：胶囊形、12px 600、0.4px 细描边。
 * 五色来自 Kit；success/warning/danger/info 映射到框架语义色的低饱和版本。
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-s-pill border-s-xs px-2.5 py-0.5 text-xs font-semibold leading-none",
  {
    variants: {
      variant: {
        default: "bg-s-chip-white-bg text-s-chip-white-text border-s-chip-white-border",
        secondary: "bg-s-chip-grey-bg text-s-chip-grey-text border-s-chip-grey-border",
        outline: "bg-transparent text-s-grey-700 border-s-grey-400",
        success: "bg-s-success-bg text-s-success-text border-s-success-border",
        warning: "bg-s-warning-bg text-s-warning-text border-s-warning-border",
        danger: "bg-s-danger-bg text-s-danger-text border-s-danger-border",
        info: "bg-s-info-bg text-s-info-text border-s-info-border",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
