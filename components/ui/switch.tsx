"use client";

import { Switch as GlassSwitch } from "@/components/liquid-glass/controls/Switch";
import { cn } from "@/lib/utils";

/**
 * 开关行（官方 Liquid Glass controls/Switch，WebGL2 真折射、静止停帧）：
 * 官方组件无 className / aria-label 入口，可访问名只能来自其 label，
 * 故整行（标题 + 说明 + 开关）都由官方组件渲染，labelSide=left 把
 * 文字放左侧；行宽撑满与字号对齐由 globals.css 的 .glass-switch-row
 * 规则完成（props/class 定制，上游文件零修改）。
 * 轨道开色用全站 accent #3563e8；md 尺寸 64×28，整行 min-height 44
 * 且 label 可点，触控目标达标。
 */
export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
  className,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("glass-switch-row w-full", className)}>
      <GlassSwitch
        checked={checked}
        onChange={onCheckedChange}
        label={label}
        description={description}
        labelSide="left"
        size="md"
        color="#3563e8"
        disabled={disabled}
      />
    </div>
  );
}
