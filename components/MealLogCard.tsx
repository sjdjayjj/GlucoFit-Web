"use client";

import { useState } from "react";
import { SIcon, type SIconName } from "@/components/ui/smartisan/s-icon";
import {
  ENERGY_REACTION_LABEL,
  MEAL_TYPE_LABEL,
  SATIETY_DURATION_LABEL,
  type EnergyReaction,
  type MealLog,
  type MealType,
} from "@/types";
import { getScoreTone, type ScoreTone } from "@/lib/scoring";
import { shortTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/** 稳糖分语义色：达成绿 / 提醒橙 / 危险红 */
const SCORE_BADGE_VARIANT: Record<ScoreTone, "success" | "warning" | "danger"> = {
  good: "success",
  warn: "warning",
  bad: "danger",
};

const MEAL_TYPE_ICON: Record<MealType, SIconName> = {
  breakfast: "sunrise",
  lunch: "bread",
  dinner: "moon",
  snack: "cookie",
};

const ENERGY_BADGE_VARIANT: Record<EnergyReaction, "success" | "secondary" | "danger"> = {
  energetic: "success",
  normal: "secondary",
  food_coma: "danger",
};

function BehaviorBadge({ ok, okText, badText }: { ok: boolean; okText: string; badText: string }) {
  return (
    <Badge variant={ok ? "success" : "warning"} className="px-2 text-[11px]">
      {ok ? okText : badText}
    </Badge>
  );
}

/**
 * 单餐列表行：嵌在「今日餐食稳糖追踪」外层白卡里，不再自己套白卡。
 * 主行：左餐名/时间、中摘要两行、右能量反应与编辑删除；
 * 状态区：行内浅灰展开区，承载稳糖分、行为与抗饿信息。
 */
export function MealLogCard({
  log,
  onEdit,
  onDelete,
}: {
  log: MealLog;
  onEdit?: (log: MealLog) => void;
  onDelete?: (id: string) => void;
}) {
  const mealIcon = MEAL_TYPE_ICON[log.mealType];
  const tone = getScoreTone(log.score);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleDeleteClick = () => {
    if (confirmingDelete) {
      onDelete?.(log.id);
      return;
    }
    setConfirmingDelete(true);
    setTimeout(() => setConfirmingDelete(false), 3000);
  };

  return (
    <div className="min-w-0 px-5 py-4 sm:px-6">
      <div className="flex items-start gap-3">
        {log.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={log.imageUrl}
            alt="餐食照片"
            className="h-9 w-9 shrink-0 rounded-[12px] border border-[var(--s-mat-hairline)] object-cover"
          />
        ) : (
          <div aria-hidden className="s-icon-tile">
            <SIcon name={mealIcon} size={18} />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-[15px] font-semibold leading-5 text-s-grey-900">
              {MEAL_TYPE_LABEL[log.mealType]}
            </span>
            <span className="shrink-0 text-[11px] tabular-nums leading-4 text-s-grey-700">
              {shortTime(log.timestamp)}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 break-words text-[12px] leading-relaxed text-s-grey-700">
            {log.foodSummary || "未记录食物明细"}
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <Badge variant={ENERGY_BADGE_VARIANT[log.energyReaction]} className="px-2 text-[11px]">
            {ENERGY_REACTION_LABEL[log.energyReaction]}
          </Badge>

          {(onEdit || onDelete) && (
            <div className="flex items-center gap-1">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(log)}
                  title="编辑"
                  aria-label="编辑该餐记录"
                  className="s-icon-btn !h-11 !w-11"
                >
                  <SIcon name="pencil" size={18} />
                </button>
              )}
              {onDelete &&
                (confirmingDelete ? (
                  <Button variant="destructive" size="sm" onClick={handleDeleteClick}>
                    确认删除
                  </Button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDeleteClick}
                    title="删除"
                    aria-label="删除该餐记录"
                    className="s-icon-btn !h-11 !w-11"
                    style={{ color: "var(--s-red)" }}
                  >
                    <SIcon name="trash" size={18} />
                  </button>
                ))}
            </div>
          )}
        </div>
      </div>

      <div className="s-tile mt-2.5 px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={SCORE_BADGE_VARIANT[tone]} className="px-2 text-[11px] tabular-nums">
            <span className="font-bold">{log.score}</span>
            <span className="font-medium">稳糖分</span>
          </Badge>
          <BehaviorBadge
            ok={log.followedSequence}
            okText="顺序达标"
            badText="顺序未达标"
          />
          <BehaviorBadge
            ok={log.avoidedRefinedCarb}
            okText="控碳达标"
            badText="含精制碳水"
          />
          <BehaviorBadge
            ok={log.postMealActivity}
            okText="餐后轻动"
            badText="未活动"
          />
          {log.satietyDuration && (
            <Badge variant="secondary" className="px-2 text-[11px]">
              抗饿 {SATIETY_DURATION_LABEL[log.satietyDuration]}
            </Badge>
          )}
        </div>

        {log.nutrition && (
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[var(--s-mat-hairline)] pt-2 text-[11px] tabular-nums text-s-grey-700">
            <span className="font-semibold text-s-grey-900">
              {Math.round(log.nutrition.calories)} kcal
            </span>
            <span>碳水 {Math.round(log.nutrition.carbsG)} g</span>
            <span>蛋白 {Math.round(log.nutrition.proteinG)} g</span>
            <span>脂肪 {Math.round(log.nutrition.fatG)} g</span>
          </div>
        )}
      </div>
    </div>
  );
}
