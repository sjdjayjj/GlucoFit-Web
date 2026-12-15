"use client";

import { useEffect } from "react";
import Link from "next/link";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** 全局错误边界：渲染/数据异常时提供重试与回到首页 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // 仅记录到控制台，避免把用户数据发往外部
    console.error("GlucoFit 页面异常：", error);
  }, [error]);

  return (
    <div className="s-page relative flex min-h-dvh items-center justify-center px-6 py-10">
      <div aria-hidden className="s-page-aurora pointer-events-none absolute inset-0" />
      <div className="relative w-full max-w-[368px] s-mat-card rounded-s-dialog p-6 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[16px] s-grad-primary text-white shadow-[0_8px_20px_rgba(53,99,232,0.35)]">
          <SIcon name="activity" size={24} className="text-white" />
        </div>

        <h2 className="flex items-center justify-center gap-1.5 text-lg font-bold tracking-tight text-s-grey-800">
          <SIcon name="warning" size={16} className="text-s-red-icon" />
          页面加载出错了
        </h2>
        <p className="mt-2 break-words text-[13px] leading-relaxed text-s-grey-700">
          {error.message || "出现未知异常，可重试或返回首页。"}
        </p>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button onClick={reset} className="w-full sm:w-auto">
            <SIcon name="refresh" size={16} />
            重试
          </Button>
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "w-full sm:w-auto"
            )}
          >
            回到首页
          </Link>
        </div>
      </div>
    </div>
  );
}
