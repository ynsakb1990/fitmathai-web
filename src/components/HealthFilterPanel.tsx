"use client";

import React from "react";
import {
  ALLERGY_OPTIONS,
  CONDITION_OPTIONS,
  type AllergyId,
  type ConditionId,
} from "@/data/healthProfiles";

interface Props {
  selectedAllergies: AllergyId[];
  selectedConditions: ConditionId[];
  strictMode: boolean; // true: "blocked" tarifleri tamamen gizle
  onToggleAllergy: (id: AllergyId) => void;
  onToggleCondition: (id: ConditionId) => void;
  onToggleStrictMode: () => void;
  onClearAll: () => void;
}

export function HealthFilterPanel({
  selectedAllergies,
  selectedConditions,
  strictMode,
  onToggleAllergy,
  onToggleCondition,
  onToggleStrictMode,
  onClearAll,
}: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Alerji & Sağlık Durumu Filtreleri
          </h2>
          <p className="text-xs text-slate-500">
            Seçimler tarif uygunluğunu, alternatif önerilerini ve sapma skorunu günceller.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleStrictMode}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
              strictMode
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : "bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            {strictMode ? "Sıkı Mod: Uyumsuzları Gizle" : "Esnek Mod: İkame Göster"}
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="rounded-lg px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
          >
            Temizle
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Alerjiler & İntoleranslar ({selectedAllergies.length})
        </div>
        <div className="flex flex-wrap gap-2">
          {ALLERGY_OPTIONS.map((item) => {
            const active = selectedAllergies.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleAllergy(item.id)}
                title={item.notes}
                className={`rounded-full px-3 py-1.5 text-xs border transition ${
                  active
                    ? "bg-amber-600 text-white border-amber-600"
                    : "bg-white text-slate-700 border-slate-300 hover:border-amber-400"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          Kronik Hastalık & Klinik Kısıtlar ({selectedConditions.length})
        </div>
        <div className="flex flex-wrap gap-2">
          {CONDITION_OPTIONS.map((item) => {
            const active = selectedConditions.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleCondition(item.id)}
                title={item.notes}
                className={`rounded-full px-3 py-1.5 text-xs border transition ${
                  active
                    ? "bg-emerald-700 text-white border-emerald-700"
                    : "bg-white text-slate-700 border-slate-300 hover:border-emerald-500"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
