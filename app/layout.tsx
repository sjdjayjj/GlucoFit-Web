import type { Metadata, Viewport } from "next";
import fs from "node:fs";
import path from "node:path";
import "./globals.css";
import "@pavlonekrasov/liquid-glass-web/styles.css";
import { CHROMIUM_REFRACT_INIT_SCRIPT } from "@pavlonekrasov/liquid-glass-web/core";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";

export const metadata: Metadata = {
  title: "GlucoFit 代谢自动驾驶 · Metabolic Autopilot v3.0",
  description:
    "面向胰岛素抵抗与超重人群的代谢数字孪生系统：虚拟血糖/胰岛素潮汐推演、吃前排雷、水合解耦降噪与周期双模断食引擎",
  // 第三轮：之前 public/ 下没有 favicon，浏览器每次请求 /favicon.ico 都是 404
  icons: { icon: "/favicon.svg", apple: "/pwa-icon/apple-180" },
  // PWA：可添加到主屏幕、全屏 standalone 启动
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "GlucoFit",
  },
  other: { "mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f5" },
    { media: "(prefers-color-scheme: dark)", color: "#171717" },
  ],
};

/** 水合前同步主题类，避免明暗闪烁（FOUC） */
const themeInitScript = `(function(){try{var t=localStorage.getItem("glucofit-theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

/**
 * Smartisan 图标 sprite：构建期读入并内联到 body 开头。
 * 不能改成 display:none，否则彩色图标里的渐变不会渲染。
 */
const iconSprite = fs.readFileSync(
  path.join(process.cwd(), "public", "icons-sprite.svg"),
  "utf8"
);

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* 液态玻璃：Chromium 首帧前打上 [data-lg-refract]，避免水合时 tier 跳变（skill 要求，/core 不引入客户端 JS） */}
        <script dangerouslySetInnerHTML={{ __html: CHROMIUM_REFRACT_INIT_SCRIPT }} />
      </head>
      <body className="s-page min-h-dvh overflow-x-clip font-sans">
        <div aria-hidden className="s-aurora" />
        <div aria-hidden dangerouslySetInnerHTML={{ __html: iconSprite }} />
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
