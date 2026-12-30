"use client";

import React, { useMemo } from "react";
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
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Günlük Program Takip Tablosu (5 Öğün + Spor)
          </h3>
          <p className="text-xs text-slate-500">
            Uyduğun 5 öğüne ve egzersize tik at; uyumsuzluk varsa sistem sonraki gün için yeni program üretir.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onResetTracker && (
            <button
              type="button"
              onClick={onResetTracker}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Takibi Sıfırla
            </button>
          )}
          <button
            type="button"
            onClick={() => onGenerateNextDay(adapted.nextDayTargetKcal, adapted.swapFocus)}
            className="min-h-[40px] rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
          >
            Sonraki Günün Yeni Programını Oluştur ({adapted.nextDayTargetKcal} kcal)
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 text-slate-700">
            <tr>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Gün</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Hedef</th>
              {SLOTS.map((slot) => (
                <th
                  key={slot}
                  className="px-2 py-2.5 font-semibold text-center whitespace-nowrap"
                >
                  {slot}
                </th>
              ))}
              <th className="px-2 py-2.5 font-semibold text-center whitespace-nowrap">
                Spor
              </th>
              <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">
                Uyum
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => {
              const pct = computeDayAdherencePct(row);
              return (
                <tr key={row.dayIndex} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                    Gün {row.dayIndex}{" "}
                    <span className="text-[11px] text-slate-400">{row.dateISO.slice(5)}</span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">
                    {row.targetKcal} kcal
                  </td>
                  {SLOTS.map((slot) => (
                    <td key={slot} className="px-2 py-2.5 text-center">
                      <label className="inline-flex h-9 w-9 items-center justify-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(row.checks[slot])}
                          onChange={() => onToggleCheck(row.dayIndex, slot)}
                          aria-label={`Gün ${row.dayIndex} ${slot}`}
                          className="h-4 w-4 accent-emerald-700 cursor-pointer"
                        />
                      </label>
                    </td>
                  ))}
                  <td className="px-2 py-2.5 text-center">
                    <label className="inline-flex h-9 w-9 items-center justify-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(row.checks.exercise)}
                        onChange={() => onToggleCheck(row.dayIndex, "exercise")}
                        aria-label={`Gün ${row.dayIndex} Spor`}
                        className="h-4 w-4 accent-emerald-700 cursor-pointer"
                      />
                    </label>
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                    {hasRowAnyEntry(row) ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] ${
                          pct >= 80
                            ? "bg-emerald-50 text-emerald-700"
                            : pct >= 40
                              ? "bg-amber-50 text-amber-800"
                              : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        %{pct}
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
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
        className={`rounded-xl border p-3 text-xs text-slate-800 space-y-1 ${
          hasAnyLoggedDay
            ? "border-sky-200 bg-sky-50/70"
            : "border-slate-200 bg-slate-50/80"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`font-semibold ${
              hasAnyLoggedDay ? "text-sky-950" : "text-slate-800"
            }`}
          >
            {hasAnyLoggedDay
              ? `Adaptif Motor Önerisi — Gün ${adapted.nextDayIndex}: ${adapted.strategyLabel}`
              : "Adaptif Motor Durumu: Henüz veri girilmedi"}
          </span>
          {hasAnyLoggedDay && (
            <span className="text-[11px] text-sky-900">
              Son Girilen Uyum: %{adapted.adherenceRatePct} · Taşınan Fark:{" "}
              {adapted.carryoverKcal > 0
                ? `+${adapted.carryoverKcal}`
                : adapted.carryoverKcal}{" "}
              kcal
            </span>
          )}
        </div>
        <p className="text-slate-700">{adapted.reason}</p>
      </div>
    </section>
  );
}
