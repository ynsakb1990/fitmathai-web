"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Droplets,
  Dumbbell,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  TrendingDown,
} from "lucide-react";
import {
  computeDayAdherencePct,
  estimateActualKcalFromChecks,
  type DailyChecklistRow,
} from "@/lib/adherencePlanner";
import type { MathPlan } from "@/types";

export interface WeeklyMeasurement {
  id: string;
  dateISO: string;
  weightKg: number;
  waistCm?: number;
  adherencePct: number;
  exerciseDone: boolean;
}

interface WellnessDashboardProps {
  profileKey: string;
  mathPlan: MathPlan;
  activeTrackerRow?: DailyChecklistRow;
}

const WATER_STORAGE_PREFIX = "fitmathai_water_v1:";
const WEEKLY_STORAGE_PREFIX = "fitmathai_weekly_v1:";

function getTodayISO(): string {
  const now = new Date();
  const yy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function WellnessDashboard({
  profileKey,
  mathPlan,
  activeTrackerRow,
}: WellnessDashboardProps) {
  const waterKey = `${WATER_STORAGE_PREFIX}${profileKey}`;
  const weeklyKey = `${WEEKLY_STORAGE_PREFIX}${profileKey}`;

  const [waterMl, setWaterMl] = useState(0);
  const [measurements, setMeasurements] = useState<WeeklyMeasurement[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  const [inputWeight, setInputWeight] = useState("");
  const [inputWaist, setInputWaist] = useState("");

  useEffect(() => {
    try {
      const w = window.localStorage.getItem(waterKey);
      setWaterMl(w ? Math.max(0, Number(w) || 0) : 0);
      const m = window.localStorage.getItem(weeklyKey);
      if (m) {
        const parsed = JSON.parse(m) as unknown;
        setMeasurements(Array.isArray(parsed) ? (parsed as WeeklyMeasurement[]) : []);
      } else {
        setMeasurements([]);
      }
    } catch {
      setWaterMl(0);
      setMeasurements([]);
    } finally {
      setLoadedKey(profileKey);
    }
  }, [waterKey, weeklyKey, profileKey]);

  useEffect(() => {
    if (loadedKey !== profileKey) return;
    try {
      window.localStorage.setItem(waterKey, String(waterMl));
      window.localStorage.setItem(weeklyKey, JSON.stringify(measurements));
    } catch {
      // storage doluysa atla
    }
  }, [waterMl, measurements, waterKey, weeklyKey, loadedKey, profileKey]);

  const targetKcal = mathPlan.targetCalories;
  const consumedKcal = useMemo(() => {
    if (!activeTrackerRow) return 0;
    return activeTrackerRow.actualKcal > 0
      ? activeTrackerRow.actualKcal
      : estimateActualKcalFromChecks(activeTrackerRow);
  }, [activeTrackerRow]);
  const remainingKcal = Math.max(0, targetKcal - consumedKcal);
  const intakeRatio = targetKcal > 0 ? Math.min(1, consumedKcal / targetKcal) : 0;

  const waterTargetMl = Math.round(mathPlan.waterLiters * 1000);
  const waterPct =
    waterTargetMl > 0 ? Math.min(100, Math.round((waterMl / waterTargetMl) * 100)) : 0;

  const exerciseDone = Boolean(activeTrackerRow?.checks.exercise);
  const adherencePct = activeTrackerRow ? computeDayAdherencePct(activeTrackerRow) : 0;

  const handleAddMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    const weightKg = Number(inputWeight);
    if (!Number.isFinite(weightKg) || weightKg < 25 || weightKg > 300) return;
    const waistVal = inputWaist ? Number(inputWaist) : undefined;
    const entry: WeeklyMeasurement = {
      id: `${Date.now()}`,
      dateISO: getTodayISO(),
      weightKg: Number(weightKg.toFixed(1)),
      waistCm:
        waistVal && Number.isFinite(waistVal) && waistVal >= 40 && waistVal <= 200
          ? Number(waistVal.toFixed(1))
          : undefined,
      adherencePct,
      exerciseDone,
    };
    setMeasurements((prev) => [...prev, entry]);
    setInputWeight("");
    setInputWaist("");
  };

  // Trend analizi: tek ölçüme göre kalori DEĞİŞTİRMEZ
  const trendNote = useMemo(() => {
    if (measurements.length < 4) {
      return `Trend değerlendirmesi için en az 4 kayıt gerekir (${measurements.length}/4). Tek bir kilo ölçümüne göre kalori değiştirilmez.`;
    }
    const first = measurements[0].weightKg;
    const last = measurements[measurements.length - 1].weightKg;
    const diff = Number((last - first).toFixed(1));
    return `Kayıtlı ${measurements.length} ölçümdeki net değişim: ${
      diff > 0 ? `+${diff}` : diff
    } kg. Kalori ayarı yalnızca çok haftalık trend + uyum verisiyle güvenli aralıkta yapılmalıdır.`;
  }, [measurements]);

  // SVG çizgi grafiği koordinatları (gerçek kullanıcı verisi)
  const chartPoints = useMemo(() => {
    if (measurements.length < 2) return null;
    const weights = measurements.map((m) => m.weightKg);
    const minW = Math.min(...weights) - 0.5;
    const maxW = Math.max(...weights) + 0.5;
    const span = Math.max(0.5, maxW - minW);
    const W = 520;
    const H = 140;
    const padX = 28;
    const padY = 18;
    const pts = measurements.map((m, idx) => {
      const x =
        padX + (idx / Math.max(1, measurements.length - 1)) * (W - padX * 2);
      const y = H - padY - ((m.weightKg - minW) / span) * (H - padY * 2);
      return { x, y, label: m.dateISO.slice(5), value: m.weightKg };
    });
    const polyline = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    return { W, H, pts, polyline, minW, maxW };
  }, [measurements]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Activity className="h-5 w-5 text-emerald-600" />
            Canlı Günlük Dashboard ve Haftalık Takip
          </h3>
          <p className="text-xs text-slate-500">
            Tüm metrikler yalnızca sizin girdiğiniz gerçek kayıt ve tiklerden hesaplanır (sabit demo verisi yoktur).
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
          Günlük Uyum: %{adherencePct}
        </span>
      </div>

      {/* Üst Metrik Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Kalori Özeti */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
            <span>Kalori Takibi</span>
            <Flame className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-lg font-extrabold text-slate-900 font-mono">
            {consumedKcal} <span className="text-xs font-medium text-slate-500">/ {targetKcal} kcal</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white overflow-hidden border border-emerald-200/70">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all"
              style={{ width: `${Math.min(100, Math.round(intakeRatio * 100))}%` }}
            />
          </div>
          <div className="text-[11px] text-emerald-900">
            Kalan: <strong>{remainingKcal} kcal</strong>
          </div>
        </div>

        {/* Makro İlerlemesi */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5">
          <div className="text-xs font-semibold text-slate-700">
            Makro İlerlemesi (Tahmini)
          </div>
          {[
            {
              label: "Protein",
              val: Math.round(mathPlan.targetMacros.protein * intakeRatio),
              tgt: mathPlan.targetMacros.protein,
              bar: "bg-emerald-500",
            },
            {
              label: "Karb",
              val: Math.round(mathPlan.targetMacros.carbs * intakeRatio),
              tgt: mathPlan.targetMacros.carbs,
              bar: "bg-sky-500",
            },
            {
              label: "Yağ",
              val: Math.round(mathPlan.targetMacros.fat * intakeRatio),
              tgt: mathPlan.targetMacros.fat,
              bar: "bg-amber-500",
            },
          ].map((m) => (
            <div key={m.label} className="space-y-0.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-600">{m.label}</span>
                <span className="font-mono font-semibold text-slate-800">
                  {m.val} / {m.tgt} g
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full rounded-full ${m.bar} transition-all`}
                  style={{
                    width: `${m.tgt > 0 ? Math.min(100, Math.round((m.val / m.tgt) * 100)) : 0}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Su Takibi */}
        <div className="rounded-xl border border-cyan-200 bg-cyan-50/60 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-cyan-900">
            <span>Günlük Su Takibi</span>
            <Droplets className="h-4 w-4 text-cyan-600" />
          </div>
          <div className="text-lg font-extrabold text-slate-900 font-mono">
            {(waterMl / 1000).toFixed(2)} <span className="text-xs font-medium text-slate-500">/ {mathPlan.waterLiters} L</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white overflow-hidden border border-cyan-200">
            <div
              className="h-full rounded-full bg-cyan-600 transition-all"
              style={{ width: `${waterPct}%` }}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setWaterMl((w) => Math.max(0, w - 250))}
              aria-label="250 ml çıkar"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-300 bg-white text-cyan-900 hover:bg-cyan-100"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setWaterMl((w) => w + 250)}
              className="flex-1 inline-flex h-7 items-center justify-center gap-1 rounded-lg bg-cyan-600 text-[11px] font-semibold text-white hover:bg-cyan-700"
            >
              <Plus className="h-3.5 w-3.5" />
              250 ml
            </button>
            <button
              type="button"
              onClick={() => setWaterMl(0)}
              aria-label="Suyu sıfırla"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Egzersiz Takibi */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>Bugünkü Egzersiz</span>
            <Dumbbell className="h-4 w-4 text-emerald-600" />
          </div>
          <div>
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                exerciseDone
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {exerciseDone ? "Tamamlandı ✓" : "Bekliyor"}
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            Takip tablosundaki <strong>Spor</strong> tiki ile senkron çalışır.
          </p>
        </div>
      </div>

      {/* Haftalık Kilo & Bel Çevresi Kayıt Formu ve Grafik */}
      <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <TrendingDown className="h-4 w-4 text-emerald-600" />
            Haftalık Kilo & Bel Çevresi Grafiği
          </h4>
          {measurements.length > 0 && (
            <button
              type="button"
              onClick={() => setMeasurements([])}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-3 w-3" />
              Kayıtları Temizle
            </button>
          )}
        </div>

        <form onSubmit={handleAddMeasurement} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="number"
            step="0.1"
            min={25}
            max={300}
            required
            placeholder="Kilo (kg)"
            value={inputWeight}
            onChange={(e) => setInputWeight(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500"
          />
          <input
            type="number"
            step="0.1"
            min={40}
            max={200}
            placeholder="Bel çevresi cm (opsiyonel)"
            value={inputWaist}
            onChange={(e) => setInputWaist(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
          >
            Ölçüm Kaydet
          </button>
        </form>

        <p className="text-[11px] text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2">
          {trendNote}
        </p>

        {chartPoints ? (
          <div className="w-full overflow-x-auto rounded-xl border border-slate-200 bg-white p-3">
            <svg
              viewBox={`0 0 ${chartPoints.W} ${chartPoints.H}`}
              className="w-full h-36 min-w-[300px]"
              role="img"
              aria-label="Haftalık kilo grafiği"
            >
              <polyline
                fill="none"
                stroke="#059669"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chartPoints.polyline}
              />
              {chartPoints.pts.map((p, i) => (
                <g key={i}>
                  <circle cx={p.x} cy={p.y} r="4" fill="#047857" />
                  <text
                    x={p.x}
                    y={p.y - 8}
                    textAnchor="middle"
                    className="fill-slate-700 text-[10px] font-semibold"
                  >
                    {p.value}
                  </text>
                  <text
                    x={p.x}
                    y={chartPoints.H - 4}
                    textAnchor="middle"
                    className="fill-slate-400 text-[9px]"
                  >
                    {p.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-5 text-center text-xs text-slate-500">
            Grafik çizimi için en az <strong>2 gerçek kilo ölçümü</strong> ekleyin.
          </div>
        )}
      </div>
    </section>
  );
}
