import * as React from "react";
import { cn } from "@/lib/utils";
import { SIcon } from "./s-icon";

/** 分组标题：14px 600 #7f7f7f，左右 16；与卡片间距 6。 */
export function ListGroupHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("px-4 text-sm font-semibold text-s-grey-700", className)}
      {...props}
    />
  );
}

/** 分组说明：14px #797979 居中。 */
export function ListGroupDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("text-center text-sm text-s-text-desc", className)}
      {...props}
    />
  );
}

/** 分组容器：标题 6 / 卡片 / 说明 4。 */
export function ListGroup({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1", className)} {...props} />;
}

/** 卡片列表：白底、圆角 10、0.8px #e2e2e2、极淡投影。 */
export function List({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-s-lg border-s-md border-s-grey-400 bg-s-white shadow-s-card",
        className
      )}
      {...props}
    />
  );
}

export interface ListItemProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** 尾部值，例如「已关闭」。 */
  detail?: React.ReactNode;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  showChevron?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  selected?: boolean;
  divider?: boolean;
  className?: string;
  "aria-label"?: string;
}

/**
 * Smartisan List Tile（253:1305）：
 * 60px 高，左 18 / 右 12，图标与文字间距 18；标题 16 #333，副标题 12 #7f7f7f。
 * 按下整行变蓝 #5985eb，文字、图标与 > 全部变白。
 */
export function ListItem({
  title,
  subtitle,
  detail,
  leading,
  trailing,
  showChevron = false,
  onClick,
  disabled = false,
  selected = false,
  divider = true,
  className,
  ...rest
}: ListItemProps) {
  const interactive = Boolean(onClick) && !disabled;

  const content = (
    <>
      {leading ? (
        <span className="flex shrink-0 items-center text-s-icon group-active:text-white">
          {leading}
        </span>
      ) : null}

      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-base leading-normal text-s-grey-900 group-active:text-white">
          {title}
        </span>
        {subtitle ? (
          <span className="truncate text-xs leading-normal text-s-grey-700 group-active:text-white">
            {subtitle}
          </span>
        ) : null}
      </span>

      {detail || showChevron ? (
        <span className="flex shrink-0 items-center gap-1 text-base text-s-grey-700 group-active:text-white">
          {detail ? <span className="truncate">{detail}</span> : null}
          {showChevron ? (
            <SIcon
              name="chevron-right"
              size={24}
              className="text-s-icon-chevron group-active:text-white"
            />
          ) : null}
        </span>
      ) : null}

      {trailing ? (
        <span className="flex shrink-0 items-center">{trailing}</span>
      ) : null}
    </>
  );

  const classes = cn(
    "group flex min-h-[60px] w-full items-center gap-[18px] px-3 pl-[18px] text-left",
    divider && "border-b border-s-grey-200 last:border-b-0",
    selected && "bg-s-blue-100",
    interactive && "s-list-press active:bg-s-blue-300 active:text-white",
    disabled && "cursor-not-allowed opacity-50",
    className
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={classes}
        onClick={onClick}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        {...rest}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={classes} {...rest}>
      {content}
    </div>
  );
}
