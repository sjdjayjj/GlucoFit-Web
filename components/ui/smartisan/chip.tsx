import * as React from "react";
import { cn } from "@/lib/utils";
import { SIcon, type SIconName } from "./s-icon";

export type ChipColor = "white" | "yellow" | "blue" | "red" | "grey";

const COLOR_CLASS: Record<ChipColor, string> = {
  white: "",
  yellow: "bg-[var(--s-orange-soft)] text-s-warning-text",
  blue: "bg-s-accent-soft text-s-accent-text",
  red: "bg-[var(--s-red-soft)] text-s-danger-text",
  grey: "",
};

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  color?: ChipColor;
  /** 左侧图标（Chip 内图标固定 20px）。 */
  leadingIcon?: SIconName;
  /** 右侧 chevron。 */
  trailingChevron?: boolean;
}

/**
 * Smartisan Chip（253:2478）：30px 高胶囊、0.4px 描边、12px 600。
 * 五色：white / yellow / blue / red / grey。
 */
export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  (
    {
      color = "white",
      leadingIcon,
      trailingChevron = false,
      className,
      children,
      type = "button",
      ...props
    },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "s-chip-btn min-w-[60px] overflow-hidden text-xs",
        COLOR_CLASS[color],
        className
      )}
      {...props}
    >
      {leadingIcon ? (
        <SIcon name={leadingIcon} size={16} className="text-current" />
      ) : null}
      <span className="truncate">{children}</span>
      {trailingChevron ? (
        <SIcon
          name="chevron-right"
          size={16}
          className="text-current"
        />
      ) : null}
    </button>
  )
);
Chip.displayName = "Chip";
