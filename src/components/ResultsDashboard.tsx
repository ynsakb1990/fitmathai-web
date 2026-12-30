"use client";

import { useEffect, useState } from "react";
import {
  FilterResult,
  Gender,
  MathPlan,
  MEAL_LABELS,
  ScaledMeal,
  ScalingResult,
  WorkoutExercise,
  WorkoutPlan,
} from "@/types";
import { ExerciseMotionLab } from "@/components/ExerciseMotionLab";
import {
  MathDeviationAccordion,
  type DeviationRow,
} from "@/components/MathDeviationAccordion";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  Dumbbell,
  Flame,
  Info,
  Printer,
  RefreshCw,
  Scale,
  ShieldCheck,
  ShieldX,
  Utensils,
  ZoomIn,
} from "lucide-react";

export interface SelectedExerciseItem {
  day: string;
  focus: string;
  exercise: WorkoutExercise;
}

interface ResultsDashboardProps {
  profileSignature: string;
  gender: Gender;
  mathPlan: MathPlan;
  filterResult: FilterResult;
  scalingResult: ScalingResult;
  workoutPlan: WorkoutPlan;
  fallbackImageUrl: string;
  fallbackExerciseImageUrl: string;
  planVariant?: number;
  hideLegacyMeals?: boolean;
  unifiedTotals?: { calories: number; protein: number; carbs: number; fat: number; roundingDiffKcal: number };
  onRefreshPlan?: () => void;
  onSelectMeal?: (meal: ScaledMeal) => void;
  onSelectExercise?: (item: SelectedExerciseItem) => void;
}

export function ResultsDashboard({
  profileSignature,
  gender,
  mathPlan,
  filterResult,
  scalingResult,
  workoutPlan,
  fallbackImageUrl,
  fallbackExerciseImageUrl,
  planVariant = 0,
  hideLegacyMeals = false,
  unifiedTotals,
  onRefreshPlan,
  onSelectMeal,
  onSelectExercise,
}: ResultsDashboardProps) {
  const [showExcluded, setShowExcluded] = useState(false);
  const [openMeals, setOpenMeals] = useState<Record<string, boolean>>({});
  const [openExercises, setOpenExercises] = useState<Record<string, boolean>>({});
  const [pausedExercises, setPausedExercises] = useState<Record<string, boolean>>({});

  // Kişi/profil imzası değiştiğinde tüm açık akordeon ve geçici durumları sıfırla
  useEffect(() => {
    setOpenMeals({});
    setOpenExercises({});
    setPausedExercises({});
    setShowExcluded(false);
  }, [profileSignature]);

  const toggleExercisePause = (key: string) => {
    setPausedExercises((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleExercise = (key: string) => {
    setOpenExercises((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allExerciseKeys = workoutPlan.days.flatMap((day) =>
    day.exercises.map((_, idx) => `${day.day}-${idx}`)
  );

  const allExercisesOpen =
    allExerciseKeys.length > 0 &&
    allExerciseKeys.every((key) => Boolean(openExercises[key]));

  const toggleAllExercises = () => {
    if (allExercisesOpen) {
      setOpenExercises({});
    } else {
      const next: Record<string, boolean> = {};
      for (const key of allExerciseKeys) {
        next[key] = true;
      }
      setOpenExercises(next);
    }
  };

  const toggleMeal = (mealType: string) => {
    setOpenMeals((prev) => ({ ...prev, [mealType]: !prev[mealType] }));
  };

  const allMealsOpen =
    scalingResult.meals.length > 0 &&
    scalingResult.meals.every((m) => Boolean(openMeals[m.mealType]));

  const toggleAllMeals = () => {
    if (allMealsOpen) {
      setOpenMeals({});
    } else {
      const next: Record<string, boolean> = {};
      for (const m of scalingResult.meals) {
        next[m.mealType] = true;
      }
      setOpenMeals(next);
    }
  };

  const { deviation } = scalingResult;

  const shortAccuracyLabel = {
    mukemmel: "Mükemmel Uyum",
    iyi: "İyi Uyum",
    kabul: "Kabul Edilebilir",
    dikkat: "Yüksek Sapma",
  }[deviation.accuracyLevel];

  const effectiveTotals = unifiedTotals ?? {
    calories: scalingResult.totals.calories,
    protein: scalingResult.totals.protein,
    carbs: scalingResult.totals.carbs,
    fat: scalingResult.totals.fat,
    roundingDiffKcal: mathPlan.macroRoundingDiffKcal,
  };

  const makeDevRow = (
    name: string,
    unit: string,
    target: number,
    actual: number
  ): DeviationRow => {
    const diff = Number((actual - target).toFixed(1));
    const pct = target > 0 ? Number(((Math.abs(actual - target) / target) * 100).toFixed(1)) : 0;
    return {
      metric: name,
      target: `${target} ${unit}`,
      actual: `${actual} ${unit}`,
      diff: `${diff > 0 ? `+${diff}` : diff} ${unit}`,
      deviationPct: `%${pct}`,
      tone: pct > 5 ? "warn" : "good",
    };
  };

  const deviationRows: DeviationRow[] = [
    makeDevRow("Günlük Kalori", "kcal", mathPlan.targetMacros.calories, effectiveTotals.calories),
    makeDevRow("Protein", "g", mathPlan.targetMacros.protein, effectiveTotals.protein),
    makeDevRow("Karbonhidrat", "g", mathPlan.targetMacros.carbs, effectiveTotals.carbs),
    makeDevRow("Yağ", "g", mathPlan.targetMacros.fat, effectiveTotals.fat),
  ];

  const calPct =
    mathPlan.targetMacros.calories > 0
      ? (Math.abs(effectiveTotals.calories - mathPlan.targetMacros.calories) /
          mathPlan.targetMacros.calories) *
        100
      : 0;
  const proPct =
    mathPlan.targetMacros.protein > 0
      ? (Math.abs(effectiveTotals.protein - mathPlan.targetMacros.protein) /
          mathPlan.targetMacros.protein) *
        100
      : 0;
  const carbPct =
    mathPlan.targetMacros.carbs > 0
      ? (Math.abs(effectiveTotals.carbs - mathPlan.targetMacros.carbs) /
          mathPlan.targetMacros.carbs) *
        100
      : 0;
  const fatPct =
    mathPlan.targetMacros.fat > 0
      ? (Math.abs(effectiveTotals.fat - mathPlan.targetMacros.fat) /
          mathPlan.targetMacros.fat) *
        100
      : 0;
  const unifiedOverallPct = Number(
    (calPct * 0.4 + proPct * 0.2 + carbPct * 0.2 + fatPct * 0.2).toFixed(1)
  );
  const effectiveOverallPct = unifiedTotals ? unifiedOverallPct : deviation.overallPct;
  const effectiveStatusLabel =
    effectiveOverallPct <= 4
      ? "Mükemmel Uyum"
      : effectiveOverallPct <= 8
        ? "İyi Uyum"
        : effectiveOverallPct <= 15
          ? "Kabul Edilebilir"
          : "Yüksek Sapma";

  const formulaSummaryText = [
    `Sapma (%) = (|Gerçek − Hedef| / Hedef) × 100 | Makro Yuvarlama Farkı: ${
      effectiveTotals.roundingDiffKcal > 0 ? "+" : ""
    }${effectiveTotals.roundingDiffKcal} kcal`,
    ...mathPlan.formulaSteps.map(
      (step) => `${step.title}: ${step.formula} = ${step.substitution} → ${step.result}`
    ),
  ].join("  |  ");

  const macroCircumference = 2 * Math.PI * 52;
  const pArc = (mathPlan.macroRatios.proteinPct / 100) * macroCircumference;
  const cArc = (mathPlan.macroRatios.carbsPct / 100) * macroCircumference;
  const fArc = (mathPlan.macroRatios.fatPct / 100) * macroCircumference;
  const bmiMarkerPct = Math.max(
    4,
    Math.min(96, ((mathPlan.bmi - 15) / (36 - 15)) * 100)
  );

  return (
    <div id="ozet" className="scroll-mt-24 space-y-8">
      {/* Üst Başlık & Yazdır */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            Matematiksel Analiz Özeti
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Kişiye Özel Enerji, Makro ve Spor Programınız
          </h2>
          <p className="text-sm text-slate-500">
            Mifflin-St Jeor denklemi, kural tabanlı filtreleme ve mutfak
            ölçekleme algoritmalarıyla üretilmiştir.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center justify-center gap-2 min-h-[42px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition"
        >
          <Printer className="h-4 w-4 text-emerald-600" />
          Yazdır / PDF Kaydet
        </button>
      </div>

      {/* Güvenlik & Hastalık Notları */}
      {(mathPlan.safetyNote || mathPlan.diseaseNotes.length > 0) && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 space-y-1.5 text-sm text-indigo-950 shadow-sm">
          <div className="font-bold flex items-center gap-2">
            <Info className="h-4 w-4 text-indigo-600" />
            Uygulanan Matematiksel ve Sağlık Kısıtlamaları
          </div>
          {mathPlan.safetyNote && <p>• {mathPlan.safetyNote}</p>}
          {mathPlan.diseaseNotes.map((note, idx) => (
            <p key={idx}>• {note}</p>
          ))}
        </div>
      )}

      {/* Temel Metrik Kartları */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-card space-y-2">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Scale className="h-4 w-4 text-emerald-600" />
            BMİ (Vücut Kitle İndeksi)
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold font-mono text-slate-900">
              {mathPlan.bmi}
            </span>
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
              {mathPlan.bmiCategory}
            </span>
          </div>
          {/* Görsel BMİ Spektrum Göstergesi */}
          <div className="pt-1">
            <div className="relative h-2 w-full rounded-full overflow-hidden flex bg-slate-100">
              <div className="h-full bg-sky-400" style={{ width: "17%" }} />
              <div className="h-full bg-emerald-500" style={{ width: "31%" }} />
              <div className="h-full bg-amber-400" style={{ width: "24%" }} />
              <div className="h-full bg-rose-500" style={{ width: "28%" }} />
              <span
                aria-hidden="true"
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-1.5 rounded-full bg-[#0B1324] ring-2 ring-white shadow"
                style={{ left: `${bmiMarkerPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-1">
              <span>18.5</span>
              <span>25</span>
              <span>30+</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-card flex flex-col justify-between">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Activity className="h-4 w-4 text-sky-600" />
            BMH (Bazal Metabolizma)
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            {mathPlan.bmr} <span className="text-xs font-sans font-medium text-slate-500">kcal</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">Dinlenme enerjisi</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-card flex flex-col justify-between">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-orange-500" />
            TDEE (Günlük Harcama)
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            {mathPlan.tdee} <span className="text-xs font-sans font-medium text-slate-500">kcal</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Çarpan: <span className="font-mono font-semibold text-slate-700">×{mathPlan.activityMultiplier}</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#0B1324] via-[#10253A] to-[#065F46] text-white rounded-2xl p-4 shadow-card flex flex-col justify-between border border-emerald-500/30">
          <div className="text-xs font-semibold text-emerald-200 flex items-center gap-1.5">
            <Utensils className="h-4 w-4 text-emerald-400" />
            Hedef Günlük Kalori
          </div>
          <div className="text-2xl font-extrabold font-mono mt-1">
            {mathPlan.targetCalories}{" "}
            <span className="text-xs font-sans font-normal text-emerald-200">kcal</span>
          </div>
          <div className="text-xs text-emerald-200/90 mt-1">
            Sodyum sınırı: &lt;{mathPlan.sodiumLimitMg} mg
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-card col-span-2 lg:col-span-1 flex flex-col justify-between">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Droplets className="h-4 w-4 text-cyan-600" />
            Günlük Su Hedefi
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
            {mathPlan.waterLiters}{" "}
            <span className="text-xs font-sans font-medium text-slate-500">litre</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            33 mL × kilo formülü
          </div>
        </div>
      </div>

      {/* Makro Hedef Barları + Görsel Donut Grafiği */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Atwater 4 / 4 / 9 Dağılımı
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              Günlük Makro Besin Hedefleri
            </h3>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-700">
            Toplam: {mathPlan.targetCalories} kcal
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Sol: SVG Donut Grafik */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center">
            <div className="relative h-40 w-40 flex items-center justify-center">
              <svg
                viewBox="0 0 140 140"
                className="h-40 w-40 -rotate-90"
                role="img"
                aria-label="Günlük makro besin dağılım grafiği"
              >
                <circle
                  cx="70"
                  cy="70"
                  r="52"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="16"
                />
                <circle
                  cx="70"
                  cy="70"
                  r="52"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="16"
                  strokeDasharray={`${pArc} ${macroCircumference}`}
                  strokeDashoffset={0}
                />
                <circle
                  cx="70"
                  cy="70"
                  r="52"
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="16"
                  strokeDasharray={`${cArc} ${macroCircumference}`}
                  strokeDashoffset={-pArc}
                />
                <circle
                  cx="70"
                  cy="70"
                  r="52"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="16"
                  strokeDasharray={`${fArc} ${macroCircumference}`}
                  strokeDashoffset={-(pArc + cArc)}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-xl font-extrabold text-slate-900">
                  {mathPlan.targetCalories}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  kcal / gün
                </span>
              </div>
            </div>
          </div>

          {/* Sağ: 3 Detaylı Makro Barı */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                label: "Protein",
                pct: mathPlan.macroRatios.proteinPct,
                grams: mathPlan.targetMacros.protein,
                kcal: mathPlan.targetMacros.protein * 4,
                bar: "bg-emerald-500",
                dot: "bg-emerald-500",
                card: "border-emerald-200/80 bg-emerald-50/40",
                text: "text-emerald-800",
              },
              {
                label: "Karbonhidrat",
                pct: mathPlan.macroRatios.carbsPct,
                grams: mathPlan.targetMacros.carbs,
                kcal: mathPlan.targetMacros.carbs * 4,
                bar: "bg-sky-500",
                dot: "bg-sky-500",
                card: "border-sky-200/80 bg-sky-50/40",
                text: "text-sky-800",
              },
              {
                label: "Yağ",
                pct: mathPlan.macroRatios.fatPct,
                grams: mathPlan.targetMacros.fat,
                kcal: mathPlan.targetMacros.fat * 9,
                bar: "bg-amber-500",
                dot: "bg-amber-500",
                card: "border-amber-200/80 bg-amber-50/40",
                text: "text-amber-800",
              },
            ].map((m) => (
              <div
                key={m.label}
                className={`rounded-2xl border p-4 space-y-2.5 ${m.card}`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                    <span className={`h-2.5 w-2.5 rounded-full ${m.dot}`} />
                    {m.label}
                  </span>
                  <span className={`font-mono font-bold ${m.text}`}>
                    %{m.pct}
                  </span>
                </div>
                <div className="font-mono text-2xl font-extrabold text-slate-900">
                  {m.grams} <span className="text-xs font-sans font-medium text-slate-500">g</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white overflow-hidden border border-slate-200/60">
                  <div
                    className={`h-full rounded-full ${m.bar}`}
                    style={{ width: `${m.pct}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  ~{m.kcal} kcal enerji
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ÖZEL KUTU: MATEMATİK SAPMA % (Varsayılan Kapalı Akordeon) */}
      <MathDeviationAccordion
        key={profileSignature}
        overallPct={effectiveOverallPct}
        statusLabel={effectiveStatusLabel}
        rows={deviationRows}
        formulaText={formulaSummaryText}
        defaultOpen={false}
      />

      {/* Günlük Diyet Programı & Ölçeklenmiş Tarifler (Tek kaynak aktifken çiftleşmeyi önle) */}
      {!hideLegacyMeals && (
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Utensils className="h-5 w-5 text-emerald-600" />
              Günlük Diyet Programı ve Ölçeklenmiş Tarifler
            </h3>
            <p className="text-sm text-slate-500">
              Öğün başlıklarına tıklayarak malzeme gramajlarını, görselleri ve
              hazırlanış adımlarını açıp kapatabilirsiniz.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="text-sm text-slate-600 font-medium">
              Toplam: <strong>{scalingResult.totals.calories} kcal</strong> ·{" "}
              {scalingResult.totals.protein}g P · {scalingResult.totals.carbs}g
              K · {scalingResult.totals.fat}g Y
            </div>
            {onRefreshPlan && (
              <button
                type="button"
                onClick={onRefreshPlan}
                className="no-print inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Planı Yenile / Alternatif Getir
                {planVariant > 0 && (
                  <span className="ml-0.5 rounded-full bg-white/20 px-1.5 py-0.5 text-[10px]">
                    #{planVariant + 1}
                  </span>
                )}
              </button>
            )}
            {scalingResult.meals.length > 0 && (
              <button
                type="button"
                onClick={toggleAllMeals}
                className="no-print inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition"
              >
                {allMealsOpen ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    Tümünü Kapat
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    Tümünü Aç
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {filterResult.missingMealTypes.length > 0 && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900">
            <strong>Bilgi:</strong> Seçtiğiniz kısıtlamalara uygun tarif
            bulunamayan öğün(ler):{" "}
            {filterResult.missingMealTypes
              .map((m) => MEAL_LABELS[m])
              .join(", ")}
            . Daha fazla alternatif için tarif havuzu genişletilebilir.
          </div>
        )}

        <div className="space-y-4">
          {scalingResult.meals.map((meal) => {
            const isOpen = Boolean(openMeals[meal.mealType]);
            return (
              <article
                key={`${meal.mealType}-${meal.recipe.id}`}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col print-break-inside-avoid transition"
              >
                {/* Accordion Başlık Satırı */}
                <button
                  type="button"
                  onClick={() => toggleMeal(meal.mealType)}
                  aria-expanded={isOpen}
                  aria-controls={`meal-panel-${meal.mealType}`}
                  className="w-full p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left bg-white hover:bg-slate-50 transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-inset"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={meal.recipe.imageUrl || fallbackImageUrl}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (!img.dataset.fallbackApplied) {
                          img.dataset.fallbackApplied = "true";
                          img.src = fallbackImageUrl;
                        }
                      }}
                      className="h-12 w-16 rounded-xl object-cover shrink-0 border border-slate-200 bg-slate-100"
                    />
                    <div className="min-w-0">
                      <h4 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                        {meal.recipe.name}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-500 truncate">
                        {meal.recipe.prepTimeMinutes} dk ·{" "}
                        {meal.recipe.description}
                      </p>
                    </div>
                  </div>

                  {/* Sağ Taraf: Öğün Adı, Kalori, Ölçek Çarpanı ve Ok */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 shrink-0 sm:ml-4">
                    <span className="inline-flex items-center rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 text-xs font-semibold">
                      {meal.label}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-orange-50 border border-orange-200 text-orange-800 px-2.5 py-1 text-xs font-semibold">
                      {meal.actualMacros.calories} kcal
                    </span>
                    <span className="inline-flex items-center rounded-full bg-sky-50 border border-sky-200 text-sky-800 px-2.5 py-1 text-xs font-bold">
                      ×{meal.appliedScaleFactor}
                    </span>
                    <span
                      className={`inline-flex items-center justify-center h-8 w-8 rounded-full border transition-transform duration-200 ${
                        isOpen
                          ? "bg-emerald-600 border-emerald-600 text-white rotate-180"
                          : "bg-slate-50 border-slate-200 text-slate-600"
                      }`}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </div>
                </button>

                {/* Açılır / Kapanır Kart İçeriği */}
                <div
                  id={`meal-panel-${meal.mealType}`}
                  className={
                    isOpen
                      ? "block border-t border-slate-200"
                      : "hidden print:block border-t border-slate-200"
                  }
                >
                  {/* Gerçekçi Yemek Görseli (tıklanınca lightbox açılır) */}
                  <button
                    type="button"
                    onClick={() => onSelectMeal?.(meal)}
                    aria-label={`${meal.recipe.name} görselini ve tarif detaylarını büyüt`}
                    className="group relative h-60 w-full bg-slate-100 overflow-hidden text-left cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-inset"
                  >
                    <img
                      src={meal.recipe.imageUrl || fallbackImageUrl}
                      alt={meal.recipe.name}
                      loading="lazy"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (!img.dataset.fallbackApplied) {
                          img.dataset.fallbackApplied = "true";
                          img.src = fallbackImageUrl;
                        }
                      }}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center rounded-full bg-white/95 backdrop-blur-sm text-emerald-800 px-3 py-1 text-xs font-semibold shadow-sm border border-emerald-200">
                      {meal.label} · %{meal.target.sharePercent}
                    </span>
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-slate-900/75 backdrop-blur-sm text-white px-2.5 py-1 text-xs font-medium">
                      <Clock className="h-3.5 w-3.5" />
                      {meal.recipe.prepTimeMinutes} dk
                    </span>
                    <span className="no-print absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 backdrop-blur-sm text-white px-3 py-1 text-xs font-medium opacity-90 group-hover:opacity-100 transition">
                      <ZoomIn className="h-3.5 w-3.5" />
                      Büyüt
                    </span>
                  </button>

                  {/* Öğün Makro Özeti */}
                  <div className="p-5 bg-slate-50 border-b border-slate-200">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-lg font-bold text-slate-900">
                          {meal.recipe.name}
                        </h4>
                        <p className="text-sm text-slate-600 mt-0.5">
                          {meal.recipe.description}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs text-slate-500">
                          Ölçek Çarpanı
                        </div>
                        <div className="text-lg font-extrabold text-emerald-700">
                          ×{meal.appliedScaleFactor}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2 mt-4 text-center">
                      <div className="rounded-xl bg-white border border-slate-200 py-2">
                        <div className="text-xs text-slate-500">Kalori</div>
                        <div className="text-sm font-bold text-slate-900">
                          {meal.actualMacros.calories}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Hedef: {meal.target.calories}
                        </div>
                      </div>
                      <div className="rounded-xl bg-white border border-slate-200 py-2">
                        <div className="text-xs text-slate-500">Protein</div>
                        <div className="text-sm font-bold text-emerald-700">
                          {meal.actualMacros.protein} g
                        </div>
                      </div>
                      <div className="rounded-xl bg-white border border-slate-200 py-2">
                        <div className="text-xs text-slate-500">Karb</div>
                        <div className="text-sm font-bold text-sky-700">
                          {meal.actualMacros.carbs} g
                        </div>
                      </div>
                      <div className="rounded-xl bg-white border border-slate-200 py-2">
                        <div className="text-xs text-slate-500">Yağ</div>
                        <div className="text-sm font-bold text-amber-700">
                          {meal.actualMacros.fat} g
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Malzemeler ve Hazırlanış Adımları */}
                  <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <h5 className="text-sm font-bold text-slate-900 mb-2">
                        Malzeme Gramajları (Ölçeklenmiş)
                      </h5>
                      <ul className="divide-y divide-slate-100 text-sm">
                        {meal.scaledIngredients.map((ing) => (
                          <li
                            key={ing.name}
                            className="py-1.5 flex items-center justify-between gap-2"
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
                      {meal.scaleClamped && (
                        <p className="text-xs text-amber-700 mt-2">
                          * Gerçekçi porsiyon boyutları için ölçek çarpanı
                          güvenli aralıkta (×0.4 – ×3.0) sınırlandı.
                        </p>
                      )}
                    </div>

                    <div>
                      <h5 className="text-sm font-bold text-slate-900 mb-2">
                        Hazırlanış Adımları
                      </h5>
                      <ol className="space-y-1.5 text-sm text-slate-700 list-decimal list-inside">
                        {meal.recipe.steps.map((step, i) => (
                          <li key={i} className="leading-relaxed">
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  {/* Alt Etiketler */}
                  <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      Öğün kalori sapması:{" "}
                      <strong className="text-slate-800">
                        %{meal.calorieDeviationPct}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Seçili Filtreye Uygun (Eğitsel)
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      )}

      {/* Alerji / Hastalık Filtre Raporu (Tek kaynak aktifken IntegratedDailyProgramSection içinde gösterilir) */}
      {!hideLegacyMeals && (
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm print-break-inside-avoid">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ShieldX className="h-5 w-5 text-rose-500" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Alerji ve Hastalık Filtreleme Raporu
              </h3>
              <p className="text-xs text-slate-500">
                Toplam{" "}
                {filterResult.safeRecipes.length +
                  filterResult.excludedRecipes.length}{" "}
                tariften <strong>{filterResult.safeRecipes.length}</strong>{" "}
                tanesi uygun bulundu,{" "}
                <strong>{filterResult.excludedRecipes.length}</strong> tanesi
                elendi.
              </p>
            </div>
          </div>

          {filterResult.excludedRecipes.length > 0 && (
            <button
              type="button"
              onClick={() => setShowExcluded((v) => !v)}
              className="no-print text-sm font-medium text-indigo-700 hover:text-indigo-900 flex items-center gap-1"
            >
              {showExcluded ? "Elenenleri Gizle" : "Elenen Tarifleri Göster"}
              {showExcluded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {showExcluded && filterResult.excludedRecipes.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100">
            {filterResult.excludedRecipes.map(({ recipe, reasons }) => (
              <div
                key={recipe.id}
                className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm"
              >
                <div className="font-semibold text-rose-950">
                  {recipe.name}{" "}
                  <span className="text-xs font-normal text-rose-700">
                    ({MEAL_LABELS[recipe.mealType]})
                  </span>
                </div>
                <ul className="text-xs text-rose-800 mt-1 space-y-0.5">
                  {reasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      {/* Kişiye Özel Haftalık Spor Programı */}
      <section
        id="spor"
        className="scroll-mt-24 rounded-3xl border border-slate-200/90 bg-white shadow-card overflow-hidden"
      >
        <div className="bg-gradient-to-r from-[#0B1324] via-[#132238] to-[#0E3138] px-5 sm:px-6 py-5 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              7 Günlük Egzersiz Planı · MET Enerji Modeli
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
              <Dumbbell className="h-5 w-5 text-emerald-400 shrink-0" />
              {workoutPlan.title}
            </h3>
            <p className="text-xs text-slate-300">
              Hareket satırlarına tıklayarak görsel ve doğru form rehberini
              açabilirsiniz. Enerji hesabı (tahmini / yaklaşık):{" "}
              <code className="text-[11px] bg-white/10 border border-white/15 px-1.5 py-0.5 rounded font-mono text-emerald-200">
                kcal ≈ MET × kilo (kg) × süre (saat)
              </code>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-medium text-slate-100">
              Aktif: <strong className="text-emerald-300">{workoutPlan.weeklyFrequency} gün</strong>
              {workoutPlan.weeklyActiveMinutes
                ? ` · ${workoutPlan.weeklyActiveMinutes} dk`
                : ""}
              {" · "}tahmini ~<strong className="text-white font-mono">{workoutPlan.weeklyCalories} kcal</strong>/hafta
              {typeof workoutPlan.restDaysCount === "number" &&
                workoutPlan.restDaysCount > 0 && (
                  <span className="ml-1.5 text-[11px] text-slate-300">
                    ({workoutPlan.restDaysCount} dinlenme günü ayrı)
                  </span>
                )}
            </div>
            {allExerciseKeys.length > 0 && (
              <button
                type="button"
                onClick={toggleAllExercises}
                className="no-print inline-flex items-center gap-1.5 min-h-[40px] rounded-xl border border-emerald-400/40 bg-emerald-500/20 hover:bg-emerald-500/30 px-3.5 py-2 text-xs font-bold text-emerald-100 transition"
              >
                {allExercisesOpen ? (
                  <>
                    <ChevronUp className="h-4 w-4" />
                    Tümünü Kapat
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4" />
                    Tümünü Aç
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4">

        {workoutPlan.safetyAdaptations.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950 space-y-1">
            {workoutPlan.safetyAdaptations.map((msg, idx) => (
              <p key={idx}>• {msg}</p>
            ))}
          </div>
        )}

        <div className="space-y-4">
          {workoutPlan.days.map((day) => (
            <div
              key={day.day}
              className={`rounded-2xl border p-4 sm:p-5 print-break-inside-avoid ${
                day.isRest
                  ? "bg-slate-50 border-slate-200"
                  : "bg-white border-slate-200 shadow-sm"
              }`}
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-base font-bold text-slate-900">
                    {day.day}
                  </div>
                  <div className="text-xs font-medium text-emerald-700">
                    {day.focus}
                  </div>
                </div>
                {!day.isRest && (
                  <div className="text-right text-xs text-slate-500 shrink-0">
                    <div className="font-bold text-slate-800">
                      ~{day.totalCalories} kcal
                    </div>
                    <div>{day.totalMinutes} dk toplam</div>
                  </div>
                )}
              </div>

              {day.exercises.length === 0 ? (
                <p className="text-sm text-slate-500 mt-3 italic">
                  Tam dinlenme ve uyku önceliği.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {day.exercises.map((ex, idx) => {
                    const exKey = `${day.day}-${idx}`;
                    const isOpen = Boolean(openExercises[exKey]);
                    return (
                      <div
                        key={exKey}
                        className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                      >
                        {/* Hareket Accordion Başlık Satırı */}
                        <button
                          type="button"
                          onClick={() => toggleExercise(exKey)}
                          aria-expanded={isOpen}
                          aria-controls={`exercise-panel-${exKey}`}
                          className="w-full p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-left hover:bg-slate-50 transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-inset"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={ex.imageUrl || fallbackExerciseImageUrl}
                              alt=""
                              aria-hidden="true"
                              onError={(e) => {
                                const img = e.currentTarget;
                                if (!img.dataset.fallbackApplied) {
                                  img.dataset.fallbackApplied = "true";
                                  img.src = fallbackExerciseImageUrl;
                                }
                              }}
                              className="h-11 w-16 rounded-lg object-contain shrink-0 border border-slate-200 bg-slate-50 p-0.5"
                            />
                            <div className="min-w-0">
                              <div className="text-sm sm:text-base font-bold text-slate-900 truncate">
                                {ex.name}
                              </div>
                              <div className="text-xs text-slate-500 truncate">
                                {ex.durationMinutes} dk · {ex.setsReps}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 sm:ml-4">
                            <span className="inline-flex items-center rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 px-2.5 py-0.5 text-xs font-semibold">
                              MET {ex.met}
                            </span>
                            <span className="inline-flex items-center rounded-full bg-orange-50 border border-orange-200 text-orange-800 px-2.5 py-0.5 text-xs font-bold">
                              ~{ex.estimatedCalories} kcal
                            </span>
                            <span
                              className={`inline-flex items-center justify-center h-7 w-7 rounded-full border transition-transform duration-200 ${
                                isOpen
                                  ? "bg-emerald-600 border-emerald-600 text-white rotate-180"
                                  : "bg-slate-50 border-slate-200 text-slate-600"
                              }`}
                            >
                              <ChevronDown className="h-4 w-4" />
                            </span>
                          </div>
                        </button>

                        {/* Açılır / Kapanır Hareket Detayı — IT-Dimension Stüdyo Kartı (#191A22) */}
                        <div
                          id={`exercise-panel-${exKey}`}
                          className={
                            isOpen
                              ? "block border-t border-white/10 bg-[#191A22] p-4 sm:p-5 text-slate-100 shadow-[inset_0_2px_28px_rgba(0,0,0,0.55)]"
                              : "hidden print:block border-t border-white/10 bg-[#191A22] p-4 sm:p-5 text-slate-100 shadow-[inset_0_2px_28px_rgba(0,0,0,0.55)]"
                          }
                        >
                          <div className="space-y-4">
                            {/* Üst Stüdyo Sahnesi: hareket/MET/kalori pill rozetleri + ortada avatar */}
                            <ExerciseMotionLab
                              gender={gender === "kadin" ? "female" : "male"}
                              motionType={ex.motionType}
                              paused={Boolean(pausedExercises[exKey])}
                              compact
                              onExpand={() =>
                                onSelectExercise?.({
                                  day: day.day,
                                  focus: day.focus,
                                  exercise: ex,
                                })
                              }
                            />

                            {/* Alt: Numaralı Yapılış Adımları */}
                            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 shadow-[inset_0_1px_16px_rgba(0,0,0,0.35)]">
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
                                Yapılış Adımları
                              </div>
                              <ol className="space-y-2.5 text-sm text-slate-200 leading-relaxed">
                                <li className="flex gap-3">
                                  <span className="shrink-0 h-5 w-5 rounded-full bg-teal-500/20 border border-teal-400/40 text-teal-200 text-xs font-bold flex items-center justify-center mt-0.5">
                                    1
                                  </span>
                                  <span>
                                    <strong className="text-white">
                                      Başlangıç:
                                    </strong>{" "}
                                    {ex.steps.start}
                                  </span>
                                </li>
                                <li className="flex gap-3">
                                  <span className="shrink-0 h-5 w-5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-200 text-xs font-bold flex items-center justify-center mt-0.5">
                                    2
                                  </span>
                                  <span>
                                    <strong className="text-white">
                                      Uygulama:
                                    </strong>{" "}
                                    {ex.steps.execution}
                                  </span>
                                </li>
                                <li className="flex gap-3">
                                  <span className="shrink-0 h-5 w-5 rounded-full bg-violet-500/20 border border-violet-400/40 text-violet-200 text-xs font-bold flex items-center justify-center mt-0.5">
                                    3
                                  </span>
                                  <span>
                                    <strong className="text-white">
                                      Bitiş / Nefes:
                                    </strong>{" "}
                                    {ex.steps.finish}
                                  </span>
                                </li>
                              </ol>
                            </div>

                            {/* Form İpucu + Alt Kontrol Çubuğu */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                              <p className="text-xs text-slate-400 leading-relaxed">
                                <strong className="text-slate-200">
                                  Form İpucu:
                                </strong>{" "}
                                {ex.note} {ex.formTip}
                              </p>
                              <div className="no-print flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => toggleExercisePause(exKey)}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 px-3 py-1.5 text-xs font-medium transition"
                                >
                                  {pausedExercises[exKey] ? "Oynat" : "Duraklat"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSelectExercise?.({
                                      day: day.day,
                                      focus: day.focus,
                                      exercise: ex,
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 px-3.5 py-1.5 text-xs font-bold transition"
                                >
                                  <ZoomIn className="h-3.5 w-3.5" />
                                  Büyüt
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
        </div>
      </section>
    </div>
  );
}
