import { calculateNutrition } from "./calculateNutrition";
import {
  buildFiveMealProgram,
  computeIntegratedTotals,
  scaleRecipeForTarget,
  type IntegratedDailyTotals,
  type IntegratedFilterAudit,
  type IntegratedMealSlotEntry,
  type ScaledRecipeItem,
} from "./integratedProgramEngine";
import type { RecipeItem } from "@/data/recipes";

export type CanonicalGender = "male" | "female";

export const UNIQUE_DAY_LABELS: { full: string; short: string }[] = [
  { full: "Pazartesi", short: "Pzt" },
  { full: "Salı", short: "Sal" },
  { full: "Çarşamba", short: "Çar" },
  { full: "Perşembe", short: "Per" },
  { full: "Cuma", short: "Cum" },
  { full: "Cumartesi", short: "Cmt" },
  { full: "Pazar", short: "Paz" },
];

export function getUniqueShortDayLabel(dayName: string): string {
  return (
    UNIQUE_DAY_LABELS.find((d) => d.full === dayName)?.short ??
    dayName.slice(0, 3)
  );
}

/**
 * Mifflin-St Jeor Bazal Metabolizma Hızı (BMR)
 */
export function calculateBMR(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: CanonicalGender
): number {
  const constant = gender === "male" ? 5 : -161;
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + constant);
}

/**
 * Toplam Günlük Enerji Harcaması (TDEE)
 */
export function calculateTDEE(bmr: number, activityMultiplier: number): number {
  return Math.round(bmr * activityMultiplier);
}

/**
 * Vücut Kitle İndeksi (BMI)
 */
export function calculateBMI(
  weightKg: number,
  heightCm: number
): { value: number; category: string } {
  const heightM = Math.max(0.5, heightCm / 100);
  const value = Number((weightKg / (heightM * heightM)).toFixed(1));
  const category =
    value < 18.5
      ? "Zayıf"
      : value < 25
        ? "Normal"
        : value < 30
          ? "Fazla Kilolu"
          : "Obez";
  return { value, category };
}

/**
 * Makro gramajları (Protein × 4, Karbonhidrat × 4, Yağ × 9) ve Atwater yuvarlama kontrolü.
 */
export function calculateMacros(
  targetCalories: number,
  ratios: { proteinPct: number; carbsPct: number; fatPct: number }
): {
  proteinG: number;
  carbsG: number;
  fatG: number;
  atwaterCheckKcal: number;
  roundingDiffKcal: number;
} {
  const proteinG = Math.round((targetCalories * (ratios.proteinPct / 100)) / 4);
  const carbsG = Math.round((targetCalories * (ratios.carbsPct / 100)) / 4);
  const fatG = Math.round((targetCalories * (ratios.fatPct / 100)) / 9);
  const atwaterCheckKcal = proteinG * 4 + carbsG * 4 + fatG * 9;
  return {
    proteinG,
    carbsG,
    fatG,
    atwaterCheckKcal,
    roundingDiffKcal: atwaterCheckKcal - targetCalories,
  };
}

/**
 * Tek tarifin ölçeklenmiş besin değerlerini Atwater (4/4/9) tutarlılığıyla hesaplar.
 */
export function calculateRecipeNutrition(
  recipe: RecipeItem,
  dailyTargetKcal: number,
  slotShare?: number,
  allergies: string[] = [],
  conditions: string[] = []
): ScaledRecipeItem {
  return scaleRecipeForTarget({
    recipe,
    dailyTargetKcal,
    slotShare,
    allergies,
    conditions,
  });
}

/**
 * 5 öğünlük tek birleşik günlük plan üretir.
 */
export function calculateDailyPlan(params: {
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
  return buildFiveMealProgram(params);
}

/**
 * Hedef vs gerçekleşen besin sapmasını kcal ve yüzde (%) olarak hesaplar.
 */
export function calculateNutritionDeviation(
  target: number,
  actual: number
): {
  target: number;
  actual: number;
  diff: number;
  percentDeviation: number;
  absPercentDeviation: number;
  status: "optimal" | "acceptable" | "warning";
} {
  const diff = Number((actual - target).toFixed(1));
  const percentDeviation =
    target > 0 ? Number((((actual - target) / target) * 100).toFixed(1)) : 0;
  const absPercentDeviation = Math.abs(percentDeviation);
  const status =
    absPercentDeviation <= 4
      ? "optimal"
      : absPercentDeviation <= 8
        ? "acceptable"
        : "warning";
  return {
    target,
    actual,
    diff,
    percentDeviation,
    absPercentDeviation,
    status,
  };
}

export { calculateNutrition, computeIntegratedTotals };
