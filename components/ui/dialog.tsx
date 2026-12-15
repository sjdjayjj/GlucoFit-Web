"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { GlassSurface } from "@pavlonekrasov/liquid-glass-web";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { useIsNarrow } from "@/lib/chart-theme";
import { useIsDark } from "@/lib/use-is-dark";
import { cn } from "@/lib/utils";


const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

/* 遮罩：压暗 + 与表面层同级磨砂（blur 16 / saturate 1.6）。
   第十一轮：此前只有 bg-black/60 压暗、无模糊，背景文字锐利可读；
   加磨砂并加深一档，弹窗打开全程（入场 + 稳定态）背景不可读。
   reduced-transparency 下由 globals.css .s-dialog-overlay 改为更不透明。 */
const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => {
  // 关弹窗残影修复：新玻璃引擎（liquid-glass）按宿主背后的 DOM 快照折射，
  // 只在主题切换 / 窗口 resize 时重拍快照。弹窗打开期间卡片快照拍进了
  // 压暗遮罩 + 弹窗按钮，关闭后不重拍，主页卡片整体变灰、残留按钮虚影，
  // 滚动才恢复。遮罩卸载（退场动画结束）后派发一次 resize，
  // 触发引擎 invalidateAll 重拍；页面自身的 resize 监听只重算弹窗视口，
  // 无副作用。
  React.useEffect(() => {
    // 关弹窗滚动跳动修复：Radix 锁滚动/恢复焦点会把页面滚到别处，
    // 打开时记下 scrollY，卸载后若被改动则瞬时恢复（不触发平滑滚动）。
    const savedY = window.scrollY;
    return () => {
      window.setTimeout(() => {
        if (Math.abs(window.scrollY - savedY) > 2) {
          window.scrollTo({ top: savedY, behavior: "instant" as ScrollBehavior });
        }
        window.dispatchEvent(new Event("resize"));
      }, 60);
    };
  }, []);
  return (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      // 第十轮：入场起始透明度抬高（原 fade-in-0 从 0 淡入，动画瞬间
      // 遮罩太薄、背景文字透出）；0.55 起步 + 200ms 不变，不迟钝。
      "s-dialog-overlay fixed inset-0 z-50 bg-black/65 backdrop-blur-[16px] backdrop-saturate-[1.6] duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:[--tw-enter-opacity:0.65]",
      className
    )}
    {...props}
  />
  );
});
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

/**
 * 设备自适应弹窗（Smartisan 规格）：
 * - 移动端（<sm）：底部菜单（Bottom Sheet），顶部圆角 20px，上滑 300ms
 * - 桌面端（≥sm）：对话框居中浮层，圆角 12px，卡片 0.88 缩放弹入
 *
 * 键盘安全：
 * - 高度上限走 CSS 变量 --sheet-max-h（由 visualViewport 实时写入，默认 85svh），
 *   不依赖 dvh（dvh 不感知软键盘）。
 * - 底部偏移走 --sheet-bottom = 布局视口高 - 可视视口高 - 可视视口偏移，
 *   键盘弹出时整体上移，保证「保存」按钮始终可达。
 */
const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, style, ...props }, ref) => {
  const contentRef = React.useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = React.useState<{
    maxHeight: number;
    bottomOffset: number;
  } | null>(null);

  const setContentRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      contentRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  React.useEffect(() => {
    const vv = window.visualViewport;
    const update = () => {
      const visible = vv ? vv.height : window.innerHeight;
      const offset = vv
        ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
        : 0;
      const next = {
        // 以布局视口为上限，避免移动端缩放时 visualViewport 虚高导致弹窗超出屏幕
        maxHeight: Math.min(
          Math.round(visible * 0.85),
          Math.round(window.innerHeight * 0.85)
        ),
        bottomOffset: Math.round(offset),
      };
      setViewport((prev) =>
        prev && prev.maxHeight === next.maxHeight && prev.bottomOffset === next.bottomOffset
          ? prev
          : next
      );
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
    };
  }, []);

  // 输入框聚焦后滚进可视区（键盘弹出会压缩可视高度）
  React.useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || !el.contains(target)) return;
      const isField =
        /^(input|textarea|select)$/i.test(target.tagName) || target.isContentEditable;
      if (!isField) return;
      window.setTimeout(() => {
        target.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 300);
    };
    el.addEventListener("focusin", onFocusIn);
    return () => el.removeEventListener("focusin", onFocusIn);
  }, []);

  const sheetStyle = viewport
    ? ({
        ...style,
        "--sheet-max-h": `${viewport.maxHeight}px`,
        "--sheet-bottom": `${viewport.bottomOffset}px`,
      } as React.CSSProperties)
    : style;

  // 移动端底部菜单（<640px）顶部圆角 20px、底部直角；桌面端 12px 全圆角。
  // 玻璃面圆角需与外壳一致，否则玻璃边缘与面板边缘错开。
  const narrow = useIsNarrow(639);
  const isDark = useIsDark();

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={setContentRef}
        style={sheetStyle}
        className={cn(
          // 根元素只负责定位/尺寸/开关动画，本身透明、不画背景边框阴影
          //（玻璃面的外阴影若被根的 overflow-hidden 裁掉会丢 elevation）；
          // 视觉面板由内嵌的 GlassSurface 提供。
          "fixed inset-x-0 bottom-[var(--sheet-bottom)] z-50 mx-auto flex max-h-[var(--sheet-max-h)] w-full flex-col overscroll-contain duration-200 [--sheet-bottom:0px] [--sheet-max-h:85svh]",
          // 第十轮：入场起始透明度 0.85（原 fade-in-0 从 0 淡入，打开瞬间
          // 弹窗体磨砂未建立、背景文字短暂透出）；缩放/上滑动画与时长不变。
          "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:[--tw-enter-opacity:0.92] data-[state=open]:slide-in-from-bottom-[100%] data-[state=closed]:slide-out-to-bottom-[100%]",
          "sm:inset-x-auto sm:bottom-auto sm:left-[50%] sm:top-[50%] sm:max-h-[85vh] sm:w-[520px] sm:max-w-[calc(100vw-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:data-[state=open]:slide-in-from-bottom-0 sm:data-[state=closed]:slide-out-to-bottom-0 sm:data-[state=open]:zoom-in-90 sm:data-[state=closed]:zoom-out-90",
          className
        )}
        {...props}
      >
        {/* 弹窗玻璃外壳：比卡片更不透明（frost 3），因为弹窗标题/描述是小字号
            深灰文字，太透的面板会让背后页面透进来、对比度掉到 WCAG AA 以下；
            玻璃体色要跟随主题：遮罩是 rgba(0,0,0,.6)，深色墨色体（默认
            #0e121c）叠加在暗遮罩上会把面板压成中灰、深灰文字看不清，所以浅色
            主题用白色体（bodyOpacity 0.55，磨砂白玻璃、深字高对比）；深色主题
            保持默认深色体 0.28，浅字（#e8e8e8）在深面板上对比足够。
            interactive=false（弹窗不是控件，避免缩放弹入动画与按压形变打架）；
            表单输入框等内容本身保持实色。 */}
        <GlassSurface
          variant="regular"
          applyScrim={false}
          interactive={false}
          radius={narrow ? "28px 28px 0px 0px" : 24}
          refraction={1.2}
          frost={16}
          optics={{
            tintColor: isDark ? "#171f35" : "#ffffff",
            bodyOpacity: isDark ? 0.84 : 0.9,
            edgeRingAlpha: 0.35,
            specular: 0.9,
            foreground: isDark ? "light" : "dark",
            shadeAlpha: 0.06,
          }}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-s-grey-900 sm:p-6 sm:pb-6"
        >
          {children}
        </GlassSurface>
        <DialogPrimitive.Close className="s-icon-btn absolute right-3 top-3 z-20 hit-target focus:outline-none focus-visible:ring-2 focus-visible:ring-s-blue-200 disabled:pointer-events-none sm:right-4 sm:top-4">
          <SIcon name="close" size={18} />
          <span className="sr-only">关闭</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      // 移动端：标题区吸顶，长表单滚动时标题常驻（底色透明，玻璃面提供底座）
      "s-dialog-bar relative top-0 z-10 -mx-5 -mt-5 flex shrink-0 flex-col justify-center rounded-t-s-sheet px-5 text-center",
      "[&>h2]:-mx-5 [&>h2]:flex [&>h2]:min-h-14 [&>h2]:items-center [&>h2]:justify-center [&>h2]:border-b [&>h2]:border-[var(--s-mat-hairline)] [&>h2]:px-12 [&>h2]:py-2 [&>h2]:text-center [&>h2+p]:pb-3",
      "sm:static sm:-mx-6 sm:-mt-6 sm:rounded-t-s-dialog sm:px-6 sm:[&>h2]:-mx-6 sm:[&>h2]:px-6",
      className
    )}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      // 移动端：操作区吸底（负外边距盖住弹窗内边距，视觉尺寸不变；底色透明）
      "s-dialog-bar relative bottom-0 z-10 -mx-5 -mb-5 flex min-h-[54px] shrink-0 flex-col-reverse justify-center gap-2 rounded-b-none border-t border-[var(--s-mat-hairline)] px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3",
      "sm:static sm:-mx-6 sm:-mb-6 sm:min-h-[64px] sm:flex-row sm:items-center sm:justify-end sm:rounded-b-s-dialog sm:px-6 sm:pb-4 sm:pt-3",
      className
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogBody = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      // 玻璃引擎的 canvas 按设计比宿主宽（阴影/膨胀/拉伸出血室，实测全宽
      // 输入框 +60px/侧、分段 +16px/侧），祖先无裁剪时撑大横向可滚动区；
      // overflow-y-auto 会让 overflow-x 的 visible 计算成 auto，于是弹窗
      // 底部出现横向滚动条。出血本就被滚动容器 padding box 裁掉、从不
      // 可见：overflow-x-clip 去掉滚动机制（不用 hidden，避免 focus
      // scrollIntoView 把内容横向滚偏），直接子元素 contain:paint 再让
      // 出血不计入 scrollWidth（实测 530→470=clientWidth），视觉零变化。
      "s-dialog-scroll -my-3.5 flex min-h-0 flex-1 flex-col gap-4 overflow-x-clip overflow-y-auto overscroll-contain py-3.5 [&>*]:[contain:paint]",
      className
    )}
    {...props}
  />
);
DialogBody.displayName = "DialogBody";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg font-bold leading-snug tracking-tight text-s-grey-900",
      className
    )}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn(
      "text-sm leading-6 text-s-grey-700",
      className
    )}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
