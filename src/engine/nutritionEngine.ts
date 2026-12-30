export type EngineGender = "male" | "female";
export type EngineGoal = "lose" | "maintain" | "gain";
export type MealSlotKey =
  | "BREAKFAST"
  | "MORNING_SNACK"
  | "LUNCH"
  | "AFTERNOON_SNACK"
  | "DINNER";

export const VALID_ACTIVITY_MULTIPLIERS = [1.2, 1.375, 1.55, 1.725, 1.9] as const;

export const REQUIRED_MEAL_SLOTS: MealSlotKey[] = [
  "BREAKFAST",
  "MORNING_SNACK",
  "LUNCH",
  "AFTERNOON_SNACK",
  "DINNER",
];

export const UNIQUE_WEEKDAYS = [
  "Pazartesi",
  "Salı",
  "Çarşamba",
  "Perşembe",
  "Cuma",
  "Cumartesi",
  "Pazar",
] as const;

export interface EngineProfile {
  gender?: EngineGender | "";
  age?: number | null;
  weightKg?: number | null;
  heightCm?: number | null;
  activityMultiplier?: number | null;
  goal?: EngineGoal;
  allergies?: string[];
  diseases?: string[];
  medications?: string;
  specialConditions?: string[];
}

export interface ProfileValidationResult {
  valid: boolean;
  expertRequired: boolean;
  errors: string[];
  expertReasons: string[];
}

export function validateProfile(profile: EngineProfile): ProfileValidationResult {
  const errors: string[] = [];
  const expertReasons: string[] = [];

  if (profile.gender !== "male" && profile.gender !== "female") {
    errors.push("Cinsiyet seçimi zorunludur.");
  }

  if (
    typeof profile.heightCm !== "number" ||
    !Number.isFinite(profile.heightCm) ||
    profile.heightCm <= 0
  ) {
    errors.push("Boy 0'dan büyük geçerli bir sayı olmalıdır.");
  }

  if (
    typeof profile.weightKg !== "number" ||
    !Number.isFinite(profile.weightKg) ||
    profile.weightKg <= 0
  ) {
    errors.push("Kilo 0'dan büyük geçerli bir sayı olmalıdır.");
  }

  if (
    typeof profile.age !== "number" ||
    !Number.isFinite(profile.age) ||
    !Number.isInteger(profile.age) ||
    profile.age <= 0
  ) {
    errors.push("Yaş geçerli bir pozitif tam sayı olmalıdır.");
  }

  if (
    typeof profile.activityMultiplier !== "number" ||
    !VALID_ACTIVITY_MULTIPLIERS.includes(
      profile.activityMultiplier as (typeof VALID_ACTIVITY_MULTIPLIERS)[number]
    )
  ) {
    errors.push("Geçerli bir aktivite katsayısı seçilmelidir.");
  }

  if (typeof profile.age === "number" && Number.isInteger(profile.age) && profile.age < 18 && profile.age > 0) {
    expertReasons.push("18 yaş altı kullanıcılar için yetişkin enerji/kalori açığı algoritması uygulanmaz.");
  }

  if (Array.isArray(profile.specialConditions) && profile.specialConditions.length > 0) {
    expertReasons.push("Özel durum (hamilelik, emzirme, yeme bozukluğu riski) nedeniyle uzman değerlendirmesi gerekir.");
  }

  if (typeof profile.medications === "string" && profile.medications.trim().length > 0) {
    expertReasons.push("Düzenli ilaç kullanımı nedeniyle besin-ilaç etkileşimi açısından uzman değerlendirmesi gerekir.");
  }

  if (Array.isArray(profile.diseases) && profile.diseases.length > 0) {
    expertReasons.push("Kronik hastalık veya özel tıbbi durum nedeniyle otomatik diyet reçetesi oluşturulmaz.");
  }

  return {
    valid: errors.length === 0,
    expertRequired: expertReasons.length > 0,
    errors,
    expertReasons,
  };
}

export function calculateBMI(
  weightKg: number,
  heightCm: number
): { value: number; category: string } {
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm) || weightKg <= 0 || heightCm <= 0) {
    throw new Error("VKİ için geçerli boy ve kilo gereklidir.");
  }
  const heightM = heightCm / 100;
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

export function calculateBMR(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: EngineGender
): number {
  if (age < 18) {
    throw new Error("18 yaş altında yetişkin Mifflin-St Jeor denklemi uygulanmaz.");
  }
  const offset = gender === "male" ? 5 : -161;
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + offset);
}

export function calculateTDEE(bmr: number, activityMultiplier: number): number {
  if (
    !VALID_ACTIVITY_MULTIPLIERS.includes(
      activityMultiplier as (typeof VALID_ACTIVITY_MULTIPLIERS)[number]
    )
  ) {
    throw new Error("Geçersiz aktivite katsayısı.");
  }
  return Math.round(bmr * activityMultiplier);
}

export function calculateMacroEnergy(macros: {
  protein: number;
  carbs: number;
  fat: number;
  targetCalories: number;
}) {
  const proteinEnergy = macros.protein * 4;
  const carbEnergy = macros.carbs * 4;
  const fatEnergy = macros.fat * 9;
  const total = Number((proteinEnergy + carbEnergy + fatEnergy).toFixed(1));
  const difference = Number((total - macros.targetCalories).toFixed(1));
  const differencePercent =
    macros.targetCalories > 0
      ? Number(((difference / macros.targetCalories) * 100).toFixed(2))
      : null;

  return {
    proteinEnergy: Number(proteinEnergy.toFixed(1)),
    carbEnergy: Number(carbEnergy.toFixed(1)),
    fatEnergy: Number(fatEnergy.toFixed(1)),
    total,
    difference,
    differencePercent,
  };
}

export function calculateMacros(
  targetCalories: number,
  ratios: { proteinPct: number; carbsPct: number; fatPct: number }
) {
  const protein = Math.round((targetCalories * (ratios.proteinPct / 100)) / 4);
  const carbs = Math.round((targetCalories * (ratios.carbsPct / 100)) / 4);
  const fat = Math.round((targetCalories * (ratios.fatPct / 100)) / 9);
  const energy = calculateMacroEnergy({
    protein,
    carbs,
    fat,
    targetCalories,
  });
  return { protein, carbs, fat, ...energy };
}

export interface EngineRecipeInput {
  id: string;
  title: string;
  mealType: "Kahvaltı" | "Ara Öğün" | "Öğle" | "Akşam";
  proteinG: number;
  carbsG: number;
  fatG: number;
  caloriesKcal?: number;
  allergens?: string[];
  allergensUnknown?: boolean;
  chronicRestrictions?: string[];
  ingredients?: { name: string; baseGrams: number }[];
}

export interface EngineMealEntry {
  slot: MealSlotKey;
  recipeId: string;
  title: string;
  scaleFactor: number;
  servings: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: { name: string; grams: number }[];
}

export interface EngineDailyPlan {
  date: string;
  dayName?: string;
  meals: EngineMealEntry[];
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

export function calculateRecipeNutrition(
  recipe: EngineRecipeInput,
  scaleFactor = 1
) {
  const safeScale = Math.max(0.4, Math.min(3.0, Number(scaleFactor.toFixed(2))));
  const protein = Number((recipe.proteinG * safeScale).toFixed(1));
  const carbs = Number((recipe.carbsG * safeScale).toFixed(1));
  const fat = Number((recipe.fatG * safeScale).toFixed(1));
  const calories = Math.round(protein * 4 + carbs * 4 + fat * 9);
  const ingredients = (recipe.ingredients ?? []).map((ing) => ({
    name: ing.name,
    grams: Math.max(1, Math.round(ing.baseGrams * safeScale)),
  }));

  return {
    scaleFactor: safeScale,
    servings: safeScale,
    calories,
    protein,
    carbs,
    fat,
    ingredients,
  };
}

export function calculateDailyNutrition(
  meals: EngineMealEntry[]
): EngineDailyPlan["totals"] {
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const m of meals) {
    calories += m.calories;
    protein += m.protein;
    carbs += m.carbs;
    fat += m.fat;
  }
  return {
    calories: Math.round(calories),
    protein: Number(protein.toFixed(1)),
    carbs: Number(carbs.toFixed(1)),
    fat: Number(fat.toFixed(1)),
  };
}

export function calculateDeviation(target: number, actual: number) {
  const difference = Number((actual - target).toFixed(1));
  const differencePercent =
    target > 0 ? Number(((difference / target) * 100).toFixed(2)) : null;
  return {
    target,
    actual,
    difference,
    differencePercent,
    absPercent: differencePercent === null ? null : Math.abs(differencePercent),
  };
}

const UNCERTAIN_ALLERGEN_TOKENS = new Set([
  "",
  "bilinmiyor",
  "belirsiz",
  "unknown",
  "uncertain",
  "?",
]);

export function hasInvalidOrUncertainAllergens(recipe: {
  allergens?: unknown;
  allergensUnknown?: boolean;
}): boolean {
  if (recipe.allergensUnknown === true) return true;
  if (!Array.isArray(recipe.allergens)) return true;
  return recipe.allergens.some(
    (entry) =>
      typeof entry !== "string" ||
      UNCERTAIN_ALLERGEN_TOKENS.has(entry.trim().toLocaleLowerCase("tr-TR"))
  );
}

export function filterRecipesForEngine<T extends EngineRecipeInput>(
  recipes: T[],
  allergies: string[] = [],
  diseases: string[] = []
): {
  totalRecipes: number;
  eligibleRecipes: T[];
  excludedRecipes: T[];
  unknownRecipes: T[];
} {
  const eligibleRecipes: T[] = [];
  const excludedRecipes: T[] = [];
  const unknownRecipes: T[] = [];

  for (const r of recipes) {
    // Eksik veya belirsiz alerjen bilgisi olan tarif ASLA güvenli (eligible) kabul edilmez
    if (hasInvalidOrUncertainAllergens(r)) {
      unknownRecipes.push(r);
      continue;
    }
    const allergens = r.allergens!;
    const allergenHit =
      allergies.some((a) => allergens.includes(a)) ||
      (allergies.includes("Kabuklu Deniz Ürünleri") && allergens.includes("Balık")) ||
      (allergies.includes("Balık") && allergens.includes("Kabuklu Deniz Ürünleri"));
    const diseaseHit =
      Array.isArray(r.chronicRestrictions) &&
      diseases.some((d) => r.chronicRestrictions!.includes(d));

    if (allergenHit || diseaseHit) {
      excludedRecipes.push(r);
    } else {
      eligibleRecipes.push(r);
    }
  }

  return {
    totalRecipes: recipes.length,
    eligibleRecipes,
    excludedRecipes,
    unknownRecipes,
  };
}

export function buildWeeklyDailyPlans(params: {
  recipes: EngineRecipeInput[];
  startDateISO: string;
  allergies?: string[];
  diseases?: string[];
  scaleFactor?: number;
}): {
  days: EngineDailyPlan[];
  weeklyTotals: EngineDailyPlan["totals"];
} {
  const {
    recipes,
    startDateISO,
    allergies = [],
    diseases = [],
    scaleFactor = 1,
  } = params;

  const { eligibleRecipes } = filterRecipesForEngine(recipes, allergies, diseases);
  const byType = (type: EngineRecipeInput["mealType"]) =>
    eligibleRecipes.filter((r) => r.mealType === type);

  const slotSource: { slot: MealSlotKey; type: EngineRecipeInput["mealType"]; shift: number }[] = [
    { slot: "BREAKFAST", type: "Kahvaltı", shift: 0 },
    { slot: "MORNING_SNACK", type: "Ara Öğün", shift: 0 },
    { slot: "LUNCH", type: "Öğle", shift: 0 },
    { slot: "AFTERNOON_SNACK", type: "Ara Öğün", shift: 7 },
    { slot: "DINNER", type: "Akşam", shift: 0 },
  ];

  const [y, m, d] = startDateISO.split("-").map(Number);

  const days: EngineDailyPlan[] = UNIQUE_WEEKDAYS.map((dayName, dayIdx) => {
    const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + dayIdx));
    const date = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;

    const meals: EngineMealEntry[] = [];
    for (const cfg of slotSource) {
      const pool = byType(cfg.type);
      if (pool.length === 0) continue;
      const picked = pool[(dayIdx + cfg.shift) % pool.length];
      const nut = calculateRecipeNutrition(picked, scaleFactor);
      meals.push({
        slot: cfg.slot,
        recipeId: picked.id,
        title: picked.title,
        scaleFactor: nut.scaleFactor,
        servings: nut.servings,
        calories: nut.calories,
        protein: nut.protein,
        carbs: nut.carbs,
        fat: nut.fat,
        ingredients: nut.ingredients,
      });
    }

    return {
      date,
      dayName,
      meals,
      totals: calculateDailyNutrition(meals),
    };
  });

  const weeklyTotals = days.reduce(
    (acc, day) => ({
      calories: acc.calories + day.totals.calories,
      protein: Number((acc.protein + day.totals.protein).toFixed(1)),
      carbs: Number((acc.carbs + day.totals.carbs).toFixed(1)),
      fat: Number((acc.fat + day.totals.fat).toFixed(1)),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  return { days, weeklyTotals };
}

export type Nutrition = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type MacroTargets = {
  protein: number;
  carbs: number;
  fat: number;
};

export interface NutritionValidationOptions {
  calorieTolerancePct?: number; // varsayılan %10
  macroTolerancePct?: number; // varsayılan %15
  atwaterToleranceKcal?: number; // varsayılan 10 kcal
}

export function validateNutrition(
  meals: Nutrition[],
  targetCalories: number,
  targetMacros?: MacroTargets,
  options: NutritionValidationOptions = {}
) {
  const calorieTolerancePct = options.calorieTolerancePct ?? 10;
  const macroTolerancePct = options.macroTolerancePct ?? 15;
  const atwaterToleranceKcal = options.atwaterToleranceKcal ?? 10;

  const totals = meals.reduce(
    (sum, meal) => ({
      calories: sum.calories + meal.calories,
      protein: sum.protein + meal.protein,
      carbs: sum.carbs + meal.carbs,
      fat: sum.fat + meal.fat,
    }),
    {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
    }
  );

  const macroCalories =
    totals.protein * 4 +
    totals.carbs * 4 +
    totals.fat * 9;

  const mealCalories = Number(totals.calories.toFixed(1));
  const roundedMacroCalories = Number(macroCalories.toFixed(1));
  const mealDifference = Number((totals.calories - targetCalories).toFixed(1));
  const macroDifference = Number((macroCalories - totals.calories).toFixed(1));
  const calorieDeviationPct =
    targetCalories > 0
      ? Number((((totals.calories - targetCalories) / targetCalories) * 100).toFixed(1))
      : null;

  const validMealCount = meals.length === 5;
  const validAtwater = Math.abs(macroCalories - totals.calories) <= atwaterToleranceKcal;
  const validCalorieTarget =
    calorieDeviationPct !== null && Math.abs(calorieDeviationPct) <= calorieTolerancePct;

  const failureReasons: string[] = [];
  if (!validMealCount) {
    failureReasons.push(`${meals.length}/5 güvenli öğün`);
  }
  if (!validAtwater) {
    failureReasons.push(`Atwater farkı ${macroDifference > 0 ? "+" : ""}${macroDifference} kcal (> ±${atwaterToleranceKcal} kcal)`);
  }
  if (!validCalorieTarget) {
    failureReasons.push(
      calorieDeviationPct === null
        ? "Geçersiz kalori hedefi"
        : `Kalori sapması ${calorieDeviationPct > 0 ? "+" : ""}${calorieDeviationPct}% (> ±%${calorieTolerancePct})`
    );
  }

  let macroChecks: {
    protein: { target: number; actual: number; deviationPct: number; valid: boolean };
    carbs: { target: number; actual: number; deviationPct: number; valid: boolean };
    fat: { target: number; actual: number; deviationPct: number; valid: boolean };
  } | null = null;
  let validMacros = true;

  if (targetMacros) {
    const calcMacroCheck = (actual: number, target: number, label: string) => {
      const devPct =
        target > 0 ? Number((((actual - target) / target) * 100).toFixed(1)) : 0;
      const valid = target > 0 && Math.abs(devPct) <= macroTolerancePct;
      if (!valid) {
        failureReasons.push(
          `${label} sapması ${devPct > 0 ? "+" : ""}${devPct}% (> ±%${macroTolerancePct})`
        );
      }
      return {
        target,
        actual: Number(actual.toFixed(1)),
        deviationPct: devPct,
        valid,
      };
    };

    const protein = calcMacroCheck(totals.protein, targetMacros.protein, "Protein");
    const carbs = calcMacroCheck(totals.carbs, targetMacros.carbs, "Karbonhidrat");
    const fat = calcMacroCheck(totals.fat, targetMacros.fat, "Yağ");
    macroChecks = { protein, carbs, fat };
    validMacros = protein.valid && carbs.valid && fat.valid;
  }

  return {
    mealCalories,
    macroCalories: roundedMacroCalories,
    targetCalories,
    mealDifference,
    macroDifference,
    calorieDeviationPct,
    validMealCount,
    validAtwater,
    validCalorieTarget,
    validMacros,
    macroChecks,
    failureReasons,
    valid: validMealCount && validAtwater && validCalorieTarget && validMacros,
  };
}
