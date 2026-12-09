"use client";

import Link from "next/link";
import { SIcon } from "@/components/ui/smartisan/s-icon";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-s-page px-4">
      <div className="w-full max-w-[368px] rounded-s-dialog border-s-md border-s-grey-400 bg-s-white px-6 py-8 text-center shadow-s-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-s-lg border-s-xs border-s-blue-500 s-grad-primary text-s-white">
          <SIcon name="activity" size={24} />
        </div>
        <h1 className="mt-4 text-lg font-bold text-s-grey-900">页面不存在</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-s-grey-700">
          这个地址没有对应的页面，可能已被移动或删除。
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-s-lg border-s-md border-s-blue-500 s-grad-primary px-4 text-sm font-bold text-s-white shadow-s-btn transition-colors duration-s-press active:border-s-blue-600 active:bg-s-blue-700"
        >
          返回首页
        </Link>
      </div>
    </main>
  );
}
