"use client";

import {
  ACTIVITY_OPTIONS,
  ALLERGY_OPTIONS,
  Allergy,
  DIET_PREFERENCE_OPTIONS,
  DISEASE_OPTIONS,
  Disease,
  EQUIPMENT_OPTIONS,
  EquipmentItem,
  EXPERIENCE_OPTIONS,
  GOAL_OPTIONS,
  SPECIAL_CONDITION_OPTIONS,
  SpecialConditionFlag,
  UserProfile,
} from "@/types";
import { Calculator, ShieldAlert, HeartPulse, Target } from "lucide-react";

interface UserFormProps {
  profile: UserProfile;
  avatar?: React.ReactNode;
  strictMode: boolean;
  validationError?: string | null;
  onToggleStrictMode: () => void;
  onClearHealth: () => void;
  onChange: (next: UserProfile) => void;
  onSubmit: () => void;
}

export function UserForm({
  profile,
  avatar,
  strictMode,
  validationError,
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

  const toggleEquipment = (item: EquipmentItem) => {
    const current = profile.equipment ?? [
      "vucut_agirligi",
      "dambil",
      "direnc_bandi",
      "bench",
    ];
    const exists = current.includes(item);
    const next = exists
      ? current.filter((x) => x !== item)
      : [...current, item];
    onChange({
      ...profile,
      equipment: next.length > 0 ? next : ["vucut_agirligi"],
    });
  };

  const toggleSpecialFlag = (flag: SpecialConditionFlag) => {
    const current = profile.specialFlags ?? [];
    const exists = current.includes(flag);
    const next = exists
      ? current.filter((x) => x !== flag)
      : [...current, flag];
    onChange({ ...profile, specialFlags: next });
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
            placeholder="Örn. 170"
            value={profile.heightCm > 0 ? profile.heightCm : ""}
            onChange={(e) =>
              onChange({
                ...profile,
                heightCm: e.target.value ? Number(e.target.value) : 0,
              })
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
            placeholder="Örn. 68"
            value={profile.weightKg > 0 ? profile.weightKg : ""}
            onChange={(e) =>
              onChange({
                ...profile,
                weightKg: e.target.value ? Number(e.target.value) : 0,
              })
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
            placeholder="Örn. 24"
            value={profile.age > 0 ? profile.age : ""}
            onChange={(e) =>
              onChange({
                ...profile,
                age: e.target.value ? Number(e.target.value) : 0,
              })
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
              className={`inline-flex items-center gap-1.5 min-h-[38px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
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
                className="inline-flex items-center min-h-[38px] text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 transition"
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

      {/* Genişletilmiş Profil: Hedef Kilo, Beslenme Tercihi, Spor Deneyimi */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Hedef Kilo (kg)
          </span>
          <input
            type="number"
            min={30}
            max={250}
            step="0.5"
            placeholder={profile.weightKg > 0 ? String(profile.weightKg) : "Örn. 64"}
            value={profile.targetWeightKg ?? ""}
            onChange={(e) =>
              onChange({
                ...profile,
                targetWeightKg: e.target.value
                  ? Number(e.target.value)
                  : undefined,
              })
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Beslenme Tercihi
          </span>
          <select
            value={profile.dietPreference ?? "standart"}
            onChange={(e) =>
              onChange({
                ...profile,
                dietPreference: e.target.value as UserProfile["dietPreference"],
              })
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
          >
            {DIET_PREFERENCE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Spor Deneyimi
          </span>
          <select
            value={profile.experienceLevel ?? "orta"}
            onChange={(e) =>
              onChange({
                ...profile,
                experienceLevel: e.target.value as UserProfile["experienceLevel"],
              })
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none"
          >
            {EXPERIENCE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Ekipman Filtresi */}
      <div>
        <span className="text-sm font-medium text-slate-700 mb-2 block">
          Mevcut Spor Ekipmanları
        </span>
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT_OPTIONS.map((eq) => {
            const current = profile.equipment ?? [
              "vucut_agirligi",
              "dambil",
              "direnc_bandi",
              "bench",
            ];
            const active = current.includes(eq.value);
            return (
              <button
                key={eq.value}
                type="button"
                onClick={() => toggleEquipment(eq.value)}
                className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                {eq.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Özel Güvenlik Durumları & Kullanılan İlaçlar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
        <div>
          <span className="text-xs font-bold text-amber-950 mb-2 block">
            Özel Durumlar (Otomatik Reçete Durdurucu)
          </span>
          <div className="flex flex-wrap gap-2">
            {SPECIAL_CONDITION_OPTIONS.map((flag) => {
              const checked = (profile.specialFlags ?? []).includes(flag.value);
              return (
                <label
                  key={flag.value}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer transition ${
                    checked
                      ? "bg-amber-200/70 border-amber-500 text-amber-950 font-semibold"
                      : "bg-white border-amber-200 text-amber-900"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSpecialFlag(flag.value)}
                    className="h-3.5 w-3.5 accent-amber-700"
                  />
                  <span>{flag.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <label className="block">
          <span className="text-xs font-bold text-amber-950">
            Düzenli Kullanılan İlaçlar (varsa)
          </span>
          <input
            type="text"
            placeholder="Örn. tansiyon/tiroid ilacı (girilirse uzman uyarısı açılır)"
            value={profile.medications ?? ""}
            onChange={(e) =>
              onChange({ ...profile, medications: e.target.value })
            }
            className="mt-1.5 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 outline-none"
          />
        </label>
      </div>

      {validationError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
        >
          {validationError}
        </div>
      )}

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
