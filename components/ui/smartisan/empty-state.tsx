import * as React from "react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}

/**
 * Smartisan 空状态（音乐「暂无歌曲」）：
 * 浅灰图形 + 16px 700 #bababa 标题 + 12px #c8c8c8 说明。
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-[60px] py-10 text-center",
        className
      )}
      {...props}
    >
      {icon ? (
        <div className="text-s-grey-400 [&_svg]:h-24 [&_svg]:w-24">{icon}</div>
      ) : null}
      <div className="mt-[18px] text-base font-bold text-s-grey-500">
        {title}
      </div>
      {description ? (
        <div className="mt-[5px] text-xs text-s-grey-400">{description}</div>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
