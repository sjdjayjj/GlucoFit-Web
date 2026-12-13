"use client";

import { useRef, useState } from "react";
import { SIcon } from "@/components/ui/smartisan/s-icon";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAISettingsStore, useGlucoFitStore } from "@/lib/storage";
import { planMealScript } from "@/lib/ai-client";
import { downscaleImageFile } from "@/lib/image";
import type { PreMealPlanResult } from "@/types/v3";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/smartisan/empty-state";

/**
 * v3.0 吃前扫一扫：菜单排雷与 10 秒进食战术剧本生成器。
 * AI 介入节点前移至"动筷子前的 10 秒钟"。
 */
export function PreMealRadar() {
  const aiSettings = useAISettingsStore((s) => s.aiSettings);
  const carbFistLimit = useGlucoFitStore(
    (s) => s.weeklySchedule?.carbFistLimitPerMeal ?? 1
  );
  const fileRef = useRef<HTMLInputElement>(null);

  const [menuText, setMenuText] = useState("");
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PreMealPlanResult | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await downscaleImageFile(file);
      setImageUrl(dataUrl);
    } catch {
      setError("图片处理失败，请重试");
    }
  };

  const handlePlan = async () => {
    if (!aiSettings.baseUrl || !aiSettings.apiKey || !aiSettings.model) {
      setError("请先在「设置 → AI 模型 (BYOK)」中配置 API");
      return;
    }
    if (!menuText.trim() && !imageUrl) {
      setError("请输入菜单文字，或上传外卖/菜单/食物照片");
      return;
    }
    setAnalyzing(true);
    setError(null);
    try {
      const plan = await planMealScript(aiSettings, {
        menuText: menuText.trim() || undefined,
        imageDataUrl: imageUrl,
      });
      setResult(plan);
    } catch (e) {
      setError((e as Error).message || "排雷分析失败，请重试");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* 输入区：菜单文字 / 照片 */}
      <div className="space-y-2">
        <Label htmlFor="pre-meal-menu" className="text-[13px] font-semibold text-s-grey-900">
          眼前这顿饭 <span className="text-[11px] font-normal text-s-grey-700">(外卖截图 / 菜单拍照 / 手动输入)</span>
        </Label>
        <Textarea
          id="pre-meal-menu"
          rows={2}
          placeholder="如：糖醋排骨、蒜蓉西兰花、番茄蛋汤、白米饭"
          value={menuText}
          onChange={(e) => setMenuText(e.target.value)}
          className="text-sm"
        />
        <input
          ref={fileRef}
          id="pre-meal-photo"
          aria-label="拍照或上传菜单照片"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => fileRef.current?.click()}
          >
            <SIcon name="camera" size={16} />
            {imageUrl ? "已附照片 · 重新选择" : "拍照 / 上传菜单"}
          </Button>
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="菜单" className="h-11 w-11 shrink-0 rounded-[12px] border border-[var(--s-mat-hairline)] object-cover" />
          )}
        </div>
      </div>

      <Button variant="default" className="w-full" onClick={handlePlan} disabled={analyzing}>
        {analyzing ? (
          <SIcon name="loader" size={16} className="animate-spin" />
        ) : (
          <SIcon name="crosshair" size={16} />
        )}
        {analyzing ? "AI 正在扫雷排雷…" : "生成排雷分析与战术剧本"}
      </Button>

      {error && (
        <p className="s-insight s-insight-red break-words">
          <SIcon name="warning" size={18} className="mt-px shrink-0 text-[var(--s-red)]" />
          <span>{error}</span>
        </p>
      )}

      {!result && !analyzing && !error && (
        <EmptyState
          className="!py-6"
          icon={<SIcon name="crosshair" size={24} />}
          title="尚未生成排雷分析"
          description="输入菜单文字或上传照片后，生成三区排雷与 10 秒进食战术剧本。"
        />
      )}

      {/* 排雷结果 */}
      {result && (
        <div className="space-y-3">
          {/* 三区排雷 */}
          <div className="grid grid-cols-1 gap-2">
            <RadarZone
              icon={<SIcon name="shield-check" size={18} className="text-s-green" />}
              title="稳糖安全区"
              items={result.safeFoods}
              variant="success"
            />
            <RadarZone
              icon={<SIcon name="sparkles" size={18} className="text-s-orange" />}
              title="隐藏刺客区"
              items={result.hiddenThreats}
              variant="warning"
            />
            <RadarZone
              icon={<SIcon name="shield-warning" size={18} className="text-[var(--s-red)]" />}
              title="胰岛素炸弹"
              items={result.insulinBombs}
              variant="danger"
            />
          </div>

          {/* 主食拳头量化 */}
          <div className="s-panel-blue flex items-center justify-between gap-3 rounded-[16px] p-3.5 text-sm">
            <span className="flex items-center gap-1.5 font-semibold text-s-accent-text">
              <SIcon name="utensils" size={18} />
              主食建议
            </span>
            <span className="text-xs tabular-nums text-s-grey-700">
              <span className="text-base font-semibold tabular-nums tracking-tight text-s-grey-900">
                {Math.min(result.stapleFist, carbFistLimit)}
              </span>{" "}
              拳 ≈ {result.stapleGrams} g
              {result.stapleFist > carbFistLimit && "（已按你的双模上限收窄）"}
            </span>
          </div>

          {/* 10 秒战术剧本 */}
          {result.script.length > 0 && (
            <div className="s-tile space-y-2 p-3.5">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-s-grey-900">
                <SIcon name="crosshair" size={18} className="text-s-accent-text" />
                10 秒进食战术剧本
              </div>
              <ol className="space-y-1.5">
                {result.script.map((line, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-[13px] leading-relaxed break-words text-s-grey-900"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-s-pill bg-s-accent text-[11px] font-bold text-white">
                      {i + 1}
                    </span>
                    {line}
                  </li>
                ))}
              </ol>
              <p className="flex items-center gap-1.5 pt-1 text-[11px] font-medium leading-relaxed break-words text-s-green">
                <SIcon name="check-circle" size={16} className="shrink-0" />
                开吃吧！吃完后回到「餐后打卡」页记录行为与反应即可。
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RadarZone({
  icon,
  title,
  items,
  variant,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
  variant: "success" | "warning" | "danger";
}) {
  if (items.length === 0) return null;
  return (
    <div className="s-tile space-y-2 p-3.5">
      <div className="flex items-center gap-1.5 text-[13px] font-semibold text-s-grey-900">
        {icon}
        {title}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, i) => (
          <Badge key={i} variant={variant} className="text-[11px] leading-snug">
            {item}
          </Badge>
        ))}
      </div>
    </div>
  );
}
