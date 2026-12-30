"use client";

import React from "react";
import { Calendar, Flame, Scale, Target } from "lucide-react";
import type { WeightGoalPlan } from "@/lib/weightGoalPlanner";

interface Props {
  plan: WeightGoalPlan;
  currentWeightKg: number;
}

export function WeightGoalSummaryCard({ plan, currentWeightKg }: Props) {
  return (
    <section className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            <Target className="h-3.5 w-3.5" />
            7700 kcal/kg Enerji Dengesi Projeksiyonu
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
            Sağlıklı Hedef Kilo ve Program Süresi
          </h3>
          <p className="text-xs text-slate-500">
            VKİ: <strong className="text-slate-700">{plan.currentBmi}</strong> ({plan.bmiCategory}) · Sağlıklı aralık:{" "}
            <strong className="text-slate-700">
              {plan.healthyWeightRangeKg.min}–{plan.healthyWeightRangeKg.max} kg
            </strong>
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-1.5 text-xs font-bold text-emerald-300 shadow-sm font-mono">
          Hedef: {plan.dailyTargetKcal} kcal/gün
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="rounded-2xl bg-slate-50/80 p-3.5 border border-slate-200/70 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
            <Scale className="h-3.5 w-3.5 text-emerald-600" />
            Hedef Farkı
          </div>
          <div className="text-lg font-extrabold text-slate-900 font-mono">
            {plan.weightToLoseKg} kg
          </div>
          <div className="text-[11px] text-slate-500">
            {currentWeightKg} → {plan.recommendedTargetWeightKg} kg
          </div>
        </div>

        <div className="rounded-2xl bg-slate-50/80 p-3.5 border border-slate-200/70 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
            <Calendar className="h-3.5 w-3.5 text-sky-600" />
            Program Süresi
          </div>
          <div className="text-lg font-extrabold text-slate-900 font-mono">
            {plan.estimatedDays} gün
          </div>
          <div className="text-[11px] text-slate-500">≈ {plan.estimatedWeeks} hafta</div>
        </div>

        <div className="rounded-2xl bg-slate-50/80 p-3.5 border border-slate-200/70 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            Günlük Fark
          </div>
          <div className="text-lg font-extrabold text-slate-900 font-mono">
            {plan.dailyDeficitKcal} kcal
          </div>
          <div className="text-[11px] text-slate-500">
            Haftalık ~{plan.estimatedWeeklyLossKg} kg
          </div>
        </div>

        <div className="rounded-2xl bg-emerald-50/70 p-3.5 border border-emerald-200/80 space-y-1">
          <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
            <Target className="h-3.5 w-3.5 text-emerald-600" />
            Tahmini Bitiş
          </div>
          <div className="text-base font-extrabold text-emerald-950 font-mono">
            {plan.estimatedCompletionDate}
          </div>
          <div className="text-[11px] text-emerald-700">Matematiksel tahmin</div>
        </div>
      </div>

      {plan.safetyWarning && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950">
          {plan.safetyWarning}
        </div>
      )}
    </section>
  );
}
