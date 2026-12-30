"use client";

import React from "react";
import type { WeightGoalPlan } from "@/lib/weightGoalPlanner";

interface Props {
  plan: WeightGoalPlan;
  currentWeightKg: number;
}

export function WeightGoalSummaryCard({ plan, currentWeightKg }: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Sağlıklı Hedef Kilo ve Program Süresi
          </h3>
          <p className="text-xs text-slate-500">
            VKİ: {plan.currentBmi} ({plan.bmiCategory}) · Sağlıklı aralık:{" "}
            {plan.healthyWeightRangeKg.min}–{plan.healthyWeightRangeKg.max} kg
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 border border-emerald-200">
          Günlük Hedef: {plan.dailyTargetKcal} kcal
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
          <div className="text-slate-500">Düşülmesi Gereken</div>
          <div className="mt-0.5 text-base font-bold text-slate-900">
            {plan.weightToLoseKg} kg
          </div>
          <div className="text-[11px] text-slate-500">
            {currentWeightKg} → {plan.recommendedTargetWeightKg} kg
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
          <div className="text-slate-500">Program Süresi</div>
          <div className="mt-0.5 text-base font-bold text-slate-900">
            {plan.estimatedDays} gün
          </div>
          <div className="text-[11px] text-slate-500">≈ {plan.estimatedWeeks} hafta</div>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
          <div className="text-slate-500">Günlük Açık</div>
          <div className="mt-0.5 text-base font-bold text-slate-900">
            {plan.dailyDeficitKcal} kcal
          </div>
          <div className="text-[11px] text-slate-500">
            Haftalık ~{plan.estimatedWeeklyLossKg} kg
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
          <div className="text-slate-500">Tahmini Bitiş</div>
          <div className="mt-0.5 text-sm font-bold text-slate-900">
            {plan.estimatedCompletionDate}
          </div>
          <div className="text-[11px] text-slate-500">7700 kcal/kg modeli</div>
        </div>
      </div>

      {plan.safetyWarning && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {plan.safetyWarning}
        </div>
      )}
    </section>
  );
}
