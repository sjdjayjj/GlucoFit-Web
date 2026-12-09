import * as React from "react";
import { cn } from "@/lib/utils";

/** Smartisan 多行输入：与 Text Field 同一套描边 / 内凹 / 聚焦规则。 */
const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "s-inset-field flex min-h-[72px] w-full rounded-s-md border-s-md border-s-grey-400 bg-s-white px-3 py-2 text-sm text-s-grey-900 placeholder:text-s-text-placeholder focus-visible:border-s-blue-200 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
