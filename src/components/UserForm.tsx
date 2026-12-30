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
import {
  Activity,
  ArrowRight,
  Calculator,
  HeartPulse,
  ShieldAlert,
  SlidersHorizontal,
  Target,
} from "lucide-react";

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

function SectionLabel({
  step,
  title,
  icon,
  right,
}: {
  step: string;
  title: string;
  icon: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-6 min-w-[28px] items-center justify-center rounded-lg bg-[#0F172A] px-1.5 font-mono text-[11px] font-bold text-emerald-400">
          {step}
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
          {icon}
          {title}
        </span>
      </div>
      {right}
    </div>
  );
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
      id="profil"
      onSubmit={handleSubmit}
      className="scroll-mt-24 rounded-3xl bg-white border border-slate-200/90 shadow-card overflow-hidden"
    >
      {/* Üst Form Başlık Şeridi */}
      <div className="bg-gradient-to-r from-[#0B1324] via-[#132038] to-[#0E2930] px-5 sm:px-7 py-5 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            <Calculator className="h-3.5 w-3.5" />
            Kişisel Biyometrik Profil
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
            Kişisel Bilgiler ve Güvenlik Filtreleri
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            Ölçümlerinizi girin; matematik motoru enerji, makro, 5 öğünlük tarif ve haftalık spor planınızı anında oluştursun.
          </p>
        </div>
        <span className="rounded-full bg-white/10 border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-emerald-200">
          Veriler yalnızca tarayıcınızda işlenir
        </span>
      </div>

      <div className="p-5 sm:p-7 flex flex-col lg:flex-row gap-7 items-start">
        {/* Yan Panel: 3D Manken Avatar */}
        {avatar && (
          <aside className="w-full lg:w-64 shrink-0 flex flex-col lg:sticky lg:top-24">
            {avatar}
          </aside>
        )}

        {/* Sağ Bölümlendirilmiş Form Alanı */}
        <div className="flex-1 min-w-0 space-y-7">
          {/* BÖLÜM 01: Temel Ölçümler */}
          <div className="space-y-4">
            <SectionLabel
              step="01"
              title="Temel Fiziksel Ölçümler"
              icon={<Activity className="h-4 w-4 text-emerald-600" />}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Boy (cm)
                </span>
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
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Kilo (kg)
                </span>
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
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Yaş
                </span>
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
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                />
              </label>

              <div className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Cinsiyet
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 border border-slate-200">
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
                        className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          active
                            ? "bg-[#0F172A] text-white shadow-sm"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* BÖLÜM 02: Aktivite, Hedef ve Ekipman */}
          <div className="space-y-4">
            <SectionLabel
              step="02"
              title="Aktivite Düzeyi, Hedef ve Tercihler"
              icon={<Target className="h-4 w-4 text-emerald-600" />}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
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
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 bg-slate-50/50 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                >
                  {ACTIVITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} (×{opt.multiplier})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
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
                        className={`min-h-[60px] rounded-xl border p-2.5 text-left transition ${
                          active
                            ? "bg-emerald-50/90 border-emerald-600 ring-1 ring-emerald-600 shadow-sm"
                            : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70"
                        }`}
                      >
                        <div
                          className={`text-xs font-bold ${
                            active ? "text-emerald-900" : "text-slate-800"
                          }`}
                        >
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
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
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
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
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                >
                  {DIET_PREFERENCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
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
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 outline-none transition"
                >
                  {EXPERIENCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div>
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600 mb-2 block">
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
                          ? "bg-[#0F172A] border-[#0F172A] text-white shadow-sm"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {eq.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* BÖLÜM 03: Alerjiler & Hastalıklar */}
          <div className="space-y-4">
            <SectionLabel
              step="03"
              title="Alerjiler ve Sağlık Kısıtları"
              icon={<SlidersHorizontal className="h-4 w-4 text-emerald-600" />}
              right={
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
                      className="inline-flex items-center min-h-[38px] text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 transition"
                    >
                      Temizle
                    </button>
                  )}
                </div>
              }
            />

            {/* Alerjiler */}
            <div>
              <span className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-rose-500" />
                Besin Alerjileri (Varsa seçiniz)
                {profile.allergies.length > 0 && (
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                    {profile.allergies.length} seçili
                  </span>
                )}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {ALLERGY_OPTIONS.map((item) => {
                  const checked = profile.allergies.includes(item.value);
                  return (
                    <label
                      key={item.value}
                      className={`flex items-center gap-2.5 min-h-[42px] rounded-xl border px-3 py-2 text-xs sm:text-sm cursor-pointer transition ${
                        checked
                          ? "bg-rose-50 border-rose-400 text-rose-900 font-semibold shadow-sm"
                          : "bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100/80"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAllergy(item.value)}
                        className="h-4 w-4 rounded border-slate-300 accent-rose-600"
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Hastalıklar */}
            <div>
              <span className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                <HeartPulse className="h-4 w-4 text-indigo-600" />
                Hastalık / Kronik Durumlar (Varsa seçiniz)
                {profile.diseases.length > 0 && (
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                    {profile.diseases.length} seçili
                  </span>
                )}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {DISEASE_OPTIONS.map((item) => {
                  const checked = profile.diseases.includes(item.value);
                  return (
                    <label
                      key={item.value}
                      className={`flex items-center gap-2.5 min-h-[42px] rounded-xl border px-3 py-2 text-xs sm:text-sm cursor-pointer transition ${
                        checked
                          ? "bg-indigo-50 border-indigo-400 text-indigo-950 font-semibold shadow-sm"
                          : "bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100/80"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDisease(item.value)}
                        className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* BÖLÜM 04: Özel Güvenlik Durumları & İlaçlar */}
          <div className="space-y-3">
            <SectionLabel
              step="04"
              title="Klinik Güvenlik Bildirimi (Otomatik Program Durdurucu)"
              icon={<ShieldAlert className="h-4 w-4 text-amber-600" />}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 rounded-2xl border border-amber-200/90 bg-amber-50/50 p-4">
              <div>
                <span className="text-xs font-bold text-amber-950 mb-2 block">
                  Özel Durumlar (Seçilirse uzman değerlendirmesine yönlendirilir)
                </span>
                <div className="flex flex-wrap gap-2">
                  {SPECIAL_CONDITION_OPTIONS.map((flag) => {
                    const checked = (profile.specialFlags ?? []).includes(flag.value);
                    return (
                      <label
                        key={flag.value}
                        className={`inline-flex items-center gap-2 min-h-[38px] rounded-xl border px-3 py-1.5 text-xs cursor-pointer transition ${
                          checked
                            ? "bg-amber-200/80 border-amber-500 text-amber-950 font-bold"
                            : "bg-white border-amber-200 text-amber-900 hover:border-amber-300"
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
                  placeholder="Örn. tansiyon veya tiroid ilacı (girilirse uzman uyarısı açılır)"
                  value={profile.medications ?? ""}
                  onChange={(e) =>
                    onChange({ ...profile, medications: e.target.value })
                  }
                  className="mt-1.5 w-full min-h-[42px] rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 outline-none"
                />
              </label>
            </div>
          </div>

          {validationError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800"
            >
              {validationError}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-slate-500 leading-relaxed">
              Sonuçlar anlık olarak tarayıcınızda hesaplanır; hiçbir kişisel sağlık
              verisi sunucuya gönderilmez.
            </p>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-sm px-7 py-3 shadow-[0_6px_20px_-6px_rgba(5,150,105,0.55)] transition active:scale-[0.99] shrink-0"
            >
              <Calculator className="h-4 w-4" />
              Programımı Hesapla
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
