"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  ShieldCheck,
  Utensils,
} from "lucide-react";
import { ALL_RECIPES, type MealType, type RecipeItem } from "@/data/recipes";
import {
  buildDailyIntegratedProgram,
  scaleRecipeForTarget,
  type ScaledRecipeItem,
} from "@/lib/recipeScaler";
import { RecipeCard } from "@/components/RecipeCard";

export interface IntegratedDailyProgramProps {
  activeDayIndex: number;
  dailyTargetKcal: number;
  allergies: string[];
  conditions: string[];
  swapFocus?: "high_satiety_low_gi" | "balanced_protein" | "standard";
  profileKey: string;
}

const SLOTS: MealType[] = ["Kahvaltı", "Öğle", "Akşam", "Ara Öğün"];

function getSafeCandidates(
  recipes: RecipeItem[],
  slot: MealType,
  allergies: string[],
  conditions: string[],
  swapFocus: "high_satiety_low_gi" | "balanced_protein" | "standard"
): RecipeItem[] {
  const pool = recipes.filter((r) => r.mealType === slot);
  const safePool = pool.filter(
    (r) =>
      !allergies.some((a) => r.allergens.includes(a)) &&
      !conditions.some((c) => r.chronicRestrictions.includes(c))
  );
  let candidates = safePool.length > 0 ? safePool : pool;

  if (swapFocus === "high_satiety_low_gi") {
    const fiberFirst = candidates.filter(
      (r) => !r.chronicRestrictions.includes("Diyabet / İnsülin Direnci")
    );
    if (fiberFirst.length > 0) candidates = fiberFirst;
  } else if (swapFocus === "balanced_protein") {
    const proteinFirst = candidates.filter((r) => r.proteinG >= 15);
    if (proteinFirst.length > 0) candidates = proteinFirst;
  }

  return candidates;
}

const SWAP_FOCUS_BADGE: Record<
  "high_satiety_low_gi" | "balanced_protein" | "standard",
  string
> = {
  standard: "Dengeli Seçim",
  high_satiety_low_gi: "Yüksek Tokluk / Düşük GI",
  balanced_protein: "Dengeli Protein",
};

export function IntegratedDailyProgramSection({
  activeDayIndex,
  dailyTargetKcal,
  allergies,
  conditions,
  swapFocus = "standard",
  profileKey,
}: IntegratedDailyProgramProps) {
  const [slotOffsets, setSlotOffsets] = useState<Partial<Record<MealType, number>>>({});
  const [openInstructions, setOpenInstructions] = useState<Partial<Record<MealType, boolean>>>({});

  // Gün, profil veya hedef değiştiğinde bireysel tarif değiştirme ofsetlerini sıfırla
  useEffect(() => {
    setSlotOffsets({});
    setOpenInstructions({});
  }, [activeDayIndex, profileKey, swapFocus]);

  const baseProgram = useMemo(
    () =>
      buildDailyIntegratedProgram({
        recipes: ALL_RECIPES,
        dailyTargetKcal,
        dayIndex: activeDayIndex,
        allergies,
        conditions,
        swapFocus,
      }),
    [dailyTargetKcal, activeDayIndex, allergies, conditions, swapFocus]
  );

  const activeProgram = useMemo(() => {
    const out = { ...baseProgram } as Record<MealType, ScaledRecipeItem>;
    for (const slot of SLOTS) {
      const offset = slotOffsets[slot] ?? 0;
      if (offset === 0) continue;
      const candidates = getSafeCandidates(
        ALL_RECIPES,
        slot,
        allergies,
        conditions,
        swapFocus
      );
      if (candidates.length === 0) continue;
      const baseIndex =
        (((activeDayIndex - 1) % candidates.length) + candidates.length) %
        candidates.length;
      const picked = candidates[(baseIndex + offset) % candidates.length];
      out[slot] = scaleRecipeForTarget({
        recipe: picked,
        dailyTargetKcal,
        allergies,
        conditions,
      });
    }
    return out;
  }, [
    baseProgram,
    slotOffsets,
    allergies,
    conditions,
    swapFocus,
    activeDayIndex,
    dailyTargetKcal,
  ]);

  const totals = useMemo(() => {
    return SLOTS.reduce(
      (acc, slot) => {
        const m = activeProgram[slot];
        return {
          calories: acc.calories + m.scaledCaloriesKcal,
          protein: Number((acc.protein + m.scaledProteinG).toFixed(1)),
          carbs: Number((acc.carbs + m.scaledCarbsG).toFixed(1)),
          fat: Number((acc.fat + m.scaledFatG).toFixed(1)),
        };
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [activeProgram]);

  const handleSwapRecipe = (slot: MealType) => {
    setSlotOffsets((prev) => ({
      ...prev,
      [slot]: (prev[slot] ?? 0) + 1,
    }));
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="flex items-center gap-2 text-base sm:text-lg font-bold text-slate-900">
              <Utensils className="h-5 w-5 text-emerald-600" />
              Günlük Diyet Programı ve Ölçeklenmiş Tarifler
            </h3>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              Gün {activeDayIndex}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
              {SWAP_FOCUS_BADGE[swapFocus]}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            200 tariflik veri setinden ({ALL_RECIPES.length} tarif) alerji/hastalık filtresi ve{" "}
            <strong className="text-slate-700">{dailyTargetKcal} kcal</strong> hedefiyle otomatik ölçeklendi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-800">
            Toplam: {totals.calories} kcal
          </span>
          <span className="rounded-lg bg-emerald-50 px-2 py-1 text-emerald-800">
            P: {totals.protein}g
          </span>
          <span className="rounded-lg bg-sky-50 px-2 py-1 text-sky-800">
            K: {totals.carbs}g
          </span>
          <span className="rounded-lg bg-amber-50 px-2 py-1 text-amber-800">
            Y: {totals.fat}g
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SLOTS.map((slot) => {
          const item = activeProgram[slot];
          const isOpen = Boolean(openInstructions[slot]);
          const cardRecipe: RecipeItem = {
            ...item,
            caloriesKcal: item.scaledCaloriesKcal,
            proteinG: item.scaledProteinG,
            carbsG: item.scaledCarbsG,
            fatG: item.scaledFatG,
          };

          return (
            <div
              key={`${slot}-${item.id}`}
              className="rounded-2xl border border-slate-200 bg-slate-50/50 p-3 flex flex-col gap-2.5"
            >
              <RecipeCard recipe={cardRecipe} />

              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                    {item.portionLabel}
                  </span>
                  {item.isSafeForProfile ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2 py-0.5 font-medium text-emerald-700">
                      <ShieldCheck className="h-3 w-3" />
                      Kısıtlarınıza Uygun
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                      <AlertTriangle className="h-3 w-3" />
                      {item.blockedReasons.join(", ")}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenInstructions((prev) => ({
                        ...prev,
                        [slot]: !prev[slot],
                      }))
                    }
                    className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:bg-slate-100 transition"
                  >
                    Hazırlanış
                    {isOpen ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwapRecipe(slot)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-50 transition"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Tarifi Değiştir
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 leading-relaxed">
                  <strong>Yapılışı:</strong> {item.instructions}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
