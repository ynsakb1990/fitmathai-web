import type { MealType, RecipeItem } from "@/data/recipes";

export interface ScaledRecipeItem extends RecipeItem {
  scaleFactor: number; // örn. 0.85, 1.0, 1.25 (güvenli aralıkta)
  scaledCaloriesKcal: number;
  scaledProteinG: number;
  scaledCarbsG: number;
  scaledFatG: number;
  portionLabel: string; // örn. "1.2x porsiyon"
  isSafeForProfile: boolean;
  blockedReasons: string[];
}

const MEAL_RATIO: Record<MealType, number> = {
  "Kahvaltı": 0.25,
  "Öğle": 0.32,
  "Akşam": 0.3,
  "Ara Öğün": 0.13,
};

function roundToStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}

export function scaleRecipeForTarget(params: {
  recipe: RecipeItem;
  dailyTargetKcal: number;
  allergies?: string[];
  conditions?: string[];
}): ScaledRecipeItem {
  const { recipe, dailyTargetKcal, allergies = [], conditions = [] } = params;

  const slotTargetKcal = dailyTargetKcal * MEAL_RATIO[recipe.mealType];
  const rawFactor =
    recipe.caloriesKcal > 0 ? slotTargetKcal / recipe.caloriesKcal : 1;

  // Mutfak hassasiyeti için 0.65x - 1.60x bandında tut ve 0.05 adımına yuvarla
  const scaleFactor = Number(
    Math.min(1.6, Math.max(0.65, roundToStep(rawFactor, 0.05))).toFixed(2)
  );

  const blockedReasons: string[] = [];
  for (const a of allergies) {
    if (recipe.allergens.includes(a)) blockedReasons.push(`Alerjen: ${a}`);
  }
  for (const c of conditions) {
    if (recipe.chronicRestrictions.includes(c))
      blockedReasons.push(`Kısıt: ${c}`);
  }

  return {
    ...recipe,
    scaleFactor,
    scaledCaloriesKcal: Math.round(recipe.caloriesKcal * scaleFactor),
    scaledProteinG: Number((recipe.proteinG * scaleFactor).toFixed(1)),
    scaledCarbsG: Number((recipe.carbsG * scaleFactor).toFixed(1)),
    scaledFatG: Number((recipe.fatG * scaleFactor).toFixed(1)),
    portionLabel: `${scaleFactor.toFixed(2).replace(".", ",")}x porsiyon`,
    isSafeForProfile: blockedReasons.length === 0,
    blockedReasons,
  };
}

export function buildDailyIntegratedProgram(params: {
  recipes: RecipeItem[];
  dailyTargetKcal: number;
  dayIndex: number;
  allergies?: string[];
  conditions?: string[];
  swapFocus?: "high_satiety_low_gi" | "balanced_protein" | "standard";
}): Record<MealType, ScaledRecipeItem> {
  const {
    recipes,
    dailyTargetKcal,
    dayIndex,
    allergies = [],
    conditions = [],
    swapFocus = "standard",
  } = params;

  const slots: MealType[] = ["Kahvaltı", "Öğle", "Akşam", "Ara Öğün"];
  const result = {} as Record<MealType, ScaledRecipeItem>;

  for (const slot of slots) {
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

    const idx =
      candidates.length > 0
        ? (((dayIndex - 1) % candidates.length) + candidates.length) %
          candidates.length
        : 0;
    const picked = candidates[idx] ?? pool[0];
    result[slot] = scaleRecipeForTarget({
      recipe: picked,
      dailyTargetKcal,
      allergies,
      conditions,
    });
  }

  return result;
}
