"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FlaskConical,
  Lock,
  Play,
  ShieldCheck,
  Sigma,
  XCircle,
} from "lucide-react";
import { ALL_RECIPES } from "@/data/recipes";
import {
  RESEARCH_FORMULAS,
  runResearchBenchmarkSuite,
  serializeSyntheticReportJSON,
  SYNTHETIC_BENCHMARK_PROFILES,
  type ResearchBenchmarkSuiteReport,
  type ScenarioBenchmarkResult,
} from "@/lib/researchAnalytics";

/**
 * TÜBİTAK 2204-A Araştırma & Algoritma Performans Analiz Modülü.
 *
 * KATI VERİ AYRIMI:
 * - Bu bileşen dışarıdan hiçbir gerçek kullanıcı profili prop'u ALMAZ.
 * - Tarayıcı depolamasındaki veya form durumundaki kişisel sağlık bilgilerini OKUMAZ, KAYDETMEZ, DIŞA AKTARMAZ.
 * - Tüm ölçümler yalnızca sabit sentetik test profilleri (SYNTHETIC_BENCHMARK_PROFILES) ile çalıştırılır.
 */
export function ResearchAnalyticsModule() {
  const [isOpen, setIsOpen] = useState(false);
  const [report, setReport] = useState<ResearchBenchmarkSuiteReport | null>(null);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    SYNTHETIC_BENCHMARK_PROFILES[0]?.id ?? ""
  );
  const [showFormulas, setShowFormulas] = useState(true);

  const handleRunSuite = () => {
    const next = runResearchBenchmarkSuite(ALL_RECIPES, SYNTHETIC_BENCHMARK_PROFILES);
    setReport(next);
    if (!selectedScenarioId && next.scenarios[0]) {
      setSelectedScenarioId(next.scenarios[0].scenario.id);
    }
  };

  const handleToggleOpen = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next && !report) {
        const computed = runResearchBenchmarkSuite(
          ALL_RECIPES,
          SYNTHETIC_BENCHMARK_PROFILES
        );
        setReport(computed);
      }
      return next;
    });
  };

  const handleExportSyntheticJson = () => {
    if (!report) return;
    const json = serializeSyntheticReportJSON(report);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fitmathai-sentetik-arastirma-raporu-${report.generatedAtISO.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeScenario: ScenarioBenchmarkResult | null = useMemo(() => {
    if (!report) return null;
    return (
      report.scenarios.find((s) => s.scenario.id === selectedScenarioId) ??
      report.scenarios[0] ??
      null
    );
  }, [report, selectedScenarioId]);

  const maxMapeForChart = useMemo(() => {
    if (!report) return 30;
    const vals = [
      report.aggregate.beforeMapeCaloriesPct,
      report.aggregate.afterMapeCaloriesPct,
      report.aggregate.beforeMapeProteinPct,
      report.aggregate.afterMapeProteinPct,
      report.aggregate.beforeMapeCarbsPct,
      report.aggregate.afterMapeCarbsPct,
      report.aggregate.beforeMapeFatPct,
      report.aggregate.afterMapeFatPct,
      ...(activeScenario
        ? [
            activeScenario.beforeSummary.mapeCaloriesPct,
            activeScenario.afterSummary.mapeCaloriesPct,
            activeScenario.beforeSummary.mapeProteinPct,
            activeScenario.afterSummary.mapeProteinPct,
            activeScenario.beforeSummary.mapeCarbsPct,
            activeScenario.afterSummary.mapeCarbsPct,
            activeScenario.beforeSummary.mapeFatPct,
            activeScenario.afterSummary.mapeFatPct,
          ]
        : []),
    ];
    return Math.max(25, Math.ceil(Math.max(...vals, 20) / 5) * 5);
  }, [report, activeScenario]);

  return (
    <section
      id="arastirma"
      aria-label="Araştırma ve Algoritma Performans Analiz Modülü"
      className="scroll-mt-24 rounded-3xl border border-slate-200/90 bg-white shadow-card overflow-hidden"
    >
      {/* Üst Bilimsel Dashboard Başlık Çubuğu */}
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-expanded={isOpen}
        className="flex flex-wrap w-full items-center justify-between gap-4 px-5 sm:px-6 py-5 min-h-[64px] text-left bg-gradient-to-r from-[#0B1324] via-[#132238] to-[#064E3B] hover:brightness-105 text-white transition"
      >
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 shadow-sm">
            <BarChart3 className="h-5 w-5" />
          </span>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                Araştırma &amp; Algoritma Performans Analiz Modülü
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                <FlaskConical className="h-3 w-3" />
                TÜBİTAK 2204-A · Sentetik Benchmark
              </span>
            </div>
            <p className="text-xs text-slate-300">
              200 tariflik havuzda 6 sentetik test profili × 7 gün (42 gün-plan) için alerji eleme, makro sapma, optimizasyon iyileşmesi ve süre analizi.
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 min-h-[42px] shrink-0 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-bold text-white shadow-sm ml-auto">
          {isOpen ? (
            <>
              Modülü Gizle <ChevronUp className="h-4 w-4" />
            </>
          ) : (
            <>
              Analizi Aç &amp; Çalıştır <ChevronDown className="h-4 w-4" />
            </>
          )}
        </span>
      </button>

      {isOpen && report && (
        <div className="border-t border-slate-200 p-4 sm:p-6 space-y-6">
          {/* Veri Ayrımı ve Gizlilik Güvencesi Şeridi */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950">
            <div className="flex items-start gap-2">
              <Lock className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong>Sıkı Veri Ayrımı Aktif (Sentetik Test Verileri):</strong> Bu modül
                yalnızca önceden tanımlı <strong>{report.totalScenarios} anonim sentetik test profiliyle</strong>{" "}
                çalışır. Gerçek kullanıcıların boy/kilo/alerji/hastalık bilgileri okunmaz,
                kaydedilmez ve dışarı aktarılmaz.
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRunSuite}
                className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white transition"
              >
                <Play className="h-3.5 w-3.5" />
                Benchmark&apos;ı Yeniden Çalıştır
              </button>
              <button
                type="button"
                onClick={handleExportSyntheticJson}
                className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition"
              >
                <Download className="h-3.5 w-3.5" />
                Sentetik Rapor (JSON)
              </button>
            </div>
          </div>

          {/* 8 Temel Araştırma Özeti KPI Kartları */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">
                1–2. Ortalama Uygun / Elenen Havuz
              </div>
              <div className="text-lg font-extrabold text-slate-900 font-mono">
                {report.aggregate.avgEligiblePoolSize}{" "}
                <span className="text-xs font-medium text-emerald-700">uygun</span> /{" "}
                {report.aggregate.avgExcludedCount}{" "}
                <span className="text-xs font-medium text-rose-700">elendi</span>
              </div>
              <div className="text-[11px] text-slate-500">
                Toplam havuz: {report.totalRecipesInPool} benzersiz tarif
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-emerald-800">
                5. Optimizasyon Skor İyileşmesi (I_skor)
              </div>
              <div className="text-lg font-extrabold text-emerald-900 font-mono">
                %{report.aggregate.overallScoreImprovementPct} iyileşme
              </div>
              <div className="text-[11px] text-emerald-800">
                Ortalama skor: {report.aggregate.beforeScoreMean} →{" "}
                <strong>{report.aggregate.afterScoreMean}</strong> (düşük = iyi)
              </div>
            </div>

            <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-sky-900">
                6. 7 Günlük Başarı Oranı (42 Gün-Plan)
              </div>
              <div className="text-lg font-extrabold text-sky-950 font-mono">
                %{report.aggregate.beforeSuccessRatePct} → %{report.aggregate.afterSuccessRatePct}
              </div>
              <div className="text-[11px] text-sky-800">
                Başarısız plan: {report.aggregate.beforeFailedPlanCount} →{" "}
                <strong>{report.aggregate.afterFailedPlanCount}</strong> (sınır stres testi dahil)
              </div>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-1">
              <div className="text-[11px] font-semibold text-indigo-900 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                7–8. Porsiyon Uyumu &amp; Süre
              </div>
              <div className="text-lg font-extrabold text-indigo-950 font-mono">
                %{report.aggregate.portionBoundsCompliancePct} sınır ·{" "}
                {report.aggregate.avgOptimizationMsPerPlan} ms/plan
              </div>
              <div className="text-[11px] text-indigo-800">
                Doğal (kırpılmayan): %{report.aggregate.naturalUnclampedPct} · Toplam:{" "}
                {report.aggregate.totalOptimizationMs} ms
              </div>
            </div>
          </div>

          {/* GRAFİK 1 & GRAFİK 2 (Yan Yana Masaüstü, Alt Alta Mobil) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* GRAFİK 1: Alerji ve Kısıtlarına Göre Uygun vs Elenen Tarif Havuzu */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Grafik 1 · Senaryo Bazlı Tarif Havuzu (Uygun vs Elenen)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Analiz 1 &amp; 2: Her sentetik senaryoda 200 tariften kaçının güvenli havuzda kaldığı (yeşil) ve kaçının elendiği (kırmızı).
                </p>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 520 225"
                  className="w-full min-w-[340px] h-auto"
                  role="img"
                  aria-label="Senaryo bazlı uygun ve elenen tarif havuzu grafiği"
                >
                  {report.scenarios.map((s, idx) => {
                    const y = 16 + idx * 33;
                    const barX = 60;
                    const maxW = 340;
                    const eligibleW = (s.filterStats.eligibleCount / 200) * maxW;
                    const excludedW = (s.filterStats.excludedCount / 200) * maxW;
                    return (
                      <g key={s.scenario.id}>
                        <text
                          x={6}
                          y={y + 14}
                          className="fill-slate-700 text-[11px] font-bold"
                        >
                          {s.scenario.code}
                        </text>
                        <rect
                          x={barX}
                          y={y}
                          width={eligibleW}
                          height={20}
                          rx={4}
                          fill="#10b981"
                        />
                        {excludedW > 0 && (
                          <rect
                            x={barX + eligibleW}
                            y={y}
                            width={excludedW}
                            height={20}
                            rx={4}
                            fill="#f43f5e"
                          />
                        )}
                        <text
                          x={barX + maxW + 8}
                          y={y + 14}
                          className="fill-slate-700 text-[10px] font-mono font-semibold"
                        >
                          {s.filterStats.eligibleCount}/{s.filterStats.excludedCount} (%{s.filterStats.exclusionRatePct})
                        </text>
                      </g>
                    );
                  })}
                  {/* Açıklama */}
                  <g transform="translate(60, 212)">
                    <rect x={0} y={-8} width={10} height={10} rx={2} fill="#10b981" />
                    <text x={15} y={1} className="fill-slate-600 text-[10px]">
                      Uygun Havuz (N_uygun)
                    </text>
                    <rect x={150} y={-8} width={10} height={10} rx={2} fill="#f43f5e" />
                    <text x={165} y={1} className="fill-slate-600 text-[10px]">
                      Elenen (N_elenen · Eleme %)
                    </text>
                  </g>
                </svg>
              </div>
            </div>

            {/* GRAFİK 2: Optimizasyon Öncesi vs Sonrası Makro & Kalori MAPE Karşılaştırması */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Grafik 2 · Optimizasyon Öncesi vs Sonrası Ortalama Sapma (MAPE %)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Analiz 3, 4 &amp; 5: Tüm 6 sentetik senaryoda (42 gün) Kalori, Protein, Karbonhidrat ve Yağ mutlak sapma azalışı (düşük = daha isabetli).
                </p>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 520 225"
                  className="w-full min-w-[340px] h-auto"
                  role="img"
                  aria-label="Optimizasyon öncesi ve sonrası kalori ve makro MAPE grafiği"
                >
                  {/* Yatay ızgara çizgileri */}
                  {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => {
                    const y = 175 - frac * 145;
                    const val = Math.round(frac * maxMapeForChart);
                    return (
                      <g key={i}>
                        <line
                          x1={45}
                          y1={y}
                          x2={500}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={38}
                          y={y + 3}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] font-mono"
                        >
                          %{val}
                        </text>
                      </g>
                    );
                  })}

                  {[
                    {
                      label: "Kalori",
                      before: report.aggregate.beforeMapeCaloriesPct,
                      after: report.aggregate.afterMapeCaloriesPct,
                    },
                    {
                      label: "Protein",
                      before: report.aggregate.beforeMapeProteinPct,
                      after: report.aggregate.afterMapeProteinPct,
                    },
                    {
                      label: "Karb",
                      before: report.aggregate.beforeMapeCarbsPct,
                      after: report.aggregate.afterMapeCarbsPct,
                    },
                    {
                      label: "Yağ",
                      before: report.aggregate.beforeMapeFatPct,
                      after: report.aggregate.afterMapeFatPct,
                    },
                  ].map((m, idx) => {
                    const groupX = 72 + idx * 108;
                    const hBefore = Math.min(145, (m.before / maxMapeForChart) * 145);
                    const hAfter = Math.min(145, (m.after / maxMapeForChart) * 145);
                    return (
                      <g key={m.label}>
                        <rect
                          x={groupX}
                          y={175 - hBefore}
                          width={32}
                          height={hBefore}
                          rx={4}
                          fill="#94a3b8"
                        />
                        <text
                          x={groupX + 16}
                          y={170 - hBefore}
                          textAnchor="middle"
                          className="fill-slate-600 text-[10px] font-mono font-semibold"
                        >
                          %{m.before}
                        </text>
                        <rect
                          x={groupX + 38}
                          y={175 - hAfter}
                          width={32}
                          height={hAfter}
                          rx={4}
                          fill="#059669"
                        />
                        <text
                          x={groupX + 54}
                          y={170 - hAfter}
                          textAnchor="middle"
                          className="fill-emerald-800 text-[10px] font-mono font-bold"
                        >
                          %{m.after}
                        </text>
                        <text
                          x={groupX + 35}
                          y={192}
                          textAnchor="middle"
                          className="fill-slate-700 text-[11px] font-semibold"
                        >
                          {m.label}
                        </text>
                      </g>
                    );
                  })}

                  <g transform="translate(135, 214)">
                    <rect x={0} y={-8} width={10} height={10} rx={2} fill="#94a3b8" />
                    <text x={15} y={1} className="fill-slate-600 text-[10px]">
                      Optimizasyon Öncesi
                    </text>
                    <rect x={145} y={-8} width={10} height={10} rx={2} fill="#059669" />
                    <text x={160} y={1} className="fill-slate-600 text-[10px]">
                      Optimizasyon Sonrası
                    </text>
                  </g>
                </svg>
              </div>
            </div>
          </div>

          {/* GRAFİK 3 & GRAFİK 4: Senaryo Bazlı 7 Günlük Başarı ve Porsiyon/Süre Analizi */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* GRAFİK 3: Senaryo Bazlı 7 Günlük Başarı Oranı (Öncesi vs Sonrası) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Grafik 3 · 7 Günlük Program Başarı Oranı (B_7 % · Önce vs Sonra)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Analiz 6: Her sentetik senaryoda 7 günün yüzde kaçında tüm kalori ve makro hedeflerinin eşzamanlı doğrulandığı.
                </p>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 520 225"
                  className="w-full min-w-[340px] h-auto"
                  role="img"
                  aria-label="7 günlük program başarı oranı öncesi ve sonrası grafiği"
                >
                  {[0, 25, 50, 75, 100].map((val) => {
                    const y = 175 - (val / 100) * 140;
                    return (
                      <g key={val}>
                        <line
                          x1={42}
                          y1={y}
                          x2={505}
                          y2={y}
                          stroke="#e2e8f0"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={36}
                          y={y + 3}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] font-mono"
                        >
                          %{val}
                        </text>
                      </g>
                    );
                  })}

                  {report.scenarios.map((s, idx) => {
                    const gx = 56 + idx * 74;
                    const hB = (s.beforeSummary.successRate7dPct / 100) * 140;
                    const hA = (s.afterSummary.successRate7dPct / 100) * 140;
                    return (
                      <g key={s.scenario.id}>
                        <rect
                          x={gx}
                          y={175 - hB}
                          width={22}
                          height={Math.max(2, hB)}
                          rx={3}
                          fill="#cbd5e1"
                        />
                        <rect
                          x={gx + 25}
                          y={175 - hA}
                          width={22}
                          height={Math.max(2, hA)}
                          rx={3}
                          fill={s.afterSummary.successRate7dPct === 100 ? "#059669" : "#f59e0b"}
                        />
                        <text
                          x={gx + 36}
                          y={169 - hA}
                          textAnchor="middle"
                          className="fill-slate-800 text-[9px] font-mono font-bold"
                        >
                          {s.afterSummary.successDays}/7
                        </text>
                        <text
                          x={gx + 23}
                          y={192}
                          textAnchor="middle"
                          className="fill-slate-700 text-[10px] font-bold"
                        >
                          {s.scenario.code}
                        </text>
                      </g>
                    );
                  })}

                  <g transform="translate(80, 214)">
                    <rect x={0} y={-8} width={10} height={10} rx={2} fill="#cbd5e1" />
                    <text x={15} y={1} className="fill-slate-600 text-[10px]">
                      Öncesi
                    </text>
                    <rect x={75} y={-8} width={10} height={10} rx={2} fill="#059669" />
                    <text x={90} y={1} className="fill-slate-600 text-[10px]">
                      Sonrası (%100)
                    </text>
                    <rect x={190} y={-8} width={10} height={10} rx={2} fill="#f59e0b" />
                    <text x={205} y={1} className="fill-slate-600 text-[10px]">
                      Sonrası (Sınır Zorlandı / Başarısız)
                    </text>
                  </g>
                </svg>
              </div>
            </div>

            {/* GRAFİK 4: Porsiyon Sınırı Uyumu, Süre (ms) ve Başarısız Plan Sayısı */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Grafik 4 · Porsiyon Uyumu, Optimizasyon Süresi (ms) ve Başarısız Planlar
                </h3>
                <p className="text-[11px] text-slate-500">
                  Analiz 7 &amp; 8: Doğal (0,65x–1,60x içine sıkışmadan uyan) porsiyon oranı, 7 günlük süre ve başarısız plan sayısı.
                </p>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 520 225"
                  className="w-full min-w-[340px] h-auto"
                  role="img"
                  aria-label="Porsiyon uyumu, optimizasyon süresi ve başarısız plan grafiği"
                >
                  {report.scenarios.map((s, idx) => {
                    const y = 16 + idx * 33;
                    const barX = 56;
                    const maxW = 240;
                    const naturalW = (s.afterSummary.naturalUnclampedPct / 100) * maxW;
                    return (
                      <g key={s.scenario.id}>
                        <text
                          x={6}
                          y={y + 14}
                          className="fill-slate-700 text-[11px] font-bold"
                        >
                          {s.scenario.code}
                        </text>
                        {/* Tam sınır uyumu arka plan (%100 = 0.65x-1.60x içinde) */}
                        <rect
                          x={barX}
                          y={y}
                          width={maxW}
                          height={20}
                          rx={4}
                          fill="#e0e7ff"
                        />
                        <rect
                          x={barX}
                          y={y}
                          width={naturalW}
                          height={20}
                          rx={4}
                          fill="#4f46e5"
                        />
                        <text
                          x={barX + maxW + 10}
                          y={y + 14}
                          className="fill-slate-700 text-[10px] font-mono font-semibold"
                        >
                          Doğal %{s.afterSummary.naturalUnclampedPct} · {s.afterSummary.totalDurationMs}ms · Başarısız: {s.afterSummary.failedDays}
                        </text>
                      </g>
                    );
                  })}

                  <g transform="translate(56, 214)">
                    <rect x={0} y={-8} width={10} height={10} rx={2} fill="#4f46e5" />
                    <text x={15} y={1} className="fill-slate-600 text-[10px]">
                      Doğal Porsiyon (U_doğal %)
                    </text>
                    <rect x={165} y={-8} width={10} height={10} rx={2} fill="#e0e7ff" />
                    <text x={180} y={1} className="fill-slate-600 text-[10px]">
                      Sınırda Kırpılan (0,65x–1,60x içinde %100 uyum)
                    </text>
                  </g>
                </svg>
              </div>
            </div>
          </div>

          {/* SENARYO DETAY SEÇİCİ & 7 GÜNLÜK KARŞILAŞTIRMA TABLOSU */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Sentetik Senaryo İnceleyici (7 Günlük Önce / Sonra Ayrıntısı)
                </h3>
                <p className="text-xs text-slate-500">
                  Her sentetik test profilinin 7 günlük kalori, protein, karbonhidrat, yağ sapmalarını ve doğrulama sonuçlarını inceleyin.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {report.scenarios.map((s) => {
                  const active = activeScenario?.scenario.id === s.scenario.id;
                  return (
                    <button
                      key={s.scenario.id}
                      type="button"
                      onClick={() => setSelectedScenarioId(s.scenario.id)}
                      className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                          : "border-slate-300 bg-white text-slate-700 hover:border-indigo-300"
                      }`}
                    >
                      {s.scenario.code}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeScenario && (
              <div className="space-y-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-slate-900">
                      {activeScenario.scenario.label}
                    </div>
                    <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-800">
                        Uygun: {activeScenario.filterStats.eligibleCount}/200
                      </span>
                      <span className="rounded-md bg-rose-50 px-2 py-0.5 text-rose-800">
                        Elenen: {activeScenario.filterStats.excludedCount}
                      </span>
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-indigo-800">
                        Skor: {activeScenario.beforeSummary.meanScore} → {activeScenario.afterSummary.meanScore} (%{activeScenario.comparison.scoreImprovementPct})
                      </span>
                    </div>
                  </div>
                  <p className="text-slate-600">{activeScenario.scenario.description}</p>
                  <div className="text-[11px] text-slate-500">
                    Hedef: <strong>{activeScenario.scenario.dailyTargetKcal} kcal</strong> ·{" "}
                    P: {activeScenario.scenario.targetMacros.protein}g · K:{" "}
                    {activeScenario.scenario.targetMacros.carbs}g · Y:{" "}
                    {activeScenario.scenario.targetMacros.fat}g · Alerji:{" "}
                    {activeScenario.scenario.allergies.length > 0
                      ? activeScenario.scenario.allergies.join(", ")
                      : "Yok"}
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-700">
                      <tr>
                        <th className="px-3 py-2 font-semibold whitespace-nowrap">Gün</th>
                        <th className="px-2.5 py-2 font-semibold whitespace-nowrap">Kalori Δ (Önce→Sonra)</th>
                        <th className="px-2.5 py-2 font-semibold whitespace-nowrap">Protein Δ</th>
                        <th className="px-2.5 py-2 font-semibold whitespace-nowrap">Karb Δ</th>
                        <th className="px-2.5 py-2 font-semibold whitespace-nowrap">Yağ Δ</th>
                        <th className="px-2.5 py-2 font-semibold whitespace-nowrap">Ort. Ölçek</th>
                        <th className="px-2.5 py-2 font-semibold whitespace-nowrap">Süre</th>
                        <th className="px-3 py-2 font-semibold text-right whitespace-nowrap">Durum</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      {activeScenario.days.map((d) => (
                        <tr key={d.dayIndex} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2 font-sans font-semibold text-slate-900 whitespace-nowrap">
                            Gün {d.dayIndex} · {d.dayLabel}
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap text-slate-700">
                            {d.before.calorieDevPct > 0 ? "+" : ""}
                            {d.before.calorieDevPct}% →{" "}
                            <strong className="text-slate-900">
                              {d.after.calorieDevPct > 0 ? "+" : ""}
                              {d.after.calorieDevPct}%
                            </strong>
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap text-slate-700">
                            {d.before.proteinDevPct > 0 ? "+" : ""}
                            {d.before.proteinDevPct}% →{" "}
                            <strong className="text-emerald-800">
                              {d.after.proteinDevPct > 0 ? "+" : ""}
                              {d.after.proteinDevPct}%
                            </strong>
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap text-slate-700">
                            {d.before.carbsDevPct > 0 ? "+" : ""}
                            {d.before.carbsDevPct}% →{" "}
                            <strong className="text-sky-800">
                              {d.after.carbsDevPct > 0 ? "+" : ""}
                              {d.after.carbsDevPct}%
                            </strong>
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap text-slate-700">
                            {d.before.fatDevPct > 0 ? "+" : ""}
                            {d.before.fatDevPct}% →{" "}
                            <strong className="text-amber-800">
                              {d.after.fatDevPct > 0 ? "+" : ""}
                              {d.after.fatDevPct}%
                            </strong>
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap text-slate-700">
                            {d.after.meanScaleFactor.toFixed(2).replace(".", ",")}x
                          </td>
                          <td className="px-2.5 py-2 whitespace-nowrap text-slate-600">
                            {d.after.durationMs} ms
                          </td>
                          <td className="px-3 py-2 text-right font-sans whitespace-nowrap">
                            {d.after.valid ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                <CheckCircle2 className="h-3 w-3" />
                                Doğrulandı
                              </span>
                            ) : (
                              <span
                                title={d.after.failureReasons.join(" • ")}
                                className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[11px] font-semibold text-rose-800"
                              >
                                <XCircle className="h-3 w-3" />
                                Başarısız
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* KULLANILAN 8 MATEMATİKSEL FORMÜL REFERANSI */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setShowFormulas((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-4 py-3 min-h-[44px] bg-slate-50 hover:bg-slate-100 text-left transition"
            >
              <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-900">
                <Sigma className="h-4 w-4 text-indigo-600" />
                Kullanılan Matematiksel Formüller (8 Analiz Ölçütü)
              </span>
              <span className="text-xs font-semibold text-slate-600">
                {showFormulas ? "Gizle ▲" : "Göster ▼"}
              </span>
            </button>

            {showFormulas && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4 border-t border-slate-200">
                {RESEARCH_FORMULAS.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-1.5 text-xs"
                  >
                    <div className="font-bold text-slate-900">
                      {f.metricNumber}. {f.title}
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 font-mono text-[11px] text-indigo-900 overflow-x-auto">
                      {f.formula}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      <strong>Değişkenler:</strong> {f.variables}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      <ShieldCheck className="inline h-3 w-3 text-emerald-600 mr-1" />
                      {f.interpretation}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
