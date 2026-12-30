"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Search } from "lucide-react";
import { ALL_RECIPES, type MealType as CatalogMealType } from "@/data/recipes200";
import { RecipeCard } from "@/components/RecipeCard";
import type { Allergy, Disease } from "@/types";

interface Props {
  allergies: Allergy[];
  diseases: Disease[];
  defaultOpen?: boolean;
}

const MEAL_TABS: ("Tümü" | CatalogMealType)[] = [
  "Tümü",
  "Kahvaltı",
  "Ara Öğün",
  "Öğle",
  "Akşam",
];

const ALLERGY_LABEL_MAP: Partial<Record<Allergy, string>> = {
  gluten: "Gluten",
  sut: "Süt Ürünleri",
  yumurta: "Yumurta",
  kuruyemis: "Kuruyemiş / Susam",
  yer_fistigi: "Kuruyemiş / Susam",
  susam: "Kuruyemiş / Susam",
  balik: "Balık",
  kabuklu_deniz: "Balık",
};

const DISEASE_CHRONIC_MAP: Partial<Record<Disease, string>> = {
  diyabet: "Diyabet / İnsülin Direnci",
  kolesterol: "Hiperlipidemi",
  hipertansiyon: "Hipertansiyon",
};

const PAGE_STEP = 12;

export function RecipeCatalogSection({
  allergies,
  diseases,
  defaultOpen = false,
}: Props) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [activeMeal, setActiveMeal] = useState<"Tümü" | CatalogMealType>("Tümü");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  const blockedAllergens = useMemo(() => {
    const set = new Set<string>();
    for (const a of allergies) {
      const mapped = ALLERGY_LABEL_MAP[a];
      if (mapped) set.add(mapped);
    }
    if (diseases.includes("colyak")) set.add("Gluten");
    if (diseases.includes("laktoz_intoleransi")) set.add("Süt Ürünleri");
    return set;
  }, [allergies, diseases]);

  const blockedChronic = useMemo(() => {
    const set = new Set<string>();
    for (const d of diseases) {
      const mapped = DISEASE_CHRONIC_MAP[d];
      if (mapped) set.add(mapped);
    }
    return set;
  }, [diseases]);

  const safeRecipes = useMemo(() => {
    return ALL_RECIPES.filter((r) => {
      if (r.allergens.some((a) => blockedAllergens.has(a))) return false;
      if (r.chronicRestrictions.some((c) => blockedChronic.has(c))) return false;
      return true;
    });
  }, [blockedAllergens, blockedChronic]);

  const filteredRecipes = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr-TR");
    return safeRecipes.filter((r) => {
      if (activeMeal !== "Tümü" && r.mealType !== activeMeal) return false;
      if (!q) return true;
      return (
        r.title.toLocaleLowerCase("tr-TR").includes(q) ||
        r.ingredientsSummary.toLocaleLowerCase("tr-TR").includes(q) ||
        r.code.toLocaleLowerCase("tr-TR").includes(q)
      );
    });
  }, [safeRecipes, activeMeal, query]);

  const visibleRecipes = filteredRecipes.slice(0, visibleCount);
  const remaining = Math.max(0, filteredRecipes.length - visibleRecipes.length);
  const excludedCount = ALL_RECIPES.length - safeRecipes.length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="w-full px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 transition"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
            <BookOpen className="h-4 w-4" />
          </span>
          <span className="text-sm sm:text-base font-bold text-slate-900 truncate">
            Geniş Tarif Kütüphanesi ({ALL_RECIPES.length} Tarif)
          </span>
          <span className="hidden sm:inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 whitespace-nowrap">
            {safeRecipes.length} uygun{excludedCount > 0 ? ` · ${excludedCount} elendi` : ""}
          </span>
        </div>

        <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0">
          {isOpen ? "Kapat" : "Aç"}
          {isOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-slate-100 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {MEAL_TABS.map((tab) => {
                const active = activeMeal === tab;
                const count =
                  tab === "Tümü"
                    ? safeRecipes.length
                    : safeRecipes.filter((r) => r.mealType === tab).length;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setActiveMeal(tab);
                      setVisibleCount(PAGE_STEP);
                    }}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "border-emerald-700 bg-emerald-700 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300"
                    }`}
                  >
                    {tab} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleCount(PAGE_STEP);
                }}
                placeholder="Tarif veya malzeme ara..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          {filteredRecipes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">
              Seçili alerji/hastalık filtresi ve arama kriterlerine uygun tarif bulunamadı.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleRecipes.map((recipe) => (
                  <RecipeCard key={recipe.id} recipe={recipe} />
                ))}
              </div>

              {remaining > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((n) => n + PAGE_STEP)}
                    className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition"
                  >
                    Daha Fazla Göster ({remaining} tarif kaldı)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredRecipes.length)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition"
                  >
                    Tümünü Göster
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
