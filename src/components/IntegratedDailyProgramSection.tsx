"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Info,
  RefreshCw,
  ShieldCheck,
  Utensils,
} from "lucide-react";
import type {
  IntegratedDailyTotals,
  IntegratedFilterAudit,
  IntegratedMealSlotEntry,
} from "@/lib/recipeScaler";
import { validateNutrition } from "@/engine/nutritionEngine";
import { RecipeCard } from "@/components/RecipeCard";
import type { RecipeItem } from "@/data/recipes";

export interface IntegratedDailyProgramProps {
  activeDayIndex: number;
  dailyTargetKcal: number;
  entries: IntegratedMealSlotEntry[];
  totals: IntegratedDailyTotals;
  filterAudit: IntegratedFilterAudit;
  swapFocus?: "high_satiety_low_gi" | "balanced_protein" | "standard";
  onSwapSlot: (slotKey: IntegratedMealSlotEntry["slotKey"]) => void;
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
  entries,
  totals,
  filterAudit,
  swapFocus = "standard",
  onSwapSlot,
  onSelectDay,
}: IntegratedDailyProgramProps) {
  const [openInstructions, setOpenInstructions] = useState<Record<string, boolean>>({});
  const [showExcluded, setShowExcluded] = useState(false);
  const validation = validateNutrition(
    entries.map((e) => ({
      calories: e.item.scaledCaloriesKcal,
      protein: e.item.scaledProteinG,
      carbs: e.item.scaledCarbsG,
      fat: e.item.scaledFatG,
    })),
    dailyTargetKcal
  );
  const currentDayInfo =
    WEEK_DAYS[((activeDayIndex - 1) % 7 + 7) % 7] ?? WEEK_DAYS[0];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="flex items-center gap-2 text-base sm:text-lg font-bold text-slate-900">
              <Utensils className="h-5 w-5 text-emerald-600" />
              Günlük 5 Öğünlük Diyet Programı ve Ölçeklenmiş Tarifler
            </h3>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              Gün {activeDayIndex} · {currentDayInfo.full}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
              {SWAP_FOCUS_BADGE[swapFocus]}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            <strong>{filterAudit.totalRecipes} benzersiz tarif</strong> içinden{" "}
            <strong className="text-emerald-700">{filterAudit.safeCount} uygun</strong>,{" "}
            <strong className="text-rose-700">{filterAudit.excludedCount} elendi</strong> · Hedef:{" "}
            <strong>{dailyTargetKcal} kcal</strong>. Besin değerleri tahmini eğitsel değerlerdir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-800 font-mono">
            Toplam: {totals.calories} kcal
          </span>
          <span className="rounded-lg bg-emerald-50 px-2 py-1 text-emerald-800 font-mono">
            P: {totals.protein}g
          </span>
          <span className="rounded-lg bg-sky-50 px-2 py-1 text-sky-800 font-mono">
            K: {totals.carbs}g
          </span>
          <span className="rounded-lg bg-amber-50 px-2 py-1 text-amber-800 font-mono">
            Y: {totals.fat}g
          </span>
        </div>
      </div>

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
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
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

      {/* Günlük Toplam vs Hedef & Atwater Makro Enerji Farkı */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 flex items-center justify-between gap-2">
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
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 flex items-center justify-between gap-2">
          <span className="text-slate-600">Atwater (4P+4K+9Y) Sağlaması</span>
          <span className="font-mono font-bold text-slate-900">
            {validation.macroCalories} kcal (Fark:{" "}
            {validation.macroDifference > 0 ? "+" : ""}
            {validation.macroDifference} kcal) ·{" "}
            <span
              className={
                validation.valid ? "text-emerald-700" : "text-rose-700"
              }
            >
              {validation.valid ? "Doğrulandı" : "Doğrulama Hatası"}
            </span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {entries.map((entry) => {
          const item = entry.item;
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

              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                    {item.portionLabel}
                  </span>
                  {item.isSafeForProfile ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2 py-0.5 font-medium text-emerald-700">
                      <ShieldCheck className="h-3 w-3" />
                      Filtreye Uygun
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                      <AlertTriangle className="h-3 w-3" />
                      {item.blockedReasons.join(", ")}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenInstructions((prev) => ({
                        ...prev,
                        [entry.slotKey]: !prev[entry.slotKey],
                      }))
                    }
                    className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:bg-slate-100 transition"
                  >
                    Hazırlanış
                    {isOpen ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwapSlot(entry.slotKey)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-50 transition"
                  >
                    <RefreshCw className="h-3 w-3" />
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
              (Eğitsel karar destek kuralları; klinik olarak doğrulanmamıştır.)
            </span>
          </div>
          {filterAudit.excludedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowExcluded((v) => !v)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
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
    </section>
  );
}
