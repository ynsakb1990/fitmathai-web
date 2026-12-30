import {
  DeviationSummary,
  MacroValues,
  MathPlan,
  MealType,
  MEAL_LABELS,
  Recipe,
  ScaledIngredient,
  ScaledMeal,
  ScalingResult,
} from "@/types";

const MIN_SCALE = 0.4;
const MAX_SCALE = 3.0;

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Mutfakta ölçülebilir gerçekçi gramaj yuvarlaması:
 * 30g altındaki malzemeler 1g hassasiyetle, 30g ve üzeri 5g katlarına yuvarlanır.
 * Bu gerçekçi yuvarlama aynı zamanda küçük ve açıklanabilir bir "Matematik Sapma %" oluşturur.
 */
function roundToKitchenGrams(grams: number): number {
  if (grams < 30) {
    return Math.max(1, Math.round(grams));
  }
  return Math.round(grams / 5) * 5;
}

function calcRecipeBaseMacros(recipe: Recipe): MacroValues {
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;

  for (const ing of recipe.ingredients) {
    const ratio = ing.baseGrams / 100;
    calories += ing.caloriesPer100g * ratio;
    protein += ing.proteinPer100g * ratio;
    carbs += ing.carbsPer100g * ratio;
    fat += ing.fatPer100g * ratio;
  }

  return {
    calories: Math.round(calories),
    protein: round1(protein),
    carbs: round1(carbs),
    fat: round1(fat),
  };
}

function calcDeviationPct(target: number, actual: number): number {
  if (target <= 0) return 0;
  return round1((Math.abs(actual - target) / target) * 100);
}

/**
 * Seçilen tariflerin malzeme gramajlarını hedef öğün kalorisine göre ölçekler
 * ve hedef vs. gerçek değerler arasındaki "Matematik Sapma %" oranını hesaplar.
 */
export function scaleMealPlan(
  selectedByMeal: Record<MealType, Recipe | null>,
  mathPlan: MathPlan
): ScalingResult {
  const meals: ScaledMeal[] = [];

  for (const mealTarget of mathPlan.mealTargets) {
    const recipe = selectedByMeal[mealTarget.mealType];
    if (!recipe) continue;

    const baseMacros = calcRecipeBaseMacros(recipe);
    const rawScaleFactor =
      baseMacros.calories > 0 ? mealTarget.calories / baseMacros.calories : 1;

    const appliedScaleFactor = Math.min(
      MAX_SCALE,
      Math.max(MIN_SCALE, rawScaleFactor)
    );
    const scaleClamped = appliedScaleFactor !== rawScaleFactor;

    let actualCalories = 0;
    let actualProtein = 0;
    let actualCarbs = 0;
    let actualFat = 0;

    const scaledIngredients: ScaledIngredient[] = recipe.ingredients.map(
      (ing) => {
        const exactScaledGrams = round1(ing.baseGrams * appliedScaleFactor);
        const roundedGrams = roundToKitchenGrams(exactScaledGrams);
        const ratio = roundedGrams / 100;

        const protein = round1(ing.proteinPer100g * ratio);
        const carbs = round1(ing.carbsPer100g * ratio);
        const fat = round1(ing.fatPer100g * ratio);
        // Kalori her zaman Atwater (4P + 4K + 9Y) ile tutarlı hesaplanır
        const calories = round1(protein * 4 + carbs * 4 + fat * 9);

        actualCalories += calories;
        actualProtein += protein;
        actualCarbs += carbs;
        actualFat += fat;

        return {
          name: ing.name,
          baseGrams: ing.baseGrams,
          exactScaledGrams,
          roundedGrams,
          calories,
          protein,
          carbs,
          fat,
        };
      }
    );

    const actualMacros: MacroValues = {
      calories: Math.round(actualCalories),
      protein: round1(actualProtein),
      carbs: round1(actualCarbs),
      fat: round1(actualFat),
    };

    meals.push({
      mealType: mealTarget.mealType,
      label: MEAL_LABELS[mealTarget.mealType],
      recipe,
      target: mealTarget,
      baseMacros,
      rawScaleFactor: Math.round(rawScaleFactor * 100) / 100,
      appliedScaleFactor: Math.round(appliedScaleFactor * 100) / 100,
      scaleClamped,
      scaledIngredients,
      actualMacros,
      calorieDeviationPct: calcDeviationPct(
        mealTarget.calories,
        actualMacros.calories
      ),
    });
  }

  // Günlük toplamlar
  const totals: MacroValues = meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + meal.actualMacros.calories,
      protein: round1(acc.protein + meal.actualMacros.protein),
      carbs: round1(acc.carbs + meal.actualMacros.carbs),
      fat: round1(acc.fat + meal.actualMacros.fat),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  // Matematik Sapma % hesabı
  const calPct = calcDeviationPct(mathPlan.targetMacros.calories, totals.calories);
  const proPct = calcDeviationPct(mathPlan.targetMacros.protein, totals.protein);
  const carbPct = calcDeviationPct(mathPlan.targetMacros.carbs, totals.carbs);
  const fatPct = calcDeviationPct(mathPlan.targetMacros.fat, totals.fat);

  // Ağırlıklı genel sapma (Kalori %40, Protein %20, Karbonhidrat %20, Yağ %20)
  const overallPct = round1(
    calPct * 0.4 + proPct * 0.2 + carbPct * 0.2 + fatPct * 0.2
  );

  let accuracyLabel = "Mükemmel Uyum";
  let accuracyLevel: DeviationSummary["accuracyLevel"] = "mukemmel";

  if (overallPct > 15) {
    accuracyLabel = "Yüksek Sapma (Porsiyon / Tarif Çeşitliliği Artırılabilir)";
    accuracyLevel = "dikkat";
  } else if (overallPct > 8) {
    accuracyLabel = "Kabul Edilebilir Sapma";
    accuracyLevel = "kabul";
  } else if (overallPct > 4) {
    accuracyLabel = "İyi Uyum";
    accuracyLevel = "iyi";
  }

  const deviation: DeviationSummary = {
    calories: {
      target: mathPlan.targetMacros.calories,
      actual: totals.calories,
      diff: totals.calories - mathPlan.targetMacros.calories,
      pct: calPct,
    },
    protein: {
      target: mathPlan.targetMacros.protein,
      actual: totals.protein,
      diff: round1(totals.protein - mathPlan.targetMacros.protein),
      pct: proPct,
    },
    carbs: {
      target: mathPlan.targetMacros.carbs,
      actual: totals.carbs,
      diff: round1(totals.carbs - mathPlan.targetMacros.carbs),
      pct: carbPct,
    },
    fat: {
      target: mathPlan.targetMacros.fat,
      actual: totals.fat,
      diff: round1(totals.fat - mathPlan.targetMacros.fat),
      pct: fatPct,
    },
    overallPct,
    accuracyLabel,
    accuracyLevel,
  };

  return {
    meals,
    totals,
    deviation,
  };
}
