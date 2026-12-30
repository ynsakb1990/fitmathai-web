export type MealSlot =
  | "Kahvaltı"
  | "Sabah Ara Öğünü"
  | "Öğle"
  | "İkindi Ara Öğünü"
  | "Akşam";

export const MEAL_SLOTS: MealSlot[] = [
  "Kahvaltı",
  "Sabah Ara Öğünü",
  "Öğle",
  "İkindi Ara Öğünü",
  "Akşam",
];

export type DailyChecklistChecks = Record<MealSlot, boolean> & {
  exercise: boolean;
};

export interface DailyChecklistRow {
  dayIndex: number; // 1, 2, 3...
  dateISO: string; // YYYY-MM-DD
  targetKcal: number;
  checks: DailyChecklistChecks;
  /** Uyulmayan öğünlerin tahmini kalorisi (veya kullanıcı girdisi) */
  actualKcal: number;
  /** İsteğe bağlı not (örn. "misafirlik", "porsiyon taştı") */
  note?: string;
}

export interface AdaptedNextDayPlan {
  nextDayIndex: number;
  adherenceRatePct: number; // 0-100
  previousDayDeltaKcal: number; // pozitif: fazla alındı, negatif: eksik kaldı
  carryoverKcal: number; // sonraki güne taşınan dengeleyici fark
  nextDayTargetKcal: number; // güvenlik sınırına çekilmiş yeni hedef
  strategy: "maintain" | "soft_rebalance" | "recovery_reset";
  strategyLabel: string;
  swapFocus: "high_satiety_low_gi" | "balanced_protein" | "standard";
  reason: string;
}

export const SLOT_WEIGHTS: Record<MealSlot, number> = {
  "Kahvaltı": 0.25,
  "Sabah Ara Öğünü": 0.08,
  "Öğle": 0.3,
  "İkindi Ara Öğünü": 0.09,
  "Akşam": 0.28,
};

export function createEmptyChecks(): DailyChecklistChecks {
  return {
    "Kahvaltı": false,
    "Sabah Ara Öğünü": false,
    "Öğle": false,
    "İkindi Ara Öğünü": false,
    "Akşam": false,
    exercise: false,
  };
}

/**
 * Eski 4 öğünlü localStorage kayıtlarını 5 öğünlü yapıya güvenle taşır.
 */
export function normalizeChecklistRow(
  raw: Omit<Partial<DailyChecklistRow>, "checks"> & {
    checks?: Partial<Record<string, boolean>>;
  }
): DailyChecklistRow {
  const c: Partial<Record<string, boolean>> = raw.checks ?? {};
  const legacySnack = Boolean(c["Ara Öğün"]);
  return {
    dayIndex: typeof raw.dayIndex === "number" && raw.dayIndex >= 1 ? raw.dayIndex : 1,
    dateISO:
      typeof raw.dateISO === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.dateISO)
        ? raw.dateISO
        : "2026-12-30",
    targetKcal: typeof raw.targetKcal === "number" ? raw.targetKcal : 0,
    checks: {
      "Kahvaltı": Boolean(c["Kahvaltı"]),
      "Sabah Ara Öğünü":
        typeof c["Sabah Ara Öğünü"] === "boolean"
          ? c["Sabah Ara Öğünü"]
          : legacySnack,
      "Öğle": Boolean(c["Öğle"]),
      "İkindi Ara Öğünü":
        typeof c["İkindi Ara Öğünü"] === "boolean"
          ? c["İkindi Ara Öğünü"]
          : legacySnack,
      "Akşam": Boolean(c["Akşam"]),
      exercise: Boolean(c.exercise),
    },
    actualKcal: typeof raw.actualKcal === "number" ? raw.actualKcal : 0,
    note: raw.note,
  };
}

export function computeDayAdherencePct(row: DailyChecklistRow): number {
  const normalized = normalizeChecklistRow(row);
  const flags = [
    ...MEAL_SLOTS.map((slot) => normalized.checks[slot]),
    normalized.checks.exercise,
  ];
  const done = flags.filter(Boolean).length;
  return Math.round((done / flags.length) * 100);
}

export function estimateActualKcalFromChecks(row: DailyChecklistRow): number {
  const normalized = normalizeChecklistRow(row);
  let sum = 0;
  for (const slot of MEAL_SLOTS) {
    if (normalized.checks[slot]) {
      sum += normalized.targetKcal * SLOT_WEIGHTS[slot];
    }
  }
  return Math.round(sum);
}

export function hasRowAnyEntry(row: DailyChecklistRow): boolean {
  const normalized = normalizeChecklistRow(row);
  return (
    normalized.actualKcal > 0 ||
    MEAL_SLOTS.some((slot) => normalized.checks[slot]) ||
    normalized.checks.exercise
  );
}

/**
 * Türkiye (UTC+3) dahil tüm saat dilimlerinde gün kayması yaşamadan
 * YYYY-MM-DD tarihine gün ekler.
 */
export function addDaysToISODate(baseISO: string, offsetDays: number): string {
  const parts = baseISO.split("-").map(Number);
  const y = parts[0] || 2026;
  const m = parts[1] || 1;
  const d = parts[2] || 1;
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

/**
 * Program başlangıç tarihinden itibaren tüm satırların dateISO değerlerini
 * Gün 1, Gün 2, Gün 3... şeklinde ardışık hesaplar.
 */
export function normalizeSequentialDates(
  rows: DailyChecklistRow[],
  startDateISO: string
): DailyChecklistRow[] {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(startDateISO)
    ? startDateISO
    : rows[0]?.dateISO && /^\d{4}-\d{2}-\d{2}$/.test(rows[0].dateISO)
      ? rows[0].dateISO
      : "2026-12-30";

  return rows.map((row, idx) => {
    const normalized = normalizeChecklistRow(row);
    const dayIndex = idx + 1;
    return {
      ...normalized,
      dayIndex,
      dateISO: addDaysToISODate(base, dayIndex - 1),
    };
  });
}

export function buildNextDayAdaptedPlan(params: {
  history: DailyChecklistRow[];
  baseDailyTargetKcal: number;
  sex: "male" | "female";
  goal: "lose" | "maintain" | "gain";
  remainingDays: number;
}): AdaptedNextDayPlan {
  const { history, baseDailyTargetKcal, sex, goal, remainingDays } = params;
  const minSafeKcal = sex === "male" ? 1500 : 1200;
  const maxSafeKcal = baseDailyTargetKcal + 450;

  // En son satırı körü körüne almak yerine en az 1 tiki (veya kalori girişi) olan son günü baz al
  let lastEntered: DailyChecklistRow | undefined;
  for (let i = history.length - 1; i >= 0; i -= 1) {
    if (hasRowAnyEntry(history[i])) {
      lastEntered = normalizeChecklistRow(history[i]);
      break;
    }
  }

  if (!lastEntered) {
    return {
      nextDayIndex: Math.max(1, history.length > 0 ? history[history.length - 1].dayIndex + 1 : 1),
      adherenceRatePct: 0,
      previousDayDeltaKcal: 0,
      carryoverKcal: 0,
      nextDayTargetKcal: Math.max(minSafeKcal, Math.min(maxSafeKcal, Math.round(baseDailyTargetKcal))),
      strategy: "maintain",
      strategyLabel: "Henüz veri girilmedi",
      swapFocus: "standard",
      reason:
        "Henüz veri girilmedi. Uyduğunuz öğünlere veya spora en az bir tik attığınızda sonraki gün için adaptif öneri hesaplanır.",
    };
  }

  const adherenceRatePct = computeDayAdherencePct(lastEntered);
  // Gerçekleşen kalori girilmediyse tiklerden yaklaşık değer üret
  const effectiveActual =
    lastEntered.actualKcal > 0
      ? lastEntered.actualKcal
      : estimateActualKcalFromChecks(lastEntered);
  const delta = effectiveActual - lastEntered.targetKcal; // + ise fazla, - ise eksik

  const safeHorizon = Math.max(3, remainingDays);
  let carryoverKcal = 0;
  let strategy: AdaptedNextDayPlan["strategy"] = "maintain";
  let strategyLabel = "Uyumlu Devam";
  let swapFocus: AdaptedNextDayPlan["swapFocus"] = "standard";
  let reason = `Gün ${lastEntered.dayIndex} hedeflerle uyumlu tamamlandı; plan sabit korundu.`;

  if (adherenceRatePct >= 80 && Math.abs(delta) <= 150) {
    strategy = "maintain";
    strategyLabel = "Uyumlu Devam";
    swapFocus = "standard";
    carryoverKcal = 0;
  } else if (goal === "lose" && delta > 150) {
    // Fazla alınan kalorinin tamamını tek güne yıkmak yerine kalan günlere yay (en fazla -200 kcal/gün)
    carryoverKcal = -Math.min(200, Math.round(delta / safeHorizon));
    strategy = "soft_rebalance";
    strategyLabel = "Yumuşak Dengeleme";
    swapFocus = "high_satiety_low_gi";
    reason = `Gün ${lastEntered.dayIndex} içinde +${Math.round(delta)} kcal sapma oluştu; açlık krizini önlemek için fark ${safeHorizon} güne yayıldı ve yüksek lifli/düşük glisemik tariflere öncelik verildi.`;
  } else {
    // Öğün atlama veya egzersiz kaçırma durumunda toparlanma modu
    const missedMeals = MEAL_SLOTS.filter((s) => !lastEntered!.checks[s]).length;
    carryoverKcal =
      missedMeals >= 2 ? 0 : Math.max(-120, Math.min(120, Math.round(-delta * 0.25)));
    strategy = "recovery_reset";
    strategyLabel = "Toparlanma Planı";
    swapFocus = "balanced_protein";
    reason = !lastEntered.checks.exercise
      ? `Gün ${lastEntered.dayIndex} için girilen kayıtta egzersiz tiki eksik kaldığı için protein dengesi korunan yeni bir menü ve hafif tempolu telafi planı oluşturuldu.`
      : `Gün ${lastEntered.dayIndex} içinde atlanan öğünler nedeniyle kan şekeri dengesini koruyan yeni tarif kombinasyonu seçildi.`;
  }

  const rawNext = baseDailyTargetKcal + carryoverKcal;
  const nextDayTargetKcal = Math.max(
    minSafeKcal,
    Math.min(maxSafeKcal, Math.round(rawNext))
  );

  return {
    nextDayIndex: lastEntered.dayIndex + 1,
    adherenceRatePct,
    previousDayDeltaKcal: Math.round(delta),
    carryoverKcal,
    nextDayTargetKcal,
    strategy,
    strategyLabel,
    swapFocus,
    reason,
  };
}
