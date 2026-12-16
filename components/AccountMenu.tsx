"use client";

import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { SIcon } from "@/components/ui/smartisan/s-icon";

/**
 * 移动端账户菜单（官方 Liquid Glass GlassDropdownMenu）：
 * 邮箱 + 退出登录收进首字母头像，菜单与触发钮同体玻璃（GlassPopup）。
 * 触发钮用官方玻璃按钮并以 class 收成顶栏同款 34px 圆钮 + hit-target
 * 扩到 44px 命中区；菜单项 min-h-11 保证 44px 触控。
 * 桌面端仍是邮箱 pill + 退出图标钮（page.tsx），不走这里。
 */
export function AccountMenu({
  email,
  onSignOut,
}: {
  email: string;
  onSignOut: () => void;
}) {
  return (
    <GlassDropdownMenu>
      <GlassDropdownMenuTrigger
        aria-label={`账户 ${email}`}
        title={email}
        className="glass-account-trigger hit-target !h-[34px] !w-[34px] !px-0 text-xs font-bold uppercase"
      >
        {email.trim().charAt(0) || "U"}
      </GlassDropdownMenuTrigger>
      <GlassDropdownMenuContent align="end" className="w-56">
        <div
          className="truncate px-3.5 py-2 text-xs font-normal text-s-grey-700"
          title={email}
        >
          {email}
        </div>
        <GlassDropdownMenuSeparator />
        <GlassDropdownMenuItem
          destructive
          className="min-h-11 text-[13px]"
          onSelect={onSignOut}
        >
          <SIcon name="sign-in" size={16} className="rotate-180" />
          退出登录
        </GlassDropdownMenuItem>
      </GlassDropdownMenuContent>
    </GlassDropdownMenu>
  );
}
