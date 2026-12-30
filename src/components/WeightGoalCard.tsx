"use client";

import React from "react";
import { type GoalType, type WeightGoalPlan } from "@/lib/weightGoalEngine";
import { AlertTriangle, Calendar, Scale, TrendingDown } from "lucide-react";

interface WeightGoalCardProps {
  goal: GoalType;
  weightKg: number;
  plan: WeightGoalPlan;
  customTargetWeightKg: string;
  customDailyDeficitKcal: string;
  onChangeCustomTargetWeight: (val: string) => void;
  onChangeCustomDailyDeficit: (val: string) => void;
  onResetCustom: () => void;
}

export function WeightGoalCard({
  goal,
  weightKg,
  plan,
  customTargetWeightKg,
  customDailyDeficitKcal,
  onChangeCustomTargetWeight,
  onChangeCustomDailyDeficit,
  onResetCustom,
}: WeightGoalCardProps) {
  const hasCustom =
    customTargetWeightKg.trim() !== "" || customDailyDeficitKcal.trim() !== "";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 print-break-inside-avoid">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-start gap-2.5">
          <div className="p-2 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 shrink-0">
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Hedef Kilo ve Tahmini Program Süresi (7700 kcal/kg Modeli)
            </h3>
            <p className="text-xs text-slate-500">
              Sağlıklı VKİ aralığı (18,5–24,9):{" "}
              <strong className="text-slate-700">
                {plan.healthyWeightRangeKg.min}–{plan.healthyWeightRangeKg.max} kg
              </strong>{" "}
              · Önerilen hedef:{" "}
              <strong className="text-emerald-700">
                {plan.recommendedTargetWeightKg} kg
              </strong>
            </p>
          </div>
        </div>

        {hasCustom && (
          <button
            type="button"
            onClick={onResetCustom}
            className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 transition"
          >
            Otomatik Hesaba Dön
          </button>
        )}
      </div>

      {/* İsteğe Bağlı Özel Hedef Girişleri */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="block text-xs">
          <span className="font-medium text-slate-600">
            Özel Hedef Kilo (kg, isteğe bağlı)
          </span>
          <input
            type="number"
            min={30}
            max={250}
            step="0.5"
            placeholder={`${plan.recommendedTargetWeightKg}`}
            value={customTargetWeightKg}
            onChange={(e) => onChangeCustomTargetWeight(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 outline-none"
          />
        </label>

        <label className="block text-xs">
          <span className="font-medium text-slate-600">
            Günlük Kalori Açığı (kcal, isteğe bağlı)
          </span>
          <input
            type="number"
            min={0}
            max={1200}
            step="50"
            placeholder={`${plan.dailyDeficitKcal}`}
            value={customDailyDeficitKcal}
            onChange={(e) => onChangeCustomDailyDeficit(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 outline-none"
          />
        </label>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-col justify-center">
          <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
            <TrendingDown className="h-3.5 w-3.5 text-teal-600" />
            Düşülecek Kilo / Haftalık Hız
          </span>
          <div className="text-base font-bold text-slate-900 mt-0.5">
            {plan.weightToLoseKg} kg{" "}
            <span className="text-xs font-medium text-slate-500">
              (Mevcut: {weightKg} kg)
            </span>
          </div>
          <div className="text-[11px] text-teal-700 font-medium">
            {goal === "lose"
              ? `~${plan.estimatedWeeklyLossKg} kg / hafta (${plan.dailyDeficitKcal} kcal/gün açık)`
              : goal === "gain"
                ? "Hedef: kas/kilo kazanımı"
                : "Hedef: mevcut formu koruma"}
          </div>
        </div>

        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex flex-col justify-center">
          <span className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            Tahmini Program Süresi
          </span>
          {goal === "lose" && plan.estimatedDays > 0 ? (
            <>
              <div className="text-base font-bold text-emerald-950 mt-0.5">
                {plan.estimatedDays} gün{" "}
                <span className="text-xs font-medium text-emerald-700">
                  (~{plan.estimatedWeeks} hafta)
                </span>
              </div>
              <div className="text-[11px] text-emerald-800">
                Tahmini bitiş: {plan.estimatedCompletionDate}
              </div>
            </>
          ) : (
            <>
              <div className="text-sm font-bold text-emerald-900 mt-0.5">
                {goal === "lose" ? "0 gün (aralık içinde)" : "Süre sınırı yok"}
              </div>
              <div className="text-[11px] text-emerald-700">
                VKİ: {plan.currentBmi} ({plan.bmiCategory})
              </div>
            </>
          )}
        </div>
      </div>

      {/* Güvenlik Uyarısı */}
      {plan.safetyWarning && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{plan.safetyWarning}</span>
        </div>
      )}

      {/* Özet Satırı */}
      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
        <span>BMH: {plan.bmrKcal} kcal</span>
        <span>TDEE: {plan.tdeeKcal} kcal</span>
        <span>Güvenli günlük hedef: {plan.dailyTargetKcal} kcal</span>
        <span className="font-mono">
          Süre = ⌈Δm × 7700 / günlük açık⌉
        </span>
      </div>
    </section>
  );
}
