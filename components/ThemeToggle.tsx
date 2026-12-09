"use client";

import { useEffect, useState } from "react";
import { SIcon, type SIconName } from "@/components/ui/smartisan/s-icon";
import { cn } from "@/lib/utils";

type ThemeMode = "system" | "light" | "dark";

const STORAGE_KEY = "glucofit-theme";

function resolveDark(mode: ThemeMode): boolean {
  if (mode === "dark") return true;
  if (mode === "light") return false;
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  );
}

/**
 * 主题切换：system → light → dark 三态循环，持久化于 localStorage。
 * system 模式下跟随操作系统偏好实时变化。
 */
export function ThemeToggle({ className }: { className?: string }) {
  const [mode, setMode] = useState<ThemeMode>("system");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      setMode(stored);
    }
  }, []);

  // 手动 light/dark 模式在刷新后也要立即生效，避免被 system effect 的初始值覆盖
  useEffect(() => {
    if (mode === "system") return;
    document.documentElement.classList.toggle("dark", mode === "dark");
  }, [mode]);

  // system 模式下监听操作系统偏好变化
  useEffect(() => {
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      document.documentElement.classList.toggle("dark", mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [mode]);

  const cycle = () => {
    const next: ThemeMode =
      mode === "system" ? "light" : mode === "light" ? "dark" : "system";
    setMode(next);
    localStorage.setItem(STORAGE_KEY, next);
    document.documentElement.classList.toggle("dark", resolveDark(next));
  };

  const iconName: SIconName = !mounted
    ? "monitor"
    : mode === "light"
      ? "sun"
      : mode === "dark"
        ? "moon"
        : "monitor";
  const label = !mounted
    ? "切换主题"
    : `主题：${mode === "system" ? "跟随系统" : mode === "light" ? "浅色" : "深色"}（点击切换）`;

  return (
    <button
      type="button"
      onClick={cycle}
      title={label}
      aria-label={label}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-s-md text-s-icon transition-colors duration-s-press active:text-s-grey-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-s-blue-200",
        className
      )}
    >
      <SIcon name={iconName} size={18} />
    </button>
  );
}
