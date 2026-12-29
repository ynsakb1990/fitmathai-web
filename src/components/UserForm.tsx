"use client";

import {
  ACTIVITY_OPTIONS,
  ALLERGY_OPTIONS,
  Allergy,
  DISEASE_OPTIONS,
  Disease,
  GOAL_OPTIONS,
  UserProfile,
} from "@/types";
import { Calculator, ShieldAlert, HeartPulse, Target } from "lucide-react";

interface UserFormProps {
  profile: UserProfile;
  avatar?: React.ReactNode;
  strictMode: boolean;
  onToggleStrictMode: () => void;
  onClearHealth: () => void;
  onChange: (next: UserProfile) => void;
  onSubmit: () => void;
}

export function UserForm({
  profile,
  avatar,
  strictMode,
  onToggleStrictMode,
  onClearHealth,
  onChange,
  onSubmit,
}: UserFormProps) {
  const toggleAllergy = (allergy: Allergy) => {
    const exists = profile.allergies.includes(allergy);
    const allergies = exists
      ? profile.allergies.filter((a) => a !== allergy)
      : [...profile.allergies, allergy];
    onChange({ ...profile, allergies });
  };

  const toggleDisease = (disease: Disease) => {
    const exists = profile.diseases.includes(disease);
    const diseases = exists
      ? profile.diseases.filter((d) => d !== disease)
      : [...profile.diseases, disease];
    onChange({ ...profile, diseases });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6"
    >
      <div className="flex flex-col lg:flex-row gap-6 items-stretch">
        {/* Dikey / Yan Panel: 3D Manken Avatar */}
        {avatar && (
          <aside className="w-full lg:w-64 shrink-0 flex flex-col">
            {avatar}
          </aside>
        )}

        {/* Sağ Form Alanı */}
        <div className="flex-1 min-w-0 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Calculator className="h-5 w-5 text-emerald-600" />
              Kişisel Bilgiler
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Bilgilerinizi girin; matematik motoru günlük enerji, makro, tarif
              gramajları ve spor planınızı anında hesaplasın.
            </p>
          </div>

      {/* Boy, Kilo, Yaş, Cinsiyet */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Boy (cm)</span>
          <input
            type="number"
            min={120}
            max={230}
            required
            value={profile.heightCm}
            onChange={(e) =>
              onChange({ ...profile, heightCm: Number(e.target.value) || 120 })
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">Kilo (kg)</span>
          <input
            type="number"
            min={30}
            max={250}
            step="0.5"
            required
            value={profile.weightKg}
            onChange={(e) =>
              onChange({ ...profile, weightKg: Number(e.target.value) || 30 })
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">Yaş</span>
          <input
            type="number"
            min={12}
            max={100}
            required
            value={profile.age}
            onChange={(e) =>
              onChange({ ...profile, age: Number(e.target.value) || 12 })
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
          />
        </label>

        <div className="block">
          <span className="text-sm font-medium text-slate-700">Cinsiyet</span>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {(
              [
                { value: "kadin", label: "Kadın" },
                { value: "erkek", label: "Erkek" },
              ] as const
            ).map((opt) => {
              const active = profile.gender === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ ...profile, gender: opt.value })}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Aktivite Düzeyi ve Hedef */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Günlük Aktivite Düzeyi (TDEE Çarpanı)
          </label>
          <select
            value={profile.activityLevel}
            onChange={(e) =>
              onChange({
                ...profile,
                activityLevel: e.target.value as UserProfile["activityLevel"],
              })
            }
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
          >
            {ACTIVITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label} (×{opt.multiplier})
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-1.5">
            <Target className="h-4 w-4 text-emerald-600" />
            Hedefiniz
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {GOAL_OPTIONS.map((opt) => {
              const active = profile.goal === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ ...profile, goal: opt.value })}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    active
                      ? "bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div
                    className={`text-sm font-semibold ${
                      active ? "text-emerald-800" : "text-slate-800"
                    }`}
                  >
                    {opt.label}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Alerjiler + Sıkı / Esnek Mod Anahtarı */}
      <div>
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
            <ShieldAlert className="h-4 w-4 text-rose-500" />
            Alerjiler (Varsa seçiniz)
            {profile.allergies.length > 0 && (
              <span className="text-xs font-semibold text-rose-600">
                ({profile.allergies.length})
              </span>
            )}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={strictMode}
              onClick={onToggleStrictMode}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                strictMode
                  ? "bg-rose-50 border-rose-300 text-rose-800"
                  : "bg-slate-50 border-slate-300 text-slate-700 hover:border-slate-400"
              }`}
              title="Sıkı Mod uyumsuz tarifleri gizler; Esnek Mod ikame önerilerini gösterir."
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  strictMode ? "bg-rose-500" : "bg-emerald-500"
                }`}
              />
              {strictMode ? "Sıkı Mod" : "Esnek Mod"}
            </button>

            {(profile.allergies.length > 0 || profile.diseases.length > 0) && (
              <button
                type="button"
                onClick={onClearHealth}
                className="text-[11px] font-medium text-slate-500 hover:text-slate-800 px-1.5 py-0.5 rounded hover:bg-slate-100 transition"
              >
                Temizle
              </button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {ALLERGY_OPTIONS.map((item) => {
            const checked = profile.allergies.includes(item.value);
            return (
              <label
                key={item.value}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-sm cursor-pointer transition ${
                  checked
                    ? "bg-rose-50 border-rose-400 text-rose-900 font-medium"
                    : "bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleAllergy(item.value)}
                  className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <span>{item.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Hastalıklar */}
      <div>
        <span className="text-sm font-medium text-slate-700 mb-2.5 flex items-center gap-1.5">
          <HeartPulse className="h-4 w-4 text-indigo-500" />
          Hastalık / Özel Durumlar (Varsa seçiniz)
          {profile.diseases.length > 0 && (
            <span className="text-xs font-semibold text-indigo-600">
              ({profile.diseases.length})
            </span>
          )}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {DISEASE_OPTIONS.map((item) => {
            const checked = profile.diseases.includes(item.value);
            return (
              <label
                key={item.value}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-sm cursor-pointer transition ${
                  checked
                    ? "bg-indigo-50 border-indigo-400 text-indigo-900 font-medium"
                    : "bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleDisease(item.value)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>{item.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Sonuçlar anlık olarak tarayıcınızda hesaplanır; hiçbir kişisel veri
          dışarıya gönderilmez.
        </p>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-3 shadow-sm transition active:scale-[0.99]"
          >
            <Calculator className="h-4 w-4" />
            Programımı Hesapla
          </button>
        </div>
      </div>
      </div>
    </form>
  );
}
