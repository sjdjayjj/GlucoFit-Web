import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Smartisan Chip（253:2478）：胶囊形、12px 600、0.4px 细描边。
 * 五色来自 Kit；success/warning/danger/info 映射到框架语义色的低饱和版本。
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-s-pill border px-2.5 py-1 text-xs font-semibold leading-none shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_1px_4px_rgba(31,41,66,0.06)] backdrop-blur-[16px] backdrop-saturate-[1.6]",
  {
    variants: {
      variant: {
        default: "bg-[var(--s-mat-panel)] text-s-grey-800 border-[var(--s-mat-hairline)]",
        secondary: "bg-[var(--s-mat-panel)] text-s-grey-700 border-[var(--s-mat-hairline)]",
        outline: "bg-[var(--s-mat-panel)] text-s-grey-700 border-[var(--s-mat-hairline)] shadow-[var(--s-mat-highlight)]",
        success: "bg-[var(--s-tint-green)] text-s-success-text border-[var(--s-mat-hairline)]",
        warning: "bg-[var(--s-tint-orange)] text-s-warning-text border-[var(--s-mat-hairline)]",
        danger: "bg-[var(--s-tint-red)] text-s-danger-text border-[var(--s-mat-hairline)]",
        info: "bg-[var(--s-tint-accent)] text-s-accent-text border-[var(--s-mat-hairline)]",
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
