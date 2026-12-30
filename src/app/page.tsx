"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import recipesData from "@/data/recipes.json";
import { AdherenceTrackerTable } from "@/components/AdherenceTrackerTable";
import { IntegratedDailyProgramSection } from "@/components/IntegratedDailyProgramSection";
import { ResearchAnalyticsModule } from "@/components/ResearchAnalyticsModule";
import { WellnessDashboard } from "@/components/WellnessDashboard";
import {
  ClinicalSwapAccordion,
  type RecipeDetail,
} from "@/components/ClinicalSwapAccordion";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { ExerciseMotionLab } from "@/components/ExerciseMotionLab";
import { FitmathLogo, Navbar } from "@/components/Navbar";
import { UserForm } from "@/components/UserForm";
import { WeightGoalSummaryCard } from "@/components/WeightGoalSummaryCard";
import {
  calculateWeightGoalPlan,
  type GoalType,
} from "@/lib/weightGoalPlanner";
import {
  type AllergyId,
  type ConditionId,
} from "@/data/healthProfiles";
import {
  evaluateRecipesForProfile,
  type RecipeItem,
} from "@/lib/recipeEvaluator";
import {
  addDaysToISODate,
  createEmptyChecks,
  normalizeSequentialDates,
  type DailyChecklistRow,
  type MealSlot,
} from "@/lib/adherencePlanner";
import {
  ResultsDashboard,
  SelectedExerciseItem,
} from "@/components/ResultsDashboard";
import { calculateNutrition } from "@/lib/calculateNutrition";
import { calculateMathPlan } from "@/lib/mathEngine";
import { filterRecipesForUser } from "@/lib/filterEngine";
import { scaleMealPlan } from "@/lib/scalingEngine";
import { buildWorkoutPlan } from "@/lib/workoutEngine";
import {
  getProfileSignature,
  UserProfile as PlanEngineProfile,
} from "@/lib/planEngine";
import {
  ACTIVITY_OPTIONS,
  Gender,
  MealType,
  Recipe,
  ScaledMeal,
  UserProfile,
} from "@/types";
import { ALL_RECIPES } from "@/data/recipes";
import {
  buildFiveMealProgram,
  scaleRecipeForTarget,
  type IntegratedMealSlotEntry,
} from "@/lib/recipeScaler";
import {
  ArrowDown,
  BarChart3,
  Clock,
  Dumbbell,
  FlaskConical,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

const INITIAL_PROFILE: UserProfile = {
  heightCm: 0,
  weightKg: 0,
  age: 0,
  gender: "kadin",
  activityLevel: "orta",
  goal: "form_koruma",
  allergies: [],
  diseases: [],
};

function getMissingProfileFields(p: UserProfile): string[] {
  const missing: string[] = [];
  if (!Number.isFinite(p.heightCm) || p.heightCm < 120 || p.heightCm > 230) {
    missing.push("Boy (120–230 cm)");
  }
  if (!Number.isFinite(p.weightKg) || p.weightKg < 30 || p.weightKg > 250) {
    missing.push("Kilo (30–250 kg)");
  }
  if (!Number.isFinite(p.age) || !Number.isInteger(p.age) || p.age < 12 || p.age > 100) {
    missing.push("Yaş (12–100 tam sayı)");
  }
  return missing;
}

function validateProfileInput(p: UserProfile): string | null {
  const missing = getMissingProfileFields(p);
  if (missing.length === 0) return null;
  return `Eksik veya geçersiz bilgiler: ${missing.join(", ")}.`;
}

function isProfileComplete(p: UserProfile): boolean {
  return getMissingProfileFields(p).length === 0;
}

const RECIPES: Recipe[] = recipesData as Recipe[];
const RECIPES_BY_ID: Record<string, Recipe> = Object.fromEntries(
  RECIPES.map((r) => [r.id, r])
);
const FALLBACK_RECIPE_IMAGE = "/images/recipes/fallback.jpg";
const FALLBACK_EXERCISE_IMAGE = "/images/exercises/fallback.svg";
const TRACKER_STORAGE_KEY = "fitmathai_tracker_v1";
const PROFILE_STORAGE_KEY = "fitmathai_profile_v1";
const THEME_STORAGE_KEY = "fitmathai_theme_v1";

interface TrackerStoragePayload {
  profileKey: string;
  rows: DailyChecklistRow[];
}

function buildTrackerProfileKey(profile: UserProfile): string {
  const activityMultiplier =
    ACTIVITY_OPTIONS.find((opt) => opt.value === profile.activityLevel)
      ?.multiplier ?? 1.55;
  return JSON.stringify({
    sex: profile.gender === "kadin" ? "female" : "male",
    age: profile.age,
    heightCm: profile.heightCm,
    weightKg: profile.weightKg,
    activityMultiplier,
    goal:
      profile.goal === "kilo_verme"
        ? "lose"
        : profile.goal === "kas_kazanma"
          ? "gain"
          : "maintain",
    allergies: [...profile.allergies].sort(),
    conditions: [...profile.diseases].sort(),
  });
}

function getTodayISO(): string {
  const now = new Date();
  const yy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function createInitialDayOneRow(targetKcal: number, dateISO: string): DailyChecklistRow {
  return {
    dayIndex: 1,
    dateISO,
    targetKcal,
    checks: createEmptyChecks(),
    actualKcal: 0,
  };
}

// recipes.json kayıtlarını evaluateRecipesForProfile için normalize edilmiş anahtarlara çevir
function normalizeIngredientKeys(recipe: Recipe): string[] {
  const keys = new Set<string>();
  const rawNames = recipe.ingredients.map((i) => i.name.toLowerCase()).join(" ");

  if (rawNames.includes("bulgur")) keys.add("bulgur");
  if (rawNames.includes("yulaf")) keys.add("normal_yulaf");
  if (rawNames.includes("buğday") || rawNames.includes("bugday")) keys.add("bugday");
  if (rawNames.includes("süt")) {
    keys.add("sut");
    keys.add("normal_sut");
  }
  if (rawNames.includes("yoğurt") || rawNames.includes("yogurt")) keys.add("yogurt");
  if (rawNames.includes("lor") || rawNames.includes("peynir")) keys.add("peynir");
  if (rawNames.includes("yumurta")) keys.add("yumurta");
  if (rawNames.includes("ceviz")) {
    keys.add("ceviz");
    keys.add("kuruyemis");
  }
  if (rawNames.includes("badem")) {
    keys.add("badem");
    keys.add("kuruyemis");
  }
  if (rawNames.includes("somon")) keys.add("somon");
  if (rawNames.includes("muz")) keys.add("muz");
  if (rawNames.includes("elma")) keys.add("elma");
  if (rawNames.includes("patates") && !rawNames.includes("tatlı patates")) {
    keys.add("patates_cig");
  }
  if (rawNames.includes("nohut") || rawNames.includes("mercimek")) {
    keys.add("baklagil_yogun");
  }
  if (rawNames.includes("soya")) keys.add("soya");
  if (rawNames.includes("susam") || rawNames.includes("tahin")) keys.add("susam");

  return Array.from(keys);
}

const EVALUABLE_RECIPES: RecipeItem[] = RECIPES.map((r) => {
  const baseGrams = Math.round(
    r.ingredients.reduce((s, i) => s + i.baseGrams, 0)
  );
  const totalKcal = r.ingredients.reduce(
    (s, i) => s + (i.caloriesPer100g * i.baseGrams) / 100,
    0
  );
  const proteinG = Math.round(
    r.ingredients.reduce((s, i) => s + (i.proteinPer100g * i.baseGrams) / 100, 0)
  );
  const carbG = Math.round(
    r.ingredients.reduce((s, i) => s + (i.carbsPer100g * i.baseGrams) / 100, 0)
  );
  const fatG = Math.round(
    r.ingredients.reduce((s, i) => s + (i.fatPer100g * i.baseGrams) / 100, 0)
  );

  return {
    id: r.id,
    title: r.name,
    baseGrams,
    kcalPer100g: baseGrams > 0 ? Math.round((totalKcal / baseGrams) * 100) : 0,
    proteinG,
    carbG,
    fatG,
    ingredients:
      r.ingredientKeys && r.ingredientKeys.length > 0
        ? r.ingredientKeys
        : normalizeIngredientKeys(r),
  };
});

/**
 * Cinsiyete göre public/avatars/male.png veya public/avatars/female.png görselini yükler.
 * Görsel henüz eklenmemişse veya yüklenemezse tam boy, beyaz arka planlı, açık gri
 * tişört/eşofmanlı ve koyu ayakkabılı 3D görünümlü yedek (fallback) SVG manken gösterir.
 */
function GenderAvatar({ gender }: { gender: Gender }) {
  const isFemale = gender === "kadin";
  const imageSrc = isFemale ? "/avatars/female.png" : "/avatars/male.png";
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [gender, imageSrc]);

  return (
    <div className="w-full flex flex-col items-center justify-start gap-3 rounded-2xl bg-gradient-to-b from-slate-50 via-white to-slate-50 border border-slate-200/90 p-4 shadow-inner">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
          isFemale
            ? "bg-rose-50 text-rose-700 border-rose-200"
            : "bg-sky-50 text-sky-700 border-sky-200"
        }`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            isFemale ? "bg-rose-500" : "bg-sky-500"
          }`}
        />
        {isFemale ? "Kadın Profili" : "Erkek Profili"}
      </span>

      <div className="relative w-full max-w-[230px] h-[340px] sm:h-[390px] flex items-center justify-center my-2">
        {!imgFailed ? (
          <img
            key={gender}
            src={imageSrc}
            alt={isFemale ? "Kadın 3D profil mankeni" : "Erkek 3D profil mankeni"}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain object-bottom drop-shadow-md"
          />
        ) : (
          <div className="w-full h-full rounded-xl border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-center p-4 text-slate-500 text-xs">
            <span className="font-semibold text-slate-700">
              {isFemale ? "Kadın Profil Görseli" : "Erkek Profil Görseli"}
            </span>
            <span className="mt-1">Görsel yüklenemedi</span>
          </div>
        )}
      </div>

      <p className="text-[11px] font-medium text-slate-500 text-center leading-snug">
        {isFemale ? "Kadın tam boy 3D model" : "Erkek tam boy 3D model"}
      </p>
    </div>
  );
}

export default function HomePage() {
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [profileHydrated, setProfileHydrated] = useState(false);
  const [hasCalculated, setHasCalculated] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [slotOffsets, setSlotOffsets] = useState<
    Partial<Record<IntegratedMealSlotEntry["slotKey"], number>>
  >({});
  const [slotRecipeOverrides, setSlotRecipeOverrides] = useState<
    Partial<Record<IntegratedMealSlotEntry["slotKey"], string>>
  >({});
  const [darkMode, setDarkMode] = useState(false);
  const [planVariant, setPlanVariant] = useState(0);

  // Profili ve tema tercihini localStorage'dan yükle
  useEffect(() => {
    try {
      const savedProfile = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile) as Partial<UserProfile>;
        if (parsed && typeof parsed === "object") {
          const merged: UserProfile = {
            ...INITIAL_PROFILE,
            ...parsed,
            allergies: Array.isArray(parsed.allergies) ? parsed.allergies : [],
            diseases: Array.isArray(parsed.diseases) ? parsed.diseases : [],
            specialFlags: Array.isArray(parsed.specialFlags)
              ? parsed.specialFlags
              : [],
            equipment: Array.isArray(parsed.equipment)
              ? parsed.equipment
              : undefined,
          };
          setProfile(merged);
          if (isProfileComplete(merged)) {
            setHasCalculated(true);
          }
        }
      }
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "dark") {
        setDarkMode(true);
        document.documentElement.classList.add("dark");
      }
    } catch {
      // bozuk storage verisini yok say
    } finally {
      setProfileHydrated(true);
    }
  }, []);

  // Profil değiştikçe localStorage'a kalıcı kaydet
  useEffect(() => {
    if (!profileHydrated) return;
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // storage doluysa atla
    }
  }, [profile, profileHydrated]);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
      } catch {
        // ignore
      }
      return next;
    });
  };
  const [adaptedOverride, setAdaptedOverride] = useState<{
    targetCalories: number;
    swapFocus: string;
  } | null>(null);
  const profileKey = useMemo(() => buildTrackerProfileKey(profile), [profile]);
  const [trackerRows, setTrackerRows] = useState<DailyChecklistRow[]>([]);
  const [trackerHydrated, setTrackerHydrated] = useState(false);
  const prevProfileKeyRef = useRef<string | null>(null);
  const [activeDayIndex, setActiveDayIndex] = useState<number>(1);
  const [selectedMeal, setSelectedMeal] = useState<ScaledMeal | null>(null);
  const [selectedExercise, setSelectedExercise] =
    useState<SelectedExerciseItem | null>(null);
  const [modalPaused, setModalPaused] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [strictMode, setStrictMode] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const missingProfileFields = useMemo(
    () => getMissingProfileFields(profile),
    [profile]
  );
  const validProfile: UserProfile | null =
    missingProfileFields.length === 0 ? profile : null;

  const nutritionCheck = useMemo(() => {
    if (!validProfile) return null;
    const activityMultiplier =
      ACTIVITY_OPTIONS.find((opt) => opt.value === validProfile.activityLevel)
        ?.multiplier ?? 1.55;
    return calculateNutrition({
      age: validProfile.age,
      weight: validProfile.weightKg,
      height: validProfile.heightCm,
      gender: validProfile.gender === "kadin" ? "Kadın" : "Erkek",
      activity: activityMultiplier,
      goal:
        validProfile.goal === "kilo_verme"
          ? "Kilo Verme"
          : validProfile.goal === "kas_kazanma"
            ? "Kas Kazanma"
            : "Form Koruma",
      specialConditions: validProfile.specialFlags ?? [],
      medications: validProfile.medications ?? "",
      hasChronicDisease: validProfile.diseases.length > 0,
    });
  }, [validProfile]);

  const isExpertBlocked = nutritionCheck?.status === "expert_required";

  const baseMathPlan = useMemo(
    () => (validProfile && !isExpertBlocked ? calculateMathPlan(validProfile) : null),
    [validProfile, isExpertBlocked]
  );

  // Tek birleştirilmiş effect: ilk açılışta localStorage doğrulama + profil değişiminde tam sıfırlama
  useEffect(() => {
    if (!baseMathPlan) {
      setTrackerRows([]);
      setTrackerHydrated(true);
      return;
    }

    const todayISO = getTodayISO();

    if (prevProfileKeyRef.current === null) {
      prevProfileKeyRef.current = profileKey;
      try {
        const raw = window.localStorage.getItem(TRACKER_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<TrackerStoragePayload>;
          if (
            parsed &&
            !Array.isArray(parsed) &&
            parsed.profileKey === profileKey &&
            Array.isArray(parsed.rows) &&
            parsed.rows.length > 0
          ) {
            const startDate =
              parsed.rows[0]?.dateISO &&
              /^\d{4}-\d{2}-\d{2}$/.test(parsed.rows[0].dateISO)
                ? parsed.rows[0].dateISO
                : todayISO;
            setTrackerRows(normalizeSequentialDates(parsed.rows, startDate));
            setActiveDayIndex(parsed.rows[parsed.rows.length - 1]?.dayIndex ?? 1);
            setTrackerHydrated(true);
            return;
          }
        }
      } catch {
        // bozuk storage verisini yok say
      }

      const freshRow = createInitialDayOneRow(baseMathPlan.targetCalories, todayISO);
      setTrackerRows([freshRow]);
      setAdaptedOverride(null);
      try {
        window.localStorage.setItem(
          TRACKER_STORAGE_KEY,
          JSON.stringify({ profileKey, rows: [freshRow] })
        );
      } catch {
        // storage kotası doluysa atla
      }
      setTrackerHydrated(true);
      return;
    }

    if (prevProfileKeyRef.current !== profileKey) {
      prevProfileKeyRef.current = profileKey;
      const freshRow = createInitialDayOneRow(baseMathPlan.targetCalories, todayISO);
      setTrackerRows([freshRow]);
      setActiveDayIndex(1);
      setAdaptedOverride(null);
      setPlanVariant(0);
      setSelectedDayIndex(0);
      setSelectedMeal(null);
      setSelectedExercise(null);
      setModalPaused(false);
      try {
        window.localStorage.setItem(
          TRACKER_STORAGE_KEY,
          JSON.stringify({ profileKey, rows: [freshRow] })
        );
      } catch {
        // storage kotası doluysa atla
      }
    }
  }, [profileKey, baseMathPlan]);

  // Herhangi bir satır değişiminde localStorage'ı { profileKey, rows } formatında güncelle
  useEffect(() => {
    if (!trackerHydrated || !validProfile) return;
    if (prevProfileKeyRef.current !== profileKey) return;
    try {
      const payload: TrackerStoragePayload = { profileKey, rows: trackerRows };
      window.localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Depolama kotası/erişim hatalarını sessizce yut
    }
  }, [trackerRows, profileKey, trackerHydrated, validProfile]);

  const handleClearHealth = () => {
    setProfile((prev) => ({ ...prev, allergies: [], diseases: [] }));
  };

  const handleRefreshPlan = () => {
    setPlanVariant((prev) => prev + 1);
  };

  useEffect(() => {
    setModalPaused(false);
  }, [selectedExercise]);

  // Lightbox açıkken ESC ile kapatma ve arka plan kaydırmasını kilitleme
  useEffect(() => {
    if (!selectedMeal && !selectedExercise) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedMeal(null);
        setSelectedExercise(null);
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedMeal, selectedExercise]);

  const mathPlan = useMemo(
    () =>
      validProfile && !isExpertBlocked
        ? calculateMathPlan(validProfile, adaptedOverride?.targetCalories)
        : null,
    [validProfile, isExpertBlocked, adaptedOverride]
  );

  const filterResult = useMemo(
    () =>
      validProfile && mathPlan && !isExpertBlocked
        ? filterRecipesForUser(
            RECIPES,
            validProfile,
            mathPlan,
            planVariant,
            adaptedOverride?.swapFocus
          )
        : null,
    [validProfile, mathPlan, isExpertBlocked, planVariant, adaptedOverride]
  );

  const scalingResult = useMemo(
    () =>
      filterResult && mathPlan && !isExpertBlocked
        ? scaleMealPlan(filterResult.selectedByMeal, mathPlan)
        : null,
    [filterResult, mathPlan, isExpertBlocked]
  );

  const workoutPlan = useMemo(
    () =>
      validProfile && mathPlan && !isExpertBlocked
        ? buildWorkoutPlan(validProfile, mathPlan)
        : null,
    [validProfile, mathPlan, isExpertBlocked]
  );

  // Tek kaynak: formdaki alerji ve hastalık seçimlerini clinical evaluator ID'lerine eşle
  const activeAllergyIds: AllergyId[] = useMemo(() => {
    const map: Record<string, AllergyId> = {
      gluten: "gluten",
      sut: "dairy",
      yumurta: "egg",
      yer_fistigi: "peanut",
      kuruyemis: "tree_nuts",
      balik: "fish",
      kabuklu_deniz: "shellfish",
      soya: "soy",
      susam: "sesame",
    };
    return Array.from(
      new Set(
        profile.allergies.map((a) => map[a]).filter(Boolean) as AllergyId[]
      )
    );
  }, [profile.allergies]);

  const activeConditionIds: ConditionId[] = useMemo(() => {
    const map: Record<string, ConditionId> = {
      diyabet: "diabetes",
      hipertansiyon: "hypertension",
      colyak: "celiac",
      laktoz_intoleransi: "hyperlipidemia",
      kolesterol: "hyperlipidemia",
      bobrek: "ckd_low_potassium",
      ibs: "ibs",
      gut: "gout",
    };
    const out = new Set<ConditionId>();
    for (const d of profile.diseases) {
      if (d === "laktoz_intoleransi") continue; // laktoz aşağıda allergyId="lactose" olarak eşlenir
      const mapped = map[d];
      if (mapped) out.add(mapped);
    }
    return Array.from(out);
  }, [profile.diseases]);

  const evaluatorAllergies: AllergyId[] = useMemo(() => {
    const out = new Set<AllergyId>(activeAllergyIds);
    if (profile.diseases.includes("laktoz_intoleransi")) {
      out.add("lactose");
    }
    return Array.from(out);
  }, [activeAllergyIds, profile.diseases]);

  // Hash tabanlı deterministik 7 günlük kişiselleştirilmiş plan (planEngine.ts)
  const planEngineProfile: PlanEngineProfile = useMemo(() => {
    const allergyMap: Record<string, string> = {
      gluten: "gluten",
      sut: "laktoz",
      yumurta: "yumurta",
      yer_fistigi: "yer fıstığı",
      kuruyemis: "kuruyemiş",
      balik: "deniz ürünü",
      kabuklu_deniz: "deniz ürünü",
      soya: "soya",
      susam: "susam",
    };
    const conditionMap: Record<string, string> = {
      diyabet: "diyabet",
      hipertansiyon: "hipertansiyon",
      colyak: "çölyak",
      laktoz_intoleransi: "laktoz",
      kolesterol: "kolesterol",
      bobrek: "bobrek",
      ibs: "ibs",
      gut: "gut",
    };
    const activityMultiplier =
      ACTIVITY_OPTIONS.find((opt) => opt.value === profile.activityLevel)
        ?.multiplier ?? 1.55;
    return {
      gender: profile.gender === "kadin" ? "female" : "male",
      age: profile.age,
      weightKg: profile.weightKg,
      heightCm: profile.heightCm,
      activityMultiplier,
      goal:
        profile.goal === "kilo_verme"
          ? "lose"
          : profile.goal === "kas_kazanma"
          ? "gain"
          : "maintain",
      variant: planVariant,
      allergies: profile.allergies.map((a) => allergyMap[a] ?? a),
      conditions: profile.diseases.map((d) => conditionMap[d] ?? d),
    };
  }, [profile, planVariant]);

  const profileSignature = useMemo(
    () => getProfileSignature(planEngineProfile),
    [planEngineProfile]
  );

  const allEvaluatedRecipes = useMemo(() => {
    if (!mathPlan) return [];
    const targetMealKcal = Math.round(mathPlan.targetCalories * 0.25);
    return evaluateRecipesForProfile({
      recipes: EVALUABLE_RECIPES,
      allergies: evaluatorAllergies,
      conditions: activeConditionIds,
      targetMealKcal,
    });
  }, [evaluatorAllergies, activeConditionIds, mathPlan]);

  const targetMealCaloriesByType = useMemo(() => {
    const map: Record<MealType, number> = {
      kahvalti: 400,
      ogle: 600,
      aksam: 500,
      ara_ogun: 200,
    };
    if (mathPlan) {
      for (const mt of mathPlan.mealTargets) {
        map[mt.mealType] = mt.calories;
      }
    }
    return map;
  }, [mathPlan]);

  const weightGoalType: GoalType =
    profile.goal === "kilo_verme"
      ? "lose"
      : profile.goal === "kas_kazanma"
      ? "gain"
      : "maintain";

  const weightGoalPlan = useMemo(
    () =>
      validProfile && mathPlan && !isExpertBlocked
        ? calculateWeightGoalPlan({
            heightCm: validProfile.heightCm,
            weightKg: validProfile.weightKg,
            age: validProfile.age,
            sex: validProfile.gender === "kadin" ? "female" : "male",
            activityMultiplier: mathPlan.activityMultiplier,
            goal: weightGoalType,
            customTargetWeightKg: validProfile.targetWeightKg,
          })
        : null,
    [validProfile, mathPlan, isExpertBlocked, weightGoalType]
  );

  // Kişi değiştiğinde eski seçili gün, alternatif sıra, modal ve geçici durumları sıfırla
  useEffect(() => {
    setPlanVariant(0);
    setAdaptedOverride(null);
    setSelectedDayIndex(0);
    setSelectedMeal(null);
    setSelectedExercise(null);
    setModalPaused(false);
  }, [profileSignature]);

  const integratedAllergies = useMemo(() => {
    const out = new Set<string>();
    const map: Record<string, string> = {
      gluten: "Gluten",
      sut: "Süt",
      yumurta: "Yumurta",
      kuruyemis: "Ağaç Yemişleri",
      yer_fistigi: "Yer Fıstığı",
      susam: "Susam",
      soya: "Soya",
      balik: "Balık",
      kabuklu_deniz: "Kabuklu Deniz Ürünleri",
    };
    for (const a of profile.allergies) {
      if (map[a]) out.add(map[a]);
    }
    if (profile.diseases.includes("colyak")) out.add("Gluten");
    if (profile.diseases.includes("laktoz_intoleransi")) out.add("Süt");
    return Array.from(out);
  }, [profile.allergies, profile.diseases]);

  const integratedConditions = useMemo(() => {
    const out = new Set<string>();
    const map: Record<string, string> = {
      diyabet: "Diyabet / İnsülin Direnci",
      kolesterol: "Hiperlipidemi",
      hipertansiyon: "Hipertansiyon",
      bobrek: "Böbrek Rahatsızlığı",
      ibs: "IBS (FODMAP)",
      gut: "Gut / Yüksek Ürik Asit",
    };
    for (const d of profile.diseases) {
      if (map[d]) out.add(map[d]);
    }
    return Array.from(out);
  }, [profile.diseases]);

  const clinicalSwapItems: RecipeDetail[] = useMemo(() => {
    if (!mathPlan || isExpertBlocked) return [];

    return ALL_RECIPES.map((r) => {
      const scaled = scaleRecipeForTarget({
        recipe: r,
        dailyTargetKcal: mathPlan.targetCalories,
        allergies: integratedAllergies,
        conditions: integratedConditions,
      });

      const slotShare =
        r.mealType === "Kahvaltı"
          ? 0.25
          : r.mealType === "Öğle"
            ? 0.3
            : r.mealType === "Akşam"
              ? 0.25
              : 0.1;
      const slotTarget = Math.round(mathPlan.targetCalories * slotShare);
      const deviationPct =
        slotTarget > 0
          ? Math.round(
              ((scaled.scaledCaloriesKcal - slotTarget) / slotTarget) * 1000
            ) / 10
          : 0;

      const ingredients = r.ingredientsSummary
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => ({ name, grams: Math.round(100 * scaled.scaleFactor) }));

      const steps = r.instructions
        .split(".")
        .map((s) => s.trim())
        .filter(Boolean);

      return {
        id: r.id,
        title: r.title,
        mealType: r.mealType,
        baseGrams: Math.round(100 * scaled.scaleFactor),
        kcal: scaled.scaledCaloriesKcal,
        proteinG: scaled.scaledProteinG,
        carbG: scaled.scaledCarbsG,
        fatG: scaled.scaledFatG,
        ingredients:
          ingredients.length > 0
            ? ingredients
            : [{ name: r.ingredientsSummary || r.title, grams: Math.round(100 * scaled.scaleFactor) }],
        steps: steps.length > 0 ? steps : [r.instructions],
        status: scaled.isSafeForProfile ? "safe" : "blocked",
        swapNote: scaled.blockedReasons.length > 0
          ? `${scaled.blockedReasons.join(" • ")} (Güvenlik gereği uygun olarak önerilmez)`
          : scaled.crossContaminationNote,
        deviationPct,
      };
    });
  }, [mathPlan, integratedAllergies, integratedConditions]);

  const activeSwapFocus: "high_satiety_low_gi" | "balanced_protein" | "standard" =
    (adaptedOverride?.swapFocus as
      | "high_satiety_low_gi"
      | "balanced_protein"
      | "standard") ?? "standard";

  const fiveMealProgram = useMemo(
    () =>
      mathPlan && !isExpertBlocked
        ? buildFiveMealProgram({
            recipes: ALL_RECIPES,
            dailyTargetKcal: mathPlan.targetCalories,
            dayIndex: activeDayIndex,
            allergies: integratedAllergies,
            conditions: integratedConditions,
            swapFocus: activeSwapFocus,
            slotOffsets,
            slotRecipeOverrides,
            targetMacros: mathPlan.targetMacros,
            expertBlocked: isExpertBlocked,
          })
        : null,
    [
      mathPlan,
      isExpertBlocked,
      activeDayIndex,
      integratedAllergies,
      integratedConditions,
      activeSwapFocus,
      slotOffsets,
      slotRecipeOverrides,
    ]
  );

  // Gün veya profil değiştiğinde bireysel tarif değiştirme ofsetlerini sıfırla
  useEffect(() => {
    setSlotOffsets({});
    setSlotRecipeOverrides({});
  }, [profileKey, activeDayIndex, activeSwapFocus]);

  const handleResetTracker = () => {
    if (!baseMathPlan) return;
    const today = getTodayISO();
    const freshRows = [
      createInitialDayOneRow(baseMathPlan.targetCalories, today),
    ];
    setAdaptedOverride(null);
    setPlanVariant(0);
    setActiveDayIndex(1);
    setTrackerRows(freshRows);
    try {
      const payload: TrackerStoragePayload = { profileKey, rows: freshRows };
      window.localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Depolama kotası/erişim hatalarını sessizce yut
    }
  };

  const handleToggleTrackerCheck = (
    dayIndex: number,
    key: MealSlot | "exercise"
  ) => {
    setTrackerRows((prev) => {
      const startDate =
        prev[0]?.dateISO && /^\d{4}-\d{2}-\d{2}$/.test(prev[0].dateISO)
          ? prev[0].dateISO
          : getTodayISO();
      return normalizeSequentialDates(
        prev.map((row) =>
          row.dayIndex === dayIndex
            ? {
                ...row,
                checks: {
                  ...row.checks,
                  [key]: !row.checks[key],
                },
                actualKcal: 0,
              }
            : row
        ),
        startDate
      );
    });
  };

  const handleGenerateNextDay = (
    adaptedTargetKcal: number,
    swapFocus: string
  ) => {
    setAdaptedOverride({
      targetCalories: adaptedTargetKcal,
      swapFocus,
    });
    // Aynı alerji/hastalık filtresiyle sıradaki yeni 4 öğünlük planı seç
    setPlanVariant((prev) => prev + 1);

    const nextDayIndex = trackerRows.length + 1;
    setActiveDayIndex(nextDayIndex);

    setTrackerRows((prev) => {
      const startDate =
        prev[0]?.dateISO && /^\d{4}-\d{2}-\d{2}$/.test(prev[0].dateISO)
          ? prev[0].dateISO
          : getTodayISO();
      const normalized = normalizeSequentialDates(prev, startDate);
      const nextIndex = normalized.length + 1;
      const nextRow: DailyChecklistRow = {
        dayIndex: nextIndex,
        dateISO: addDaysToISODate(startDate, nextIndex - 1),
        targetKcal: adaptedTargetKcal,
        checks: createEmptyChecks(),
        actualKcal: 0,
      };
      return [...normalized, nextRow];
    });

    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleCalculate = () => {
    const err = validateProfileInput(profile);
    if (err) {
      setValidationError(err);
      setHasCalculated(false);
      return;
    }
    setValidationError(null);
    setHasCalculated(true);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const hasActiveResults = Boolean(
    hasCalculated &&
      validProfile &&
      nutritionCheck &&
      nutritionCheck.status !== "expert_required" &&
      fiveMealProgram
  );

  return (
    <div id="ust" className="min-h-screen flex flex-col">
      <DisclaimerBanner />
      <Navbar
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
        hasResults={hasActiveResults}
        recipeCount={ALL_RECIPES.length}
      />

      {/* Premium Bilimsel Hero Karşılama Alanı */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#0B1324] via-[#102136] to-[#064E3B] text-white">
        <div className="hero-grid-bg absolute inset-0 opacity-70 pointer-events-none" />
        <div
          aria-hidden="true"
          className="absolute -top-24 right-0 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none"
        />

        <div className="relative max-w-7xl mx-auto px-4 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3.5 py-1.5 text-xs font-bold tracking-wide text-emerald-200">
              <FlaskConical className="h-3.5 w-3.5 text-emerald-400" />
              TÜBİTAK 2204-A · Bilimsel Beslenme &amp; Spor Matematiği
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-white">
              Veriye Dayalı Beslenme,{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-emerald-400">
                Matematiksel Kesinlikle
              </span>{" "}
              Kişisel Sağlık.
            </h1>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
              Mifflin-St Jeor enerji denklemi, Atwater 4/4/9 makro doğrulaması,
              sıfır alerjen sızıntılı filtreleme, çok öğünlü porsiyon optimizasyonu
              ve MET tabanlı haftalık spor planlaması tek bir bilimsel platformda.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#profil"
                className="inline-flex items-center gap-2 min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1324] font-extrabold text-sm px-6 py-3 shadow-[0_10px_28px_-8px_rgba(16,185,129,0.65)] transition"
              >
                Profilini Oluştur
                <ArrowDown className="h-4 w-4" />
              </a>
              <a
                href="#arastirma"
                className="inline-flex items-center gap-2 min-h-[46px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm px-5 py-3 transition"
              >
                <BarChart3 className="h-4 w-4 text-emerald-300" />
                Araştırma Analizini İncele
              </a>
            </div>
          </div>

          {/* Sağ Bilimsel Güven & Özellik Kartları */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/15 p-4 flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-300">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-white">
                  {ALL_RECIPES.length} Tarif Havuzu
                </div>
                <div className="text-xs text-slate-300">
                  9 alerjen + çapraz bulaşma etiketli, 5 öğünlü çok-makrolu optimizasyon
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/15 p-4 flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 border border-sky-400/35 text-sky-300">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-white">
                  Klinik Güvenlik Durdurucusu
                </div>
                <div className="text-xs text-slate-300">
                  18 yaş altı, hamilelik, ilaç ve kronik hastalıkta otomatik reçeteyi durdurur
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Ana İçerik */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 sm:py-10 space-y-8 sm:space-y-10">
        <UserForm
          profile={profile}
          avatar={
            <GenderAvatar key={profile.gender} gender={profile.gender} />
          }
          strictMode={strictMode}
          validationError={validationError}
          onToggleStrictMode={() => setStrictMode((v) => !v)}
          onClearHealth={handleClearHealth}
          onChange={(next) => {
            setProfile(next);
            if (validationError && validateProfileInput(next) === null) {
              setValidationError(null);
            }
          }}
          onSubmit={handleCalculate}
        />

        {!hasCalculated || !validProfile || !nutritionCheck ? (
          <section className="rounded-3xl border border-dashed border-emerald-300/90 bg-white p-8 sm:p-10 text-center shadow-card space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">
              FITMATH AI&apos;ye Hoş Geldiniz
            </h2>
            <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              Başlamak için yukarıdan zorunlu bilgilerinizi doldurup{" "}
              <strong className="text-slate-900">&ldquo;Programımı Hesapla&rdquo;</strong>{" "}
              butonuna tıklayın. Eksik bilgi varken sahte veya varsayılan değerlerle
              hesaplama üretilmez.
            </p>
            {missingProfileFields.length > 0 && (
              <div className="inline-flex flex-wrap items-center justify-center gap-2 pt-2 text-xs">
                <span className="font-bold text-slate-700">
                  Tamamlanması gereken alanlar:
                </span>
                {missingProfileFields.map((field) => (
                  <span
                    key={field}
                    className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 font-semibold text-amber-900"
                  >
                    {field}
                  </span>
                ))}
              </div>
            )}
          </section>
        ) : nutritionCheck.status === "expert_required" ? (
          <section
            ref={resultsRef}
            role="alert"
            aria-live="polite"
            className="scroll-mt-24 rounded-3xl border-2 border-amber-400/90 bg-white shadow-card overflow-hidden"
          >
            <div className="bg-gradient-to-r from-[#0B1324] via-[#271C11] to-[#78350F] px-6 py-5 text-white flex flex-wrap items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-300">
                <ShieldAlert className="h-6 w-6" />
              </span>
              <div className="space-y-0.5">
                <span className="inline-flex items-center rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                  Güvenlik Durdurucusu Aktif
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold text-white">
                  Uzman Değerlendirmesi Gerekli — Otomatik Diyet ve Egzersiz Programı Durduruldu
                </h2>
              </div>
            </div>

            <div className="p-6 sm:p-7 bg-amber-50/40 space-y-4 text-amber-950">
              <p className="text-sm text-slate-800 leading-relaxed">
                Güvenlik kurallarımız gereği bu profil için otomatik kalori açığı/fazlası,
                kilo verme veya kas kazanma diyeti ve egzersiz reçetesi{" "}
                <strong className="text-slate-950">üretilmemiştir</strong>. Lütfen
                kişiselleştirilmiş tıbbi beslenme ve egzersiz planı için uzman hekim ve
                diyetisyene başvurun.
              </p>

              <ul className="space-y-2 text-sm text-amber-950 bg-white rounded-2xl border border-amber-200 p-4 shadow-sm">
                {nutritionCheck.reasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>

              <p className="text-xs text-slate-600 leading-relaxed">
                Bu uygulama TÜBİTAK 2204-A eğitsel matematik modelleme prototipidir; 18 yaş
                altı bireyler, hamilelik/emzirme, yeme bozukluğu riski, düzenli ilaç kullanımı
                veya kronik hastalık varlığında otomatik program oluşturmaz.
              </p>
            </div>
          </section>
        ) : !baseMathPlan ||
          !mathPlan ||
          !weightGoalPlan ||
          !filterResult ||
          !scalingResult ||
          !workoutPlan ||
          !fiveMealProgram ? null : (
          <>
            {/* Canlı Günlük Dashboard, Su Takibi & Haftalık Kilo/Bel Grafiği */}
            <WellnessDashboard
              profileKey={profileKey}
              mathPlan={mathPlan}
              activeTrackerRow={trackerRows[trackerRows.length - 1]}
            />

            {/* Sağlıklı Hedef Kilo ve Program Süresi (7700 kcal/kg modeli) */}
            <WeightGoalSummaryCard
              plan={weightGoalPlan}
              currentWeightKg={validProfile.weightKg}
            />

            {/* Günlük Program Takip Tablosu ve Ertesi Gün Adaptif Plan Motoru */}
            <div className="space-y-2">
              <AdherenceTrackerTable
                rows={trackerRows}
                baseDailyTargetKcal={baseMathPlan.targetCalories}
                sex={validProfile.gender === "kadin" ? "female" : "male"}
                goal={weightGoalType}
                remainingDays={Math.max(
                  3,
                  weightGoalPlan.estimatedWeeks * 7 - trackerRows.length
                )}
                onToggleCheck={handleToggleTrackerCheck}
                onGenerateNextDay={handleGenerateNextDay}
                onResetTracker={handleResetTracker}
              />
              {adaptedOverride && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-900">
                  <span>
                    <strong>Adaptif Günlük Plan Aktif:</strong> Yeni hedef{" "}
                    <strong>{adaptedOverride.targetCalories} kcal</strong> (Temel hedef:{" "}
                    {baseMathPlan.targetCalories} kcal) · Tarifler alerji/hastalık
                    filtrenize göre güncellendi.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAdaptedOverride(null);
                      setPlanVariant(0);
                    }}
                    className="min-h-[38px] rounded-lg border border-emerald-300 bg-white px-3 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100 transition"
                  >
                    Temel Hedefe Dön
                  </button>
                </div>
              )}
            </div>

            <div ref={resultsRef} className="scroll-mt-20 space-y-6">
              {/* Tek Birleşik 200 Tariflik Günlük 5 Öğünlük Diyet Programı & Filtre Raporu */}
              <IntegratedDailyProgramSection
                activeDayIndex={activeDayIndex}
                dailyTargetKcal={mathPlan.targetCalories}
                targetMacros={mathPlan.targetMacros}
                entries={fiveMealProgram.entries}
                totals={fiveMealProgram.totals}
                filterAudit={fiveMealProgram.filterAudit}
                programBlocked={fiveMealProgram.programBlocked}
                blockReason={fiveMealProgram.blockReason}
                clampedSlotCount={fiveMealProgram.clampedSlotCount}
                optimizationReport={fiveMealProgram.optimizationReport}
                swapFocus={activeSwapFocus}
                onSelectDay={(dayIdx) => setActiveDayIndex(dayIdx)}
                onSwapSlot={(slotKey) => {
                  setSlotRecipeOverrides((prev) => {
                    const next = { ...prev };
                    delete next[slotKey];
                    return next;
                  });
                  setSlotOffsets((prev) => ({
                    ...prev,
                    [slotKey]: (prev[slotKey] ?? 0) + 1,
                  }));
                }}
                onApplyRecommendedSwap={(slotKey, recipeId) => {
                  setSlotOffsets((prev) => {
                    const next = { ...prev };
                    delete next[slotKey];
                    return next;
                  });
                  setSlotRecipeOverrides((prev) => ({
                    ...prev,
                    [slotKey]: recipeId,
                  }));
                }}
              />

              <ResultsDashboard
                key={profileSignature}
                profileSignature={profileSignature}
                gender={validProfile.gender}
                mathPlan={mathPlan}
                filterResult={filterResult}
                scalingResult={scalingResult}
                workoutPlan={workoutPlan}
                fallbackImageUrl={FALLBACK_RECIPE_IMAGE}
                fallbackExerciseImageUrl={FALLBACK_EXERCISE_IMAGE}
                planVariant={planVariant}
                hideLegacyMeals={true}
                unifiedTotals={fiveMealProgram.totals}
                onRefreshPlan={handleRefreshPlan}
                onSelectMeal={setSelectedMeal}
                onSelectExercise={setSelectedExercise}
              />
            </div>

            {/* Varsayılan kapalı Eğitsel Tarif Kısıt Kontrolü ve İkame Önerileri */}
            <ClinicalSwapAccordion
              key={profileSignature}
              items={clinicalSwapItems}
              strictMode={strictMode}
            />
          </>
        )}

        {/* Araştırma & Algoritma Performans Analiz Modülü (Gerçek kullanıcı verilerinden tamamen izole) */}
        <ResearchAnalyticsModule />
      </main>

      {/* Tarif Görseli Lightbox Modalı */}
      {selectedMeal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="recipe-lightbox-title"
          onClick={() => setSelectedMeal(null)}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200 my-auto"
          >
            {/* Kapat Butonu (kaydırırken sağ üstte sabit kalır) */}
            <div className="sticky top-0 z-20 flex justify-end h-0 overflow-visible">
              <button
                type="button"
                onClick={() => setSelectedMeal(null)}
                aria-label="Modalı kapat"
                className="m-3 inline-flex items-center justify-center h-9 w-9 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white shadow-md transition backdrop-blur-sm"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Büyük Görsel */}
            <div className="relative w-full bg-slate-100">
              <img
                src={selectedMeal.recipe.imageUrl || FALLBACK_RECIPE_IMAGE}
                alt={selectedMeal.recipe.name}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallbackApplied) {
                    img.dataset.fallbackApplied = "true";
                    img.src = FALLBACK_RECIPE_IMAGE;
                  }
                }}
                className="w-full max-h-[55vh] object-cover"
              />
            </div>

            {/* İçerik */}
            <div className="p-6 space-y-6">
              {/* Başlık ve Özet */}
              <div className="space-y-3 border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center rounded-full bg-emerald-100 text-emerald-800 px-3 py-1">
                    {selectedMeal.label} · %{selectedMeal.target.sharePercent}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-sky-100 text-sky-800 px-3 py-1">
                    Ölçek Çarpanı: ×{selectedMeal.appliedScaleFactor}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-orange-100 text-orange-800 px-3 py-1">
                    {selectedMeal.actualMacros.calories} kcal (Hedef:{" "}
                    {selectedMeal.target.calories} kcal)
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 px-3 py-1">
                    <Clock className="h-3.5 w-3.5" />
                    {selectedMeal.recipe.prepTimeMinutes} dk
                  </span>
                </div>

                <h3
                  id="recipe-lightbox-title"
                  className="text-2xl font-bold text-slate-900"
                >
                  {selectedMeal.recipe.name}
                </h3>
                <p className="text-sm text-slate-600">
                  {selectedMeal.recipe.description}
                </p>

                <div className="grid grid-cols-3 gap-3 pt-1 text-center">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 py-2">
                    <div className="text-xs text-emerald-700">Protein</div>
                    <div className="text-sm font-bold text-emerald-900">
                      {selectedMeal.actualMacros.protein} g
                    </div>
                  </div>
                  <div className="rounded-xl bg-sky-50 border border-sky-200 py-2">
                    <div className="text-xs text-sky-700">Karbonhidrat</div>
                    <div className="text-sm font-bold text-sky-900">
                      {selectedMeal.actualMacros.carbs} g
                    </div>
                  </div>
                  <div className="rounded-xl bg-amber-50 border border-amber-200 py-2">
                    <div className="text-xs text-amber-700">Yağ</div>
                    <div className="text-sm font-bold text-amber-900">
                      {selectedMeal.actualMacros.fat} g
                    </div>
                  </div>
                </div>
              </div>

              {/* Ölçeklenmiş Malzeme Gramajları */}
              <div>
                <h4 className="text-base font-bold text-slate-900 mb-2.5">
                  Ölçeklenmiş Malzeme Gramajları
                </h4>
                <ul className="divide-y divide-slate-100 text-sm rounded-xl border border-slate-200 px-4 bg-slate-50/50">
                  {selectedMeal.scaledIngredients.map((ing) => (
                    <li
                      key={ing.name}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <span className="text-slate-700">{ing.name}</span>
                      <span className="text-right shrink-0">
                        <span className="text-xs text-slate-400 line-through mr-2">
                          {ing.baseGrams} g
                        </span>
                        <span className="font-bold text-slate-900">
                          {ing.roundedGrams} g
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
                {selectedMeal.scaleClamped && (
                  <p className="text-xs text-amber-700 mt-2">
                    * Gerçekçi porsiyon boyutları için ölçek çarpanı güvenli
                    aralıkta (×0.4 – ×3.0) sınırlandı.
                  </p>
                )}
              </div>

              {/* Hazırlanış Adımları */}
              <div>
                <h4 className="text-base font-bold text-slate-900 mb-2.5">
                  Hazırlanış Adımları
                </h4>
                <ol className="space-y-2 text-sm text-slate-700 list-decimal list-inside">
                  {selectedMeal.recipe.steps.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Alt Bilgi & Kapat */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                  <ShieldCheck className="h-4 w-4" />
                  Seçili Filtreye Uygun (Eğitsel) · Öğün Sapması: %
                  {selectedMeal.calorieDeviationPct}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMeal(null)}
                  className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-sm font-medium transition"
                >
                  Kapat (ESC)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Egzersiz Stüdyo Büyütme Modalı (#191A22 IT-Dimension estetiği) */}
      {selectedExercise && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exercise-lightbox-title"
          onClick={() => setSelectedExercise(null)}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#191A22] text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,0.65),inset_0_1px_28px_rgba(255,255,255,0.04)] border border-white/10 my-auto"
          >
            {/* Kapat Butonu */}
            <div className="sticky top-0 z-20 flex justify-end h-0 overflow-visible">
              <button
                type="button"
                onClick={() => setSelectedExercise(null)}
                aria-label="Modalı kapat"
                className="m-3 inline-flex items-center justify-center h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 shadow-md transition backdrop-blur-sm"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Stüdyo Avatar Sahnesi (Modal Görünümü) */}
            <div className="px-6 pt-12 pb-0">
              <ExerciseMotionLab
                key={`${selectedExercise.exercise.name}-${selectedExercise.exercise.motionType}-${profile.gender}`}
                gender={profile.gender === "kadin" ? "female" : "male"}
                motionType={selectedExercise.exercise.motionType}
                paused={modalPaused}
              />
            </div>

            {/* İçerik */}
            <div className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                    <span className="inline-flex items-center gap-1 rounded-full border border-teal-400/35 bg-teal-400/10 text-teal-200 px-3 py-0.5">
                      <Dumbbell className="h-3.5 w-3.5" />
                      {selectedExercise.day} · {selectedExercise.focus}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 text-slate-200 px-3 py-0.5">
                      <Clock className="h-3.5 w-3.5" />
                      {selectedExercise.exercise.durationMinutes} dk ·{" "}
                      {selectedExercise.exercise.setsReps}
                    </span>
                  </div>
                  <h3
                    id="exercise-lightbox-title"
                    className="text-2xl font-bold text-white"
                  >
                    {selectedExercise.exercise.name}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setModalPaused((p) => !p)}
                  className="shrink-0 inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 px-3.5 py-2 text-xs font-semibold transition"
                >
                  {modalPaused ? "Oynat" : "Duraklat"}
                </button>
              </div>

              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 text-sm shadow-[inset_0_1px_16px_rgba(0,0,0,0.35)]">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Yapılış Adımları
                </h4>
                <ol className="space-y-2.5 text-slate-200 leading-relaxed">
                  <li className="flex gap-3">
                    <span className="shrink-0 h-6 w-6 rounded-full bg-teal-500/20 border border-teal-400/40 text-teal-200 text-xs font-bold flex items-center justify-center mt-0.5">
                      1
                    </span>
                    <span>
                      <strong className="text-white">Başlangıç:</strong>{" "}
                      {selectedExercise.exercise.steps.start}
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="shrink-0 h-6 w-6 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-200 text-xs font-bold flex items-center justify-center mt-0.5">
                      2
                    </span>
                    <span>
                      <strong className="text-white">Uygulama:</strong>{" "}
                      {selectedExercise.exercise.steps.execution}
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="shrink-0 h-6 w-6 rounded-full bg-violet-500/20 border border-violet-400/40 text-violet-200 text-xs font-bold flex items-center justify-center mt-0.5">
                      3
                    </span>
                    <span>
                      <strong className="text-white">Bitiş / Nefes:</strong>{" "}
                      {selectedExercise.exercise.steps.finish}
                    </span>
                  </li>
                </ol>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Açıklama
                  </h4>
                  <p className="text-slate-200 leading-relaxed">
                    {selectedExercise.exercise.note}
                  </p>
                </div>
                <div className="rounded-2xl bg-teal-500/10 border border-teal-400/30 p-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-teal-300 mb-1.5">
                    Doğru Form ve Duruş
                  </h4>
                  <p className="text-teal-50 leading-relaxed">
                    {selectedExercise.exercise.formTip}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-white/10 text-xs text-slate-400">
                <span>
                  Hesap:{" "}
                  <strong className="text-slate-200">
                    kcal = MET × kilo × (dk / 60)
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedExercise(null)}
                  className="rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 px-4 py-2 text-sm font-bold transition"
                >
                  Kapat (ESC)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="mt-8 border-t border-white/10 bg-[#0B1324] text-slate-300 py-8 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <FitmathLogo compact />
          <p className="text-xs text-slate-400 text-center sm:text-right max-w-xl leading-relaxed">
            TÜBİTAK 2204-A Eğitsel Prototip · Bu platform tıbbi tavsiye niteliği
            taşımaz. Beslenme ve sağlık kararları için uzman hekim veya diyetisyene
            başvurunuz.
          </p>
        </div>
      </footer>
    </div>
  );
}
