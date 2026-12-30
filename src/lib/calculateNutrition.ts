export type GenderInput = "Erkek" | "Kadın" | "male" | "female";
export type GoalInput =
  | "Kilo Verme"
  | "Form Koruma"
  | "Kas Kazanma"
  | "lose"
  | "maintain"
  | "gain";

export interface NutritionProfileInput {
  age: number;
  weight: number; // kg
  height: number; // cm
  gender: GenderInput;
  activity: number; // örn. 1.2, 1.375, 1.55, 1.725, 1.9
  goal: GoalInput;
  /** Özel durumlar (hamilelik, emzirme, yeme bozukluğu riski) */
  specialConditions?: string[];
  /** Düzenli kullanılan ilaç bilgisi */
  medications?: string;
  /** Kronik hastalık / uzman değerlendirmesi gerektiren durum */
  hasChronicDisease?: boolean;
}

export type NutritionCalculationResult =
  | {
      status: "expert_required";
      message: string;
      reasons: string[];
      bmr?: undefined;
      tdee?: undefined;
      targetCalories?: undefined;
      adjustment?: undefined;
      safetyFloorApplied?: boolean;
    }
  | {
      status: "success";
      bmr: number;
      tdee: number;
      targetCalories: number;
      adjustment: number;
      safetyFloorApplied: boolean;
      message?: string;
    };

const GOAL_ADJUSTMENTS: Record<"lose" | "maintain" | "gain", number> = {
  lose: -400,
  maintain: 0,
  gain: 300,
};

function normalizeGender(gender: GenderInput): "male" | "female" {
  if (gender === "Erkek" || gender === "male") return "male";
  if (gender === "Kadın" || gender === "female") return "female";
  throw new Error("Geçersiz cinsiyet seçimi.");
}

function normalizeGoal(goal: GoalInput): "lose" | "maintain" | "gain" {
  if (goal === "Kilo Verme" || goal === "lose") return "lose";
  if (goal === "Form Koruma" || goal === "maintain") return "maintain";
  if (goal === "Kas Kazanma" || goal === "gain") return "gain";
  throw new Error("Geçersiz hedef seçimi.");
}

export function calculateNutrition(
  profile: NutritionProfileInput
): NutritionCalculationResult {
  const {
    age,
    weight,
    height,
    gender,
    activity,
    goal,
    specialConditions = [],
    medications = "",
    hasChronicDisease = false,
  } = profile;

  if (
    !Number.isFinite(age) ||
    !Number.isFinite(weight) ||
    !Number.isFinite(height) ||
    !Number.isFinite(activity) ||
    age <= 0 ||
    weight <= 0 ||
    height <= 0 ||
    activity <= 0
  ) {
    throw new Error("Lütfen geçerli profil bilgileri girin.");
  }

  const expertReasons: string[] = [];

  // Yetişkin denklemi 18 yaş altında kullanılmaz.
  if (age < 18) {
    expertReasons.push(
      "18 yaş altı kullanıcılar için kişisel kalori açığı ve otomatik diyet/egzersiz reçetesi oluşturulamaz."
    );
  }

  // Özel klinik durumlar: otomatik diyet reçetesi üretilmez
  if (specialConditions.length > 0) {
    expertReasons.push(
      "Hamilelik, emzirme veya yeme bozukluğu riski gibi özel durumlarda otomatik kalori açığı, diyet veya egzersiz reçetesi üretilmez; uzman değerlendirmesi gerekir."
    );
  }

  if (medications.trim().length > 0) {
    expertReasons.push(
      "Düzenli ilaç kullanımı bildirildi; besin-ilaç etkileşimleri nedeniyle otomatik program durduruldu ve uzman hekim/diyetisyen değerlendirmesi gerekir."
    );
  }

  if (hasChronicDisease) {
    expertReasons.push(
      "Kronik hastalık veya özel tıbbi durum seçili olduğu için otomatik diyet/egzersiz reçetesi durduruldu; uzman hekim ve diyetisyen değerlendirmesi gerekir."
    );
  }

  if (expertReasons.length > 0) {
    return {
      status: "expert_required",
      message: expertReasons.join(" "),
      reasons: expertReasons,
      safetyFloorApplied: false,
    };
  }

  const normalizedGender = normalizeGender(gender);
  const normalizedGoal = normalizeGoal(goal);
  const adjustment = GOAL_ADJUSTMENTS[normalizedGoal];

  const bmr =
    10 * weight +
    6.25 * height -
    5 * age +
    (normalizedGender === "male" ? 5 : -161);

  const tdee = bmr * activity;

  // Güvenlik tabanı: kadın 1200 kcal, erkek 1500 kcal altında hedef üretme
  const minSafeKcal = normalizedGender === "male" ? 1500 : 1200;
  const rawTarget = tdee + adjustment;
  const safetyFloorApplied = normalizedGoal === "lose" && rawTarget < minSafeKcal;
  const targetCalories = safetyFloorApplied ? minSafeKcal : rawTarget;

  return {
    status: "success",
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    targetCalories: Math.round(targetCalories),
    adjustment,
    safetyFloorApplied,
    message: safetyFloorApplied
      ? `Güvenlik sınırı nedeniyle günlük hedef ${minSafeKcal} kcal tabanına sabitlendi.`
      : undefined,
  };
}
