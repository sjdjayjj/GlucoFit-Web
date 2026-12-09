"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

/* Smartisan 遮罩：纯 rgba(0,0,0,.6)，无毛玻璃 */
const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/60 duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
));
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

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={setContentRef}
        style={sheetStyle}
        className={cn(
          "fixed inset-x-0 bottom-[var(--sheet-bottom)] z-50 mx-auto flex max-h-[var(--sheet-max-h)] w-full flex-col gap-4 overflow-hidden overscroll-contain rounded-t-s-sheet border-s-md border-b-0 border-s-grey-400 bg-s-sheet-body p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] duration-200 [--sheet-bottom:0px] [--sheet-max-h:85svh]",
          "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-[100%] data-[state=closed]:slide-out-to-bottom-[100%]",
          "sm:inset-x-auto sm:bottom-auto sm:left-[50%] sm:top-[50%] sm:max-h-[85vh] sm:w-[368px] sm:max-w-[calc(100vw-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-s-dialog sm:border-b-s-md sm:bg-s-white sm:p-6 sm:pb-6 sm:data-[state=open]:slide-in-from-bottom-0 sm:data-[state=closed]:slide-out-to-bottom-0 sm:data-[state=open]:zoom-in-90 sm:data-[state=closed]:zoom-out-90",
          className
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center text-s-icon focus:outline-none focus-visible:ring-2 focus-visible:ring-s-blue-200 disabled:pointer-events-none active:opacity-60 sm:right-4 sm:top-4">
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
      // 移动端：标题区吸顶，长表单滚动时标题常驻
      "relative top-0 z-10 -mx-5 -mt-5 flex shrink-0 flex-col justify-center rounded-t-s-sheet bg-s-sheet-body px-5 text-center",
      "[&>h2]:-mx-5 [&>h2]:flex [&>h2]:h-12 [&>h2]:items-center [&>h2]:justify-center [&>h2]:border-b [&>h2]:border-s-grey-200 [&>h2]:px-5 [&>h2]:text-center [&>h2+p]:pb-3",
      "sm:static sm:-mx-6 sm:-mt-6 sm:rounded-t-s-dialog sm:bg-s-white sm:px-6 sm:[&>h2]:-mx-6 sm:[&>h2]:px-6",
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
      // 移动端：操作区吸底（负外边距盖住弹窗内边距，视觉尺寸不变）
      "relative bottom-0 z-10 -mx-5 -mb-5 flex min-h-[54px] shrink-0 flex-col-reverse justify-center gap-2 rounded-b-none border-t border-s-grey-200 bg-s-dialog-action px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3",
      "sm:static sm:-mx-6 sm:-mb-6 sm:min-h-[54px] sm:flex-row sm:items-center sm:justify-end sm:rounded-b-s-dialog sm:px-6 sm:pb-3 sm:pt-0",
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
      "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain",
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
      "text-[18px] font-bold leading-snug text-s-grey-800",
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
      "text-[16px] leading-6 text-s-grey-700",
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
