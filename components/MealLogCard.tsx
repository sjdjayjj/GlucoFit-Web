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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card className="overflow-hidden border-s-grey-200 shadow-none">
      <CardHeader className="flex-row items-start justify-between gap-2 space-y-0 p-4 pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {log.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={log.imageUrl}
              alt="餐食照片"
              className="h-10 w-10 shrink-0 rounded-s-md object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-s-md bg-s-blue-100 text-s-blue-600">
              <SIcon name={mealIcon} size={16} />
            </div>
          )}
          <div className="min-w-0">
            <CardTitle className="truncate">{MEAL_TYPE_LABEL[log.mealType]}</CardTitle>
            <div className="text-[11px] tabular-nums text-s-grey-700">
              {shortTime(log.timestamp)}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {(onEdit || onDelete) && (
            <>
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(log)}
                  title="编辑"
                  aria-label="编辑该餐记录"
                  className="flex h-9 w-9 items-center justify-center rounded-s-sm text-s-icon active:bg-s-grey-200"
                >
                  <SIcon name="pencil" size={16} />
                </button>
              )}
              {onDelete &&
                (confirmingDelete ? (
                  <Chip
                    color="red"
                    onClick={handleDeleteClick}
                    className="h-9 min-w-0 px-3 text-xs"
                  >
                    确认删除
                  </Chip>
                ) : (
                  <button
                    type="button"
                    onClick={handleDeleteClick}
                    title="删除"
                    aria-label="删除该餐记录"
                    className="flex h-9 w-9 items-center justify-center rounded-s-sm text-s-icon active:bg-s-chip-red-bg active:text-s-danger-text"
                  >
                    <SIcon name="trash" size={16} />
                  </button>
                ))}
            </>
          )}
          <Chip
            color={SCORE_CHIP_COLOR[tone]}
            className="pointer-events-none h-9 min-w-0 gap-1 px-2.5 text-xs tabular-nums"
          >
            <span className="font-bold">{log.score}</span>
            <span className="ml-0.5 text-[10px] font-medium">稳糖分</span>
          </Chip>
        </div>
      </CardHeader>

      <CardContent className="p-4 pt-0">
        <div className="-mx-4 border-t border-s-grey-200 px-4 pt-3 sm:-mx-6 sm:px-6">
          <div className="flex flex-wrap gap-1.5">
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
            <Chip color={ENERGY_CHIP_COLOR[log.energyReaction]} className="h-6 min-w-0 px-2 text-[11px] font-medium leading-none">
              {ENERGY_REACTION_LABEL[log.energyReaction]}
            </Chip>
            {log.satietyDuration && (
              <Chip color="grey" className="h-6 min-w-0 px-2 text-[11px] font-medium leading-none">
                抗饿 {SATIETY_DURATION_LABEL[log.satietyDuration]}
              </Chip>
            )}
          </div>
        </div>

        {log.nutrition && (
          <div className="-mx-4 mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-s-grey-200 px-4 pt-2.5 text-[11px] tabular-nums text-s-grey-700 sm:-mx-6 sm:px-6">
            <span className="font-semibold text-s-grey-900">
              {Math.round(log.nutrition.calories)} kcal
            </span>
            <span>碳水 {Math.round(log.nutrition.carbsG)}g</span>
            <span>蛋白 {Math.round(log.nutrition.proteinG)}g</span>
            <span>脂肪 {Math.round(log.nutrition.fatG)}g</span>
          </div>
        )}

        {log.foodSummary && (
          <p className="-mx-4 mt-3 line-clamp-2 break-words border-t border-s-grey-200 px-4 pt-2.5 text-xs leading-relaxed text-s-grey-700 sm:-mx-6 sm:px-6">
            {log.foodSummary}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
