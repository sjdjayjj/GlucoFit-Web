"use client";

import { useEffect, useState, type CSSProperties } from "react";

/**
 * 图表主题：Recharts 的 SVG 描边/刻度不接受 CSS 变量，
 * 因此挂载后从根节点的 --s-* token 读取具体色值。
 * 初始值使用 var(--s-*)，避免在源码里再写一套手写色板。
 */
export interface ChartSeriesColors {
  blue: string;
  blueLight: string;
  blueDeep: string;
  red: string;
  yellow: string;
  grey: string;
  white: string;
}

export interface ChartTheme {
  grid: string;
  axis: string;
  legend: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  tooltipLabel: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  textMuted: string;
  series: ChartSeriesColors;
}

const token = (name: string) => `var(${name})`;

const INITIAL_THEME: ChartTheme = {
  grid: token("--s-grey-200"),
  axis: token("--s-grey-800"),
  legend: token("--s-grey-900"),
  tooltipBg: token("--s-chart-tooltip-bg"),
  tooltipBorder: token("--s-chart-tooltip-border"),
  tooltipText: token("--s-chart-tooltip-text"),
  tooltipLabel: token("--s-chart-tooltip-label"),
  surface: token("--s-white"),
  surfaceMuted: token("--s-grey-100"),
  text: token("--s-grey-900"),
  textMuted: token("--s-grey-700"),
  series: {
    blue: token("--s-blue-300"),
    blueLight: token("--s-blue-200"),
    blueDeep: token("--s-blue-500"),
    red: token("--s-red-icon"),
    yellow: token("--s-warning-text"),
    grey: token("--s-grey-600"),
    white: token("--s-white"),
  },
};

function readTheme(): ChartTheme {
  if (typeof window === "undefined") return INITIAL_THEME;
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string) => styles.getPropertyValue(name).trim() || token(name);

  return {
    grid: read("--s-grey-200"),
    axis: read("--s-grey-800"),
    legend: read("--s-grey-900"),
    tooltipBg: read("--s-chart-tooltip-bg"),
    tooltipBorder: read("--s-chart-tooltip-border"),
    tooltipText: read("--s-chart-tooltip-text"),
    tooltipLabel: read("--s-chart-tooltip-label"),
    surface: read("--s-white"),
    surfaceMuted: read("--s-grey-100"),
    text: read("--s-grey-900"),
    textMuted: read("--s-grey-700"),
    series: {
      blue: read("--s-blue-300"),
      blueLight: read("--s-blue-200"),
      blueDeep: read("--s-blue-500"),
      red: read("--s-red-icon"),
      yellow: read("--s-warning-text"),
      grey: read("--s-grey-600"),
      white: read("--s-white"),
    },
  };
}

/** 跟随 <html class="dark">（主题切换即时生效） */
export function useChartTheme(): ChartTheme {
  const [theme, setTheme] = useState<ChartTheme>(INITIAL_THEME);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setTheme(readTheme());
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return theme;
}

/** 玻璃材质 tooltip：半透底 + backdrop-blur / 细描边 / 圆角 12，与全站同族。 */
export function chartTooltipStyle(theme: ChartTheme): CSSProperties {
  return {
    background: theme.tooltipBg,
    // blur 9（原 18）：强模糊会把背后 1.5px 虚线整条抹没、看起来像纯白截断；
    // 9px 下线条真实透过且被柔化，alpha .22 叠卡面复合后仍透光。
    backdropFilter: "blur(7px) saturate(1.9)",
    WebkitBackdropFilter: "blur(7px) saturate(1.9)",
    border: `1px solid ${theme.tooltipBorder}`,
    borderRadius: 12,
    boxShadow:
      "inset 0 1px 0 rgba(255,255,255,0.65), 0 10px 28px rgba(31,41,66,0.18)",
    color: theme.tooltipText,
    fontSize: 12,
    padding: "8px 10px",
  };
}

export function chartTooltipLabelStyle(theme: ChartTheme): CSSProperties {
  return {
    color: theme.tooltipLabel,
    fontSize: 12,
    fontWeight: 600,
    marginBottom: 4,
  };
}

/** 窄屏（默认 <400px，覆盖 375/390 机型） */
export function useIsNarrow(maxWidth = 400): boolean {
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${maxWidth}px)`);
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [maxWidth]);

  return narrow;
}
