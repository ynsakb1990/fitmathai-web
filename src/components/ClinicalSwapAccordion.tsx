"use client";

import React, { useMemo, useState } from "react";

export interface RecipeDetail {
  id: string;
  title: string;
  mealType: "Kahvaltı" | "Öğle" | "Akşam" | "Ara Öğün";
  baseGrams: number;
  kcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  ingredients: { name: string; grams: number }[];
  steps: string[];
  status: "safe" | "swappable" | "blocked";
  swapLabel?: string;
  swapNote?: string;
  deviationPct: number;
}

interface Props {
  items: RecipeDetail[];
  strictMode: boolean;
}

export function ClinicalSwapAccordion({ items, strictMode }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "swappable" | "safe">("safe");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const hasSwappable = useMemo(
    () => items.some((i) => i.status === "swappable"),
    [items]
  );

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      if (strictMode && item.status === "blocked") return false;
      if (filter === "swappable") return item.status === "swappable";
      if (filter === "safe") return item.status === "safe";
      return true;
    });
  }, [items, strictMode, filter]);

  const selectedRecipe = useMemo(
    () => items.find((i) => i.id === selectedId) ?? null,
    [items, selectedId]
  );

  return (
    <section className="rounded-3xl border border-slate-200/90 bg-white shadow-card overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 transition"
      >
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 truncate">
            Tarif Kısıt Kontrolü ve İkame Önerileri (Eğitsel)
          </div>
          <div className="text-xs text-slate-500 truncate">
            {items.length} tarif değerlendirildi (
            {strictMode ? "Sıkı Mod: uyumsuzlar gizli" : "Esnek Mod: ikameler gösteriliyor"})
          </div>
        </div>
        <span className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
          {isOpen ? "Gizle ▲" : "Detayı Aç ▼"}
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-slate-200 p-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ...(hasSwappable ? ([["swappable", "İkameli"]] as const) : []),
                ["safe", "Uygun"],
                ["all", "Tümü"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-medium border ${
                  filter === key
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
              {visibleItems.map((item) => {
                const active = item.id === selectedId;
                const isBlocked = item.status === "blocked";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 min-h-[44px] text-left text-xs transition ${
                      active
                        ? "bg-emerald-50"
                        : isBlocked
                          ? "bg-rose-50/40 hover:bg-rose-50"
                          : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">{item.title}</div>
                      <div className="text-slate-500 truncate">
                        {item.swapLabel ? `İkame: ${item.swapLabel}` : `${item.mealType} · ${item.kcal} kcal`}
                      </div>
                    </div>
                    {isBlocked ? (
                      <span className="shrink-0 rounded-full bg-rose-100 border border-rose-200 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                        Engellendi
                      </span>
                    ) : (
                      <span className="shrink-0 text-[11px] font-medium text-emerald-700">
                        Tarifi Gör →
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              {selectedRecipe ? (
                <div className="space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {selectedRecipe.title}
                      </h3>
                      <p className="text-slate-500">
                        {selectedRecipe.mealType} · {selectedRecipe.kcal} kcal · Sapma:{" "}
                        {selectedRecipe.deviationPct > 0 ? "+" : ""}
                        {selectedRecipe.deviationPct}%
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      className="text-slate-500 hover:text-slate-800"
                    >
                      Kapat ✕
                    </button>
                  </div>

                  {selectedRecipe.swapNote && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900">
                      <strong>İkame Notu:</strong> {selectedRecipe.swapNote}
                    </div>
                  )}

                  <div>
                    <div className="font-semibold text-slate-700 mb-1">Malzemeler</div>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                      {selectedRecipe.ingredients.map((ing) => (
                        <li key={ing.name}>
                          {ing.name} — <strong>{ing.grams} g</strong>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="font-semibold text-slate-700 mb-1">Hazırlanışı</div>
                    <ol className="list-decimal pl-4 space-y-1 text-slate-700">
                      {selectedRecipe.steps.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              ) : (
                <div className="flex h-full min-h-40 items-center justify-center text-center text-xs text-slate-500">
                  Soldaki listeden bir ikame veya tarif seçtiğinde malzeme gramajları ve hazırlanışı burada açılır.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
