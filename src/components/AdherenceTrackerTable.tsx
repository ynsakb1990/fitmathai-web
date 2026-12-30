"use client";

import React, { useMemo } from "react";
import {
  buildNextDayAdaptedPlan,
  computeDayAdherencePct,
  hasRowAnyEntry,
  type DailyChecklistRow,
  type MealSlot,
} from "@/lib/adherencePlanner";

interface Props {
  rows: DailyChecklistRow[];
  baseDailyTargetKcal: number;
  sex: "male" | "female";
  goal: "lose" | "maintain" | "gain";
  remainingDays: number;
  profileChangedWarning?: boolean;
  onToggleCheck: (dayIndex: number, key: MealSlot | "exercise") => void;
  onGenerateNextDay: (adaptedTargetKcal: number, swapFocus: string) => void;
  onResetTracker?: () => void;
}

const SLOTS: MealSlot[] = ["Kahvaltı", "Öğle", "Akşam", "Ara Öğün"];

export function AdherenceTrackerTable({
  rows,
  baseDailyTargetKcal,
  sex,
  goal,
  remainingDays,
  profileChangedWarning = false,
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
            Günlük Program Takip Tablosu
          </h3>
          <p className="text-xs text-slate-500">
            Uyduğun öğün ve egzersizlere tik at; uyumsuzluk varsa sistem sonraki gün için yeni program üretir.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onResetTracker && (
            <button
              type="button"
              onClick={onResetTracker}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Yeni Kişi İçin Takibi Sıfırla
            </button>
          )}
          <button
            type="button"
            onClick={() => onGenerateNextDay(adapted.nextDayTargetKcal, adapted.swapFocus)}
            className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
          >
            Sonraki Günün Yeni Programını Oluştur ({adapted.nextDayTargetKcal} kcal)
          </button>
        </div>
      </div>

      {profileChangedWarning && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          <span>
            Profil veya hedef kalori değişti. Tiklenmemiş günlerin hedefi{" "}
            <strong>{baseDailyTargetKcal} kcal</strong> olarak güncellendi.
          </span>
          {onResetTracker && (
            <button
              type="button"
              onClick={onResetTracker}
              className="rounded-lg border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 transition"
            >
              Takibi Sıfırla
            </button>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 text-slate-700">
            <tr>
              <th className="px-3 py-2 font-semibold">Gün</th>
              <th className="px-3 py-2 font-semibold">Hedef</th>
              {SLOTS.map((slot) => (
                <th key={slot} className="px-2 py-2 font-semibold text-center">
                  {slot}
                </th>
              ))}
              <th className="px-2 py-2 font-semibold text-center">Spor</th>
              <th className="px-3 py-2 font-semibold text-right">Uyum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => {
              const pct = computeDayAdherencePct(row);
              return (
                <tr key={row.dayIndex} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2 font-medium text-slate-900 whitespace-nowrap">
                    Gün {row.dayIndex}{" "}
                    <span className="text-[11px] text-slate-400">{row.dateISO.slice(5)}</span>
                  </td>
                  <td className="px-3 py-2 text-slate-700 whitespace-nowrap">
                    {row.targetKcal} kcal
                  </td>
                  {SLOTS.map((slot) => (
                    <td key={slot} className="px-2 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={row.checks[slot]}
                        onChange={() => onToggleCheck(row.dayIndex, slot)}
                        aria-label={`Gün ${row.dayIndex} ${slot}`}
                        className="h-4 w-4 accent-emerald-700 cursor-pointer"
                      />
                    </td>
                  ))}
                  <td className="px-2 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={row.checks.exercise}
                      onChange={() => onToggleCheck(row.dayIndex, "exercise")}
                      aria-label={`Gün ${row.dayIndex} Spor`}
                      className="h-4 w-4 accent-emerald-700 cursor-pointer"
                    />
                  </td>
                  <td className="px-3 py-2 text-right font-semibold whitespace-nowrap">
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
