"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Utensils,
} from "lucide-react";
import {
  MAX_REALISTIC_SCALE,
  MIN_REALISTIC_SCALE,
  type IntegratedDailyTotals,
  type IntegratedFilterAudit,
  type IntegratedMealSlotEntry,
  type MacroOptimizationReport,
} from "@/lib/recipeScaler";
import { validateNutrition, type MacroTargets } from "@/engine/nutritionEngine";
import { RecipeCard } from "@/components/RecipeCard";
import type { RecipeItem } from "@/data/recipes";

export interface IntegratedDailyProgramProps {
  activeDayIndex: number;
  dailyTargetKcal: number;
  targetMacros?: MacroTargets;
  entries: IntegratedMealSlotEntry[];
  totals: IntegratedDailyTotals;
  filterAudit: IntegratedFilterAudit;
  programBlocked?: boolean;
  blockReason?: string | null;
  clampedSlotCount?: number;
  optimizationReport?: MacroOptimizationReport;
  swapFocus?: "high_satiety_low_gi" | "balanced_protein" | "standard";
  onSwapSlot: (slotKey: IntegratedMealSlotEntry["slotKey"]) => void;
  onApplyRecommendedSwap?: (
    slotKey: IntegratedMealSlotEntry["slotKey"],
    recipeId: string
  ) => void;
  onSelectDay?: (dayIndex: number) => void;
}

const WEEK_DAYS = [
  { dayIndex: 1, short: "Pzt", full: "Pazartesi" },
  { dayIndex: 2, short: "Sal", full: "Salı" },
  { dayIndex: 3, short: "Çar", full: "Çarşamba" },
  { dayIndex: 4, short: "Per", full: "Perşembe" },
  { dayIndex: 5, short: "Cum", full: "Cuma" },
  { dayIndex: 6, short: "Cmt", full: "Cumartesi" },
  { dayIndex: 7, short: "Paz", full: "Pazar" },
];

const SWAP_FOCUS_BADGE: Record<
  "high_satiety_low_gi" | "balanced_protein" | "standard",
  string
> = {
  standard: "Dengeli Seçim",
  high_satiety_low_gi: "Yüksek Tokluk / Düşük GI",
  balanced_protein: "Dengeli Protein",
};

export function IntegratedDailyProgramSection({
  activeDayIndex,
  dailyTargetKcal,
  targetMacros,
  entries,
  totals,
  filterAudit,
  programBlocked = false,
  blockReason = null,
  clampedSlotCount = 0,
  optimizationReport,
  swapFocus = "standard",
  onSwapSlot,
  onApplyRecommendedSwap,
  onSelectDay,
}: IntegratedDailyProgramProps) {
  const [openInstructions, setOpenInstructions] = useState<Record<string, boolean>>({});
  const [showExcluded, setShowExcluded] = useState(false);
  const [showOptimizationDetails, setShowOptimizationDetails] = useState(false);

  const validMealsOnly = entries
    .map((e) => e.item)
    .filter((m): m is NonNullable<typeof m> => m !== null);

  const validation = validateNutrition(
    validMealsOnly.map((item) => ({
      calories: item.scaledCaloriesKcal,
      protein: item.scaledProteinG,
      carbs: item.scaledCarbsG,
      fat: item.scaledFatG,
    })),
    dailyTargetKcal,
    targetMacros
  );

  const invalidReasons = [...validation.failureReasons];
  if (clampedSlotCount > 0 && !validation.validCalorieTarget) {
    invalidReasons.push(
      `Gerçekçi porsiyon sınırı (${MIN_REALISTIC_SCALE.toFixed(2).replace(".", ",")}x–${MAX_REALISTIC_SCALE.toFixed(2).replace(".", ",")}x) aşılmadı`
    );
  }

  const isPlanVerified =
    !programBlocked && validation.valid && validMealsOnly.length === 5;

  const currentDayInfo =
    WEEK_DAYS[((activeDayIndex - 1) % 7 + 7) % 7] ?? WEEK_DAYS[0];

  return (
    <section
      id="beslenme"
      className="scroll-mt-24 rounded-3xl border border-slate-200/90 bg-white shadow-card overflow-hidden"
    >
      {/* Üst Başlık Bandı */}
      <div className="bg-gradient-to-r from-[#0B1324] via-[#132238] to-[#0B3B31] px-5 sm:px-6 py-5 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
              Gün {activeDayIndex} · {currentDayInfo.full}
            </span>
            <span className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
              {SWAP_FOCUS_BADGE[swapFocus]}
            </span>
          </div>
          <h3 className="flex items-center gap-2 text-lg sm:text-xl font-extrabold tracking-tight text-white">
            <Utensils className="h-5 w-5 text-emerald-400 shrink-0" />
            Günlük 5 Öğünlük Diyet Programı ve Ölçeklenmiş Tarifler
          </h3>
          <p className="text-xs text-slate-300">
            <strong className="text-white">{filterAudit.totalRecipes} benzersiz tarif</strong> içinden{" "}
            <strong className="text-emerald-300">{filterAudit.safeCount} uygun</strong>,{" "}
            <strong className="text-rose-300">{filterAudit.excludedCount} elendi</strong> · Hedef:{" "}
            <strong className="text-white font-mono">{dailyTargetKcal} kcal</strong>. Besin değerleri tahmini eğitsel değerlerdir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          <span className="rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-white font-mono">
            Toplam: {totals.calories} kcal
          </span>
          <span className="rounded-xl bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-1.5 text-emerald-200 font-mono">
            P: {totals.protein}g
          </span>
          <span className="rounded-xl bg-sky-500/20 border border-sky-400/30 px-2.5 py-1.5 text-sky-200 font-mono">
            K: {totals.carbs}g
          </span>
          <span className="rounded-xl bg-amber-500/20 border border-amber-400/30 px-2.5 py-1.5 text-amber-200 font-mono">
            Y: {totals.fat}g
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-5">

      {/* Güvenli Filtreleme Yapılamadığında Program Durdurma Uyarısı */}
      {programBlocked && (
        <div
          role="alert"
          className="rounded-xl border-2 border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-950 space-y-1"
        >
          <div className="font-bold flex items-center gap-1.5 text-rose-900">
            <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0" />
            Güvenli Filtreleme Tamamlanamadı — Program Durduruldu
          </div>
          <p className="leading-relaxed">
            {blockReason ??
              "Seçili alerji ve kısıtlarla uyumlu güvenli 5 öğün oluşturulamadı. Güvenlik gereği otomatik öneri durduruldu; lütfen uzman değerlendirmesine başvurun."}
          </p>
        </div>
      )}

      {/* 7 Benzersiz Gün Seçici (Tek Merkezi 5 Öğünlü Veri Kaynağı) */}
      {onSelectDay && (
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Haftalık 5 öğünlü gün seçici"
        >
          {WEEK_DAYS.map((d) => {
            const isActive =
              (((activeDayIndex - 1) % 7) + 7) % 7 === d.dayIndex - 1;
            return (
              <button
                key={d.full}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectDay(d.dayIndex)}
                title={`${d.full} (5 öğünlü tam program)`}
                className={`min-h-[40px] min-w-[44px] rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  isActive
                    ? "border-emerald-700 bg-emerald-700 text-white shadow-sm"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50"
                }`}
              >
                {d.short}
              </button>
            );
          })}
          <span className="ml-auto text-[11px] text-slate-500">
            Her günde 5 öğün tek merkezden üretilir
          </span>
        </div>
      )}

      {/* Günlük Toplam vs Hedef (Kalori + Makro) & Atwater Doğrulama Kapısı */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-slate-600">Hedef vs Öğün Toplamı</span>
          <span className="font-mono font-bold text-slate-900">
            {totals.calories} / {dailyTargetKcal} kcal (
            {totals.calories - dailyTargetKcal > 0 ? "+" : ""}
            {totals.calories - dailyTargetKcal} kcal · %
            {dailyTargetKcal > 0
              ? (
                  ((totals.calories - dailyTargetKcal) / dailyTargetKcal) *
                  100
                ).toFixed(1)
              : "0.0"}
            )
          </span>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-slate-600">Atwater & Hedef Doğrulaması</span>
          <span className="font-mono font-bold text-slate-900">
            {validation.macroCalories} kcal (Fark:{" "}
            {validation.macroDifference > 0 ? "+" : ""}
            {validation.macroDifference} kcal) ·{" "}
            <span
              className={
                isPlanVerified ? "text-emerald-700" : "text-rose-700"
              }
            >
              {isPlanVerified ? "Doğrulandı" : "Doğrulanmadı (Geçersiz)"}
            </span>
          </span>
        </div>
      </div>

      {/* Makro Hedef Kontrolü & Doğrulama Gerekçesi */}
      {validation.macroChecks && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
          {(
            [
              ["Protein", validation.macroChecks.protein],
              ["Karbonhidrat", validation.macroChecks.carbs],
              ["Yağ", validation.macroChecks.fat],
            ] as const
          ).map(([label, chk]) => (
            <div
              key={label}
              className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                chk.valid
                  ? "border-emerald-200 bg-emerald-50/50 text-emerald-900"
                  : "border-amber-300 bg-amber-50/70 text-amber-950"
              }`}
            >
              <span className="font-semibold">{label}</span>
              <span className="font-mono">
                {chk.actual}g / {chk.target}g ({chk.deviationPct > 0 ? "+" : ""}
                {chk.deviationPct}%)
              </span>
            </div>
          ))}
        </div>
      )}

      {optimizationReport &&
        optimizationReport.appliedSwaps.length > 0 &&
        !programBlocked && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-xs text-emerald-950 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Çok Öğünlü Makro Optimizasyonu: {optimizationReport.appliedSwaps.length}{" "}
                  öğün makro dengesine göre iyileştirildi (Alerji ve kısıtlar korundu)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowOptimizationDetails((v) => !v)}
                className="min-h-[34px] rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50 transition"
              >
                {showOptimizationDetails ? "Özetle ▲" : "Değişiklikleri Gör ▼"}
              </button>
            </div>

            {showOptimizationDetails && (
              <ul className="space-y-1.5 border-t border-emerald-200/80 pt-2 text-[11px] text-emerald-900">
                {optimizationReport.appliedSwaps.map((step, idx) => (
                  <li key={`${step.slotKey}-${step.suggestedRecipeId}-${idx}`} className="leading-relaxed">
                    • {step.explanation}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

      {!isPlanVerified && invalidReasons.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950 space-y-2">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            Plan Neden Doğrulanmadı?
          </div>
          {optimizationReport && optimizationReport.diagnostics.length > 0 ? (
            <ul className="space-y-1.5 text-amber-900">
              {optimizationReport.diagnostics.map((diag) => (
                <li
                  key={diag.metric}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-amber-200/80 bg-white/70 px-2.5 py-2"
                >
                  <div className="space-y-0.5 leading-relaxed">
                    <div>
                      <strong>{diag.label}:</strong> {diag.reason}
                    </div>
                    {diag.recommendedSwap && (
                      <div className="text-[11px] text-emerald-900">
                        <strong>Önerilen güvenli alternatif:</strong>{" "}
                        {diag.recommendedSwap.reason}
                      </div>
                    )}
                  </div>
                  {diag.recommendedSwap && onApplyRecommendedSwap && (
                    <button
                      type="button"
                      onClick={() =>
                        onApplyRecommendedSwap(
                          diag.recommendedSwap!.slotKey,
                          diag.recommendedSwap!.recipe.id
                        )
                      }
                      className="shrink-0 min-h-[38px] rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 text-[11px] font-semibold text-white transition"
                    >
                      Alternatifi Uygula
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-amber-900 leading-relaxed">
              {invalidReasons.join(" • ")}. Gerçekçi mutfak porsiyonları (
              {MIN_REALISTIC_SCALE.toFixed(2).replace(".", ",")}x–
              {MAX_REALISTIC_SCALE.toFixed(2).replace(".", ",")}x) yapay olarak
              büyütülmediği için bu kombinasyon tüm kalori/makro hedeflerini
              karşılamamaktadır; öğün kartlarındaki{" "}
              <strong>&ldquo;Tarifi Değiştir&rdquo;</strong> butonuyla farklı tarif
              deneyebilir veya uzman desteği alabilirsiniz.
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {entries.map((entry) => {
          const item = entry.item;
          if (!item) {
            return (
              <div
                key={`${entry.slotKey}-missing`}
                className="rounded-2xl border border-rose-300 bg-rose-50/70 p-4 flex flex-col justify-between gap-2 text-xs text-rose-900"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                  {entry.label} (%{Math.round(entry.share * 100)}) — Uygun Tarif Bulunamadı
                </div>
                <p className="text-rose-800 leading-relaxed">
                  {entry.missingReason ??
                    "Seçtiğiniz alerjen ve kısıtlara uygun güvenli tarif bulunamadı. Güvenlik gereği alerjenli tarif önerilmemiştir."}
                </p>
              </div>
            );
          }

          const isOpen = Boolean(openInstructions[entry.slotKey]);
          const cardRecipe: RecipeItem = {
            ...item,
            caloriesKcal: item.scaledCaloriesKcal,
            proteinG: item.scaledProteinG,
            carbsG: item.scaledCarbsG,
            fatG: item.scaledFatG,
          };

          return (
            <div
              key={`${entry.slotKey}-${item.id}`}
              className="rounded-2xl border border-slate-200 bg-slate-50/50 p-3 flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between px-1 text-[11px] font-bold text-slate-700">
                <span>
                  {entry.label} (%{Math.round(entry.share * 100)})
                </span>
                <span className="font-normal text-slate-500">
                  Tahmini besin değeri
                </span>
              </div>

              <RecipeCard recipe={cardRecipe} />

              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 font-semibold text-emerald-800">
                    {item.portionLabel}
                    {item.wasScaleClamped ? " (sınırda)" : ""}
                  </span>
                  {item.isSafeForProfile ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2 py-1 font-medium text-emerald-700">
                      <ShieldCheck className="h-3 w-3" />
                      Filtreye Uygun
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 font-semibold text-rose-700">
                      <AlertTriangle className="h-3 w-3" />
                      {item.blockedReasons.join(", ")}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenInstructions((prev) => ({
                        ...prev,
                        [entry.slotKey]: !prev[entry.slotKey],
                      }))
                    }
                    className="inline-flex items-center gap-1 min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
                  >
                    Hazırlanış
                    {isOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwapSlot(entry.slotKey)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 transition"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Tarifi Değiştir
                  </button>
                </div>
              </div>

              {item.crossContaminationNote && (
                <div className="flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[10px] text-amber-900">
                  <Info className="h-3 w-3 mt-0.5 shrink-0 text-amber-600" />
                  <span>{item.crossContaminationNote}</span>
                </div>
              )}

              {isOpen && (
                <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 leading-relaxed">
                  <strong>Yapılışı:</strong> {item.instructions}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Gerçek 200 Tariflik Filtreleme Özeti */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-slate-700">
            <strong>Filtre Raporu ({filterAudit.totalRecipes} tarif):</strong>{" "}
            <span className="text-emerald-700 font-semibold">
              {filterAudit.safeCount} uygun
            </span>{" "}
            ·{" "}
            <span className="text-rose-700 font-semibold">
              {filterAudit.excludedCount} elendi
            </span>{" "}
            <span className="text-slate-500">
              (Eğitsel prototip kurallarıdır; klinik onaylı değildir ve uzman değerlendirmesi gerektirir.)
            </span>
          </div>
          {filterAudit.excludedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowExcluded((v) => !v)}
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              {showExcluded ? "Elenenleri Gizle" : "Elenenleri Göster"}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          {(Object.entries(filterAudit.byMealType) as [string, { total: number; safe: number; excluded: number }][]).map(
            ([label, counts]) => (
              <div
                key={label}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 flex items-center justify-between"
              >
                <span className="font-semibold text-slate-700">{label}</span>
                <span className="font-mono text-slate-600">
                  {counts.safe}/{counts.total}
                </span>
              </div>
            )
          )}
        </div>

        {showExcluded && filterAudit.excludedSamples.length > 0 && (
          <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
            {filterAudit.excludedSamples.slice(0, 40).map((ex) => (
              <div
                key={ex.id}
                className="rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-[11px] text-rose-900"
              >
                <strong>{ex.code} · {ex.title}</strong>
                <div className="text-rose-700">{ex.reasons.join(" • ")}</div>
              </div>
            ))}
            {filterAudit.excludedSamples.length > 40 && (
              <div className="text-[11px] text-slate-500 px-1">
                ...ve {filterAudit.excludedSamples.length - 40} elenen tarif daha.
              </div>
            )}
          </div>
        )}
      </div>
      </div>
    </section>
  );
}
