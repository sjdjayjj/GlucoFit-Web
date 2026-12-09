import * as React from "react";
import { cn } from "@/lib/utils";

/** 分区标题条：30px 高，#f5f5f5 底，12px #9d9d9d，左 12。 */
export function SectionTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex h-[30px] items-center bg-s-page pl-3 text-xs text-s-grey-600",
        className
      )}
      {...props}
    />
  );
}
