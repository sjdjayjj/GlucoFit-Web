"use client";

/**
 * 玻璃日期 / 日期时间 / 下拉候选控件（2026-12-16，用户要求与设计语言一致）。
 * 替代原生 input[type=date] / [type=datetime-local] / datalist——原生弹出层
 * 不可样式化，与 Liquid Glass 断裂。交互方案参考 ClaimLex 已落地的
 * GlassDatePicker / GlassSelect，材质适配 GlucoFit 浅/深双主题蓝调磨砂：
 * 静态磨砂底 + 镜面高光，一律不用 backdrop-filter（性能静态化后全站口径）。
 *
 * 浮层 portal 到弹窗根节点（role=dialog）+ absolute 定位，逃出 DialogBody
 * 的 overflow-x-clip + contain:paint 裁剪；无弹窗时 portal 到 body + fixed。
 * 不 portal 到 body 的原因（实测）：Radix 模态弹窗把 body 设为
 * pointer-events:none 且 RemoveScroll 拦截弹窗外 wheel/touch 滚动，
 * body 浮层的时/分列与菜单滚不动。弹窗内 portal 同时免于
 * 「弹窗外点击」误判。另两处拦截：
 * 1) pointerdown 在 window 捕获阶段拦截，点浮层外只关浮层不关弹窗；
 * 2) 焦点始终留在字段输入框（虚拟焦点：方向键移动高亮格/高亮项），
 *    不把 DOM 焦点移进浮层，避免 Radix FocusScope 把焦点拉回弹窗。
 * 值格式与原生一致：date=YYYY-MM-DD、datetime=YYYY-MM-DDTHH:mm、模型=字符串。
 */

import * as React from "react";
import { createPortal } from "react-dom";
import { CalendarBlank } from "@phosphor-icons/react/dist/csr/CalendarBlank";
import { CaretDown } from "@phosphor-icons/react/dist/csr/CaretDown";
import { CaretLeft } from "@phosphor-icons/react/dist/csr/CaretLeft";
import { CaretRight } from "@phosphor-icons/react/dist/csr/CaretRight";
import { Check } from "@phosphor-icons/react/dist/csr/Check";
import { Clock } from "@phosphor-icons/react/dist/csr/Clock";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* 日期工具                                                            */
/* ------------------------------------------------------------------ */

const pad = (n: number) => String(n).padStart(2, "0");
const fmtDate = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

function parseDateStr(s: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return { y, m, d };
}

function todayStr(): string {
  const t = new Date();
  return fmtDate(t.getFullYear(), t.getMonth() + 1, t.getDate());
}

function shiftDateStr(s: string, deltaDays: number): string {
  const p = parseDateStr(s) ?? parseDateStr(todayStr())!;
  const dt = new Date(p.y, p.m - 1, p.d + deltaDays);
  return fmtDate(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

/* ------------------------------------------------------------------ */
/* 浮层基础设施：定位 + 层叠关闭（Esc/点外部只关最上层）              */
/* ------------------------------------------------------------------ */

interface PopEntry {
  root: () => HTMLElement | null;
  pop: () => HTMLElement | null;
  close: (refocus: boolean) => void;
}
const popStack: PopEntry[] = [];

function usePopoverDismiss(
  open: boolean,
  rootRef: React.RefObject<HTMLElement | null>,
  popRef: React.RefObject<HTMLElement | null>,
  close: (refocus: boolean) => void
) {
  const closeRef = React.useRef(close);
  React.useEffect(() => {
    closeRef.current = close;
  });
  React.useEffect(() => {
    if (!open) return;
    const entry: PopEntry = {
      root: () => rootRef.current,
      pop: () => popRef.current,
      close: (r) => closeRef.current(r),
    };
    popStack.push(entry);
    const isTop = () => popStack[popStack.length - 1] === entry;
    const onPointerDown = (e: PointerEvent) => {
      if (!isTop()) return;
      const t = e.target as Node;
      const inPop = popRef.current?.contains(t);
      const inRoot = rootRef.current?.contains(t);
      // 先于 Radix 的 document 监听拦截：点浮层/字段不关弹窗；
      // 点浮层外只关浮层（第二次点击才关弹窗）。click 事件不受影响，
      // 弹窗内其他按钮照常可点、输入框照常聚焦（只停 pointerdown 传播）。
      e.stopPropagation();
      if (inPop) {
        // 焦点留在字段输入框（虚拟焦点），不让按钮抢焦点触发 FocusScope 拉回
        if ((t as HTMLElement).closest?.("button")) e.preventDefault();
        return;
      }
      if (inRoot) return;
      entry.close(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isTop()) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        entry.close(true);
      } else if (e.key === "Tab") {
        entry.close(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown, true);
      const i = popStack.indexOf(entry);
      if (i >= 0) popStack.splice(i, 1);
    };
  }, [open, rootRef, popRef]);
}

/** 浮层 portal 目标：优先弹窗根节点（见文件头说明），否则 body */
function useGlassPortal(
  open: boolean,
  anchorRef: React.RefObject<HTMLElement | null>
): HTMLElement | null {
  const [target, setTarget] = React.useState<HTMLElement | null>(null);
  React.useLayoutEffect(() => {
    if (!open) return;
    const dialog = anchorRef.current?.closest<HTMLElement>('[role="dialog"]');
    setTarget(dialog ?? document.body);
  }, [open, anchorRef]);
  return open ? target : null;
}

/**
 * 浮层定位：字段下方左对齐，右溢出贴边，下方不足翻上，滚动/缩放跟随。
 * portal 在弹窗内时用 absolute（坐标相对弹窗根节点，弹窗 transform/
 * 键盘上移时浮层随之移动）；portal 在 body 时用 fixed。
 */
function useAnchoredStyle(
  open: boolean,
  anchorRef: React.RefObject<HTMLElement | null>,
  popRef: React.RefObject<HTMLElement | null>,
  width: number | "anchor",
  portalTarget: HTMLElement | null,
  deps: unknown[] = []
): React.CSSProperties {
  const [style, setStyle] = React.useState<React.CSSProperties>({
    position: "fixed",
    left: 0,
    top: 0,
    visibility: "hidden",
  });
  React.useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const anchor = anchorRef.current;
      const pop = popRef.current;
      if (!anchor || !pop) return;
      const r = anchor.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const w = Math.min(width === "anchor" ? r.width : width, vw - 16);
      let left = r.left;
      if (left + w > vw - 8) left = vw - 8 - w;
      if (left < 8) left = 8;
      const naturalH = pop.scrollHeight || pop.offsetHeight || 320;
      const below = vh - r.bottom - 10;
      const above = r.top - 10;
      const flipUp = below < naturalH && above > below;
      const maxHeight = Math.max(180, Math.min(naturalH, flipUp ? above : below));
      const inDialog = !!portalTarget && portalTarget !== document.body;
      const host = inDialog ? portalTarget.getBoundingClientRect() : null;
      const next: React.CSSProperties = {
        position: inDialog ? "absolute" : "fixed",
        width: w,
        left: host ? left - host.left : left,
        maxHeight,
        visibility: "visible",
        ...(flipUp
          ? {
              bottom: host
                ? host.bottom - r.top + 8
                : Math.min(vh - r.top + 8, vh - maxHeight - 8),
            }
          : {
              top: host
                ? Math.max(8, Math.min(r.bottom + 8, vh - maxHeight - 8)) - host.top
                : Math.max(8, Math.min(r.bottom + 8, vh - maxHeight - 8)),
            }),
      };
      // 滚动跟随高频触发：位置没变不 setState，避免渲染-滚动事件互相激发
      setStyle((prev) =>
        prev.left === next.left && prev.top === next.top && prev.bottom === next.bottom &&
        prev.width === next.width && prev.maxHeight === next.maxHeight &&
        prev.visibility === next.visibility
          ? prev
          : next
      );
    };
    place();
    const raf = requestAnimationFrame(place);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, width, portalTarget, ...deps]);
  return style;
}

/* ------------------------------------------------------------------ */
/* 字段外壳                                                            */
/* ------------------------------------------------------------------ */

function FieldShell({
  open,
  invalid,
  icon,
  caretLabel,
  onCaret,
  showCaret = true,
  children,
}: {
  open: boolean;
  invalid?: boolean;
  icon?: React.ReactNode;
  caretLabel: string;
  onCaret: () => void;
  showCaret?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "s-glass-field",
        open && "s-glass-field-open",
        invalid && "s-glass-field-invalid"
      )}
    >
      {icon}
      {children}
      {showCaret && (
        <button
          type="button"
          aria-label={caretLabel}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={onCaret}
          /* 视觉 36，hit-target 伪元素把触控命中区扩到 ≥44（触屏靠它开浮层） */
          className="s-glass-caret hit-target"
        >
          <CaretDown
            size={16}
            weight="regular"
            aria-hidden
            className={cn("transition-transform duration-200", open && "rotate-180")}
          />
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 年/月迷你下拉（月历跳转）                                           */
/* ------------------------------------------------------------------ */

interface MiniOption {
  value: string;
  label: string;
  disabled?: boolean;
}

function MiniSelect({
  value,
  label,
  options,
  onChange,
  ariaLabel,
  menuWidth,
}: {
  value: string;
  label: string;
  options: MiniOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  menuWidth: number;
}) {
  const [open, setOpen] = React.useState(false);
  const [highlight, setHighlight] = React.useState(0);
  const rootRef = React.useRef<HTMLSpanElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const itemRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());
  const portalTarget = useGlassPortal(open, rootRef);
  const style = useAnchoredStyle(open, rootRef, menuRef, menuWidth, portalTarget);
  usePopoverDismiss(open, rootRef, menuRef, () => setOpen(false));

  const openMenu = () => {
    const idx = Math.max(0, options.findIndex((o) => o.value === value));
    setHighlight(idx);
    setOpen(true);
  };
  const pick = (opt: MiniOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
  };

  // 打开后把选中项滚到菜单中央（只滚菜单内部）
  React.useEffect(() => {
    if (!open) return;
    const el = itemRefs.current.get(value);
    const menu = menuRef.current;
    if (el && menu) {
      const center = () => {
        menu.scrollTop = Math.max(0, el.offsetTop - menu.clientHeight / 2 + el.offsetHeight / 2);
      };
      center();
      requestAnimationFrame(center);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // 键盘：本菜单在浮层栈顶时接管方向键/Enter（window 捕获，先于字段输入框）
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (popStack[popStack.length - 1]?.pop() !== menuRef.current) return;
      const move = (delta: number) => {
        let next = highlight + delta;
        while (next >= 0 && next < options.length && options[next].disabled) next += delta;
        if (next < 0 || next >= options.length) return;
        setHighlight(next);
        const el = itemRefs.current.get(options[next].value);
        const menu = menuRef.current;
        if (el && menu) {
          if (el.offsetTop < menu.scrollTop + 6) menu.scrollTop = el.offsetTop - 6;
          else if (el.offsetTop + el.offsetHeight > menu.scrollTop + menu.clientHeight - 6)
            menu.scrollTop = el.offsetTop + el.offsetHeight - menu.clientHeight + 6;
        }
      };
      if (e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); move(-1); }
      else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault(); e.stopPropagation();
        if (options[highlight]) pick(options[highlight]);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, highlight, options]);

  return (
    <span ref={rootRef} className="relative inline-flex shrink-0">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openMenu())}
        className="s-glass-mini"
      >
        {label}
        <CaretDown
          size={12}
          weight="regular"
          aria-hidden
          className={cn("opacity-70 transition-transform duration-200", open && "rotate-180")}
        />
      </button>
      {open &&
        portalTarget &&
        createPortal(
          <div
            ref={menuRef}
            data-glass-pop="mini"
            role="listbox"
            aria-label={ariaLabel}
            style={style}
            className="s-glass-pop s-glass-menu z-[96]"
          >
            {options.map((opt, i) => {
              const selected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  ref={(el) => {
                    if (el) itemRefs.current.set(opt.value, el);
                    else itemRefs.current.delete(opt.value);
                  }}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  disabled={opt.disabled}
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => pick(opt)}
                  className={cn(
                    "s-glass-option s-glass-option-compact",
                    i === highlight && !selected && "s-glass-option-highlight",
                    selected && "s-glass-option-selected",
                    opt.disabled && "cursor-not-allowed opacity-35"
                  )}
                >
                  <span className="min-w-0 flex-1">{opt.label}</span>
                  {selected && <Check size={15} weight="bold" aria-hidden className="shrink-0" />}
                </button>
              );
            })}
          </div>,
          portalTarget
        )}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* 月历网格（日期 / 日期时间共用）                                     */
/* ------------------------------------------------------------------ */

const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"];

function CalendarGrid({
  view,
  setView,
  selected,
  focusDate,
  max,
  onPick,
  compact = false,
}: {
  view: { y: number; m: number };
  setView: (v: { y: number; m: number }) => void;
  selected: string;
  focusDate: string;
  max?: string;
  onPick: (dateStr: string) => void;
  compact?: boolean;
}) {
  const today = todayStr();
  const maxParts = max ? parseDateStr(max) : null;
  const maxYear = maxParts ? maxParts.y : new Date().getFullYear() + 2;

  const cells = React.useMemo(() => {
    const first = new Date(view.y, view.m - 1, 1);
    const lead = (first.getDay() + 6) % 7; // 周一为一周之首
    const start = new Date(view.y, view.m - 1, 1 - lead);
    return Array.from({ length: 42 }, (_, i) => {
      const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      return {
        str: fmtDate(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()),
        y: dt.getFullYear(),
        m: dt.getMonth() + 1,
        day: dt.getDate(),
        inMonth: dt.getMonth() === view.m - 1,
      };
    });
  }, [view]);

  const shiftMonth = (delta: number) => {
    const dt = new Date(view.y, view.m - 1 + delta, 1);
    setView({ y: dt.getFullYear(), m: dt.getMonth() + 1 });
  };
  const atMaxMonth = !!maxParts && view.y * 12 + view.m >= maxParts.y * 12 + maxParts.m;
  const years = React.useMemo(() => {
    const from = Math.min(maxYear - 20, view.y);
    const to = Math.max(maxYear, view.y);
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  }, [maxYear, view.y]);

  return (
    <div>
      <div className="flex items-center gap-1 pb-1.5">
        <button
          type="button"
          aria-label="上个月"
          onClick={() => shiftMonth(-1)}
          className="s-glass-nav-btn"
        >
          <CaretLeft size={16} weight="regular" aria-hidden />
        </button>
        <MiniSelect
          ariaLabel="年份"
          menuWidth={112}
          value={String(view.y)}
          label={`${view.y}年`}
          onChange={(v) => setView({ y: Number(v), m: view.m })}
          options={years.map((y) => ({ value: String(y), label: `${y}年` }))}
        />
        <MiniSelect
          ariaLabel="月份"
          menuWidth={92}
          value={String(view.m)}
          label={`${view.m}月`}
          onChange={(v) => setView({ y: view.y, m: Number(v) })}
          options={Array.from({ length: 12 }, (_, i) => i + 1).map((m) => ({
            value: String(m),
            label: `${m}月`,
            disabled: !!maxParts && view.y === maxParts.y && m > maxParts.m,
          }))}
        />
        <button
          type="button"
          aria-label="下个月"
          disabled={atMaxMonth}
          onClick={() => shiftMonth(1)}
          className="s-glass-nav-btn"
        >
          <CaretRight size={16} weight="regular" aria-hidden />
        </button>
        {/* compact（日期时间浮层，右侧还有时/分列）：窄屏头部放不下
            「今天」，会与时列标签重叠挤压（360 实测），隐藏之；
            页脚「现在」可达同样效果。日期浮层非 compact 保留。 */}
        {!compact && (
          <button
            type="button"
            disabled={!!max && today > max}
            onClick={() => onPick(today)}
            className="s-glass-pop-btn ml-auto"
          >
            今天
          </button>
        )}
      </div>

      <div className="grid grid-cols-7" aria-hidden>
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="py-1 text-center text-[11px] font-semibold text-s-grey-700"
          >
            {w}
          </div>
        ))}
      </div>

      <div role="grid" aria-label={`${view.y}年${view.m}月`} className="grid grid-cols-7 gap-0.5">
        {cells.map((cell) => {
          const isSelected = cell.str === selected;
          const isToday = cell.str === today;
          const disabled = !!max && cell.str > max;
          return (
            <button
              key={cell.str}
              type="button"
              role="gridcell"
              tabIndex={-1}
              data-glass-day={cell.str}
              aria-selected={isSelected}
              aria-label={`${cell.y}年${cell.m}月${cell.day}日`}
              disabled={disabled}
              onClick={() => onPick(cell.str)}
              className={cn(
                "s-glass-cell",
                compact && "s-glass-cell-compact",
                !cell.inMonth && "s-glass-cell-out",
                isToday && !isSelected && "s-glass-cell-today",
                isSelected && "s-glass-cell-selected",
                cell.str === focusDate && !isSelected && "s-glass-cell-focused"
              )}
            >
              {cell.day}
              {isToday && <span className="s-glass-today-dot" aria-hidden />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 月历键盘导航（虚拟焦点）：返回 true 表示已处理 */
function handleCalendarKeys(
  e: React.KeyboardEvent,
  focusDate: string,
  setFocusDate: (s: string) => void,
  setView: (v: { y: number; m: number }) => void,
  max?: string
): boolean {
  const move = (deltaDays: number) => {
    let next = shiftDateStr(focusDate, deltaDays);
    if (max && next > max) next = max;
    setFocusDate(next);
    const p = parseDateStr(next)!;
    setView({ y: p.y, m: p.m });
  };
  const shiftMonths = (delta: number) => {
    const p = parseDateStr(focusDate) ?? parseDateStr(todayStr())!;
    const dt = new Date(p.y, p.m - 1 + delta, p.d);
    let next = fmtDate(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
    if (max && next > max) next = max;
    setFocusDate(next);
    const np = parseDateStr(next)!;
    setView({ y: np.y, m: np.m });
  };
  switch (e.key) {
    case "ArrowLeft": e.preventDefault(); move(-1); return true;
    case "ArrowRight": e.preventDefault(); move(1); return true;
    case "ArrowUp": e.preventDefault(); move(-7); return true;
    case "ArrowDown": e.preventDefault(); move(7); return true;
    case "PageUp": e.preventDefault(); shiftMonths(e.shiftKey ? -12 : -1); return true;
    case "PageDown": e.preventDefault(); shiftMonths(e.shiftKey ? 12 : 1); return true;
    case "Home": {
      e.preventDefault();
      const p = parseDateStr(focusDate);
      if (p) move(-((new Date(p.y, p.m - 1, p.d).getDay() + 6) % 7));
      return true;
    }
    case "End": {
      e.preventDefault();
      const p = parseDateStr(focusDate);
      if (p) move(6 - ((new Date(p.y, p.m - 1, p.d).getDay() + 6) % 7));
      return true;
    }
    default:
      return false;
  }
}

/* ------------------------------------------------------------------ */
/* GlassDateField：日期（YYYY-MM-DD，可键入 + 月历）                   */
/* ------------------------------------------------------------------ */

export function GlassDateField({
  id,
  value,
  onChange,
  max,
  ariaLabel,
  className,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** 最大可选日期 YYYY-MM-DD（之后禁用，如体成分记录不能选未来） */
  max?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  const [editing, setEditing] = React.useState(false);
  const [invalid, setInvalid] = React.useState(false);
  const today = todayStr();
  const base = parseDateStr(value) ?? parseDateStr(today)!;
  const [view, setView] = React.useState({ y: base.y, m: base.m });
  const [focusDate, setFocusDate] = React.useState(value || today);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const popRef = React.useRef<HTMLDivElement>(null);
  const portalTarget = useGlassPortal(open, rootRef);
  const style = useAnchoredStyle(open, rootRef, popRef, 320, portalTarget, [view]);

  const [prevValue, setPrevValue] = React.useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (!editing) setDraft(value);
  }

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) inputRef.current?.focus();
  };
  usePopoverDismiss(open, rootRef, popRef, close);

  const openCalendar = () => {
    const b = parseDateStr(value) ?? parseDateStr(today)!;
    setView({ y: b.y, m: b.m });
    setFocusDate(value || today);
    setOpen(true);
  };

  const flashInvalid = () => {
    setInvalid(true);
    window.setTimeout(() => setInvalid(false), 900);
  };

  /** 提交键入值：合法才回调，非法/超 max 回退并标红，不提交坏值 */
  const commitDraft = (): boolean => {
    const text = draft.trim();
    if (text === value) return true;
    const parsed = parseDateStr(text);
    if (parsed && (!max || text <= max)) {
      onChange(fmtDate(parsed.y, parsed.m, parsed.d));
      return true;
    }
    setDraft(value);
    flashInvalid();
    return false;
  };

  const pick = (dateStr: string) => {
    onChange(dateStr);
    setDraft(dateStr);
    close(true);
  };

  return (
    <div ref={rootRef} className={cn("relative min-w-0", className)}>
      <FieldShell
        open={open}
        invalid={invalid}
        caretLabel="打开日历选择日期"
        onCaret={() => {
          if (open) close(false);
          else {
            openCalendar();
            inputRef.current?.focus();
          }
        }}
        icon={
          <CalendarBlank
            size={17}
            weight="regular"
            aria-hidden
            className="s-glass-field-icon"
          />
        }
      >
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-label={ariaLabel}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={id ? `${id}-pop` : undefined}
          placeholder="YYYY-MM-DD"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={() => setEditing(true)}
          onBlur={() => {
            setEditing(false);
            commitDraft();
          }}
          onClick={() => {
            // 鼠标点击字段即弹月历（保留输入焦点可键入）；触摸点击只聚焦键入，
            // 点右侧日历钮弹月历，避免软键盘与月历抢屏
            if (!open && window.matchMedia("(pointer: fine)").matches) openCalendar();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (draft.trim() !== value) {
                if (commitDraft()) close(false);
              } else if (open) {
                pick(focusDate);
              }
            } else if (e.key === "ArrowDown" && !open) {
              e.preventDefault();
              openCalendar();
            } else if (open) {
              handleCalendarKeys(e, focusDate, setFocusDate, setView, max);
            }
          }}
        />
      </FieldShell>

      {open &&
        portalTarget &&
        createPortal(
          <div
            ref={popRef}
            id={id ? `${id}-pop` : undefined}
            data-glass-pop="date"
            role="dialog"
            aria-label="选择日期"
            style={style}
            className="s-glass-pop z-[90] flex flex-col overflow-hidden p-3"
          >
            <div className="min-h-0 overflow-y-auto">
              <CalendarGrid
                view={view}
                setView={setView}
                selected={value}
                focusDate={focusDate}
                max={max}
                onPick={pick}
              />
            </div>
            <div className="mt-2 flex shrink-0 items-center justify-between border-t border-[color:var(--s-mat-hairline)] px-1 pt-2">
              <span className="text-xs text-s-grey-700">
                已选 <span className="tabular-nums text-s-grey-900">{value || "—"}</span>
              </span>
              <span className="text-[11px] text-s-grey-700">可直接键入 YYYY-MM-DD</span>
            </div>
          </div>,
          portalTarget
        )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* GlassDateTimeField：日期时间（YYYY-MM-DDTHH:mm，月历 + 时/分列）   */
/* ------------------------------------------------------------------ */

function parseDateTimeValue(v: string): { date: string; hour: number; minute: number } | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(v);
  if (!match || !parseDateStr(match[1])) return null;
  const hour = Number(match[2]);
  const minute = Number(match[3]);
  if (hour > 23 || minute > 59) return null;
  return { date: match[1], hour, minute };
}

function TimeColumn({
  label,
  values,
  selected,
  dataKind,
  onPick,
}: {
  label: string;
  values: number[];
  selected: number;
  dataKind: "hour" | "minute";
  onPick: (v: number) => void;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="pb-1 text-center text-[11px] font-semibold text-s-grey-700">{label}</div>
      <div data-glass-time-col={dataKind} className="s-glass-time-col min-h-0 flex-1">
        {values.map((v) => (
          <button
            key={v}
            type="button"
            tabIndex={-1}
            aria-label={`${label} ${pad(v)}`}
            aria-pressed={v === selected}
            {...{ [`data-glass-${dataKind}`]: v }}
            onClick={() => onPick(v)}
            className={cn("s-glass-time-item", v === selected && "s-glass-time-item-selected")}
          >
            {pad(v)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function GlassDateTimeField({
  id,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  id?: string;
  /** YYYY-MM-DDTHH:mm */
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
}) {
  const parsed = parseDateTimeValue(value);
  const display = parsed ? `${parsed.date} ${pad(parsed.hour)}:${pad(parsed.minute)}` : value.replace("T", " ");
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(display);
  const [editing, setEditing] = React.useState(false);
  const [invalid, setInvalid] = React.useState(false);
  const today = todayStr();
  const base = parseDateStr(parsed?.date ?? "") ?? parseDateStr(today)!;
  const [view, setView] = React.useState({ y: base.y, m: base.m });
  const [focusDate, setFocusDate] = React.useState(parsed?.date || today);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const popRef = React.useRef<HTMLDivElement>(null);
  const portalTarget = useGlassPortal(open, rootRef);
  const style = useAnchoredStyle(open, rootRef, popRef, 392, portalTarget, [view]);

  const [prevValue, setPrevValue] = React.useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (!editing) setDraft(display);
  }

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) inputRef.current?.focus();
  };
  usePopoverDismiss(open, rootRef, popRef, close);

  const openPicker = () => {
    const b = parseDateStr(parsed?.date ?? "") ?? parseDateStr(today)!;
    setView({ y: b.y, m: b.m });
    setFocusDate(parsed?.date || today);
    setOpen(true);
  };

  // 打开时时/分列滚到选中项居中（只滚列内部）
  React.useEffect(() => {
    if (!open || !parsed) return;
    const center = () => {
      const pop = popRef.current;
      if (!pop) return;
      for (const kind of ["hour", "minute"] as const) {
        const col = pop.querySelector<HTMLElement>(`[data-glass-time-col='${kind}']`);
        const item = pop.querySelector<HTMLElement>(
          `[data-glass-${kind}='${kind === "hour" ? parsed.hour : parsed.minute}']`
        );
        if (col && item) {
          col.scrollTop = Math.max(0, item.offsetTop - col.offsetTop - col.clientHeight / 2 + item.offsetHeight / 2);
        }
      }
    };
    center();
    const raf = requestAnimationFrame(center);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const flashInvalid = () => {
    setInvalid(true);
    window.setTimeout(() => setInvalid(false), 900);
  };

  /** 提交键入值（YYYY-MM-DD HH:mm，T 分隔亦可）：合法才回调，非法回退标红 */
  const commitDraft = (): boolean => {
    const text = draft.trim().replace(" ", "T");
    if (text === value) return true;
    const p = parseDateTimeValue(text);
    if (p) {
      onChange(`${p.date}T${pad(p.hour)}:${pad(p.minute)}`);
      return true;
    }
    setDraft(display);
    flashInvalid();
    return false;
  };

  // 选日期/时间即同步字段文本（输入框聚焦编辑中时草稿不会自动跟随 value）
  const pickDate = (dateStr: string) => {
    setFocusDate(dateStr);
    const p = parseDateStr(dateStr)!;
    setView({ y: p.y, m: p.m });
    const hour = parsed?.hour ?? 0;
    const minute = parsed?.minute ?? 0;
    setDraft(`${dateStr} ${pad(hour)}:${pad(minute)}`);
    onChange(`${dateStr}T${pad(hour)}:${pad(minute)}`);
  };
  const pickTime = (hour: number, minute: number) => {
    const dateStr = parsed?.date || today;
    setDraft(`${dateStr} ${pad(hour)}:${pad(minute)}`);
    onChange(`${dateStr}T${pad(hour)}:${pad(minute)}`);
  };
  const pickNow = () => {
    const now = new Date();
    const dateStr = fmtDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
    setFocusDate(dateStr);
    setView({ y: now.getFullYear(), m: now.getMonth() + 1 });
    setDraft(`${dateStr} ${pad(now.getHours())}:${pad(now.getMinutes())}`);
    onChange(`${dateStr}T${pad(now.getHours())}:${pad(now.getMinutes())}`);
  };

  return (
    <div ref={rootRef} className={cn("relative min-w-0", className)}>
      <FieldShell
        open={open}
        invalid={invalid}
        caretLabel="打开日期时间选择"
        onCaret={() => {
          if (open) close(false);
          else {
            openPicker();
            inputRef.current?.focus();
          }
        }}
        icon={
          <Clock size={17} weight="regular" aria-hidden className="s-glass-field-icon" />
        }
      >
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-label={ariaLabel}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={id ? `${id}-pop` : undefined}
          placeholder="YYYY-MM-DD HH:mm"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={() => setEditing(true)}
          onBlur={() => {
            setEditing(false);
            commitDraft();
          }}
          onClick={() => {
            if (!open && window.matchMedia("(pointer: fine)").matches) openPicker();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (draft.trim().replace(" ", "T") !== value) {
                if (commitDraft()) close(false);
              } else if (open && focusDate !== parsed?.date) {
                pickDate(focusDate);
              } else if (open) {
                close(true);
              }
            } else if (e.key === "ArrowDown" && !open) {
              e.preventDefault();
              openPicker();
            } else if (open) {
              handleCalendarKeys(e, focusDate, setFocusDate, setView);
            }
          }}
        />
      </FieldShell>

      {open &&
        portalTarget &&
        createPortal(
          <div
            ref={popRef}
            id={id ? `${id}-pop` : undefined}
            data-glass-pop="datetime"
            role="dialog"
            aria-label="选择日期时间"
            style={style}
            className="s-glass-pop z-[90] flex flex-col overflow-hidden p-3"
          >
            <div className="flex min-h-0 gap-2 overflow-y-auto">
              <div className="min-w-0 flex-1">
                <CalendarGrid
                  view={view}
                  setView={setView}
                  selected={parsed?.date ?? ""}
                  focusDate={focusDate}
                  onPick={pickDate}
                  compact
                />
              </div>
              <div className="flex w-[104px] shrink-0 gap-1.5 border-l border-[color:var(--s-mat-hairline)] pl-2">
                <TimeColumn
                  label="时"
                  dataKind="hour"
                  values={Array.from({ length: 24 }, (_, i) => i)}
                  selected={parsed?.hour ?? 0}
                  onPick={(h) => pickTime(h, parsed?.minute ?? 0)}
                />
                <TimeColumn
                  label="分"
                  dataKind="minute"
                  values={Array.from({ length: 60 }, (_, i) => i)}
                  selected={parsed?.minute ?? 0}
                  onPick={(m) => pickTime(parsed?.hour ?? 0, m)}
                />
              </div>
            </div>
            <div className="mt-2 flex shrink-0 items-center gap-2 border-t border-[color:var(--s-mat-hairline)] px-1 pt-2">
              <span className="min-w-0 flex-1 truncate text-xs tabular-nums text-s-grey-700">
                已选 <span className="text-s-grey-900">{display || "—"}</span>
              </span>
              <button type="button" onClick={pickNow} className="s-glass-pop-btn">
                现在
              </button>
              <button
                type="button"
                onClick={() => close(true)}
                className="s-glass-done-btn"
              >
                完成
              </button>
            </div>
          </div>,
          portalTarget
        )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* GlassComboField：可键入 + 下拉候选（替代 datalist）                 */
/* ------------------------------------------------------------------ */

export function GlassComboField({
  id,
  value,
  onChange,
  options,
  placeholder,
  title,
  ariaLabel,
  caretLabel,
  className,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** 候选选项（只是候选，字段可自由键入任意值，datalist 语义） */
  options: string[];
  placeholder?: string;
  title?: string;
  ariaLabel?: string;
  caretLabel: string;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [showAll, setShowAll] = React.useState(false);
  const [highlight, setHighlight] = React.useState(-1);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const itemRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());

  const filtered = React.useMemo(() => {
    if (showAll || !value.trim()) return options;
    const q = value.trim().toLowerCase();
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [options, value, showAll]);

  const portalTarget = useGlassPortal(open, rootRef);
  const style = useAnchoredStyle(open, rootRef, menuRef, "anchor", portalTarget, [filtered.length]);

  const close = (refocus: boolean) => {
    setOpen(false);
    setShowAll(false);
    setHighlight(-1);
    if (refocus) inputRef.current?.focus();
  };
  usePopoverDismiss(open, rootRef, menuRef, close);

  const openMenu = (all: boolean) => {
    if (options.length === 0) return;
    setShowAll(all);
    const list = all || !value.trim()
      ? options
      : options.filter((o) => o.toLowerCase().includes(value.trim().toLowerCase()));
    const idx = list.indexOf(value);
    setHighlight(idx >= 0 ? idx : list.length > 0 ? 0 : -1);
    setOpen(true);
  };

  const pick = (opt: string) => {
    onChange(opt);
    close(true);
  };

  // 高亮项滚入菜单可视区（只滚菜单内部）
  React.useEffect(() => {
    if (!open || highlight < 0) return;
    const el = itemRefs.current.get(filtered[highlight]);
    const menu = menuRef.current;
    if (el && menu) {
      if (el.offsetTop < menu.scrollTop + 6) menu.scrollTop = el.offsetTop - 6;
      else if (el.offsetTop + el.offsetHeight > menu.scrollTop + menu.clientHeight - 6)
        menu.scrollTop = el.offsetTop + el.offsetHeight - menu.clientHeight + 6;
    }
  }, [open, highlight, filtered]);

  const listId = id ? `${id}-options` : undefined;

  return (
    <div ref={rootRef} className={cn("relative min-w-0", className)}>
      <FieldShell
        open={open}
        caretLabel={caretLabel}
        showCaret={options.length > 0}
        onCaret={() => {
          if (open) close(false);
          else {
            openMenu(true);
            inputRef.current?.focus();
          }
        }}
      >
        <input
          ref={inputRef}
          id={id}
          type="text"
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={
            open && highlight >= 0 && id ? `${id}-opt-${highlight}` : undefined
          }
          placeholder={placeholder}
          title={title}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            if (options.length > 0) {
              setShowAll(false);
              setOpen(true);
              setHighlight(0);
            }
          }}
          onClick={() => {
            if (!open && options.length > 0 && window.matchMedia("(pointer: fine)").matches)
              openMenu(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              if (!open) openMenu(true);
              else setHighlight((h) => Math.min(filtered.length - 1, h + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              if (!open) openMenu(true);
              else setHighlight((h) => Math.max(0, h - 1));
            } else if (e.key === "Enter" && open) {
              e.preventDefault();
              if (highlight >= 0 && filtered[highlight]) pick(filtered[highlight]);
              else close(false);
            }
          }}
        />
      </FieldShell>

      {open &&
        options.length > 0 &&
        portalTarget &&
        createPortal(
          <div
            ref={menuRef}
            id={listId}
            data-glass-pop="combo"
            role="listbox"
            aria-label={ariaLabel}
            style={style}
            className="s-glass-pop s-glass-menu z-[90]"
          >
            {filtered.length === 0 ? (
              <div className="px-3 py-2.5 text-[13px] text-s-grey-700">
                无匹配候选，可自由输入任意模型名
              </div>
            ) : (
              filtered.map((opt, i) => {
                const selected = opt === value;
                return (
                  <button
                    key={opt}
                    ref={(el) => {
                      if (el) itemRefs.current.set(opt, el);
                      else itemRefs.current.delete(opt);
                    }}
                    id={id ? `${id}-opt-${i}` : undefined}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    data-glass-option={opt}
                    title={opt}
                    onMouseEnter={() => setHighlight(i)}
                    onClick={() => pick(opt)}
                    className={cn(
                      "s-glass-option",
                      i === highlight && !selected && "s-glass-option-highlight",
                      selected && "s-glass-option-selected"
                    )}
                  >
                    <span className="min-w-0 flex-1 break-all leading-snug">{opt}</span>
                    {selected && <Check size={16} weight="bold" aria-hidden className="shrink-0" />}
                  </button>
                );
              })
            )}
          </div>,
          portalTarget
        )}
    </div>
  );
}
