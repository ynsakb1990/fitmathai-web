import type { MealType, RecipeItem } from "@/data/recipes";
import type { MacroTargets } from "@/engine/nutritionEngine";

export const MIN_REALISTIC_SCALE = 0.65;
export const MAX_REALISTIC_SCALE = 1.6;

export const SUPPORTED_CHRONIC_CONDITIONS = [
  "Diyabet / İnsülin Direnci",
  "Hiperlipidemi",
  "Hipertansiyon",
  "Böbrek Rahatsızlığı",
  "IBS (FODMAP)",
  "Gut / Yüksek Ürik Asit",
] as const;

const UNCERTAIN_ALLERGENS = new Set([
  "",
  "bilinmiyor",
  "belirsiz",
  "unknown",
  "uncertain",
  "?",
]);

function hasUncertainAllergens(recipe: {
  allergens?: unknown;
  allergensUnknown?: boolean;
}): boolean {
  if (recipe.allergensUnknown === true) return true;
  if (!Array.isArray(recipe.allergens)) return true;
  return recipe.allergens.some(
    (entry) =>
      typeof entry !== "string" ||
      UNCERTAIN_ALLERGENS.has(entry.trim().toLocaleLowerCase("tr-TR"))
  );
}

export interface ScaledRecipeItem extends RecipeItem {
  scaleFactor: number; // örn. 0.85, 1.0, 1.25 (gerçekçi mutfak aralığında: 0.65x - 1.60x)
  rawScaleFactor: number;
  wasScaleClamped: boolean;
  scaledCaloriesKcal: number;
  scaledProteinG: number;
  scaledCarbsG: number;
  scaledFatG: number;
  portionLabel: string; // örn. "1,20x porsiyon"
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

function formatTrPct(val: number): string {
  const sign = val > 0 ? "+" : val < 0 ? "-" : "";
  return `${sign}%${Math.abs(val).toFixed(1).replace(".", ",")}`;
}

function formatTrDelta(val: number, unit: string): string {
  const rounded = Number(val.toFixed(1));
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${String(rounded).replace(".", ",")}${unit}`;
}

export function getRecipeBlockedReasons(
  recipe: Pick<RecipeItem, "allergens" | "chronicRestrictions"> & {
    allergensUnknown?: boolean;
  },
  allergies: string[] = [],
  conditions: string[] = []
): string[] {
  const blockedReasons: string[] = [];

  // Eksik veya belirsiz alerjen bilgisi bulunan tarif ASLA güvenli işaretlenmez
  if (!Array.isArray(recipe.allergens) || hasUncertainAllergens(recipe)) {
    blockedReasons.push("Eksik veya belirsiz alerjen verisi (güvenli kabul edilmedi)");
  } else {
    for (const a of allergies) {
      if (recipe.allergens.includes(a)) {
        blockedReasons.push(`Alerjen: ${a}`);
      } else if (
        a === "Kabuklu Deniz Ürünleri" &&
        recipe.allergens.includes("Balık")
      ) {
        blockedReasons.push(
          "Alerjen (Çapraz Bulaşma): Kabuklu Deniz Ürünleri / Balık"
        );
      } else if (
        a === "Balık" &&
        recipe.allergens.includes("Kabuklu Deniz Ürünleri")
      ) {
        blockedReasons.push(
          "Alerjen (Çapraz Bulaşma): Balık / Kabuklu Deniz Ürünleri"
        );
      }
    }
  }

  for (const c of conditions) {
    if (!Array.isArray(recipe.chronicRestrictions)) {
      blockedReasons.push(`Kısıt verisi eksik: ${c}`);
      continue;
    }
    if (
      !(SUPPORTED_CHRONIC_CONDITIONS as readonly string[]).includes(c)
    ) {
      blockedReasons.push(`Desteklenmeyen klinik kısıt (güvenli kabul edilmedi): ${c}`);
    } else if (recipe.chronicRestrictions.includes(c)) {
      blockedReasons.push(`Kısıt: ${c}`);
    }
  }

  return blockedReasons;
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

  // Mutfak gerçekçiliği için 0.65x - 1.60x bandında tut ve 0.05 adımına yuvarla
  // Matematiksel olarak hedefi yakalamak için porsiyonlar gerçekçi olmayan şekilde büyütülmez
  const roundedRaw = roundToStep(rawFactor, 0.05);
  const clamped = Math.min(
    MAX_REALISTIC_SCALE,
    Math.max(MIN_REALISTIC_SCALE, roundedRaw)
  );
  const scaleFactor = Number(clamped.toFixed(2));
  const wasScaleClamped =
    roundedRaw < MIN_REALISTIC_SCALE || roundedRaw > MAX_REALISTIC_SCALE;

  const blockedReasons = getRecipeBlockedReasons(recipe, allergies, conditions);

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
    rawScaleFactor: Number(rawFactor.toFixed(2)),
    wasScaleClamped,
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
  item: ScaledRecipeItem | null;
  missingReason?: string;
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
    const reasons = !Array.isArray(r.allergens)
      ? ["Eksik veya belirsiz alerjen verisi (güvenli kabul edilmedi)"]
      : getRecipeBlockedReasons(r, allergies, conditions);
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
    if (!e.item) continue;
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

export interface ProgramValidationSummary {
  mealCalories: number;
  macroCalories: number;
  targetCalories: number;
  mealDifference: number;
  macroDifference: number;
  calorieDeviationPct: number | null;
  validMealCount: boolean;
  validAtwater: boolean;
  validCalorieTarget: boolean;
  validMacros: boolean;
  failureReasons: string[];
  valid: boolean;
}

export type MacroMetricKey = "calories" | "protein" | "carbs" | "fat";

export interface MacroDeviationSnapshot {
  caloriesPct: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
}

export interface MacroOptimizationStep {
  slotKey: IntegratedMealSlotEntry["slotKey"];
  slotLabel: string;
  previousRecipeId: string;
  previousTitle: string;
  suggestedRecipeId: string;
  suggestedTitle: string;
  triggerMacro: MacroMetricKey;
  triggerDeviationPct: number;
  explanation: string;
  deltaCalories: number;
  deltaProteinG: number;
  deltaCarbsG: number;
  deltaFatG: number;
}

export interface MacroSwapRecommendation {
  slotKey: IntegratedMealSlotEntry["slotKey"];
  slotLabel: string;
  recipe: ScaledRecipeItem;
  resultingTotals: IntegratedDailyTotals;
  resultingScore: number;
  scoreImprovement: number;
  deltaCalories: number;
  deltaProteinG: number;
  deltaCarbsG: number;
  deltaFatG: number;
  primaryMacro: MacroMetricKey;
  reason: string;
}

export interface MacroDiagnosticItem {
  metric: MacroMetricKey;
  label: string;
  target: number;
  actual: number;
  unit: string;
  deviationPct: number;
  reason: string;
  recommendedSwap: MacroSwapRecommendation | null;
}

export interface MacroOptimizationReport {
  enabled: boolean;
  improved: boolean;
  initialScore: number;
  finalScore: number;
  initialTotals: IntegratedDailyTotals;
  finalTotals: IntegratedDailyTotals;
  appliedSwaps: MacroOptimizationStep[];
  diagnostics: MacroDiagnosticItem[];
  recommendedAlternatives: MacroSwapRecommendation[];
}

function computeDeviationSnapshot(
  totals: IntegratedDailyTotals,
  targetCalories: number,
  targetMacros?: MacroTargets
): MacroDeviationSnapshot {
  const pct = (actual: number, target: number) =>
    target > 0 ? Number((((actual - target) / target) * 100).toFixed(1)) : 0;
  return {
    caloriesPct: pct(totals.calories, targetCalories),
    proteinPct: targetMacros ? pct(totals.protein, targetMacros.protein) : 0,
    carbsPct: targetMacros ? pct(totals.carbs, targetMacros.carbs) : 0,
    fatPct: targetMacros ? pct(totals.fat, targetMacros.fat) : 0,
  };
}

/**
 * 5 öğünlük günlük planı kalori, protein, karbonhidrat, yağ ve porsiyon gerçekçiliği
 * açısından birlikte puanlar (düşük skor = daha iyi denge).
 */
export function scoreDailyMacroBalance(
  totals: IntegratedDailyTotals,
  targetCalories: number,
  targetMacros?: MacroTargets,
  clampedCount = 0
): number {
  const dev = computeDeviationSnapshot(totals, targetCalories, targetMacros);
  const absCal = Math.abs(dev.caloriesPct);
  const absPro = Math.abs(dev.proteinPct);
  const absCarb = Math.abs(dev.carbsPct);
  const absFat = Math.abs(dev.fatPct);

  // Temel ağırlıklı sapma skoru
  let score = absCal * 2.2 + absPro * 2.0 + absFat * 1.8 + absCarb * 1.3;

  // Doğrulama sınırlarını aşan metrikler için belirgin ceza
  if (absCal > 10) score += (absCal - 10) * 6.0 + 25;
  if (targetMacros) {
    if (absPro > 15) score += (absPro - 15) * 5.0 + 25;
    if (absFat > 15) score += (absFat - 15) * 4.5 + 25;
    if (absCarb > 15) score += (absCarb - 15) * 3.5 + 20;
  }

  // Gerçekçi porsiyon sınırına dayanan öğünlere hafif ceza
  score += clampedCount * 1.5;

  return Number(score.toFixed(2));
}

function getDominantDeviation(
  dev: MacroDeviationSnapshot,
  hasTargetMacros: boolean
): { metric: MacroMetricKey; deviationPct: number } {
  const candidates: { metric: MacroMetricKey; deviationPct: number; priority: number }[] = [
    {
      metric: "calories",
      deviationPct: dev.caloriesPct,
      priority: Math.abs(dev.caloriesPct) > 10 ? Math.abs(dev.caloriesPct) * 1.6 : Math.abs(dev.caloriesPct),
    },
  ];

  if (hasTargetMacros) {
    candidates.push(
      {
        metric: "protein",
        deviationPct: dev.proteinPct,
        priority: Math.abs(dev.proteinPct) > 15 ? Math.abs(dev.proteinPct) * 1.5 : Math.abs(dev.proteinPct) * 1.15,
      },
      {
        metric: "fat",
        deviationPct: dev.fatPct,
        priority: Math.abs(dev.fatPct) > 15 ? Math.abs(dev.fatPct) * 1.4 : Math.abs(dev.fatPct) * 1.05,
      },
      {
        metric: "carbs",
        deviationPct: dev.carbsPct,
        priority: Math.abs(dev.carbsPct) > 15 ? Math.abs(dev.carbsPct) * 1.25 : Math.abs(dev.carbsPct) * 0.95,
      }
    );
  }

  candidates.sort((a, b) => b.priority - a.priority);
  return { metric: candidates[0].metric, deviationPct: candidates[0].deviationPct };
}

function buildSwapExplanation(params: {
  slotLabel: string;
  previousTitle: string;
  suggestedTitle: string;
  triggerMacro: MacroMetricKey;
  triggerDeviationPct: number;
  deltaProteinG: number;
  deltaCarbsG: number;
  deltaFatG: number;
  deltaCalories: number;
}): string {
  const {
    slotLabel,
    previousTitle,
    suggestedTitle,
    triggerMacro,
    triggerDeviationPct,
    deltaProteinG,
    deltaCarbsG,
    deltaFatG,
    deltaCalories,
  } = params;

  const pctText = formatTrPct(triggerDeviationPct);
  let focusPhrase = "genel kalori ve makro dengesini iyileştirmek için";
  if (triggerMacro === "protein" && triggerDeviationPct < 0 && deltaProteinG > 0) {
    focusPhrase = `protein sapması ${pctText} olduğu için protein oranı daha yüksek`;
  } else if (triggerMacro === "protein" && triggerDeviationPct > 0 && deltaProteinG < 0) {
    focusPhrase = `protein sapması ${pctText} olduğu için protein oranı daha dengeli`;
  } else if (triggerMacro === "fat" && triggerDeviationPct > 0 && deltaFatG < 0) {
    focusPhrase = `yağ sapması ${pctText} olduğu için yağ oranı daha düşük`;
  } else if (triggerMacro === "fat" && triggerDeviationPct < 0 && deltaFatG > 0) {
    focusPhrase = `yağ sapması ${pctText} olduğu için sağlıklı yağ desteği sağlayan`;
  } else if (triggerMacro === "carbs" && triggerDeviationPct > 0 && deltaCarbsG < 0) {
    focusPhrase = `karbonhidrat sapması ${pctText} olduğu için karbonhidratı daha düşük`;
  } else if (triggerMacro === "carbs" && triggerDeviationPct < 0 && deltaCarbsG > 0) {
    focusPhrase = `karbonhidrat sapması ${pctText} olduğu için karbonhidratı daha dengeli`;
  } else if (triggerMacro === "calories" && ((triggerDeviationPct < 0 && deltaCalories > 0) || (triggerDeviationPct > 0 && deltaCalories < 0))) {
    focusPhrase = `kalori sapması ${pctText} olduğu için günlük enerji hedefine daha yakın`;
  } else {
    focusPhrase = `günlük makro dengesini iyileştirmek için (${pctText} sapma nedeniyle)`;
  }

  const deltas = [
    `P ${formatTrDelta(deltaProteinG, "g")}`,
    `K ${formatTrDelta(deltaCarbsG, "g")}`,
    `Y ${formatTrDelta(deltaFatG, "g")}`,
    `${formatTrDelta(deltaCalories, " kcal")}`,
  ].join(" · ");

  return `${slotLabel} öğününde ${focusPhrase} "${suggestedTitle}" önerildi (önceki: "${previousTitle}" · ${deltas}).`;
}

/**
 * Belirli bir öğün için kullanıcının alerji/kısıtlarına %100 uygun güvenli alternatifleri
 * günlük kalori, protein, karbonhidrat ve yağ hedeflerine katkısına göre sıralar.
 */
export function rankMacroAwareAlternatives(params: {
  entries: IntegratedMealSlotEntry[];
  slotKey: IntegratedMealSlotEntry["slotKey"];
  recipes: RecipeItem[];
  dailyTargetKcal: number;
  targetMacros?: MacroTargets;
  allergies?: string[];
  conditions?: string[];
  dayIndex?: number;
}): MacroSwapRecommendation[] {
  const {
    entries,
    slotKey,
    recipes,
    dailyTargetKcal,
    targetMacros,
    allergies = [],
    conditions = [],
    dayIndex = 1,
  } = params;

  const slotIdx = entries.findIndex((e) => e.slotKey === slotKey);
  if (slotIdx === -1) return [];
  const currentEntry = entries[slotIdx];
  const currentItem = currentEntry.item;
  if (!currentItem) return [];

  const currentTotals = computeIntegratedTotals(entries);
  const currentClamped = entries.filter((e) => e.item?.wasScaleClamped).length;
  const currentScore = scoreDailyMacroBalance(
    currentTotals,
    dailyTargetKcal,
    targetMacros,
    currentClamped
  );
  const currentDev = computeDeviationSnapshot(
    currentTotals,
    dailyTargetKcal,
    targetMacros
  );
  const dominant = getDominantDeviation(currentDev, Boolean(targetMacros));

  const usedOtherIds = new Set(
    entries
      .filter((e) => e.slotKey !== slotKey && e.item !== null)
      .map((e) => e.item!.id)
  );

  // Güvenlik: Yalnızca alerji ve sağlık kısıtlarını %100 geçen tarifler değerlendirilir
  const safePool = recipes.filter(
    (r) =>
      r.mealType === currentEntry.mealType &&
      r.id !== currentItem.id &&
      getRecipeBlockedReasons(r, allergies, conditions).length === 0
  );

  const nonDuplicatePool = safePool.filter((r) => !usedOtherIds.has(r.id));
  const pool = nonDuplicatePool.length > 0 ? nonDuplicatePool : safePool;

  const scored: MacroSwapRecommendation[] = pool.map((candidate, rawIdx) => {
    const scaled = scaleRecipeForTarget({
      recipe: candidate,
      dailyTargetKcal,
      slotShare: currentEntry.share,
      allergies,
      conditions,
    });

    const nextEntries = entries.map((e, i) =>
      i === slotIdx ? { ...e, item: scaled } : e
    );
    const nextTotals = computeIntegratedTotals(nextEntries);
    const nextClamped = nextEntries.filter((e) => e.item?.wasScaleClamped).length;
    let nextScore = scoreDailyMacroBalance(
      nextTotals,
      dailyTargetKcal,
      targetMacros,
      nextClamped
    );

    const deltaProteinG = Number((scaled.scaledProteinG - currentItem.scaledProteinG).toFixed(1));
    const deltaCarbsG = Number((scaled.scaledCarbsG - currentItem.scaledCarbsG).toFixed(1));
    const deltaFatG = Number((scaled.scaledFatG - currentItem.scaledFatG).toFixed(1));
    const deltaCalories = scaled.scaledCaloriesKcal - currentItem.scaledCaloriesKcal;

    // Hedefli makro önceliklendirmesi: eksik proteinde yüksek protein, fazla yağda düşük yağ öncelikli
    if (targetMacros) {
      if (currentDev.proteinPct <= -10 && deltaProteinG > 0) {
        nextScore -= Math.min(8, deltaProteinG * 0.4);
      }
      if (currentDev.fatPct >= 10 && deltaFatG < 0) {
        nextScore -= Math.min(8, Math.abs(deltaFatG) * 0.6);
      }
      if (currentDev.carbsPct >= 10 && deltaCarbsG < 0) {
        nextScore -= Math.min(5, Math.abs(deltaCarbsG) * 0.2);
      } else if (currentDev.carbsPct <= -10 && deltaCarbsG > 0) {
        nextScore -= Math.min(5, deltaCarbsG * 0.2);
      }
    }

    // 7 gün çeşitliliğini korumak için eşit skorlarda gün indeksine göre deterministik küçük fark
    const dayDiversityTieBreak =
      (((rawIdx + dayIndex * 7) % Math.max(1, pool.length)) / Math.max(1, pool.length)) * 0.15;

    const finalScore = Number((nextScore + dayDiversityTieBreak).toFixed(3));
    const scoreImprovement = Number((currentScore - nextScore).toFixed(2));

    return {
      slotKey,
      slotLabel: currentEntry.label,
      recipe: scaled,
      resultingTotals: nextTotals,
      resultingScore: finalScore,
      scoreImprovement,
      deltaCalories,
      deltaProteinG,
      deltaCarbsG,
      deltaFatG,
      primaryMacro: dominant.metric,
      reason: buildSwapExplanation({
        slotLabel: currentEntry.label,
        previousTitle: currentItem.title,
        suggestedTitle: scaled.title,
        triggerMacro: dominant.metric,
        triggerDeviationPct: dominant.deviationPct,
        deltaProteinG,
        deltaCarbsG,
        deltaFatG,
        deltaCalories,
      }),
    };
  });

  return scored.sort((a, b) => a.resultingScore - b.resultingScore);
}

function validateProgramTotals(
  items: ScaledRecipeItem[],
  targetCalories: number,
  targetMacros?: MacroTargets
): ProgramValidationSummary {
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const item of items) {
    calories += item.scaledCaloriesKcal;
    protein += item.scaledProteinG;
    carbs += item.scaledCarbsG;
    fat += item.scaledFatG;
  }
  const macroCalories = Number((protein * 4 + carbs * 4 + fat * 9).toFixed(1));
  const mealCalories = Number(calories.toFixed(1));
  const mealDifference = Number((calories - targetCalories).toFixed(1));
  const macroDifference = Number((macroCalories - calories).toFixed(1));
  const calorieDeviationPct =
    targetCalories > 0
      ? Number((((calories - targetCalories) / targetCalories) * 100).toFixed(1))
      : null;

  const validMealCount = items.length === 5;
  const validAtwater = Math.abs(macroCalories - calories) <= 10;
  const validCalorieTarget =
    calorieDeviationPct !== null && Math.abs(calorieDeviationPct) <= 10;

  const failureReasons: string[] = [];
  if (!validMealCount) failureReasons.push(`${items.length}/5 güvenli öğün`);
  if (!validAtwater) {
    failureReasons.push(`Atwater farkı ${macroDifference > 0 ? "+" : ""}${macroDifference} kcal`);
  }
  if (!validCalorieTarget) {
    failureReasons.push(
      calorieDeviationPct === null
        ? "Geçersiz kalori hedefi"
        : `Kalori sapması ${calorieDeviationPct > 0 ? "+" : ""}${calorieDeviationPct}% (> ±%10)`
    );
  }

  let validMacros = true;
  if (targetMacros) {
    const check = (actual: number, target: number, label: string) => {
      const dev = target > 0 ? Number((((actual - target) / target) * 100).toFixed(1)) : 0;
      const ok = target > 0 && Math.abs(dev) <= 15;
      if (!ok) failureReasons.push(`${label} sapması ${dev > 0 ? "+" : ""}${dev}% (> ±%15)`);
      return ok;
    };
    const pOk = check(protein, targetMacros.protein, "Protein");
    const cOk = check(carbs, targetMacros.carbs, "Karbonhidrat");
    const fOk = check(fat, targetMacros.fat, "Yağ");
    validMacros = pOk && cOk && fOk;
  }

  return {
    mealCalories,
    macroCalories,
    targetCalories,
    mealDifference,
    macroDifference,
    calorieDeviationPct,
    validMealCount,
    validAtwater,
    validCalorieTarget,
    validMacros,
    failureReasons,
    valid: validMealCount && validAtwater && validCalorieTarget && validMacros,
  };
}

function buildMacroDiagnostics(params: {
  entries: IntegratedMealSlotEntry[];
  totals: IntegratedDailyTotals;
  dailyTargetKcal: number;
  targetMacros?: MacroTargets;
  clampedSlotCount: number;
  allergies: string[];
  conditions: string[];
  recipes: RecipeItem[];
  dayIndex: number;
}): {
  diagnostics: MacroDiagnosticItem[];
  recommendedAlternatives: MacroSwapRecommendation[];
} {
  const {
    entries,
    totals,
    dailyTargetKcal,
    targetMacros,
    clampedSlotCount,
    allergies,
    conditions,
    recipes,
    dayIndex,
  } = params;

  const dev = computeDeviationSnapshot(totals, dailyTargetKcal, targetMacros);
  const allRecs: MacroSwapRecommendation[] = [];

  for (const entry of entries) {
    if (!entry.item) continue;
    const ranked = rankMacroAwareAlternatives({
      entries,
      slotKey: entry.slotKey,
      recipes,
      dailyTargetKcal,
      targetMacros,
      allergies,
      conditions,
      dayIndex,
    });
    if (ranked.length > 0 && ranked[0].scoreImprovement > 0.25) {
      allRecs.push(ranked[0]);
    }
  }
  allRecs.sort((a, b) => b.scoreImprovement - a.scoreImprovement);

  const diagnostics: MacroDiagnosticItem[] = [];
  const scaleBand = `${MIN_REALISTIC_SCALE.toFixed(2).replace(".", ",")}x–${MAX_REALISTIC_SCALE.toFixed(2).replace(".", ",")}x`;
  const hasFilterConstraints = allergies.length > 0 || conditions.length > 0;

  if (Math.abs(dev.caloriesPct) > 10) {
    const bestForCal =
      allRecs.find((r) =>
        dev.caloriesPct < 0 ? r.deltaCalories > 0 : r.deltaCalories < 0
      ) ?? allRecs[0] ?? null;
    const cause =
      clampedSlotCount > 0
        ? `Gerçekçi porsiyon sınırları (${scaleBand}) yapay olarak aşılmadığı için günlük enerji hedefine ulaşılamadı.`
        : hasFilterConstraints
          ? "Seçili alerji/kısıtlar nedeniyle güvenli tarif havuzundaki enerji aralığı daraldı."
          : "Seçili öğün kombinasyonunun toplam enerjisi hedef bandın (±%10) dışında kaldı.";
    diagnostics.push({
      metric: "calories",
      label: "Kalori",
      target: dailyTargetKcal,
      actual: totals.calories,
      unit: "kcal",
      deviationPct: dev.caloriesPct,
      reason: `Kalori sapması ${formatTrPct(dev.caloriesPct)}. ${cause}`,
      recommendedSwap: bestForCal,
    });
  }

  if (targetMacros) {
    if (Math.abs(dev.proteinPct) > 15) {
      const bestForProtein =
        allRecs.find((r) =>
          dev.proteinPct < 0 ? r.deltaProteinG > 0 : r.deltaProteinG < 0
        ) ?? null;
      const cause =
        dev.proteinPct < 0
          ? clampedSlotCount > 0
            ? `Porsiyon üst sınırı (${MAX_REALISTIC_SCALE.toFixed(2).replace(".", ",")}x) korunurken yüksek protein hedefi güvenli tariflerle tamamen karşılanamadı.`
            : hasFilterConstraints
              ? "Seçili alerji/kısıtlar protein kaynaklarını (ör. süt/yumurta/balık) azalttığı için protein hedefi eksik kaldı."
              : "Mevcut 5 öğün kombinasyonunda protein yoğunluğu hedefin altında kaldı."
          : "Seçili öğünlerde protein yoğunluğu hedefin üzerinde kaldı.";
      diagnostics.push({
        metric: "protein",
        label: "Protein",
        target: targetMacros.protein,
        actual: totals.protein,
        unit: "g",
        deviationPct: dev.proteinPct,
        reason: `Protein sapması ${formatTrPct(dev.proteinPct)}. ${cause}`,
        recommendedSwap: bestForProtein,
      });
    }

    if (Math.abs(dev.fatPct) > 15) {
      const bestForFat =
        allRecs.find((r) =>
          dev.fatPct > 0 ? r.deltaFatG < 0 : r.deltaFatG > 0
        ) ?? null;
      const cause =
        dev.fatPct > 0
          ? "Seçili tariflerin yağ oranı hedefin üzerinde; daha düşük yağlı alternatifler önceliklendirildi."
          : "Seçili tariflerin toplam yağ içeriği hedefin altında kaldı.";
      diagnostics.push({
        metric: "fat",
        label: "Yağ",
        target: targetMacros.fat,
        actual: totals.fat,
        unit: "g",
        deviationPct: dev.fatPct,
        reason: `Yağ sapması ${formatTrPct(dev.fatPct)}. ${cause}`,
        recommendedSwap: bestForFat,
      });
    }

    if (Math.abs(dev.carbsPct) > 15) {
      const bestForCarb =
        allRecs.find((r) =>
          dev.carbsPct > 0 ? r.deltaCarbsG < 0 : r.deltaCarbsG > 0
        ) ?? null;
      const cause =
        dev.carbsPct > 0
          ? "Seçili öğünlerin karbonhidrat içeriği günlük hedefin üzerinde kaldı."
          : clampedSlotCount > 0
            ? `Porsiyon sınırları (${scaleBand}) nedeniyle karbonhidrat hedefine tam ulaşılamadı.`
            : "Seçili öğünlerin karbonhidrat içeriği hedefin altında kaldı.";
      diagnostics.push({
        metric: "carbs",
        label: "Karbonhidrat",
        target: targetMacros.carbs,
        actual: totals.carbs,
        unit: "g",
        deviationPct: dev.carbsPct,
        reason: `Karbonhidrat sapması ${formatTrPct(dev.carbsPct)}. ${cause}`,
        recommendedSwap: bestForCarb,
      });
    }
  }

  return {
    diagnostics,
    recommendedAlternatives: allRecs.slice(0, 3),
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
  slotRecipeOverrides?: Partial<Record<IntegratedMealSlotEntry["slotKey"], string>>;
  targetMacros?: MacroTargets;
  enableMacroOptimization?: boolean;
  expertBlocked?: boolean;
  expertBlockReasons?: string[];
}): {
  entries: IntegratedMealSlotEntry[];
  totals: IntegratedDailyTotals;
  filterAudit: IntegratedFilterAudit;
  programBlocked: boolean;
  blockReason: string | null;
  clampedSlotCount: number;
  validation: ProgramValidationSummary;
  optimizationReport: MacroOptimizationReport;
} {
  const {
    recipes,
    dailyTargetKcal,
    dayIndex,
    allergies = [],
    conditions = [],
    swapFocus = "standard",
    slotOffsets = {},
    slotRecipeOverrides = {},
    targetMacros,
    enableMacroOptimization = true,
    expertBlocked = false,
    expertBlockReasons = [],
  } = params;

  const filterAudit = auditRecipesForProfile(recipes, allergies, conditions);

  // Klinik güvenlik kapısı aktifse hiçbir öğün veya diyet planı üretme
  if (expertBlocked) {
    const reason =
      expertBlockReasons.length > 0
        ? expertBlockReasons.join(" ")
        : "Uzman değerlendirmesi gerektiren durum nedeniyle otomatik diyet programı durduruldu.";
    const blockedEntries: IntegratedMealSlotEntry[] = FIVE_MEAL_SLOTS.map((cfg) => ({
      slotKey: cfg.slotKey,
      label: cfg.label,
      mealType: cfg.mealType,
      share: cfg.share,
      item: null,
      missingReason: reason,
    }));
    const totals = computeIntegratedTotals(blockedEntries);
    return {
      entries: blockedEntries,
      totals,
      filterAudit,
      programBlocked: true,
      blockReason: reason,
      clampedSlotCount: 0,
      validation: validateProgramTotals([], dailyTargetKcal, targetMacros),
      optimizationReport: {
        enabled: false,
        improved: false,
        initialScore: 0,
        finalScore: 0,
        initialTotals: totals,
        finalTotals: totals,
        appliedSwaps: [],
        diagnostics: [],
        recommendedAlternatives: [],
      },
    };
  }

  let morningSnackId: string | null = null;
  const baseEntries: IntegratedMealSlotEntry[] = FIVE_MEAL_SLOTS.map((cfg) => {
    const pool = recipes.filter((r) => r.mealType === cfg.mealType);
    const safePool = pool.filter(
      (r) => getRecipeBlockedReasons(r, allergies, conditions).length === 0
    );

    // Güvenlik: Alerji/kısıtlarla uyumlu tarif yoksa ASLA alerjenli/kısıtlı tarife geri dönme
    if (safePool.length === 0) {
      return {
        slotKey: cfg.slotKey,
        label: cfg.label,
        mealType: cfg.mealType,
        share: cfg.share,
        item: null,
        missingReason:
          "Bu öğün için seçili alerji ve kısıtlarla uyumlu güvenli tarif bulunamadı; güvenlik gereği alerjenli veya kısıtlı tarif önerilmedi.",
      };
    }

    let candidates = safePool;

    if (swapFocus === "high_satiety_low_gi") {
      const fiberFirst = candidates.filter(
        (r) => !r.chronicRestrictions.includes("Diyabet / İnsülin Direnci")
      );
      if (fiberFirst.length > 0) candidates = fiberFirst;
    } else if (swapFocus === "balanced_protein") {
      const proteinFirst = candidates.filter((r) => r.proteinG >= 15);
      if (proteinFirst.length > 0) candidates = proteinFirst;
    }

    // Kullanıcı belirli bir güvenli tarif seçtiyse (ve alerji/kısıtları geçiyorsa) onu kullan
    const overrideId = slotRecipeOverrides[cfg.slotKey];
    const overrideRecipe = overrideId
      ? safePool.find((r) => r.id === overrideId)
      : undefined;

    let picked: RecipeItem;
    if (overrideRecipe) {
      picked = overrideRecipe;
    } else {
      const manualOffset = targetMacros ? 0 : (slotOffsets[cfg.slotKey] ?? 0);
      const rawIdx = dayIndex - 1 + cfg.offsetShift + manualOffset;
      let idx =
        ((rawIdx % candidates.length) + candidates.length) % candidates.length;

      // Aynı gün sabah ve ikindi ara öğününün birebir aynı tarife düşmesini önle (havuz > 1 ise)
      if (
        cfg.slotKey === "afternoon_snack" &&
        morningSnackId &&
        candidates.length > 1 &&
        candidates[idx].id === morningSnackId
      ) {
        idx = (idx + 1) % candidates.length;
      }

      picked = candidates[idx];
    }

    if (cfg.slotKey === "morning_snack") {
      morningSnackId = picked.id;
    }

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

  const initialTotals = computeIntegratedTotals(baseEntries);
  const initialClamped = baseEntries.filter((e) => e.item?.wasScaleClamped).length;
  const initialScore = scoreDailyMacroBalance(
    initialTotals,
    dailyTargetKcal,
    targetMacros,
    initialClamped
  );

  let entries = [...baseEntries];
  const appliedSwaps: MacroOptimizationStep[] = [];
  const hasMissingSlots = entries.some((e) => e.item === null);

  // Çok öğünlü makro & kalori dengeleme motoru (yalnızca güvenli havuz içinden ve gerçekçi porsiyonlarda)
  if (!hasMissingSlots && targetMacros && enableMacroOptimization) {
    const pinnedSlots = new Set<IntegratedMealSlotEntry["slotKey"]>(
      Object.entries(slotRecipeOverrides)
        .filter(([, id]) => Boolean(id))
        .map(([k]) => k as IntegratedMealSlotEntry["slotKey"])
    );

    const slotOrder: IntegratedMealSlotEntry["slotKey"][] = [
      "lunch",
      "dinner",
      "breakfast",
      "afternoon_snack",
      "morning_snack",
    ];

    // 2 geçişli koordinat inişi: bir öğündeki değişimi diğer öğünlerle birlikte dengeler
    for (let pass = 0; pass < 2; pass += 1) {
      let changedInPass = false;

      for (const slotKey of slotOrder) {
        if (pinnedSlots.has(slotKey)) continue;
        const currentTotals = computeIntegratedTotals(entries);
        const currentItems = entries
          .map((e) => e.item)
          .filter((item): item is ScaledRecipeItem => item !== null);
        const currentValidation = validateProgramTotals(
          currentItems,
          dailyTargetKcal,
          targetMacros
        );
        const currentDev = computeDeviationSnapshot(
          currentTotals,
          dailyTargetKcal,
          targetMacros
        );

        // Tüm doğrulama kapıları geçildi ve makrolar ±%8 içindeyse ekstra değişiklik yapma
        if (
          currentValidation.valid &&
          Math.abs(currentDev.proteinPct) <= 8 &&
          Math.abs(currentDev.fatPct) <= 8 &&
          Math.abs(currentDev.carbsPct) <= 8 &&
          Math.abs(currentDev.caloriesPct) <= 5
        ) {
          break;
        }

        const slotIdx = entries.findIndex((e) => e.slotKey === slotKey);
        const prevItem = entries[slotIdx]?.item;
        if (!prevItem) continue;

        const ranked = rankMacroAwareAlternatives({
          entries,
          slotKey,
          recipes,
          dailyTargetKcal,
          targetMacros,
          allergies,
          conditions,
          dayIndex: dayIndex + pass,
        });

        const best = ranked[0];
        if (!best || best.scoreImprovement < 1.5) continue;

        const dominant = getDominantDeviation(currentDev, true);
        entries = entries.map((e, i) =>
          i === slotIdx ? { ...e, item: best.recipe } : e
        );
        changedInPass = true;

        appliedSwaps.push({
          slotKey,
          slotLabel: entries[slotIdx].label,
          previousRecipeId: prevItem.id,
          previousTitle: prevItem.title,
          suggestedRecipeId: best.recipe.id,
          suggestedTitle: best.recipe.title,
          triggerMacro: dominant.metric,
          triggerDeviationPct: dominant.deviationPct,
          explanation: buildSwapExplanation({
            slotLabel: entries[slotIdx].label,
            previousTitle: prevItem.title,
            suggestedTitle: best.recipe.title,
            triggerMacro: dominant.metric,
            triggerDeviationPct: dominant.deviationPct,
            deltaProteinG: best.deltaProteinG,
            deltaCarbsG: best.deltaCarbsG,
            deltaFatG: best.deltaFatG,
            deltaCalories: best.deltaCalories,
          }),
          deltaCalories: best.deltaCalories,
          deltaProteinG: best.deltaProteinG,
          deltaCarbsG: best.deltaCarbsG,
          deltaFatG: best.deltaFatG,
        });
      }

      if (!changedInPass) break;
    }

    // Kullanıcı "Tarifi Değiştir" butonuna tıkladıysa (slotOffsets > 0), makro sıralı sıradaki güvenli alternatifi seç
    for (const cfg of FIVE_MEAL_SLOTS) {
      const offset = slotOffsets[cfg.slotKey] ?? 0;
      if (offset <= 0 || pinnedSlots.has(cfg.slotKey)) continue;
      const slotIdx = entries.findIndex((e) => e.slotKey === cfg.slotKey);
      const prevItem = entries[slotIdx]?.item;
      if (!prevItem) continue;

      const ranked = rankMacroAwareAlternatives({
        entries,
        slotKey: cfg.slotKey,
        recipes,
        dailyTargetKcal,
        targetMacros,
        allergies,
        conditions,
        dayIndex,
      });
      if (ranked.length === 0) continue;

      const pick = ranked[(offset - 1) % ranked.length];
      entries = entries.map((e, i) =>
        i === slotIdx ? { ...e, item: pick.recipe } : e
      );
    }
  }

  const totals = computeIntegratedTotals(entries);
  const validItems = entries
    .map((e) => e.item)
    .filter((item): item is ScaledRecipeItem => item !== null);
  const clampedSlotCount = validItems.filter((item) => item.wasScaleClamped).length;
  const missingSlots = entries.filter((e) => e.item === null);
  const validation = validateProgramTotals(
    validItems,
    dailyTargetKcal,
    targetMacros
  );

  const finalScore = scoreDailyMacroBalance(
    totals,
    dailyTargetKcal,
    targetMacros,
    clampedSlotCount
  );

  const { diagnostics, recommendedAlternatives } = !hasMissingSlots
    ? buildMacroDiagnostics({
        entries,
        totals,
        dailyTargetKcal,
        targetMacros,
        clampedSlotCount,
        allergies,
        conditions,
        recipes,
        dayIndex,
      })
    : { diagnostics: [], recommendedAlternatives: [] };

  const programBlocked = missingSlots.length > 0;
  const blockReason = programBlocked
    ? `Seçili alerji/kısıtlar için ${missingSlots.map((s) => s.label).join(", ")} öğünlerinde güvenli tarif bulunamadı; güvenli filtreleme tamamlanamadığı için program durduruldu ve uzman değerlendirmesi önerilir.`
    : null;

  return {
    entries,
    totals,
    filterAudit,
    programBlocked,
    blockReason,
    clampedSlotCount,
    validation,
    optimizationReport: {
      enabled: Boolean(targetMacros && enableMacroOptimization),
      improved: finalScore < initialScore - 0.5,
      initialScore,
      finalScore,
      initialTotals,
      finalTotals: totals,
      appliedSwaps,
      diagnostics,
      recommendedAlternatives,
    },
  };
}

export function buildDailyIntegratedProgram(params: {
  recipes: RecipeItem[];
  dailyTargetKcal: number;
  dayIndex: number;
  allergies?: string[];
  conditions?: string[];
  swapFocus?: "high_satiety_low_gi" | "balanced_protein" | "standard";
}): Record<MealType, ScaledRecipeItem | null> {
  const {
    recipes,
    dailyTargetKcal,
    dayIndex,
    allergies = [],
    conditions = [],
    swapFocus = "standard",
  } = params;

  const slots: MealType[] = ["Kahvaltı", "Öğle", "Akşam", "Ara Öğün"];
  const result = {} as Record<MealType, ScaledRecipeItem | null>;

  for (const slot of slots) {
    const pool = recipes.filter((r) => r.mealType === slot);
    const safePool = pool.filter(
      (r) => getRecipeBlockedReasons(r, allergies, conditions).length === 0
    );

    if (safePool.length === 0) {
      result[slot] = null;
      continue;
    }

    let candidates = safePool;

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
      (((dayIndex - 1) % candidates.length) + candidates.length) %
      candidates.length;
    const picked = candidates[idx];
    result[slot] = scaleRecipeForTarget({
      recipe: picked,
      dailyTargetKcal,
      allergies,
      conditions,
    });
  }

  return result;
}
