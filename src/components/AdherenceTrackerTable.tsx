"use client";

import React, { useMemo } from "react";
import { CheckSquare, RotateCcw, Sparkles } from "lucide-react";
import {
  buildNextDayAdaptedPlan,
  computeDayAdherencePct,
  hasRowAnyEntry,
  MEAL_SLOTS,
  type DailyChecklistRow,
  type MealSlot,
} from "@/lib/adherencePlanner";

interface Props {
  rows: DailyChecklistRow[];
  baseDailyTargetKcal: number;
  sex: "male" | "female";
  goal: "lose" | "maintain" | "gain";
  remainingDays: number;
  onToggleCheck: (dayIndex: number, key: MealSlot | "exercise") => void;
  onGenerateNextDay: (adaptedTargetKcal: number, swapFocus: string) => void;
  onResetTracker?: () => void;
}

const SLOTS: MealSlot[] = MEAL_SLOTS;

export function AdherenceTrackerTable({
  rows,
  baseDailyTargetKcal,
  sex,
  goal,
  remainingDays,
  onToggleCheck,
  onGenerateNextDay,
  onResetTracker,
}: Props) {
  const adapted = useMemo(
    () =>
      buildNextDayAdaptedPlan({
        history: rows,
        baseDailyTargetKcal,
        sex,
        goal,
        remainingDays,
      }),
    [rows, baseDailyTargetKcal, sex, goal, remainingDays]
  );

  const hasAnyLoggedDay = rows.some(hasRowAnyEntry);

  return (
    <section className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            <CheckSquare className="h-3.5 w-3.5" />
            Adaptif Uyum Takibi
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
            Günlük Program Takip Tablosu (5 Öğün + Spor)
          </h3>
          <p className="text-xs text-slate-500">
            Uyduğun 5 öğüne ve egzersize tik at; uyumsuzluk varsa sistem sonraki gün için dengeli yeni program üretir.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onResetTracker && (
            <button
              type="button"
              onClick={onResetTracker}
              className="inline-flex items-center gap-1.5 min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Takibi Sıfırla
            </button>
          )}
          <button
            type="button"
            onClick={() => onGenerateNextDay(adapted.nextDayTargetKcal, adapted.swapFocus)}
            className="inline-flex items-center gap-1.5 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Sonraki Günün Yeni Programını Oluştur ({adapted.nextDayTargetKcal} kcal)
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200/90">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-[#0F172A] text-slate-100">
            <tr>
              <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Gün</th>
              <th className="px-3.5 py-3 font-semibold whitespace-nowrap">Hedef</th>
              {SLOTS.map((slot) => (
                <th
                  key={slot}
                  className="px-2.5 py-3 font-semibold text-center whitespace-nowrap"
                >
                  {slot}
                </th>
              ))}
              <th className="px-2.5 py-3 font-semibold text-center whitespace-nowrap">
                Spor
              </th>
              <th className="px-3.5 py-3 font-semibold text-right whitespace-nowrap">
                Uyum
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {rows.map((row) => {
              const pct = computeDayAdherencePct(row);
              return (
                <tr key={row.dayIndex} className="hover:bg-slate-50/80 transition">
                  <td className="px-3.5 py-2.5 font-bold text-slate-900 whitespace-nowrap">
                    Gün {row.dayIndex}{" "}
                    <span className="text-[11px] font-normal font-mono text-slate-400">
                      {row.dateISO.slice(5)}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-700 whitespace-nowrap">
                    {row.targetKcal} kcal
                  </td>
                  {SLOTS.map((slot) => (
                    <td key={slot} className="px-2 py-2 text-center">
                      <label className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-emerald-50/70 cursor-pointer transition">
                        <input
                          type="checkbox"
                          checked={Boolean(row.checks[slot])}
                          onChange={() => onToggleCheck(row.dayIndex, slot)}
                          aria-label={`Gün ${row.dayIndex} ${slot}`}
                          className="h-4 w-4 accent-emerald-600 cursor-pointer"
                        />
                      </label>
                    </td>
                  ))}
                  <td className="px-2 py-2 text-center">
                    <label className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-emerald-50/70 cursor-pointer transition">
                      <input
                        type="checkbox"
                        checked={Boolean(row.checks.exercise)}
                        onChange={() => onToggleCheck(row.dayIndex, "exercise")}
                        aria-label={`Gün ${row.dayIndex} Spor`}
                        className="h-4 w-4 accent-emerald-600 cursor-pointer"
                      />
                    </label>
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-semibold whitespace-nowrap">
                    {hasRowAnyEntry(row) ? (
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-mono font-bold ${
                          pct >= 80
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : pct >= 40
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        %{pct}
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] text-slate-500">
                        Bekliyor
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div
        className={`rounded-2xl border p-3.5 text-xs text-slate-800 space-y-1 ${
          hasAnyLoggedDay
            ? "border-emerald-200 bg-emerald-50/60"
            : "border-slate-200 bg-slate-50/80"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`font-bold ${
              hasAnyLoggedDay ? "text-emerald-950" : "text-slate-800"
            }`}
          >
            {hasAnyLoggedDay
              ? `Adaptif Motor Önerisi — Gün ${adapted.nextDayIndex}: ${adapted.strategyLabel}`
              : "Adaptif Motor Durumu: Henüz veri girilmedi"}
          </span>
          {hasAnyLoggedDay && (
            <span className="text-[11px] font-mono text-emerald-900">
              Son Girilen Uyum: %{adapted.adherenceRatePct} · Taşınan Fark:{" "}
              {adapted.carryoverKcal > 0
                ? `+${adapted.carryoverKcal}`
                : adapted.carryoverKcal}{" "}
              kcal
            </span>
          )}
        </div>
        <p className="text-slate-700 leading-relaxed">{adapted.reason}</p>
      </div>
    </section>
  );
}
