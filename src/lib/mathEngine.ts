import { calculateNutrition } from "@/lib/calculateNutrition";
import {
  ACTIVITY_OPTIONS,
  FormulaStep,
  MathPlan,
  MealTarget,
  MealType,
  MEAL_LABELS,
  UserProfile,
} from "@/types";

const MEAL_SHARES: { mealType: MealType; share: number }[] = [
  { mealType: "kahvalti", share: 0.25 },
  { mealType: "ogle", share: 0.35 },
  { mealType: "aksam", share: 0.3 },
  { mealType: "ara_ogun", share: 0.1 },
];

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function classifyBmi(bmi: number): string {
  if (bmi < 18.5) return "Zayıf";
  if (bmi < 25) return "Normal";
  if (bmi < 30) return "Fazla Kilolu";
  if (bmi < 35) return "Obez (1. Derece)";
  return "Obez (2. Derece ve üzeri)";
}

/**
 * Mifflin-St Jeor denklemi, TDEE, hedef kalorisi, makro oranları
 * ve günlük öğün dağılımını hesaplar.
 */
export function calculateMathPlan(
  profile: UserProfile,
  targetCaloriesOverride?: number
): MathPlan {
  const heightM = profile.heightCm / 100;
  const bmi = round1(profile.weightKg / (heightM * heightM));
  const bmiCategory = classifyBmi(bmi);

  // 1-3) BMR, TDEE, hedef kalori ve 18 yaş / güvenlik tabanı kontrolü (calculateNutrition)
  const activity =
    ACTIVITY_OPTIONS.find((opt) => opt.value === profile.activityLevel) ??
    ACTIVITY_OPTIONS[2];
  const activityMultiplier = activity.multiplier;

  const nutritionResult = calculateNutrition({
    age: profile.age,
    weight: profile.weightKg,
    height: profile.heightCm,
    gender: profile.gender === "erkek" ? "Erkek" : "Kadın",
    activity: activityMultiplier,
    goal:
      profile.goal === "kilo_verme"
        ? "Kilo Verme"
        : profile.goal === "kas_kazanma"
          ? "Kas Kazanma"
          : "Form Koruma",
    specialConditions: profile.specialFlags ?? [],
    medications: profile.medications ?? "",
    hasChronicDisease: profile.diseases.length > 0,
  });

  const genderConstant = profile.gender === "erkek" ? 5 : -161;
  const minSafeCalories = profile.gender === "erkek" ? 1500 : 1200;

  let bmr: number;
  let tdee: number;
  let goalAdjustment: number;
  let targetCalories: number;
  let safetyNote: string | null = null;

  if (nutritionResult.status === "expert_required") {
    // 18 yaş altında kalori açığı uygulanmaz; arayüzde uzman uyarısı gösterilir
    bmr = Math.round(
      10 * profile.weightKg +
        6.25 * profile.heightCm -
        5 * profile.age +
        genderConstant
    );
    tdee = Math.round(bmr * activityMultiplier);
    goalAdjustment = 0;
    targetCalories = tdee;
    safetyNote = nutritionResult.message;
  } else {
    bmr = nutritionResult.bmr;
    tdee = nutritionResult.tdee;
    goalAdjustment = nutritionResult.adjustment;
    targetCalories = nutritionResult.targetCalories;
    if (nutritionResult.safetyFloorApplied && nutritionResult.message) {
      safetyNote = nutritionResult.message;
    }
  }

  if (typeof targetCaloriesOverride === "number" && Number.isFinite(targetCaloriesOverride)) {
    const roundedOverride = Math.round(targetCaloriesOverride);
    if (nutritionResult.status === "expert_required") {
      targetCalories = tdee;
      safetyNote = nutritionResult.message;
    } else if (roundedOverride < minSafeCalories) {
      targetCalories = minSafeCalories;
      safetyNote = `Adaptif hedef güvenli alt sınır nedeniyle ${minSafeCalories} kcal olarak sabitlendi.`;
    } else {
      targetCalories = roundedOverride;
      const diffFromBase = targetCalories - nutritionResult.targetCalories;
      if (diffFromBase !== 0) {
        safetyNote = `Adaptif günlük dengeleme aktif: Hedef ${targetCalories} kcal (temel hedeften ${
          diffFromBase > 0 ? `+${diffFromBase}` : diffFromBase
        } kcal).`;
      }
    }
  }

  // 4) Makro yüzdelerinin hedef ve hastalıklara göre belirlenmesi
  let carbsPct = 45;
  let proteinPct = 25;
  let fatPct = 30;

  if (profile.goal === "kilo_verme") {
    carbsPct = 40;
    proteinPct = 30;
    fatPct = 30;
  } else if (profile.goal === "kas_kazanma") {
    carbsPct = 45;
    proteinPct = 30;
    fatPct = 25;
  }

  const diseaseNotes: string[] = [];
  let sodiumLimitMg = 2300;

  if (profile.diseases.includes("diyabet")) {
    carbsPct = 35;
    proteinPct = 30;
    fatPct = 35;
    diseaseNotes.push(
      "Diyabet: Karbonhidrat oranı %35 ile dengelendi ve düşük glisemik indeksli tarifler önceliklendirildi."
    );
  }

  if (profile.diseases.includes("kolesterol")) {
    fatPct = Math.min(fatPct, 25);
    carbsPct = 100 - proteinPct - fatPct;
    diseaseNotes.push(
      "Yüksek Kolesterol: Toplam yağ oranı %25 ile sınırlandırıldı, yüksek kolesterollü içerikler elendi."
    );
  }

  if (profile.diseases.includes("hipertansiyon")) {
    sodiumLimitMg = 1500;
    diseaseNotes.push(
      "Hipertansiyon: Günlük sodyum hedefi 1500 mg altında tutuldu; tuzsuz tarifler önerildi."
    );
  }

  if (profile.diseases.includes("bobrek")) {
    proteinPct = 15;
    fatPct = 30;
    carbsPct = 55;
    sodiumLimitMg = Math.min(sodiumLimitMg, 1500);
    diseaseNotes.push(
      "Böbrek Rahatsızlığı: Protein oranı %15 ile sınırlandırıldı, yüksek proteinli tarifler filtrelendi."
    );
  }

  if (profile.diseases.includes("colyak")) {
    diseaseNotes.push(
      "Çölyak: Gluten içeren tüm tarifler otomatik olarak elendi."
    );
  }

  if (profile.diseases.includes("laktoz_intoleransi")) {
    diseaseNotes.push(
      "Laktoz İntoleransı: Süt ve laktoz içeren tarifler otomatik olarak elendi."
    );
  }

  if (profile.diseases.includes("ibs")) {
    diseaseNotes.push(
      "IBS (FODMAP): Yüksek FODMAP tetikleyicileri (elma, yoğun baklagil vb.) işaretlendi ve düşük porsiyonlu ikameler önerildi."
    );
  }

  if (profile.diseases.includes("gut")) {
    diseaseNotes.push(
      "Gut / Yüksek Ürik Asit: Yüksek pürinli deniz ürünleri ve sakatat kısıtlandı; bol su tüketimi önerilir."
    );
  }

  // 5) Gram cinsinden makro hedefleri (P=4 kcal/g, K=4 kcal/g, Y=9 kcal/g) ve yuvarlama sağlaması
  const targetProtein = Math.round((targetCalories * (proteinPct / 100)) / 4);
  const targetCarbs = Math.round((targetCalories * (carbsPct / 100)) / 4);
  const targetFat = Math.round((targetCalories * (fatPct / 100)) / 9);
  const macroEnergyCheckKcal =
    targetProtein * 4 + targetCarbs * 4 + targetFat * 9;
  const macroRoundingDiffKcal = macroEnergyCheckKcal - targetCalories;

  // 6) Su ihtiyacı (kilo başına 33 mL)
  const waterLiters = round1((profile.weightKg * 33) / 1000);

  // 7) Öğün bazlı enerji ve makro hedefleri
  const mealTargets: MealTarget[] = MEAL_SHARES.map(({ mealType, share }) => ({
    mealType,
    label: MEAL_LABELS[mealType],
    sharePercent: Math.round(share * 100),
    calories: Math.round(targetCalories * share),
    protein: Math.round(targetProtein * share),
    carbs: Math.round(targetCarbs * share),
    fat: Math.round(targetFat * share),
  }));

  // 8) Jüri sunumu için adım adım matematik formülleri
  const formulaSteps: FormulaStep[] = [
    {
      title: "1. Vücut Kitle İndeksi (BMİ)",
      formula: "BMİ = Kilo (kg) / [Boy (m)]²",
      substitution: `${profile.weightKg} / (${heightM.toFixed(2)})²`,
      result: `${bmi} kg/m² (${bmiCategory})`,
    },
    {
      title: "2. Bazal Metabolizma Hızı (Mifflin-St Jeor)",
      formula: `BMH = 10×Kilo + 6,25×Boy - 5×Yaş ${
        profile.gender === "erkek" ? "+ 5" : "- 161"
      }`,
      substitution: `10×${profile.weightKg} + 6,25×${profile.heightCm} - 5×${profile.age} ${
        profile.gender === "erkek" ? "+ 5" : "- 161"
      }`,
      result: `${bmr} kcal/gün`,
    },
    {
      title: "3. Günlük Toplam Enerji Harcaması (TDEE)",
      formula: "TDEE = BMH × Aktivite Çarpanı",
      substitution: `${bmr} × ${activityMultiplier}`,
      result: `${tdee} kcal/gün`,
    },
    {
      title: "4. Hedef Günlük Kalori",
      formula: "Hedef Kalori = TDEE + Hedef Ayarı",
      substitution: `${tdee} ${goalAdjustment >= 0 ? "+" : ""} ${goalAdjustment}`,
      result: `${targetCalories} kcal/gün`,
    },
    {
      title: "5. Makro Gramaj Dönüşümü ve Yuvarlama Kontrolü",
      formula: "Protein/Karb = (Kalori × %) / 4  |  Yağ = (Kalori × %) / 9",
      substitution: `4×${targetProtein} + 4×${targetCarbs} + 9×${targetFat} = ${macroEnergyCheckKcal} kcal (Fark: ${
        macroRoundingDiffKcal > 0 ? "+" : ""
      }${macroRoundingDiffKcal} kcal)`,
      result: `${targetProtein}g P · ${targetCarbs}g K · ${targetFat}g Y`,
    },
  ];

  return {
    bmi,
    bmiCategory,
    bmr,
    activityMultiplier,
    tdee,
    goalAdjustment,
    targetCalories,
    safetyNote,
    macroRatios: {
      proteinPct,
      carbsPct,
      fatPct,
    },
    targetMacros: {
      calories: targetCalories,
      protein: targetProtein,
      carbs: targetCarbs,
      fat: targetFat,
    },
    macroEnergyCheckKcal,
    macroRoundingDiffKcal,
    waterLiters,
    sodiumLimitMg,
    mealTargets,
    diseaseNotes,
    formulaSteps,
  };
}
