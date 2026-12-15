"use client";

import Link from "next/link";
import { SIcon } from "@/components/ui/smartisan/s-icon";

export default function NotFound() {
  return (
    <main className="s-page relative flex min-h-dvh items-center justify-center px-4">
      <div aria-hidden className="s-page-aurora pointer-events-none absolute inset-0" />
      <div className="relative w-full max-w-[368px] s-mat-card rounded-s-dialog px-6 py-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[16px] s-grad-primary text-white shadow-[0_8px_20px_rgba(53,99,232,0.35)]">
          <SIcon name="activity" size={24} />
        </div>
        <h1 className="mt-4 text-lg font-bold text-s-grey-900">页面不存在</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-s-grey-700">
          这个地址没有对应的页面，可能已被移动或删除。
        </p>
        <Link
          href="/"
          className="s-btn s-btn-primary mt-5 w-full"
        >
          返回首页
        </Link>
      </div>
    </main>
  );
}
