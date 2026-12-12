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
        "s-empty",
        className
      )}
      {...props}
    >
      {icon ? (
        <div className="s-empty-icon [&_svg]:h-6 [&_svg]:w-6">{icon}</div>
      ) : null}
      <div className="s-empty-title">
        {title}
      </div>
      {description ? (
        <div className="s-empty-desc">{description}</div>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
