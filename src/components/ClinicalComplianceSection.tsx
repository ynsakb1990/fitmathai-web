"use client";

import React, { useEffect, useMemo, useState } from "react";
import { type EvaluatedRecipe } from "@/lib/recipeEvaluator";
import { MEAL_LABELS, type MealType, type Recipe } from "@/types";
import {
  ChevronDown,
  Clock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  X,
} from "lucide-react";

interface ClinicalComplianceSectionProps {
  evaluatedRecipes: EvaluatedRecipe[];
  recipesById: Record<string, Recipe>;
  targetMealCaloriesByType: Record<MealType, number>;
  strictMode: boolean;
  profileSignature: string;
  fallbackImageUrl: string;
}

type StatusFilter = "all" | "safe" | "swappable" | "blocked";
type MealFilter = "all" | MealType;

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function roundToKitchenGrams(grams: number): number {
  if (grams < 30) return Math.max(1, Math.round(grams));
  return Math.round(grams / 5) * 5;
}

export function ClinicalComplianceSection({
  evaluatedRecipes,
  recipesById,
  targetMealCaloriesByType,
  strictMode,
  profileSignature,
  fallbackImageUrl,
}: ClinicalComplianceSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [statusTab, setStatusTab] = useState<StatusFilter>("all");
  const [mealFilter, setMealFilter] = useState<MealFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDetail, setSelectedDetail] = useState<{
    ev: EvaluatedRecipe;
    highlightedSwap?: string;
  } | null>(null);

  // Profil değiştiğinde açık modal ve sekme filtrelerini sıfırla
  useEffect(() => {
    setSelectedDetail(null);
    setStatusTab("all");
    setMealFilter("all");
    setSearchQuery("");
  }, [profileSignature]);

  // Modal açıkken ESC ile kapatma ve arka plan kaydırmasını kilitleme
  useEffect(() => {
    if (!selectedDetail) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedDetail(null);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [selectedDetail]);

  const counts = useMemo(() => {
    return {
      all: evaluatedRecipes.length,
      safe: evaluatedRecipes.filter((e) => e.status === "safe").length,
      swappable: evaluatedRecipes.filter((e) => e.status === "swappable").length,
      blocked: evaluatedRecipes.filter((e) => e.status === "blocked").length,
    };
  }, [evaluatedRecipes]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedRecipes.filter((ev) => {
      if (statusTab !== "all" && ev.status !== statusTab) return false;
      const fullRecipe = recipesById[ev.recipe.id];
      if (mealFilter !== "all" && fullRecipe?.mealType !== mealFilter) {
        return false;
      }
      if (q) {
        const inTitle = ev.recipe.title.toLowerCase().includes(q);
        const inSwaps = ev.suggestedSwaps.some((s) =>
          s.toLowerCase().includes(q)
        );
        const inReasons = ev.reasons.some((r) => r.toLowerCase().includes(q));
        if (!inTitle && !inSwaps && !inReasons) return false;
      }
      return true;
    });
  }, [evaluatedRecipes, recipesById, statusTab, mealFilter, searchQuery]);

  // Seçili tarif için hedef öğün kalorisine göre ölçeklenmiş detay hesabı
  const modalComputation = useMemo(() => {
    if (!selectedDetail) return null;
    const full = recipesById[selectedDetail.ev.recipe.id];
    if (!full) return null;

    const targetKcal = targetMealCaloriesByType[full.mealType] || 450;
    const baseKcal = full.ingredients.reduce(
      (s, i) => s + (i.caloriesPer100g * i.baseGrams) / 100,
      0
    );
    const rawScale = baseKcal > 0 ? targetKcal / baseKcal : 1;
    const appliedScale = Math.min(3.0, Math.max(0.4, rawScale));

    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;

    const scaledIngredients = full.ingredients.map((ing) => {
      const scaledGrams = roundToKitchenGrams(ing.baseGrams * appliedScale);
      const ratio = scaledGrams / 100;
      calories += ing.caloriesPer100g * ratio;
      protein += ing.proteinPer100g * ratio;
      carbs += ing.carbsPer100g * ratio;
      fat += ing.fatPer100g * ratio;
      return {
        name: ing.name,
        baseGrams: ing.baseGrams,
        scaledGrams,
      };
    });

    const actualKcal = Math.round(calories);
    const deviationPct =
      targetKcal > 0
        ? round1(((actualKcal - targetKcal) / targetKcal) * 100)
        : 0;

    return {
      full,
      targetKcal,
      appliedScale: Math.round(appliedScale * 100) / 100,
      scaledIngredients,
      actual: {
        calories: actualKcal,
        protein: round1(protein),
        carbs: round1(carbs),
        fat: round1(fat),
      },
      deviationPct,
    };
  }, [selectedDetail, recipesById, targetMealCaloriesByType]);

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden print-break-inside-avoid">
        {/* Varsayılan olarak kapalı tek satır özet başlığı */}
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          className="w-full px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left hover:bg-slate-50 transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-inset"
        >
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
            <h3 className="text-base font-bold text-slate-900">
              Tarif Kısıt Kontrolü ve İkame Önerileri (Eğitsel)
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
              <span className="rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-0.5">
                Uygun: {counts.safe}
              </span>
              <span className="rounded-full bg-amber-50 border border-amber-200 text-amber-700 px-2 py-0.5">
                İkameli: {counts.swappable}
              </span>
              {!strictMode && (
                <span className="rounded-full bg-rose-50 border border-rose-200 text-rose-700 px-2 py-0.5">
                  Engellenen: {counts.blocked}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-medium text-slate-500">
              {counts.all} tarif değerlendirildi
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
              {isOpen ? "Kapat" : "Aç"}
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </span>
          </div>
        </button>

        {/* Açık Panel: Sekmeler + Arama/Öğün Filtresi + Kompakt Liste */}
        {isOpen && (
          <div className="border-t border-slate-200 p-5 space-y-4 bg-slate-50/40">
            {/* Sekmeler ve Arama/Öğün Filtresi */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Durum Sekmeleri */}
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: "Tümü", count: counts.all },
                    { id: "safe", label: "Uygun", count: counts.safe },
                    { id: "swappable", label: "İkameli", count: counts.swappable },
                    { id: "blocked", label: "Engellenen", count: counts.blocked },
                  ] as const
                )
                  .filter((tab) => !(strictMode && tab.id === "blocked"))
                  .map((tab) => {
                    const active = statusTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusTab(tab.id)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition ${
                          active
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {tab.label} ({tab.count})
                      </button>
                    );
                  })}
              </div>

              {/* Arama + Öğün Seçici */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tarif veya ikame ara..."
                    className="w-full sm:w-56 rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
                <select
                  value={mealFilter}
                  onChange={(e) => setMealFilter(e.target.value as MealFilter)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                >
                  <option value="all">Tüm Öğünler</option>
                  <option value="kahvalti">Kahvaltı</option>
                  <option value="ogle">Öğle Yemeği</option>
                  <option value="aksam">Akşam Yemeği</option>
                  <option value="ara_ogun">Ara Öğün</option>
                </select>
              </div>
            </div>

            {/* Liste Sonuçları */}
            {filteredList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                Bu filtreye uygun tarif bulunamadı.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pr-1">
                {filteredList.map((ev) => {
                  const full = recipesById[ev.recipe.id];
                  const badgeClass =
                    ev.status === "safe"
                      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                      : ev.status === "swappable"
                      ? "bg-amber-100 text-amber-800 border-amber-200"
                      : "bg-rose-100 text-rose-800 border-rose-200";
                  const statusLabel =
                    ev.status === "safe"
                      ? "Uygun"
                      : ev.status === "swappable"
                      ? "İkameli"
                      : "Engellendi";
                  return (
                    <div
                      key={`${ev.recipe.id}-${ev.status}`}
                      onClick={() => setSelectedDetail({ ev })}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedDetail({ ev });
                        }
                      }}
                      className="rounded-xl border border-slate-200 bg-white hover:border-emerald-400 hover:shadow-sm p-3.5 space-y-2 text-xs cursor-pointer transition text-left"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          {full && (
                            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                              {MEAL_LABELS[full.mealType]}
                            </span>
                          )}
                          <div className="font-bold text-slate-900 leading-snug">
                            {ev.recipe.title}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 font-semibold ${badgeClass}`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-slate-600">
                        <span>
                          Uyum:{" "}
                          <strong className="text-slate-900">
                            %{ev.complianceScore}
                          </strong>
                        </span>
                        <span>
                          Sapma:{" "}
                          <strong className="text-slate-900">
                            {ev.deviationFromTargetPct > 0
                              ? `+${ev.deviationFromTargetPct}`
                              : ev.deviationFromTargetPct}
                            %
                          </strong>
                        </span>
                      </div>

                      {ev.reasons.length > 0 && (
                        <ul className="space-y-0.5 text-[11px] text-rose-700">
                          {ev.reasons.slice(0, 2).map((r, i) => (
                            <li key={i} className="truncate">
                              • {r}
                            </li>
                          ))}
                        </ul>
                      )}

                      {ev.suggestedSwaps.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {ev.suggestedSwaps.map((swap) => (
                            <button
                              key={swap}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDetail({ ev, highlightedSwap: swap });
                              }}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 px-2 py-0.5 text-[11px] font-medium transition"
                            >
                              <RefreshCw className="h-3 w-3" />
                              {swap}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Seçilen Tarif / Güvenli İkame Detay Modalı */}
      {selectedDetail && modalComputation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="compliance-detail-title"
          onClick={() => setSelectedDetail(null)}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200 my-auto"
          >
            <div className="sticky top-0 z-20 flex justify-end h-0 overflow-visible">
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                aria-label="Detay penceresini kapat"
                className="m-3 inline-flex items-center justify-center h-9 w-9 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white shadow-md transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Kapak Görseli */}
            <div className="w-full h-48 bg-slate-100 overflow-hidden">
              <img
                src={modalComputation.full.imageUrl || fallbackImageUrl}
                alt={modalComputation.full.name}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallbackApplied) {
                    img.dataset.fallbackApplied = "true";
                    img.src = fallbackImageUrl;
                  }
                }}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 space-y-5">
              {/* Başlık ve Rozetler */}
              <div className="space-y-2 border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5">
                    {MEAL_LABELS[modalComputation.full.mealType]}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5">
                    <Clock className="h-3.5 w-3.5" />
                    {modalComputation.full.prepTimeMinutes} dk
                  </span>
                  <span className="rounded-full bg-sky-100 text-sky-800 px-2.5 py-0.5">
                    Ölçek: ×{modalComputation.appliedScale}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 inline-flex items-center gap-1 ${
                      selectedDetail.ev.status === "safe"
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : selectedDetail.ev.status === "swappable"
                        ? "bg-amber-100 text-amber-800 border-amber-200"
                        : "bg-rose-100 text-rose-800 border-rose-200"
                    }`}
                  >
                    {selectedDetail.ev.status === "safe" ? (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    ) : selectedDetail.ev.status === "swappable" ? (
                      <ShieldAlert className="h-3.5 w-3.5" />
                    ) : (
                      <ShieldX className="h-3.5 w-3.5" />
                    )}
                    Uyum %{selectedDetail.ev.complianceScore}
                  </span>
                </div>

                <h3
                  id="compliance-detail-title"
                  className="text-xl font-bold text-slate-900"
                >
                  {modalComputation.full.name}
                </h3>
                <p className="text-sm text-slate-600">
                  {modalComputation.full.description}
                </p>
              </div>

              {/* Uygulanan Güvenli İkame Notu */}
              {selectedDetail.ev.suggestedSwaps.length > 0 && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm space-y-1.5">
                  <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <RefreshCw className="h-4 w-4" />
                    Uygulanan / Önerilen Güvenli İkame Notu
                  </div>
                  <ul className="space-y-1 text-emerald-950">
                    {selectedDetail.ev.suggestedSwaps.map((s) => (
                      <li
                        key={s}
                        className={
                          selectedDetail.highlightedSwap === s
                            ? "font-bold bg-emerald-100 rounded-md px-2 py-0.5"
                            : ""
                        }
                      >
                        • {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Kısıt / Uyarı Gerekçeleri */}
              {selectedDetail.ev.reasons.length > 0 && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-900 space-y-1">
                  <div className="font-bold">Klinik / Alerji Notları:</div>
                  {selectedDetail.ev.reasons.map((r, i) => (
                    <div key={i}>• {r}</div>
                  ))}
                </div>
              )}

              {/* Kalori, Makro ve Matematiksel Sapma (%) */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 border border-slate-200 py-2">
                  <div className="text-[11px] text-slate-500">Kalori</div>
                  <div className="text-sm font-bold text-slate-900">
                    {modalComputation.actual.calories} kcal
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Hedef: {modalComputation.targetKcal}
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 py-2">
                  <div className="text-[11px] text-emerald-700">Protein</div>
                  <div className="text-sm font-bold text-emerald-900">
                    {modalComputation.actual.protein} g
                  </div>
                </div>
                <div className="rounded-xl bg-sky-50 border border-sky-200 py-2">
                  <div className="text-[11px] text-sky-700">Karb</div>
                  <div className="text-sm font-bold text-sky-900">
                    {modalComputation.actual.carbs} g
                  </div>
                </div>
                <div className="rounded-xl bg-amber-50 border border-amber-200 py-2">
                  <div className="text-[11px] text-amber-700">Yağ</div>
                  <div className="text-sm font-bold text-amber-900">
                    {modalComputation.actual.fat} g
                  </div>
                </div>
                <div className="rounded-xl bg-indigo-50 border border-indigo-200 py-2 col-span-2 sm:col-span-1">
                  <div className="text-[11px] text-indigo-700">Sapma %</div>
                  <div className="text-sm font-bold text-indigo-900">
                    {modalComputation.deviationPct > 0
                      ? `+${modalComputation.deviationPct}`
                      : modalComputation.deviationPct}
                    %
                  </div>
                </div>
              </div>

              {/* Hedef Porsiyona Göre Ölçeklenmiş Malzeme Gramajları */}
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">
                  Hedef Porsiyona Göre Ölçeklenmiş Malzeme Gramajları
                </h4>
                <ul className="divide-y divide-slate-100 text-sm rounded-xl border border-slate-200 px-4 bg-slate-50/50">
                  {modalComputation.scaledIngredients.map((ing) => (
                    <li
                      key={ing.name}
                      className="py-1.5 flex items-center justify-between gap-2"
                    >
                      <span className="text-slate-700">{ing.name}</span>
                      <span className="shrink-0">
                        <span className="text-xs text-slate-400 line-through mr-2">
                          {ing.baseGrams} g
                        </span>
                        <strong className="text-slate-900">
                          {ing.scaledGrams} g
                        </strong>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Kısa Hazırlanış Adımları */}
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">
                  Hazırlanış Adımları
                </h4>
                <ol className="space-y-1.5 text-sm text-slate-700 list-decimal list-inside">
                  {modalComputation.full.steps.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedDetail(null)}
                  className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-sm font-medium transition"
                >
                  Kapat (ESC)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
