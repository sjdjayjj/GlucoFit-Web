import * as React from "react";
import { cn } from "@/lib/utils";
import { SIcon } from "./s-icon";

export interface AppBarProps extends React.HTMLAttributes<HTMLElement> {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  backLabel?: string;
  /** 左侧品牌/图标等自定义内容。 */
  leading?: React.ReactNode;
  /** 右侧操作区，间距按规范 18px。 */
  actions?: React.ReactNode;
}

/**
 * Smartisan App Bar（40:887 / R2 实测）：
 * 432×48，标题绝对居中 16px 700 #636363，左返回细箭头，右侧操作间距 18。
 * 真机顶栏下没有细线，用约 13dp 渐隐阴影替代（.s-appbar-shadow）。
 */
export const AppBar = React.forwardRef<HTMLElement, AppBarProps>(
  (
    {
      title,
      showBack = false,
      onBack,
      backLabel = "返回",
      leading,
      actions,
      className,
      children,
      ...props
    },
    ref
  ) => (
    <header
      ref={ref}
      className={cn("s-appbar-shadow relative bg-s-white", className)}
      {...props}
    >
      <div className="mx-auto flex h-12 w-full max-w-[1120px] items-center gap-1 px-3 md:px-6">
        {showBack ? (
          <button
            type="button"
            aria-label={backLabel}
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-s-md text-s-icon active:text-s-grey-800"
          >
            <SIcon name="back" size={20} />
          </button>
        ) : null}

        {leading ? <div className="flex items-center">{leading}</div> : null}

        <span className="flex-1" />

        {actions ? (
          <div className="flex items-center gap-1.5 sm:gap-[18px]">{actions}</div>
        ) : null}

        {title ? (
          <span className="pointer-events-none absolute left-1/2 top-[calc(50%-0.5px)] max-w-[46%] -translate-x-1/2 -translate-y-1/2 truncate whitespace-nowrap text-base font-bold text-s-grey-800">
            {title}
          </span>
        ) : null}

        {children}
      </div>
    </header>
  )
);
AppBar.displayName = "AppBar";
