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
import { Chip, type ChipColor } from "@/components/ui/smartisan/chip";

/** 稳糖分 Chip 配色：达标蓝 / 警示黄 / 异常红 */
const SCORE_CHIP_COLOR: Record<ScoreTone, ChipColor> = {
  good: "blue",
  warn: "yellow",
  bad: "red",
};

const MEAL_TYPE_ICON: Record<MealType, SIconName> = {
  breakfast: "sunrise",
  lunch: "bread",
  dinner: "moon",
  snack: "cookie",
};

const ENERGY_CHIP_COLOR: Record<EnergyReaction, ChipColor> = {
  energetic: "blue",
  normal: "grey",
  food_coma: "red",
};

function BehaviorBadge({ ok, okText, badText }: { ok: boolean; okText: string; badText: string }) {
  return (
    <Chip
      color={ok ? "blue" : "yellow"}
      className="h-6 min-w-0 px-2 text-[11px] font-medium leading-none"
    >
      {ok ? okText : badText}
    </Chip>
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
    <div className="min-w-0 px-5 py-4">
      <div className="flex items-start gap-3">
        {log.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={log.imageUrl}
            alt="餐食照片"
            className="h-9 w-9 shrink-0 rounded-s-md object-cover"
          />
        ) : (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-s-md bg-s-blue-100 text-s-blue-600">
            <SIcon name={mealIcon} size={16} />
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
          <Chip
            color={ENERGY_CHIP_COLOR[log.energyReaction]}
            className="pointer-events-none h-6 min-w-0 px-2 text-[11px] font-medium leading-none"
          >
            {ENERGY_REACTION_LABEL[log.energyReaction]}
          </Chip>

          {(onEdit || onDelete) && (
            <div className="flex items-center gap-0.5">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(log)}
                  title="编辑"
                  aria-label="编辑该餐记录"
                  className="s-press flex h-8 w-8 items-center justify-center rounded-s-sm text-s-icon active:bg-s-grey-200"
                >
                  <SIcon name="pencil" size={16} />
                </button>
              )}
              {onDelete &&
                (confirmingDelete ? (
                  <Chip
                    color="red"
                    onClick={handleDeleteClick}
                    className="h-8 min-w-0 px-2.5 text-[11px]"
                  >
                    确认删除
                  </Chip>
                ) : (
                  <button
                    type="button"
                    onClick={handleDeleteClick}
                    title="删除"
                    aria-label="删除该餐记录"
                    className="s-press flex h-8 w-8 items-center justify-center rounded-s-sm text-s-icon active:bg-s-chip-red-bg active:text-s-danger-text"
                  >
                    <SIcon name="trash" size={16} />
                  </button>
                ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-2.5 rounded-s-md bg-s-grey-100 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip
            color={SCORE_CHIP_COLOR[tone]}
            className="pointer-events-none h-6 min-w-0 gap-1 px-2 text-[11px] tabular-nums"
          >
            <span className="font-bold">{log.score}</span>
            <span className="text-[10px] font-medium">稳糖分</span>
          </Chip>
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
            <Chip color="grey" className="h-6 min-w-0 px-2 text-[11px] font-medium leading-none">
              抗饿 {SATIETY_DURATION_LABEL[log.satietyDuration]}
            </Chip>
          )}
        </div>

        {log.nutrition && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-s-grey-200 pt-1.5 text-[11px] tabular-nums text-s-grey-700">
            <span className="font-semibold text-s-grey-900">
              {Math.round(log.nutrition.calories)} kcal
            </span>
            <span>碳水 {Math.round(log.nutrition.carbsG)}g</span>
            <span>蛋白 {Math.round(log.nutrition.proteinG)}g</span>
            <span>脂肪 {Math.round(log.nutrition.fatG)}g</span>
          </div>
        )}
      </div>
    </div>
  );
}
