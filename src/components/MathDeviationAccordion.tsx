"use client";

import React, { useState } from "react";

export interface DeviationRow {
  metric: string;
  target: string;
  actual: string;
  diff: string;
  deviationPct: string;
  tone?: "good" | "warn";
}

interface Props {
  overallPct: number;
  statusLabel?: string;
  rows: DeviationRow[];
  formulaText?: string;
  defaultOpen?: boolean;
}

export function MathDeviationAccordion({
  overallPct,
  statusLabel = "İyi Uyum",
  rows,
  formulaText = "Sapma (%) = (|Gerçek − Hedef| / Hedef) × 100",
  defaultOpen = false,
}: Props) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [showFormulas, setShowFormulas] = useState(false);

  return (
    <section className="rounded-3xl border border-emerald-200/90 bg-white shadow-card overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex flex-wrap w-full items-center justify-between gap-2.5 px-4 py-3.5 min-h-[44px] text-left hover:bg-emerald-50/40 transition"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-bold text-emerald-800">
            Σ
          </span>
          <span className="text-sm font-semibold text-slate-900 whitespace-nowrap">
            Matematik Sapma %
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-800">
            %{overallPct.toFixed(1)} · {statusLabel}
          </span>
          <span className="inline-flex items-center min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
            {isOpen ? "Gizle ▲" : "Aç ▼"}
          </span>
        </div>
      </button>

      {isOpen && (
        <div className="border-t border-slate-100 p-4 space-y-3 text-xs">
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-semibold">Metrik</th>
                  <th className="px-3 py-2 font-semibold">Hedef</th>
                  <th className="px-3 py-2 font-semibold">Gerçek (Yuvarlanmış)</th>
                  <th className="px-3 py-2 font-semibold">Fark</th>
                  <th className="px-3 py-2 font-semibold text-right">Sapma %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.metric}>
                    <td className="px-3 py-2 font-medium text-slate-900">{r.metric}</td>
                    <td className="px-3 py-2 text-slate-600">{r.target}</td>
                    <td className="px-3 py-2 text-slate-700">{r.actual}</td>
                    <td className="px-3 py-2 text-slate-700">{r.diff}</td>
                    <td className="px-3 py-2 text-right">
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          r.tone === "warn"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {r.deviationPct}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={() => setShowFormulas((prev) => !prev)}
            className="text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            {showFormulas ? "▲ Formülleri Gizle" : "▼ Kullanılan Matematiksel Formülleri Göster"}
          </button>

          {showFormulas && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 font-mono text-[11px] text-slate-700">
              {formulaText}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
