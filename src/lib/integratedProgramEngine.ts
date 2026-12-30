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
  slotShare?: number;
  allergies?: string[];
  conditions?: string[];
}): ScaledRecipeItem {
  const { recipe, dailyTargetKcal, slotShare, allergies = [], conditions = [] } = params;

  const ratio = slotShare ?? MEAL_RATIO[recipe.mealType];
  const slotTargetKcal = dailyTargetKcal * ratio;
  const rawFactor =
    recipe.caloriesKcal > 0 ? slotTargetKcal / recipe.caloriesKcal : 1;

  // Mutfak hassasiyeti için 0.65x - 1.60x bandında tut ve 0.05 adımına yuvarla
  const scaleFactor = Number(
    Math.min(1.6, Math.max(0.65, roundToStep(rawFactor, 0.05))).toFixed(2)
  );

  const blockedReasons: string[] = [];
  // Eksik alerjen bilgisi bulunan tarif asla güvenli işaretlenmez
  if (!Array.isArray(recipe.allergens)) {
    blockedReasons.push("Eksik alerjen verisi (güvenli kabul edilmedi)");
  } else {
    for (const a of allergies) {
      if (recipe.allergens.includes(a)) blockedReasons.push(`Alerjen: ${a}`);
    }
  }
  for (const c of conditions) {
    if (recipe.chronicRestrictions.includes(c))
      blockedReasons.push(`Kısıt: ${c}`);
  }

  // Makro değerlerini ölçekle ve kaloriyi Atwater (4P + 4K + 9Y) ile tutarlı hesapla
  const scaledProteinG = Number((recipe.proteinG * scaleFactor).toFixed(1));
  const scaledCarbsG = Number((recipe.carbsG * scaleFactor).toFixed(1));
  const scaledFatG = Number((recipe.fatG * scaleFactor).toFixed(1));
  const atwaterCalories = Math.round(
    scaledProteinG * 4 + scaledCarbsG * 4 + scaledFatG * 9
  );

  return {
    ...recipe,
    scaleFactor,
    scaledCaloriesKcal: atwaterCalories,
    scaledProteinG,
    scaledCarbsG,
    scaledFatG,
    portionLabel: `${scaleFactor.toFixed(2).replace(".", ",")}x porsiyon`,
    isSafeForProfile: blockedReasons.length === 0,
    blockedReasons,
  };
}

export interface IntegratedMealSlotEntry {
  slotKey: "breakfast" | "morning_snack" | "lunch" | "afternoon_snack" | "dinner";
  label: string;
  mealType: MealType;
  share: number;
  item: ScaledRecipeItem;
}

export interface IntegratedDailyTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  atwaterCheckKcal: number;
  roundingDiffKcal: number;
}

export interface IntegratedFilterAudit {
  totalRecipes: number;
  safeCount: number;
  excludedCount: number;
  byMealType: Record<MealType, { total: number; safe: number; excluded: number }>;
  excludedSamples: { id: string; code: string; title: string; mealType: MealType; reasons: string[] }[];
}

export function auditRecipesForProfile(
  recipes: RecipeItem[],
  allergies: string[],
  conditions: string[]
): IntegratedFilterAudit {
  const byMealType: Record<MealType, { total: number; safe: number; excluded: number }> = {
    "Kahvaltı": { total: 0, safe: 0, excluded: 0 },
    "Ara Öğün": { total: 0, safe: 0, excluded: 0 },
    "Öğle": { total: 0, safe: 0, excluded: 0 },
    "Akşam": { total: 0, safe: 0, excluded: 0 },
  };
  let safeCount = 0;
  const excludedSamples: IntegratedFilterAudit["excludedSamples"] = [];

  for (const r of recipes) {
    byMealType[r.mealType].total += 1;
    const reasons: string[] = [];
    if (!Array.isArray(r.allergens)) {
      reasons.push("Eksik alerjen verisi");
    } else {
      for (const a of allergies) {
        if (r.allergens.includes(a)) reasons.push(`Alerjen: ${a}`);
      }
    }
    for (const c of conditions) {
      if (r.chronicRestrictions.includes(c)) reasons.push(`Kısıt: ${c}`);
    }
    if (reasons.length === 0) {
      safeCount += 1;
      byMealType[r.mealType].safe += 1;
    } else {
      byMealType[r.mealType].excluded += 1;
      excludedSamples.push({
        id: r.id,
        code: r.code,
        title: r.title,
        mealType: r.mealType,
        reasons,
      });
    }
  }

  return {
    totalRecipes: recipes.length,
    safeCount,
    excludedCount: recipes.length - safeCount,
    byMealType,
    excludedSamples,
  };
}

export const FIVE_MEAL_SLOTS: {
  slotKey: IntegratedMealSlotEntry["slotKey"];
  label: string;
  mealType: MealType;
  share: number;
  offsetShift: number;
}[] = [
  { slotKey: "breakfast", label: "Kahvaltı", mealType: "Kahvaltı", share: 0.25, offsetShift: 0 },
  { slotKey: "morning_snack", label: "Sabah Ara Öğünü", mealType: "Ara Öğün", share: 0.08, offsetShift: 0 },
  { slotKey: "lunch", label: "Öğle Yemeği", mealType: "Öğle", share: 0.30, offsetShift: 0 },
  { slotKey: "afternoon_snack", label: "İkindi Ara Öğünü", mealType: "Ara Öğün", share: 0.09, offsetShift: 7 },
  { slotKey: "dinner", label: "Akşam Yemeği", mealType: "Akşam", share: 0.28, offsetShift: 0 },
];

export function computeIntegratedTotals(
  entries: IntegratedMealSlotEntry[]
): IntegratedDailyTotals {
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const e of entries) {
    calories += e.item.scaledCaloriesKcal;
    protein += e.item.scaledProteinG;
    carbs += e.item.scaledCarbsG;
    fat += e.item.scaledFatG;
  }
  const roundedP = Number(protein.toFixed(1));
  const roundedC = Number(carbs.toFixed(1));
  const roundedF = Number(fat.toFixed(1));
  const atwaterCheckKcal = Math.round(roundedP * 4 + roundedC * 4 + roundedF * 9);
  return {
    calories: Math.round(calories),
    protein: roundedP,
    carbs: roundedC,
    fat: roundedF,
    atwaterCheckKcal,
    roundingDiffKcal: atwaterCheckKcal - Math.round(calories),
  };
}

export function buildFiveMealProgram(params: {
  recipes: RecipeItem[];
  dailyTargetKcal: number;
  dayIndex: number;
  allergies?: string[];
  conditions?: string[];
  swapFocus?: "high_satiety_low_gi" | "balanced_protein" | "standard";
  slotOffsets?: Partial<Record<IntegratedMealSlotEntry["slotKey"], number>>;
}): {
  entries: IntegratedMealSlotEntry[];
  totals: IntegratedDailyTotals;
  filterAudit: IntegratedFilterAudit;
} {
  const {
    recipes,
    dailyTargetKcal,
    dayIndex,
    allergies = [],
    conditions = [],
    swapFocus = "standard",
    slotOffsets = {},
  } = params;

  const filterAudit = auditRecipesForProfile(recipes, allergies, conditions);

  const entries: IntegratedMealSlotEntry[] = FIVE_MEAL_SLOTS.map((cfg) => {
    const pool = recipes.filter((r) => r.mealType === cfg.mealType);
    const safePool = pool.filter(
      (r) =>
        Array.isArray(r.allergens) &&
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

    const offset = slotOffsets[cfg.slotKey] ?? 0;
    const rawIdx = dayIndex - 1 + cfg.offsetShift + offset;
    const idx =
      candidates.length > 0
        ? ((rawIdx % candidates.length) + candidates.length) % candidates.length
        : 0;
    const picked = candidates[idx] ?? pool[0];

    return {
      slotKey: cfg.slotKey,
      label: cfg.label,
      mealType: cfg.mealType,
      share: cfg.share,
      item: scaleRecipeForTarget({
        recipe: picked,
        dailyTargetKcal,
        slotShare: cfg.share,
        allergies,
        conditions,
      }),
    };
  });

  return {
    entries,
    totals: computeIntegratedTotals(entries),
    filterAudit,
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
