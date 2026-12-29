export type Gender = "erkek" | "kadin";

export type Goal = "kilo_verme" | "form_koruma" | "kas_kazanma";

export type ActivityLevel = "sedanter" | "hafif" | "orta" | "yuksek";

export type Allergy =
  | "gluten"
  | "sut"
  | "yumurta"
  | "kuruyemis"
  | "yer_fistigi"
  | "balik"
  | "kabuklu_deniz"
  | "soya"
  | "susam";

export type Disease =
  | "diyabet"
  | "hipertansiyon"
  | "colyak"
  | "laktoz_intoleransi"
  | "kolesterol"
  | "bobrek"
  | "ibs"
  | "gut";

export type MealType = "kahvalti" | "ogle" | "aksam" | "ara_ogun";

export interface UserProfile {
  heightCm: number;
  weightKg: number;
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  goal: Goal;
  allergies: Allergy[];
  diseases: Disease[];
}

export interface MacroValues {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealTarget {
  mealType: MealType;
  label: string;
  sharePercent: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FormulaStep {
  title: string;
  formula: string;
  substitution: string;
  result: string;
}

export interface MathPlan {
  bmi: number;
  bmiCategory: string;
  bmr: number;
  activityMultiplier: number;
  tdee: number;
  goalAdjustment: number;
  targetCalories: number;
  safetyNote: string | null;
  macroRatios: {
    proteinPct: number;
    carbsPct: number;
    fatPct: number;
  };
  targetMacros: MacroValues;
  waterLiters: number;
  sodiumLimitMg: number;
  mealTargets: MealTarget[];
  diseaseNotes: string[];
  formulaSteps: FormulaStep[];
}

export interface RecipeIngredient {
  name: string;
  baseGrams: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
}

export interface Recipe {
  id: string;
  name: string;
  mealType: MealType;
  description: string;
  imageUrl: string;
  prepTimeMinutes: number;
  baseServings: number;
  allergens: Allergy[];
  unsuitableFor: Disease[];
  suitableFor: Disease[];
  nutritionTags: string[];
  ingredientKeys?: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
}

export interface ExcludedRecipe {
  recipe: Recipe;
  reasons: string[];
}

export interface FilterResult {
  safeRecipes: Recipe[];
  excludedRecipes: ExcludedRecipe[];
  selectedByMeal: Record<MealType, Recipe | null>;
  missingMealTypes: MealType[];
}

export interface ScaledIngredient {
  name: string;
  baseGrams: number;
  exactScaledGrams: number;
  roundedGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface ScaledMeal {
  mealType: MealType;
  label: string;
  recipe: Recipe;
  target: MealTarget;
  baseMacros: MacroValues;
  rawScaleFactor: number;
  appliedScaleFactor: number;
  scaleClamped: boolean;
  scaledIngredients: ScaledIngredient[];
  actualMacros: MacroValues;
  calorieDeviationPct: number;
}

export interface DeviationSummary {
  calories: { target: number; actual: number; diff: number; pct: number };
  protein: { target: number; actual: number; diff: number; pct: number };
  carbs: { target: number; actual: number; diff: number; pct: number };
  fat: { target: number; actual: number; diff: number; pct: number };
  overallPct: number;
  accuracyLabel: string;
  accuracyLevel: "mukemmel" | "iyi" | "kabul" | "dikkat";
}

export interface ScalingResult {
  meals: ScaledMeal[];
  totals: MacroValues;
  deviation: DeviationSummary;
}

export interface WorkoutExerciseSteps {
  start: string;
  execution: string;
  finish: string;
}

export type ExerciseMotionType =
  | "cardio"
  | "circuit"
  | "dips"
  | "pushup"
  | "plank"
  | "stretch"
  | "row"
  | "raise"
  | "bridge"
  | "walk"
  | "calf";

export interface WorkoutExercise {
  name: string;
  motionType: ExerciseMotionType;
  durationMinutes: number;
  setsReps: string;
  met: number;
  estimatedCalories: number;
  note: string;
  formTip: string;
  steps: WorkoutExerciseSteps;
  imageUrl: string;
}

export interface WorkoutDay {
  day: string;
  focus: string;
  isRest: boolean;
  totalMinutes: number;
  totalCalories: number;
  exercises: WorkoutExercise[];
}

export interface WorkoutPlan {
  title: string;
  weeklyFrequency: number;
  weeklyCalories: number;
  safetyAdaptations: string[];
  days: WorkoutDay[];
}

export const ALLERGY_OPTIONS: { value: Allergy; label: string }[] = [
  { value: "gluten", label: "Gluten (Buğday/Arpa/Yulaf)" },
  { value: "sut", label: "Süt Ürünleri" },
  { value: "yumurta", label: "Yumurta" },
  { value: "yer_fistigi", label: "Yer Fıstığı" },
  { value: "kuruyemis", label: "Ağaç Yemişleri (Badem, Ceviz, Fındık, Antep)" },
  { value: "balik", label: "Balık / Deniz Ürünleri" },
  { value: "kabuklu_deniz", label: "Kabuklu Deniz Ürünleri" },
  { value: "soya", label: "Soya" },
  { value: "susam", label: "Susam / Tahin" },
];

export const DISEASE_OPTIONS: { value: Disease; label: string }[] = [
  { value: "diyabet", label: "Diyabet (Tip 1 / Tip 2)" },
  { value: "hipertansiyon", label: "Hipertansiyon (Yüksek Tansiyon)" },
  { value: "colyak", label: "Çölyak Hastalığı" },
  { value: "laktoz_intoleransi", label: "Laktoz İntoleransı" },
  { value: "kolesterol", label: "Yüksek Kolesterol" },
  { value: "bobrek", label: "Böbrek Rahatsızlığı" },
  { value: "ibs", label: "IBS / Hassas Bağırsak (FODMAP)" },
  { value: "gut", label: "Gut / Yüksek Ürik Asit" },
];

export const GOAL_OPTIONS: { value: Goal; label: string; desc: string }[] = [
  {
    value: "kilo_verme",
    label: "Kilo Verme",
    desc: "Dengeli kalori açığı (-400 kcal/gün)",
  },
  {
    value: "form_koruma",
    label: "Form Koruma",
    desc: "Günlük enerji dengesi (0 kcal)",
  },
  {
    value: "kas_kazanma",
    label: "Kas Kazanma",
    desc: "Kontrollü kalori fazlası (+300 kcal/gün)",
  },
];

export const ACTIVITY_OPTIONS: {
  value: ActivityLevel;
  label: string;
  multiplier: number;
}[] = [
  { value: "sedanter", label: "Hareketsiz (Masa başı)", multiplier: 1.2 },
  { value: "hafif", label: "Hafif Aktif (Haftada 1-2 gün spor)", multiplier: 1.375 },
  { value: "orta", label: "Orta Aktif (Haftada 3-4 gün spor)", multiplier: 1.55 },
  { value: "yuksek", label: "Çok Aktif (Haftada 5+ gün spor)", multiplier: 1.725 },
];

export const MEAL_LABELS: Record<MealType, string> = {
  kahvalti: "Kahvaltı",
  ogle: "Öğle Yemeği",
  aksam: "Akşam Yemeği",
  ara_ogun: "Ara Öğün",
};
