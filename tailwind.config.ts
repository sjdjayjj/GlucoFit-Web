import type { Config } from "tailwindcss";

/**
 * Smartisan OS token 映射（v7 / B0）。
 * 颜色全部指向 app/globals.css 的 --s-*，不在配置里重复写 hex。
 * 兼容层：border/background/primary 等仍保留，供 B1–B5 之前既有组件使用。
 */
const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Smartisan Compact",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "PingFang SC",
          "Noto Sans CJK SC",
          "Source Han Sans SC",
          "HarmonyOS Sans SC",
          "Microsoft YaHei",
          "sans-serif",
        ],
      },
      screens: {
        xs: "420px",
      },
      colors: {
        /* ── Smartisan 语义色 ── */
        s: {
          white: "var(--s-white)",
          grey: {
            100: "var(--s-grey-100)",
            200: "var(--s-grey-200)",
            300: "var(--s-grey-300)",
            400: "var(--s-grey-400)",
            500: "var(--s-grey-500)",
            600: "var(--s-grey-600)",
            700: "var(--s-grey-700)",
            800: "var(--s-grey-800)",
            900: "var(--s-grey-900)",
          },
          page: "var(--s-page)",
          "page-real": "var(--s-page-real)",
          "sheet-body": "var(--s-sheet-body)",
          "dialog-action": "var(--s-dialog-action)",
          "dialog-action-pressed": "var(--s-dialog-action-pressed)",
          "dialog-action-text": "var(--s-dialog-action-text)",
          "appbar-border": "var(--s-appbar-border)",
          "dialog-header-border": "var(--s-dialog-header-border)",
          blue: {
            100: "var(--s-blue-100)",
            200: "var(--s-blue-200)",
            300: "var(--s-blue-300)",
            400: "var(--s-blue-400)",
            500: "var(--s-blue-500)",
            600: "var(--s-blue-600)",
            700: "var(--s-blue-700)",
          },
          red: {
            500: "var(--s-red-500)",
            600: "var(--s-red-600)",
            icon: "var(--s-red-icon)",
            pressed: "var(--s-red-pressed)",
            "border-strong": "var(--s-red-border-strong)",
          },
          chip: {
            "white-bg": "var(--s-chip-white-bg)",
            "white-border": "var(--s-chip-white-border)",
            "white-text": "var(--s-chip-white-text)",
            "grey-bg": "var(--s-chip-grey-bg)",
            "grey-border": "var(--s-chip-grey-border)",
            "grey-text": "var(--s-chip-grey-text)",
            "yellow-bg": "var(--s-chip-yellow-bg)",
            "yellow-border": "var(--s-chip-yellow-border)",
            "yellow-text": "var(--s-chip-yellow-text)",
            "blue-bg": "var(--s-chip-blue-bg)",
            "blue-border": "var(--s-chip-blue-border)",
            "blue-text": "var(--s-chip-blue-text)",
            "red-bg": "var(--s-chip-red-bg)",
            "red-border": "var(--s-chip-red-border)",
            "red-text": "var(--s-chip-red-text)",
          },
          segment: {
            selected: "var(--s-segment-selected)",
            border: "var(--s-segment-border)",
          },
          text: {
            body: "var(--s-text-body)",
            desc: "var(--s-text-desc)",
            placeholder: "var(--s-placeholder)",
          },
          icon: {
            DEFAULT: "var(--s-icon)",
            disabled: "var(--s-icon-disabled)",
            chevron: "var(--s-icon-chevron)",
            more: "var(--s-icon-more)",
            add: "var(--s-icon-add)",
            blue: "var(--s-icon-blue)",
          },
          switch: {
            "dot-border": "var(--s-switch-dot-border)",
          },
          success: {
            DEFAULT: "var(--s-success)",
            bg: "var(--s-success-bg)",
            border: "var(--s-success-border)",
            text: "var(--s-success-text)",
          },
          warning: {
            DEFAULT: "var(--s-warning)",
            bg: "var(--s-warning-bg)",
            border: "var(--s-warning-border)",
            text: "var(--s-warning-text)",
          },
          danger: {
            bg: "var(--s-danger-bg)",
            border: "var(--s-danger-border)",
            text: "var(--s-danger-text)",
          },
          info: {
            bg: "var(--s-info-bg)",
            border: "var(--s-info-border)",
            text: "var(--s-info-text)",
          },
          toast: {
            bg: "var(--s-toast-bg)",
            border: "var(--s-toast-border)",
            text: "var(--s-toast-text)",
          },
        },
      },
      borderRadius: {
        "s-segment": "var(--s-r-segment)",
        "s-sm": "var(--s-r-sm)",
        "s-md": "var(--s-r-md)",
        "s-sheet-btn": "var(--s-r-sheet-btn)",
        "s-lg": "var(--s-r-lg)",
        "s-dialog": "var(--s-r-dialog)",
        "s-sheet": "var(--s-r-sheet)",
        "s-pill": "var(--s-r-pill)",
      },
      borderWidth: {
        "s-xs": "var(--s-hair-xs)",
        "s-sm": "var(--s-hair-sm)",
        "s-md": "var(--s-hair)",
      },
      boxShadow: {
        // 兼容既有类名
        card: "var(--s-shadow-card)",
        "card-hover": "var(--s-shadow-card)",
        sm: "var(--s-shadow-card-sm)",
        DEFAULT: "0 1px 2px rgba(0,0,0,0.05)",
        md: "var(--s-shadow-card-sm)",
        lg: "var(--s-shadow-bar)",
        xl: "var(--s-shadow-bar)",
        "2xl": "var(--s-shadow-card)",
        // Smartisan 组件投影
        "s-card": "var(--s-shadow-card)",
        "s-card-sm": "var(--s-shadow-card-sm)",
        "s-btn": "var(--s-shadow-btn)",
        "s-thumb": "var(--s-shadow-thumb)",
        "s-slider-thumb": "var(--s-shadow-slider-thumb)",
        "s-bar": "var(--s-shadow-bar)",
        "s-dialog-actions": "var(--s-shadow-dialog-actions)",
        // 内凹（开关轨道 / 输入框 / Tab 选中 / 滑块轨道）
        "inset-track": "var(--s-inset-track)",
        "inset-switch": "var(--s-inset-switch)",
        "inset-field": "var(--s-inset-field)",
        "inset-tab": "var(--s-inset-tab)",
        "s-inset-track": "var(--s-inset-track)",
        "s-inset-switch": "var(--s-inset-switch)",
        "s-inset-field": "var(--s-inset-field)",
        "s-inset-tab": "var(--s-inset-tab)",
      },
      dropShadow: {
        "s-btn": "0 4px 2px rgba(0,0,0,0.10)",
        "s-dialog-actions": "0 4px 2.1px rgba(0,0,0,0.07)",
        "s-bar": "0 4px 4px rgba(0,0,0,0.08)",
      },
      spacing: {
        "s-screen": "432px",
        "s-row": "60px",
        "s-bar": "48px",
        "s-action": "54px",
        "s-1": "var(--s-space-1)",
        "s-2": "var(--s-space-2)",
        "s-3": "var(--s-space-3)",
        "s-4": "var(--s-space-4)",
        "s-5": "var(--s-space-5)",
        "s-6": "var(--s-space-6)",
        "s-8": "var(--s-space-8)",
        "s-10": "var(--s-space-10)",
      },
      fontSize: {
        "s-nav": "8px",
        "s-12": "12px",
        "s-14": "14px",
        "s-16": "16px",
        "s-18": "18px",
        "s-48": "48px",
      },
      transitionTimingFunction: {
        "s-smooth": "var(--s-ease-smooth)",
        "s-decel": "var(--s-ease-decel)",
        "s-decel-cubic": "var(--s-ease-decel-cubic)",
        "s-accel": "var(--s-ease-accel)",
        "s-spring": "var(--s-ease-spring)",
      },
      transitionDuration: {
        "s-press": "var(--s-dur-press)",
        "s-fast": "var(--s-dur-fast)",
        "s-swipe": "var(--s-dur-swipe)",
        "s-base": "var(--s-dur-base)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          from: { backgroundPosition: "200% 0" },
          to: { backgroundPosition: "-200% 0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.4s ease-out both",
        shimmer: "shimmer 2.4s linear infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
