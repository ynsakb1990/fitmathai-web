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

export function buildNextDayAdaptedPlan(params: {
  history: DailyChecklistRow[];
  baseDailyTargetKcal: number;
  sex: "male" | "female";
  goal: "lose" | "maintain" | "gain";
  remainingDays: number;
}): AdaptedNextDayPlan {
  const { history, baseDailyTargetKcal, sex, goal, remainingDays } = params;
  const last = history[history.length - 1];
  const minSafeKcal = sex === "male" ? 1500 : 1200;
  const maxSafeKcal = baseDailyTargetKcal + 450;

  if (!last) {
    return {
      nextDayIndex: 1,
      adherenceRatePct: 100,
      previousDayDeltaKcal: 0,
      carryoverKcal: 0,
      nextDayTargetKcal: baseDailyTargetKcal,
      strategy: "maintain",
      strategyLabel: "Başlangıç Planı",
      swapFocus: "standard",
      reason: "İlk gün programı temel hedef kalori üzerinden başlatıldı.",
    };
  }

  const adherenceRatePct = computeDayAdherencePct(last);
  // Gerçekleşen kalori girilmediyse tiklerden yaklaşık değer üret
  const effectiveActual =
    last.actualKcal > 0 ? last.actualKcal : estimateActualKcalFromChecks(last);
  const delta = effectiveActual - last.targetKcal; // + ise fazla, - ise eksik

  const safeHorizon = Math.max(3, remainingDays);
  let carryoverKcal = 0;
  let strategy: AdaptedNextDayPlan["strategy"] = "maintain";
  let strategyLabel = "Uyumlu Devam";
  let swapFocus: AdaptedNextDayPlan["swapFocus"] = "standard";
  let reason = "Önceki gün hedeflerle uyumlu tamamlandı; plan sabit korundu.";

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
    reason = `Önceki gün +${Math.round(delta)} kcal sapma oluştu; açlık krizini önlemek için fark ${safeHorizon} güne yayıldı ve yüksek lifli/düşük glisemik tariflere öncelik verildi.`;
  } else {
    // Öğün atlama veya egzersiz kaçırma durumunda toparlanma modu
    const missedMeals = (["Kahvaltı", "Öğle", "Akşam", "Ara Öğün"] as MealSlot[]).filter(
      (s) => !last.checks[s]
    ).length;
    carryoverKcal =
      missedMeals >= 2 ? 0 : Math.max(-120, Math.min(120, Math.round(-delta * 0.25)));
    strategy = "recovery_reset";
    strategyLabel = "Toparlanma Planı";
    swapFocus = "balanced_protein";
    reason = !last.checks.exercise
      ? "Dün egzersiz tiki eksik kaldığı için bugün protein dengesi korunan yeni bir menü ve hafif tempolu telafi planı oluşturuldu."
      : "Atlanan öğünler nedeniyle bugün kan şekeri dengesini koruyan yeni tarif kombinasyonu seçildi.";
  }

  const rawNext = baseDailyTargetKcal + carryoverKcal;
  const nextDayTargetKcal = Math.max(
    minSafeKcal,
    Math.min(maxSafeKcal, Math.round(rawNext))
  );

  return {
    nextDayIndex: last.dayIndex + 1,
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
