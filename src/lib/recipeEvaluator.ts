import {
  ALLERGY_OPTIONS,
  CONDITION_OPTIONS,
  type AllergyId,
  type ConditionId,
} from "@/data/healthProfiles";

export interface RecipeItem {
  id: string;
  title: string;
  baseGrams: number;
  kcalPer100g: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  ingredients: string[]; // normalize edilmiş anahtarlar
  tags?: ("low_gi" | "low_sodium" | "high_fiber")[];
}

export interface EvaluatedRecipe {
  recipe: RecipeItem;
  status: "safe" | "swappable" | "blocked";
  reasons: string[];
  suggestedSwaps: string[];
  complianceScore: number; // 0-100 arası uyum yüzdesi
  deviationFromTargetPct: number; // hedef kaloriden sapma (%)
}

export function evaluateRecipesForProfile(params: {
  recipes: RecipeItem[];
  allergies: AllergyId[];
  conditions: ConditionId[];
  targetMealKcal: number;
}): EvaluatedRecipe[] {
  const activeAllergies = ALLERGY_OPTIONS.filter((a) => params.allergies.includes(a.id));
  const activeConditions = CONDITION_OPTIONS.filter((c) => params.conditions.includes(c.id));

  return params.recipes.map((recipe) => {
    const reasons: string[] = [];
    const suggestedSwaps: string[] = [];
    let hasCriticalBlock = false;
    let hasModerateBlock = false;

    for (const rule of [...activeAllergies, ...activeConditions]) {
      const matched = recipe.ingredients.filter((ing) => rule.blockedIngredients.includes(ing));
      if (matched.length > 0) {
        reasons.push(`${rule.shortTag}: ${matched.join(", ")} içeriyor`);
        for (const m of matched) {
          if (rule.safeSwaps[m]) {
            suggestedSwaps.push(`${m} → ${rule.safeSwaps[m]}`);
          }
        }
        if (rule.severity === "critical") hasCriticalBlock = true;
        else hasModerateBlock = true;
      }
    }

    // Hastalık bazlı ek besin kuralı örneği (diyabet için yüksek karbonhidrat/şeker uyarısı)
    if (params.conditions.includes("diabetes") && recipe.carbG > 55) {
      reasons.push("Düşük glisemik hedef: porsiyon karbonhidratı yüksek");
      hasModerateBlock = true;
    }

    const status: EvaluatedRecipe["status"] = hasCriticalBlock
      ? "blocked"
      : hasModerateBlock
        ? "swappable"
        : "safe";

    const scaledKcal = recipe.kcalPer100g * (recipe.baseGrams / 100);
    const deviationFromTargetPct =
      params.targetMealKcal > 0
        ? Number((((scaledKcal - params.targetMealKcal) / params.targetMealKcal) * 100).toFixed(1))
        : 0;

    const penalty = reasons.length * 18 + Math.min(25, Math.abs(deviationFromTargetPct) * 0.5);
    const complianceScore = Math.max(0, Math.min(100, Math.round(100 - penalty)));

    return {
      recipe,
      status,
      reasons,
      suggestedSwaps: Array.from(new Set(suggestedSwaps)),
      complianceScore,
      deviationFromTargetPct,
    };
  });
}
