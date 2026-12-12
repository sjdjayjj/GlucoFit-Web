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
        "s-field flex min-h-[80px] resize-y disabled:cursor-not-allowed disabled:opacity-40",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
