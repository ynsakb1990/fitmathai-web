export type MealSlot = "Kahvaltı" | "Öğle" | "Akşam" | "Ara Öğün";

export interface DailyChecklistRow {
  dayIndex: number; // 1, 2, 3...
  dateISO: string; // YYYY-MM-DD
  targetKcal: number;
  checks: Record<MealSlot, boolean> & { exercise: boolean };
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

const SLOT_WEIGHTS: Record<MealSlot, number> = {
  "Kahvaltı": 0.25,
  "Öğle": 0.32,
  "Akşam": 0.3,
  "Ara Öğün": 0.13,
};

export function computeDayAdherencePct(row: DailyChecklistRow): number {
  const flags = [
    row.checks["Kahvaltı"],
    row.checks["Öğle"],
    row.checks["Akşam"],
    row.checks["Ara Öğün"],
    row.checks.exercise,
  ];
  const done = flags.filter(Boolean).length;
  return Math.round((done / flags.length) * 100);
}

export function estimateActualKcalFromChecks(row: DailyChecklistRow): number {
  let sum = 0;
  (Object.keys(SLOT_WEIGHTS) as MealSlot[]).forEach((slot) => {
    if (row.checks[slot]) {
      sum += row.targetKcal * SLOT_WEIGHTS[slot];
    }
  });
  return Math.round(sum);
}

export function hasRowAnyEntry(row: DailyChecklistRow): boolean {
  return (
    row.actualKcal > 0 ||
    row.checks["Kahvaltı"] ||
    row.checks["Öğle"] ||
    row.checks["Akşam"] ||
    row.checks["Ara Öğün"] ||
    row.checks.exercise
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
    const dayIndex = idx + 1;
    return {
      ...row,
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
      lastEntered = history[i];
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
    const missedMeals = (["Kahvaltı", "Öğle", "Akşam", "Ara Öğün"] as MealSlot[]).filter(
      (s) => !lastEntered!.checks[s]
    ).length;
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
