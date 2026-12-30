import { calculateNutrition } from "@/lib/calculateNutrition";

export type Sex = "male" | "female";
export type GoalType = "lose" | "maintain" | "gain";

export interface WeightGoalInput {
  heightCm: number;
  weightKg: number;
  age: number;
  sex: Sex;
  activityMultiplier: number; // örn. 1.2, 1.375, 1.55, 1.725
  goal: GoalType;
  /** İsteğe bağlı özel hedef kilo; verilmezse sağlıklı VKİ (18.5-24.9) ortasına göre hesaplanır */
  customTargetWeightKg?: number;
  /** İsteğe bağlı günlük kalori açığı (kcal); verilmezse hedefe göre varsayılan uygulanır */
  customDailyDeficitKcal?: number;
}

export interface WeightGoalPlan {
  currentBmi: number;
  bmiCategory: string;
  bmrKcal: number;
  tdeeKcal: number;
  dailyTargetKcal: number;
  dailyDeficitKcal: number; // zayıflamada pozitif değer (ör. 500 kcal açık)
  healthyWeightRangeKg: { min: number; max: number };
  recommendedTargetWeightKg: number;
  weightToLoseKg: number; // düşülmesi gereken kg (0'dan küçükse zaten altında)
  estimatedDays: number; // tahmini program süresi (gün)
  estimatedWeeks: number;
  estimatedWeeklyLossKg: number; // ~7700 kcal / kg yaklaşımı
  estimatedCompletionDate: string; // ISO veya TR format için
  safetyWarning: string | null;
}

const KCAL_PER_KG_BODY_MASS = 7700;

export function calculateWeightGoalPlan(input: WeightGoalInput): WeightGoalPlan {
  const heightM = Math.max(1.0, input.heightCm / 100);
  const currentBmi = Number((input.weightKg / (heightM * heightM)).toFixed(1));

  const bmiCategory =
    currentBmi < 18.5
      ? "Zayıf"
      : currentBmi < 25
        ? "Normal"
        : currentBmi < 30
          ? "Fazla Kilolu"
          : "Obezite";

  // BMR, TDEE, güvenlik tabanı ve 18 yaş kontrolü tek kaynak (calculateNutrition)
  const nutritionResult = calculateNutrition({
    age: input.age,
    weight: input.weightKg,
    height: input.heightCm,
    gender: input.sex,
    activity: input.activityMultiplier,
    goal: input.goal,
  });

  const sexOffset = input.sex === "male" ? 5 : -161;
  const fallbackBmr = Math.round(
    10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age + sexOffset
  );
  const bmrKcal =
    nutritionResult.status === "success" ? nutritionResult.bmr : fallbackBmr;
  const tdeeKcal =
    nutritionResult.status === "success"
      ? nutritionResult.tdee
      : Math.round(bmrKcal * input.activityMultiplier);

  // Sağlıklı VKİ (18.5 - 24.9) sınırları
  const minHealthyKg = Number((18.5 * heightM * heightM).toFixed(1));
  const maxHealthyKg = Number((24.9 * heightM * heightM).toFixed(1));
  const healthyMidKg = Number((22.0 * heightM * heightM).toFixed(1));

  const recommendedTargetWeightKg =
    input.customTargetWeightKg !== undefined
      ? Number(input.customTargetWeightKg.toFixed(1))
      : input.goal === "lose"
        ? Math.min(input.weightKg, healthyMidKg)
        : input.weightKg;

  // Pozitif değer: düşülmesi gereken kg
  const weightToLoseKg = Number(
    Math.max(0, input.weightKg - recommendedTargetWeightKg).toFixed(1)
  );

  // Güvenli taban kalori sınırı (kadın 1200, erkek 1500 kcal)
  const minSafeKcal = input.sex === "male" ? 1500 : 1200;

  let safeDailyTargetKcal = tdeeKcal;
  let dailyDeficitKcal = 0;
  let safetyWarning: string | null = null;

  if (nutritionResult.status === "expert_required") {
    // 18 yaş altında kesinlikle kalori açığı üretilmez
    safeDailyTargetKcal = tdeeKcal;
    dailyDeficitKcal = 0;
    safetyWarning = nutritionResult.message;
  } else if (input.customDailyDeficitKcal !== undefined) {
    safeDailyTargetKcal = Math.max(
      minSafeKcal,
      tdeeKcal - input.customDailyDeficitKcal
    );
    dailyDeficitKcal = Math.max(0, tdeeKcal - safeDailyTargetKcal);
    if (input.goal === "lose" && tdeeKcal - input.customDailyDeficitKcal < minSafeKcal) {
      safetyWarning = `Günlük enerji hedefi güvenlik sınırının altına inmemesi için ${minSafeKcal} kcal tabanına sabitlendi.`;
    }
  } else {
    safeDailyTargetKcal = nutritionResult.targetCalories;
    dailyDeficitKcal = Math.max(0, tdeeKcal - safeDailyTargetKcal);
    if (nutritionResult.safetyFloorApplied && nutritionResult.message) {
      safetyWarning = nutritionResult.message;
    } else if (input.goal === "lose" && weightToLoseKg === 0) {
      safetyWarning =
        "Mevcut kilonuz seçilen hedef/sağlıklı VKİ aralığında; kilo kaybı yerine form koruma önerilir.";
    }
  }

  // Süre hesabı: Δm * 7700 / günlük açık
  const totalKcalToBurn = weightToLoseKg * KCAL_PER_KG_BODY_MASS;
  const estimatedDays =
    input.goal === "lose" && weightToLoseKg > 0 && dailyDeficitKcal > 0
      ? Math.ceil(totalKcalToBurn / dailyDeficitKcal)
      : 0;

  const estimatedWeeks = Number((estimatedDays / 7).toFixed(1));
  const estimatedWeeklyLossKg = Number(
    ((dailyDeficitKcal * 7) / KCAL_PER_KG_BODY_MASS).toFixed(2)
  );

  const completion = new Date();
  completion.setDate(completion.getDate() + estimatedDays);
  const estimatedCompletionDate = completion.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return {
    currentBmi,
    bmiCategory,
    bmrKcal,
    tdeeKcal,
    dailyTargetKcal: safeDailyTargetKcal,
    dailyDeficitKcal,
    healthyWeightRangeKg: { min: minHealthyKg, max: maxHealthyKg },
    recommendedTargetWeightKg,
    weightToLoseKg,
    estimatedDays,
    estimatedWeeks,
    estimatedWeeklyLossKg,
    estimatedCompletionDate,
    safetyWarning,
  };
}
