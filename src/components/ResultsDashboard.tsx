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
  Sigma,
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
  onRefreshPlan,
  onSelectMeal,
  onSelectExercise,
}: ResultsDashboardProps) {
  const [showDeviationDetails, setShowDeviationDetails] = useState(false);
  const [showFormulas, setShowFormulas] = useState(false);
  const [showExcluded, setShowExcluded] = useState(false);
  const [openMeals, setOpenMeals] = useState<Record<string, boolean>>({});
  const [openExercises, setOpenExercises] = useState<Record<string, boolean>>({});
  const [pausedExercises, setPausedExercises] = useState<Record<string, boolean>>({});

  // Kişi/profil imzası değiştiğinde tüm açık akordeon ve geçici durumları sıfırla
  useEffect(() => {
    setShowDeviationDetails(false);
    setShowFormulas(false);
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

  const accuracyBadgeStyle = {
    mukemmel: "bg-emerald-100 text-emerald-800 border-emerald-300",
    iyi: "bg-sky-100 text-sky-800 border-sky-300",
    kabul: "bg-amber-100 text-amber-800 border-amber-300",
    dikkat: "bg-rose-100 text-rose-800 border-rose-300",
  }[deviation.accuracyLevel];

  const shortAccuracyLabel = {
    mukemmel: "Mükemmel Uyum",
    iyi: "İyi Uyum",
    kabul: "Kabul Edilebilir",
    dikkat: "Yüksek Sapma",
  }[deviation.accuracyLevel];

  return (
    <div className="space-y-8">
      {/* Üst Başlık & Yazdır */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Kişiye Özel Diyet, Tarif ve Spor Programınız
          </h2>
          <p className="text-sm text-slate-500">
            Mifflin-St Jeor denklemi, kural tabanlı filtreleme ve mutfak
            ölçekleme algoritmalarıyla üretilmiştir.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition"
        >
          <Printer className="h-4 w-4" />
          Yazdır / PDF Kaydet
        </button>
      </div>

      {/* Güvenlik & Hastalık Notları */}
      {(mathPlan.safetyNote || mathPlan.diseaseNotes.length > 0) && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 space-y-1.5 text-sm text-indigo-950">
          <div className="font-semibold flex items-center gap-2">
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
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Scale className="h-4 w-4 text-emerald-600" />
            BMİ (Vücut Kitle İndeksi)
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {mathPlan.bmi}
          </div>
          <div className="text-xs font-medium text-emerald-700 mt-0.5">
            {mathPlan.bmiCategory}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Activity className="h-4 w-4 text-sky-600" />
            BMH (Bazal Metabolizma)
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {mathPlan.bmr} <span className="text-sm font-normal">kcal</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Dinlenme enerjisi</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-orange-500" />
            TDEE (Günlük Harcama)
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {mathPlan.tdee} <span className="text-sm font-normal">kcal</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Çarpan: ×{mathPlan.activityMultiplier}
          </div>
        </div>

        <div className="bg-emerald-600 text-white rounded-2xl p-4 shadow-sm">
          <div className="text-xs font-medium text-emerald-100 flex items-center gap-1.5">
            <Utensils className="h-4 w-4" />
            Hedef Günlük Kalori
          </div>
          <div className="text-2xl font-bold mt-1">
            {mathPlan.targetCalories}{" "}
            <span className="text-sm font-normal">kcal</span>
          </div>
          <div className="text-xs text-emerald-100 mt-0.5">
            Sodyum sınırı: &lt;{mathPlan.sodiumLimitMg} mg
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm col-span-2 lg:col-span-1">
          <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Droplets className="h-4 w-4 text-cyan-600" />
            Günlük Su Hedefi
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {mathPlan.waterLiters}{" "}
            <span className="text-sm font-normal">litre</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            33 mL × kilo formülü
          </div>
        </div>
      </div>

      {/* Makro Hedef Barları */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-4">
          Günlük Makro Besin Hedefleri
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              label: "Protein",
              pct: mathPlan.macroRatios.proteinPct,
              grams: mathPlan.targetMacros.protein,
              kcal: mathPlan.targetMacros.protein * 4,
              bar: "bg-emerald-500",
              text: "text-emerald-700",
            },
            {
              label: "Karbonhidrat",
              pct: mathPlan.macroRatios.carbsPct,
              grams: mathPlan.targetMacros.carbs,
              kcal: mathPlan.targetMacros.carbs * 4,
              bar: "bg-sky-500",
              text: "text-sky-700",
            },
            {
              label: "Yağ",
              pct: mathPlan.macroRatios.fatPct,
              grams: mathPlan.targetMacros.fat,
              kcal: mathPlan.targetMacros.fat * 9,
              bar: "bg-amber-500",
              text: "text-amber-700",
            },
          ].map((m) => (
            <div key={m.label} className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-semibold text-slate-800">{m.label}</span>
                <span className={`font-bold ${m.text}`}>
                  {m.grams} g (%{m.pct})
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full ${m.bar}`}
                  style={{ width: `${m.pct}%` }}
                />
              </div>
              <div className="text-xs text-slate-500">
                Enerji karşılığı: ~{m.kcal} kcal
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ÖZEL KUTU: MATEMATİK SAPMA % (Varsayılan Kapalı Akordeon) */}
      <section className="rounded-2xl border-2 border-emerald-500 bg-gradient-to-br from-emerald-50 via-white to-sky-50 shadow-sm overflow-hidden print-break-inside-avoid">
        <button
          type="button"
          onClick={() => setShowDeviationDetails((v) => !v)}
          aria-expanded={showDeviationDetails}
          aria-controls="deviation-details-panel"
          className="w-full px-3 py-2.5 sm:px-5 sm:py-3.5 flex items-center justify-between gap-1.5 sm:gap-2 text-left hover:bg-emerald-50/60 transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-inset"
        >
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <div className="hidden sm:flex p-1.5 rounded-lg bg-emerald-600 text-white shrink-0">
              <Sigma className="h-4 w-4" />
            </div>
            <h3 className="text-[12px] sm:text-base font-bold text-slate-900 whitespace-nowrap shrink-0">
              Matematik Sapma %
            </h3>
            <span
              className={`inline-flex items-center rounded-full border px-1.5 sm:px-2.5 py-0.5 text-[10px] sm:text-xs font-semibold whitespace-nowrap truncate min-w-0 ${accuracyBadgeStyle}`}
              title={`%${deviation.overallPct} · ${deviation.accuracyLabel}`}
            >
              %{deviation.overallPct} · {shortAccuracyLabel}
            </span>
          </div>

          <span className="no-print inline-flex items-center gap-0.5 sm:gap-1 rounded-lg border border-emerald-300 bg-white/90 px-1.5 py-1 sm:px-2.5 text-[10px] sm:text-xs font-semibold text-emerald-800 whitespace-nowrap shrink-0">
            <span>{showDeviationDetails ? "Detayı Kapat" : "Detayı Aç"}</span>
            {showDeviationDetails ? (
              <ChevronUp className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
            ) : (
              <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
            )}
          </span>
        </button>

        <div
          id="deviation-details-panel"
          className={
            showDeviationDetails
              ? "block border-t border-emerald-200/70 px-4 pb-5 pt-4 sm:px-6"
              : "hidden print:block border-t border-emerald-200/70 px-4 pb-5 pt-4 sm:px-6"
          }
        >
          <p className="text-xs sm:text-sm text-slate-600 mb-4 leading-relaxed">
            Hedeflenen besin değerleri ile mutfak hassasiyetine (1g/5g)
            yuvarlanmış gerçek tarif toplamları arasındaki bağıl hata oranı:
            <code className="ml-1.5 inline-block text-[11px] sm:text-xs bg-white px-2 py-0.5 rounded border border-emerald-200 font-mono">
              |Gerçek - Hedef| ÷ Hedef × 100
            </code>
          </p>

          {/* Sapma Karşılaştırma Tablosu */}
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[440px] text-xs sm:text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600">
                  <th className="py-2 pr-3 font-semibold">Metrik</th>
                  <th className="py-2 px-2.5 font-semibold">Hedef</th>
                  <th className="py-2 px-2.5 font-semibold">
                    Gerçek (Yuvarlanmış)
                  </th>
                  <th className="py-2 px-2.5 font-semibold">Fark</th>
                  <th className="py-2 pl-2.5 font-semibold text-right">
                    Sapma %
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { name: "Günlük Kalori", unit: "kcal", row: deviation.calories },
                  { name: "Protein", unit: "g", row: deviation.protein },
                  { name: "Karbonhidrat", unit: "g", row: deviation.carbs },
                  { name: "Yağ", unit: "g", row: deviation.fat },
                ].map(({ name, unit, row }) => (
                  <tr key={name}>
                    <td className="py-2 pr-3 font-medium text-slate-900 whitespace-nowrap">
                      {name}
                    </td>
                    <td className="py-2 px-2.5 text-slate-700 whitespace-nowrap">
                      {row.target} {unit}
                    </td>
                    <td className="py-2 px-2.5 font-semibold text-slate-900 whitespace-nowrap">
                      {row.actual} {unit}
                    </td>
                    <td
                      className={`py-2 px-2.5 font-medium whitespace-nowrap ${
                        row.diff > 0
                          ? "text-amber-700"
                          : row.diff < 0
                          ? "text-sky-700"
                          : "text-emerald-700"
                      }`}
                    >
                      {row.diff > 0 ? `+${row.diff}` : row.diff} {unit}
                    </td>
                    <td className="py-2 pl-2.5 text-right whitespace-nowrap">
                      <span
                        className={`inline-block rounded-lg px-2 py-0.5 font-bold ${
                          row.pct <= 5
                            ? "bg-emerald-100 text-emerald-800"
                            : row.pct <= 12
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        %{row.pct}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Adım Adım Matematik Formülleri */}
          <div className="mt-4 pt-3 border-t border-emerald-200/70">
            <button
              type="button"
              onClick={() => setShowFormulas((v) => !v)}
              className="no-print flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-800 hover:text-emerald-900"
            >
              {showFormulas ? (
                <ChevronUp className="h-4 w-4 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" />
              )}
              Kullanılan Matematiksel Formülleri {showFormulas ? "Gizle" : "Göster"}
            </button>

            {showFormulas && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                {mathPlan.formulaSteps.map((step) => (
                  <div
                    key={step.title}
                    className="bg-white rounded-xl border border-slate-200 p-3.5 text-xs space-y-1 min-w-0 break-words"
                  >
                    <div className="font-bold text-slate-800">{step.title}</div>
                    <div className="font-mono text-slate-600">{step.formula}</div>
                    <div className="font-mono text-emerald-700">
                      = {step.substitution}
                    </div>
                    <div className="font-bold text-slate-900 pt-1">
                      Sonuç: {step.result}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Günlük Diyet Programı & Ölçeklenmiş Tarifler */}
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
                      Kısıtlarınıza Uygun
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Alerji / Hastalık Filtre Raporu */}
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

      {/* Kişiye Özel Haftalık Spor Programı */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Dumbbell className="h-5 w-5 text-emerald-600" />
              {workoutPlan.title}
            </h3>
            <p className="text-sm text-slate-500">
              Hareket satırlarına tıklayarak görsel ve doğru form rehberini
              açabilirsiniz. Enerji hesabı:{" "}
              <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded font-mono">
                kcal = MET × kilo (kg) × süre (saat)
              </code>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-sm font-medium text-slate-700">
              Haftada <strong>{workoutPlan.weeklyFrequency} gün</strong> · ~
              <strong>{workoutPlan.weeklyCalories} kcal</strong>/hafta
            </div>
            {allExerciseKeys.length > 0 && (
              <button
                type="button"
                onClick={toggleAllExercises}
                className="no-print inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition"
              >
                {allExercisesOpen ? (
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
      </section>
    </div>
  );
}
