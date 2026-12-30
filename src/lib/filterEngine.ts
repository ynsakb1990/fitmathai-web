import {
  ALLERGY_OPTIONS,
  DISEASE_OPTIONS,
  ExcludedRecipe,
  FilterResult,
  MathPlan,
  MealTarget,
  MealType,
  Recipe,
  UserProfile,
} from "@/types";

const allergyLabelMap = Object.fromEntries(
  ALLERGY_OPTIONS.map((a) => [a.value, a.label])
);
const diseaseLabelMap = Object.fromEntries(
  DISEASE_OPTIONS.map((d) => [d.value, d.label])
);

const MEAL_ORDER: MealType[] = ["kahvalti", "ogle", "aksam", "ara_ogun"];

function calculateBaseMacros(recipe: Recipe) {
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
  return { calories, protein, carbs, fat };
}

function calcFitPenalty(
  recipe: Recipe,
  profile: UserProfile,
  mealTarget?: MealTarget,
  swapFocus?: string
): number {
  const base = calculateBaseMacros(recipe);
  const proteinRatio = base.calories > 0 ? (base.protein * 4) / base.calories : 0;

  let penalty = 0;

  if (mealTarget && base.calories > 0) {
    const rawScale = mealTarget.calories / base.calories;
    const clampedScale = Math.min(3.0, Math.max(0.4, rawScale));

    const scaledCal = base.calories * clampedScale;
    const scaledPro = base.protein * clampedScale;
    const scaledCarb = base.carbs * clampedScale;
    const scaledFat = base.fat * clampedScale;

    const calDev =
      mealTarget.calories > 0
        ? Math.abs(scaledCal - mealTarget.calories) / mealTarget.calories
        : 0;
    const proDev =
      mealTarget.protein > 0
        ? Math.abs(scaledPro - mealTarget.protein) / mealTarget.protein
        : 0;
    const carbDev =
      mealTarget.carbs > 0
        ? Math.abs(scaledCarb - mealTarget.carbs) / mealTarget.carbs
        : 0;
    const fatDev =
      mealTarget.fat > 0
        ? Math.abs(scaledFat - mealTarget.fat) / mealTarget.fat
        : 0;

    // Ağırlıklı makro sapma yüzdesi (düşük = daha iyi uyum)
    const weightedDeviationPct =
      (calDev * 0.4 + proDev * 0.2 + carbDev * 0.2 + fatDev * 0.2) * 100;

    // Aşırı büyütme/küçültme yerine doğal porsiyona yakın tariflere hafif öncelik
    const scalePenalty = Math.abs(rawScale - 1) * 6;
    penalty += weightedDeviationPct + scalePenalty;
  } else {
    // mathPlan verilmemişse hedefe göre genel puanlama
    if (profile.goal === "kas_kazanma") {
      penalty -= proteinRatio * 40;
    } else if (profile.goal === "kilo_verme") {
      penalty -= proteinRatio * 25;
      penalty += Math.max(0, base.calories - 350) * 0.03;
    } else {
      penalty -= recipe.nutritionTags.length * 2;
      penalty -= proteinRatio * 15;
    }
  }

  // Hastalık uyumluluk bonusu
  for (const disease of profile.diseases) {
    if (recipe.suitableFor.includes(disease)) penalty -= 3;
  }

  // Adaptif odak bonusu (sert alerji/hastalık filtresini asla aşmaz)
  if (swapFocus === "high_satiety_low_gi") {
    const tagsLower = recipe.nutritionTags.map((t) => t.toLowerCase()).join(" ");
    if (
      tagsLower.includes("lif") ||
      tagsLower.includes("düşük glisemik") ||
      tagsLower.includes("dusuk glisemik") ||
      tagsLower.includes("tok")
    ) {
      penalty -= 8;
    }
    if (recipe.suitableFor.includes("diyabet")) penalty -= 5;
  } else if (swapFocus === "balanced_protein") {
    penalty -= proteinRatio * 20;
  }

  return penalty;
}

/**
 * Kullanıcının alerji ve hastalık bilgilerine göre uygun olmayan tarifleri
 * gerekçeleriyle birlikte eler ve her öğün için hedef kalori/makroya en yakın
 * (sapma yüzdesi en düşük) tarifi seçer. variantOffset > 0 olduğunda sıradaki
 * alternatif tarifleri döndürür.
 */
export function filterRecipesForUser(
  recipes: Recipe[],
  profile: UserProfile,
  mathPlan?: MathPlan,
  variantOffset = 0,
  swapFocus?: string
): FilterResult {
  const safeRecipes: Recipe[] = [];
  const excludedRecipes: ExcludedRecipe[] = [];

  for (const recipe of recipes) {
    const reasons: string[] = [];

    // Alerji kontrolü
    for (const allergy of profile.allergies) {
      if (recipe.allergens.includes(allergy)) {
        reasons.push(`Alerji uyarısı: ${allergyLabelMap[allergy]} içeriyor.`);
      } else if (
        allergy === "kabuklu_deniz" &&
        recipe.allergens.includes("balik")
      ) {
        reasons.push(
          "Alerji uyarısı: Deniz ürünü çapraz bulaş riski (Kabuklu Deniz Ürünleri)."
        );
      }
    }

    // Hastalık kontrolü (Çapraz eşleştirme dahil)
    for (const disease of profile.diseases) {
      if (recipe.unsuitableFor.includes(disease)) {
        reasons.push(
          `Hastalık kısıtı: ${diseaseLabelMap[disease]} için uygun değil.`
        );
      } else if (disease === "colyak" && recipe.allergens.includes("gluten")) {
        reasons.push("Çölyak kısıtı: Gluten içeriyor.");
      } else if (
        disease === "laktoz_intoleransi" &&
        recipe.allergens.includes("sut")
      ) {
        reasons.push("Laktoz kısıtı: Süt ürünü içeriyor.");
      } else if (disease === "gut" && recipe.allergens.includes("balik")) {
        reasons.push("Gut kısıtı: Pürin içeriği yüksek olabilen balık içeriyor.");
      } else if (disease === "ibs") {
        const lowerIng = recipe.ingredients
          .map((i) => i.name.toLowerCase())
          .join(" ");
        if (lowerIng.includes("elma")) {
          reasons.push("IBS / FODMAP uyarısı: Yüksek FODMAP (elma) içeriyor.");
        }
      }
    }

    if (reasons.length > 0) {
      excludedRecipes.push({ recipe, reasons });
    } else {
      safeRecipes.push(recipe);
    }
  }

  // Her öğün için hedef kalori ve makroya en yakın tarifi (en düşük sapma %) seç
  const selectedByMeal: Record<MealType, Recipe | null> = {
    kahvalti: null,
    ogle: null,
    aksam: null,
    ara_ogun: null,
  };
  const missingMealTypes: MealType[] = [];

  for (const mealType of MEAL_ORDER) {
    const candidates = safeRecipes.filter((r) => r.mealType === mealType);

    if (candidates.length === 0) {
      missingMealTypes.push(mealType);
      continue;
    }

    const mealTarget = mathPlan?.mealTargets.find(
      (mt) => mt.mealType === mealType
    );

    const ranked = candidates
      .map((recipe) => ({
        recipe,
        penalty: calcFitPenalty(recipe, profile, mealTarget, swapFocus),
      }))
      .sort((a, b) => a.penalty - b.penalty);

    const normalizedOffset =
      ((Math.floor(variantOffset) % ranked.length) + ranked.length) %
      ranked.length;
    selectedByMeal[mealType] = ranked[normalizedOffset].recipe;
  }

  return {
    safeRecipes,
    excludedRecipes,
    selectedByMeal,
    missingMealTypes,
  };
}
