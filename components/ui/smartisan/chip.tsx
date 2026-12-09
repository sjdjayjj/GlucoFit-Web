import * as React from "react";
import { cn } from "@/lib/utils";
import { SIcon, type SIconName } from "./s-icon";

export type ChipColor = "white" | "yellow" | "blue" | "red" | "grey";

const COLOR_CLASS: Record<ChipColor, string> = {
  white:
    "bg-s-chip-white-bg text-s-chip-white-text border-s-chip-white-border",
  yellow:
    "bg-s-chip-yellow-bg text-s-chip-yellow-text border-s-chip-yellow-border",
  blue:
    "bg-s-chip-blue-bg text-s-chip-blue-text border-s-chip-blue-border",
  red: "bg-s-chip-red-bg text-s-chip-red-text border-s-chip-red-border",
  grey:
    "bg-s-chip-grey-bg text-s-chip-grey-text border-s-chip-grey-border",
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
        "inline-flex h-[30px] min-w-[60px] items-center justify-center gap-1 overflow-hidden rounded-s-pill border-s-xs px-4 text-xs font-semibold leading-none active:opacity-90",
        COLOR_CLASS[color],
        className
      )}
      {...props}
    >
      {leadingIcon ? (
        <SIcon name={leadingIcon} size={20} className="text-current" />
      ) : null}
      <span className="truncate">{children}</span>
      {trailingChevron ? (
        <SIcon
          name="chevron-right"
          size={20}
          className="text-current"
        />
      ) : null}
    </button>
  )
);
Chip.displayName = "Chip";
