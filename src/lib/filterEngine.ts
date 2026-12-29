import {
  ALLERGY_OPTIONS,
  DISEASE_OPTIONS,
  ExcludedRecipe,
  FilterResult,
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

function calculateBaseProteinRatio(recipe: Recipe): number {
  let calories = 0;
  let protein = 0;
  for (const ing of recipe.ingredients) {
    calories += (ing.caloriesPer100g * ing.baseGrams) / 100;
    protein += (ing.proteinPer100g * ing.baseGrams) / 100;
  }
  return calories > 0 ? (protein * 4) / calories : 0;
}

function calculateBaseCalories(recipe: Recipe): number {
  return recipe.ingredients.reduce(
    (sum, ing) => sum + (ing.caloriesPer100g * ing.baseGrams) / 100,
    0
  );
}

/**
 * Kullanıcının alerji ve hastalık bilgilerine göre uygun olmayan tarifleri
 * gerekçeleriyle birlikte eler ve her öğün için en uygun tarifi seçer.
 */
export function filterRecipesForUser(
  recipes: Recipe[],
  profile: UserProfile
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

  // Her öğün için hedefe ve hastalıklara en uygun tarifi puanlayarak seç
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

    const scored = candidates
      .map((recipe) => {
        let score = 0;

        // Hastalık uyumluluk bonusu
        for (const disease of profile.diseases) {
          if (recipe.suitableFor.includes(disease)) score += 15;
        }

        const proteinRatio = calculateBaseProteinRatio(recipe);
        const baseCal = calculateBaseCalories(recipe);

        // Hedef bazlı puanlama
        if (profile.goal === "kas_kazanma") {
          score += proteinRatio * 100;
        } else if (profile.goal === "kilo_verme") {
          score += proteinRatio * 60;
          score += Math.max(0, 500 - baseCal) * 0.04;
        } else {
          // Form koruma: dengeli ve zengin içerik
          score += recipe.nutritionTags.length * 4;
          score += proteinRatio * 40;
        }

        return { recipe, score };
      })
      .sort((a, b) => b.score - a.score);

    selectedByMeal[mealType] = scored[0].recipe;
  }

  return {
    safeRecipes,
    excludedRecipes,
    selectedByMeal,
    missingMealTypes,
  };
}
