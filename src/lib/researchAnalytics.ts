import type { MealType, RecipeItem } from "@/data/recipes";
import type { MacroTargets } from "@/engine/nutritionEngine";
import {
  auditRecipesForProfile,
  buildFiveMealProgram,
  MAX_REALISTIC_SCALE,
  MIN_REALISTIC_SCALE,
} from "@/lib/integratedProgramEngine";

export interface SyntheticBenchmarkScenario {
  readonly id: string;
  readonly code: string;
  readonly label: string;
  readonly description: string;
  readonly isSynthetic: true;
  readonly dailyTargetKcal: number;
  readonly targetMacros: MacroTargets;
  readonly allergies: readonly string[];
  readonly conditions: readonly string[];
}

export interface ResearchFormulaDefinition {
  id: string;
  metricNumber: number;
  title: string;
  formula: string;
  variables: string;
  interpretation: string;
}

export interface DayRunMetrics {
  dayIndex: number;
  dayLabel: string;
  before: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    calorieDevPct: number;
    proteinDevPct: number;
    carbsDevPct: number;
    fatDevPct: number;
    score: number;
    valid: boolean;
    withinBoundsRatioPct: number;
    unclampedRatioPct: number;
    meanScaleFactor: number;
    durationMs: number;
  };
  after: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    calorieDevPct: number;
    proteinDevPct: number;
    carbsDevPct: number;
    fatDevPct: number;
    score: number;
    valid: boolean;
    withinBoundsRatioPct: number;
    unclampedRatioPct: number;
    meanScaleFactor: number;
    durationMs: number;
    swapsApplied: number;
    failureReasons: string[];
  };
}

export interface ScenarioBenchmarkResult {
  scenario: SyntheticBenchmarkScenario;
  filterStats: {
    totalRecipes: number;
    eligibleCount: number;
    excludedCount: number;
    exclusionRatePct: number;
    eligibilityRatePct: number;
    byMealType: Record<MealType, { total: number; safe: number; excluded: number }>;
  };
  beforeSummary: {
    mapeCaloriesPct: number;
    mapeProteinPct: number;
    mapeCarbsPct: number;
    mapeFatPct: number;
    meanScore: number;
    successDays: number;
    failedDays: number;
    successRate7dPct: number;
    portionBoundsCompliancePct: number;
    naturalUnclampedPct: number;
    meanScaleFactor: number;
    totalDurationMs: number;
    avgDurationMs: number;
  };
  afterSummary: {
    mapeCaloriesPct: number;
    mapeProteinPct: number;
    mapeCarbsPct: number;
    mapeFatPct: number;
    meanScore: number;
    successDays: number;
    failedDays: number;
    successRate7dPct: number;
    portionBoundsCompliancePct: number;
    naturalUnclampedPct: number;
    meanScaleFactor: number;
    totalDurationMs: number;
    avgDurationMs: number;
    totalSwapsApplied: number;
  };
  comparison: {
    scoreImprovementPct: number;
    calorieMapeReductionPct: number;
    proteinMapeReductionPct: number;
    carbsMapeReductionPct: number;
    fatMapeReductionPct: number;
    successRateGainPct: number;
  };
  days: DayRunMetrics[];
}

export interface ResearchBenchmarkSuiteReport {
  readonly dataSource: "synthetic_benchmark_only";
  readonly containsRealUserData: false;
  readonly generatedAtISO: string;
  readonly totalRecipesInPool: number;
  readonly totalScenarios: number;
  readonly totalSimulatedDayPlans: number;
  readonly aggregate: {
    avgEligiblePoolSize: number;
    avgExcludedCount: number;
    beforeMapeCaloriesPct: number;
    afterMapeCaloriesPct: number;
    beforeMapeProteinPct: number;
    afterMapeProteinPct: number;
    beforeMapeCarbsPct: number;
    afterMapeCarbsPct: number;
    beforeMapeFatPct: number;
    afterMapeFatPct: number;
    beforeScoreMean: number;
    afterScoreMean: number;
    overallScoreImprovementPct: number;
    beforeSuccessRatePct: number;
    afterSuccessRatePct: number;
    beforeFailedPlanCount: number;
    afterFailedPlanCount: number;
    portionBoundsCompliancePct: number;
    naturalUnclampedPct: number;
    totalOptimizationMs: number;
    avgOptimizationMsPerPlan: number;
  };
  readonly scenarios: ScenarioBenchmarkResult[];
}

const DAY_LABELS = [
  "Pazartesi",
  "Salı",
  "Çarşamba",
  "Perşembe",
  "Cuma",
  "Cumartesi",
  "Pazar",
] as const;

/**
 * YALNIZCA sentetik araştırma profilleri.
 * Gerçek kullanıcı form verileri, localStorage kayıtları veya kişisel sağlık verileri
 * bu modüle KESİNLİKLE aktarılmaz.
 */
export const SYNTHETIC_BENCHMARK_PROFILES: readonly SyntheticBenchmarkScenario[] = [
  {
    id: "syn-standard-maintain",
    code: "S-01",
    label: "Sentetik Profil 1 · Dengeli Koruma (2258 kcal)",
    description: "Alerji/kısıtsız standart yetişkin form koruma testi (25% P / 45% K / 30% Y).",
    isSynthetic: true,
    dailyTargetKcal: 2258,
    targetMacros: { protein: 141, carbs: 254, fat: 75 },
    allergies: [],
    conditions: [],
  },
  {
    id: "syn-weight-loss-1500",
    code: "S-02",
    label: "Sentetik Profil 2 · Kilo Verme (1500 kcal)",
    description: "Yüksek proteinli kilo verme makro dağılımı testi (30% P / 40% K / 30% Y).",
    isSynthetic: true,
    dailyTargetKcal: 1500,
    targetMacros: { protein: 113, carbs: 150, fat: 50 },
    allergies: [],
    conditions: [],
  },
  {
    id: "syn-floor-1200",
    code: "S-03",
    label: "Sentetik Profil 3 · Alt Güvenlik Tabanı (1200 kcal)",
    description: "1200 kcal alt sınırında gerçekçi porsiyon (0,65x) ve makro uyum testi.",
    isSynthetic: true,
    dailyTargetKcal: 1200,
    targetMacros: { protein: 90, carbs: 120, fat: 40 },
    allergies: [],
    conditions: [],
  },
  {
    id: "syn-allergy-dairy-gluten",
    code: "S-04",
    label: "Sentetik Profil 4 · Süt + Gluten Alerjisi (2258 kcal)",
    description: "Yüksek eleme oranlı ikili alerjen kısıtı altında 7 günlük plan başarısı.",
    isSynthetic: true,
    dailyTargetKcal: 2258,
    targetMacros: { protein: 141, carbs: 254, fat: 75 },
    allergies: ["Süt", "Gluten"],
    conditions: [],
  },
  {
    id: "syn-allergy-multi-seafood",
    code: "S-05",
    label: "Sentetik Profil 5 · Çoklu Alerji (Yumurta + Susam + Kabuklu)",
    description: "Çapraz bulaşma (Kabuklu→Balık) ve Susam (Simit dahil) filtreleme stres testi.",
    isSynthetic: true,
    dailyTargetKcal: 2000,
    targetMacros: { protein: 125, carbs: 225, fat: 67 },
    allergies: ["Yumurta", "Susam", "Kabuklu Deniz Ürünleri"],
    conditions: [],
  },
  {
    id: "syn-high-target-stress",
    code: "S-06",
    label: "Sentetik Profil 6 · Yüksek Enerji Sınır Testi (3500 kcal)",
    description: "1,60x gerçekçi porsiyon tavanını zorlayan kas kazanma stres testi (30% P / 45% K / 25% Y).",
    isSynthetic: true,
    dailyTargetKcal: 3500,
    targetMacros: { protein: 262, carbs: 394, fat: 97 },
    allergies: [],
    conditions: [],
  },
] as const;

export const RESEARCH_FORMULAS: readonly ResearchFormulaDefinition[] = [
  {
    id: "excluded-count",
    metricNumber: 1,
    title: "Elenen Tarif Sayısı ve Eleme Oranı",
    formula: "N_elenen = Σ I(kısıt_ihlali(r_i))   |   E% = (N_elenen / N_toplam) × 100",
    variables: "N_toplam = 200 tarif; I(·) alerjen, çapraz bulaşma veya belirsiz metadata ihlalinde 1, aksi halde 0.",
    interpretation: "Kısıtlar arttıkça elenen tarif sayısı yükselir; güvenli filtreleme ihlal riskini sıfırlar.",
  },
  {
    id: "eligible-pool",
    metricNumber: 2,
    title: "Uygun Tarif Havuzu Büyüklüğü",
    formula: "N_uygun = N_toplam − N_elenen   |   H% = (N_uygun / N_toplam) × 100",
    variables: "N_uygun: 4 öğün kategorisinde (Kahvaltı, Ara Öğün, Öğle, Akşam) güvenle seçilebilecek tarif sayısı.",
    interpretation: "Havuz büyüklüğü 7 günlük çeşitliliği ve makro optimizasyonunun arama uzayını belirler.",
  },
  {
    id: "calorie-deviation",
    metricNumber: 3,
    title: "Kalori Hedefinden Yüzde Sapma ve MAPE",
    formula: "Δ_K(%) = ((K_gerçek − K_hedef) / K_hedef) × 100   |   MAPE_K = (1/D) · Σ |Δ_K,d(%)|",
    variables: "K_gerçek: 5 öğün Atwater toplamı (kcal); K_hedef: günlük hedef (kcal); D = 7 gün.",
    interpretation: "|Δ_K| ≤ %10 kabul bandındadır. Sıfıra yaklaştıkça günlük enerji tutarlılığı artar.",
  },
  {
    id: "macro-deviation",
    metricNumber: 4,
    title: "Protein, Karbonhidrat ve Yağ Yüzde Sapmaları",
    formula: "Δ_M(%) = ((M_gerçek − M_hedef) / M_hedef) × 100   (M ∈ {P, K, Y})   |   MAPE_M = (1/D) · Σ |Δ_M,d(%)|",
    variables: "P: protein (g), K: karbonhidrat (g), Y: yağ (g). Atwater kontrolü: |4P + 4K + 9Y − K_gerçek| ≤ 10 kcal.",
    interpretation: "Her üç makro da ±%15 bandı içinde kalmadıkça plan 'Doğrulandı' kabul edilmez.",
  },
  {
    id: "optimization-gain",
    metricNumber: 5,
    title: "Optimizasyon Öncesi / Sonrası İyileşme Oranı",
    formula: "I_skor(%) = ((S_önce − S_sonra) / S_önce) × 100   |   ΔMAPE = MAPE_önce − MAPE_sonra",
    variables: "S: ağırlıklı çok-makrolu ceza skoru (düşük skor = hedefe daha yakın 5 öğün kombinasyonu).",
    interpretation: "Pozitif I_skor% ve pozitif ΔMAPE, çok öğünlü algoritmanın makro sapmalarını azalttığını gösterir.",
  },
  {
    id: "seven-day-success",
    metricNumber: 6,
    title: "7 Günlük Program Başarı Oranı",
    formula: "B_7(%) = (1/7) · Σ_{d=1..7} I(doğrulandı_d) × 100",
    variables: "doğrulandı_d = (5 öğün) ∧ (Atwater ≤ 10 kcal) ∧ (|Δ_K| ≤ %10) ∧ (|Δ_P,K,Y| ≤ %15).",
    interpretation: "Bir haftanın kaç gününde tüm enerji ve makro doğrulama kapılarının eşzamanlı geçildiğini ölçer.",
  },
  {
    id: "portion-compliance",
    metricNumber: 7,
    title: "Gerçekçi Porsiyon Sınırlarına Uyum",
    formula: "U_sınır(%) = (N_{f ∈ [0,65; 1,60]} / N_öğün) × 100   |   U_doğal(%) = (N_{sıkışmayan} / N_öğün) × 100",
    variables: "f_j: j. öğün ölçek çarpanı. Sınır dışı büyütme yasaktır; U_doğal kırpma olmadan hedefe uyan oranıdır.",
    interpretation: "U_sınır her zaman %100 olmalıdır; düşük U_doğal hedefin mevcut tarif kalorileri için zorlu olduğunu gösterir.",
  },
  {
    id: "runtime-and-failures",
    metricNumber: 8,
    title: "Optimizasyon Süresi ve Başarısız Plan Sayısı",
    formula: "t̄ = (1/K) · Σ_{k=1..K} t_k (ms)   |   N_başarısız = Σ_{k=1..K} I(¬doğrulandı_k)",
    variables: "t_k: k. günlük 5 öğünlü planın çalışma süresi (ms); K: simüle edilen toplam gün-plan sayısı.",
    interpretation: "Algoritmanın gerçek zamanlı tepki hızını ve gerçekçi sınırlar altında karşılanamayan uç durumları raporlar.",
  },
] as const;

function round2(n: number): number {
  return Number(n.toFixed(2));
}

function round1(n: number): number {
  return Number(n.toFixed(1));
}

function signedPct(actual: number, target: number): number {
  if (target <= 0) return 0;
  return round1(((actual - target) / target) * 100);
}

function nowMs(): number {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Tek bir sentetik test senaryosu için 7 günlük (opt öncesi vs opt sonrası)
 * performans ölçümünü mevcut algoritmayı değiştirmeden çalıştırır.
 */
export function runScenarioBenchmark(
  scenario: SyntheticBenchmarkScenario,
  recipes: RecipeItem[]
): ScenarioBenchmarkResult {
  const allergies = [...scenario.allergies];
  const conditions = [...scenario.conditions];
  const audit = auditRecipesForProfile(recipes, allergies, conditions);

  const days: DayRunMetrics[] = [];

  for (let dayIndex = 1; dayIndex <= 7; dayIndex += 1) {
    // 1) Optimizasyon Öncesi (Baseline)
    const t0Before = nowMs();
    const raw = buildFiveMealProgram({
      recipes,
      dailyTargetKcal: scenario.dailyTargetKcal,
      dayIndex,
      allergies,
      conditions,
      targetMacros: scenario.targetMacros,
      enableMacroOptimization: false,
    });
    const durBefore = Math.max(0.01, nowMs() - t0Before);

    // 2) Optimizasyon Sonrası (Çok Öğünlü Makro Optimizasyonu)
    const t0After = nowMs();
    const opt = buildFiveMealProgram({
      recipes,
      dailyTargetKcal: scenario.dailyTargetKcal,
      dayIndex,
      allergies,
      conditions,
      targetMacros: scenario.targetMacros,
      enableMacroOptimization: true,
    });
    const durAfter = Math.max(0.01, nowMs() - t0After);

    const extractPortionStats = (prog: typeof raw) => {
      const items = prog.entries.map((e) => e.item).filter((x): x is NonNullable<typeof x> => x !== null);
      if (items.length === 0) {
        return { withinBoundsRatioPct: 0, unclampedRatioPct: 0, meanScaleFactor: 0 };
      }
      const inBounds = items.filter(
        (i) => i.scaleFactor >= MIN_REALISTIC_SCALE && i.scaleFactor <= MAX_REALISTIC_SCALE
      ).length;
      const unclamped = items.filter((i) => !i.wasScaleClamped).length;
      const avgScale = mean(items.map((i) => i.scaleFactor));
      return {
        withinBoundsRatioPct: round1((inBounds / items.length) * 100),
        unclampedRatioPct: round1((unclamped / items.length) * 100),
        meanScaleFactor: round2(avgScale),
      };
    };

    const beforeP = extractPortionStats(raw);
    const afterP = extractPortionStats(opt);

    days.push({
      dayIndex,
      dayLabel: DAY_LABELS[dayIndex - 1] ?? `Gün ${dayIndex}`,
      before: {
        calories: raw.totals.calories,
        protein: raw.totals.protein,
        carbs: raw.totals.carbs,
        fat: raw.totals.fat,
        calorieDevPct: signedPct(raw.totals.calories, scenario.dailyTargetKcal),
        proteinDevPct: signedPct(raw.totals.protein, scenario.targetMacros.protein),
        carbsDevPct: signedPct(raw.totals.carbs, scenario.targetMacros.carbs),
        fatDevPct: signedPct(raw.totals.fat, scenario.targetMacros.fat),
        score: raw.optimizationReport.initialScore,
        valid: raw.validation.valid,
        withinBoundsRatioPct: beforeP.withinBoundsRatioPct,
        unclampedRatioPct: beforeP.unclampedRatioPct,
        meanScaleFactor: beforeP.meanScaleFactor,
        durationMs: round2(durBefore),
      },
      after: {
        calories: opt.totals.calories,
        protein: opt.totals.protein,
        carbs: opt.totals.carbs,
        fat: opt.totals.fat,
        calorieDevPct: signedPct(opt.totals.calories, scenario.dailyTargetKcal),
        proteinDevPct: signedPct(opt.totals.protein, scenario.targetMacros.protein),
        carbsDevPct: signedPct(opt.totals.carbs, scenario.targetMacros.carbs),
        fatDevPct: signedPct(opt.totals.fat, scenario.targetMacros.fat),
        score: opt.optimizationReport.finalScore,
        valid: opt.validation.valid,
        withinBoundsRatioPct: afterP.withinBoundsRatioPct,
        unclampedRatioPct: afterP.unclampedRatioPct,
        meanScaleFactor: afterP.meanScaleFactor,
        durationMs: round2(durAfter),
        swapsApplied: opt.optimizationReport.appliedSwaps.length,
        failureReasons: opt.validation.failureReasons,
      },
    });
  }

  const summarize = (mode: "before" | "after") => {
    const list = days.map((d) => d[mode]);
    const successDays = list.filter((x) => x.valid).length;
    const totalDurationMs = round2(list.reduce((s, x) => s + x.durationMs, 0));
    return {
      mapeCaloriesPct: round1(mean(list.map((x) => Math.abs(x.calorieDevPct)))),
      mapeProteinPct: round1(mean(list.map((x) => Math.abs(x.proteinDevPct)))),
      mapeCarbsPct: round1(mean(list.map((x) => Math.abs(x.carbsDevPct)))),
      mapeFatPct: round1(mean(list.map((x) => Math.abs(x.fatDevPct)))),
      meanScore: round2(mean(list.map((x) => x.score))),
      successDays,
      failedDays: 7 - successDays,
      successRate7dPct: round1((successDays / 7) * 100),
      portionBoundsCompliancePct: round1(mean(list.map((x) => x.withinBoundsRatioPct))),
      naturalUnclampedPct: round1(mean(list.map((x) => x.unclampedRatioPct))),
      meanScaleFactor: round2(mean(list.map((x) => x.meanScaleFactor))),
      totalDurationMs,
      avgDurationMs: round2(totalDurationMs / 7),
    };
  };

  const beforeSummary = summarize("before");
  const afterBase = summarize("after");
  const afterSummary = {
    ...afterBase,
    totalSwapsApplied: days.reduce((s, d) => s + d.after.swapsApplied, 0),
  };

  const scoreImprovementPct =
    beforeSummary.meanScore > 0
      ? round1(((beforeSummary.meanScore - afterSummary.meanScore) / beforeSummary.meanScore) * 100)
      : 0;

  return {
    scenario,
    filterStats: {
      totalRecipes: audit.totalRecipes,
      eligibleCount: audit.safeCount,
      excludedCount: audit.excludedCount,
      exclusionRatePct:
        audit.totalRecipes > 0 ? round1((audit.excludedCount / audit.totalRecipes) * 100) : 0,
      eligibilityRatePct:
        audit.totalRecipes > 0 ? round1((audit.safeCount / audit.totalRecipes) * 100) : 0,
      byMealType: audit.byMealType,
    },
    beforeSummary,
    afterSummary,
    comparison: {
      scoreImprovementPct,
      calorieMapeReductionPct: round1(beforeSummary.mapeCaloriesPct - afterSummary.mapeCaloriesPct),
      proteinMapeReductionPct: round1(beforeSummary.mapeProteinPct - afterSummary.mapeProteinPct),
      carbsMapeReductionPct: round1(beforeSummary.mapeCarbsPct - afterSummary.mapeCarbsPct),
      fatMapeReductionPct: round1(beforeSummary.mapeFatPct - afterSummary.mapeFatPct),
      successRateGainPct: round1(afterSummary.successRate7dPct - beforeSummary.successRate7dPct),
    },
    days,
  };
}

/**
 * Tüm sentetik araştırma senaryolarını çalıştırır ve toplu performans raporu üretir.
 * Gerçek kullanıcı verisine hiçbir şekilde erişmez.
 */
export function runResearchBenchmarkSuite(
  recipes: RecipeItem[],
  scenarios: readonly SyntheticBenchmarkScenario[] = SYNTHETIC_BENCHMARK_PROFILES
): ResearchBenchmarkSuiteReport {
  // Güvenlik: Yalnızca isSynthetic === true işaretli test profillerini kabul et
  const validatedScenarios = scenarios.filter((s) => s.isSynthetic === true);
  const results = validatedScenarios.map((s) => runScenarioBenchmark(s, recipes));

  const totalSimulatedDayPlans = results.length * 7;
  const beforeScoreMean = round2(mean(results.map((r) => r.beforeSummary.meanScore)));
  const afterScoreMean = round2(mean(results.map((r) => r.afterSummary.meanScore)));
  const overallScoreImprovementPct =
    beforeScoreMean > 0
      ? round1(((beforeScoreMean - afterScoreMean) / beforeScoreMean) * 100)
      : 0;

  const beforeSuccessDays = results.reduce((s, r) => s + r.beforeSummary.successDays, 0);
  const afterSuccessDays = results.reduce((s, r) => s + r.afterSummary.successDays, 0);
  const totalOptimizationMs = round2(
    results.reduce((s, r) => s + r.afterSummary.totalDurationMs, 0)
  );

  return {
    dataSource: "synthetic_benchmark_only",
    containsRealUserData: false,
    generatedAtISO: new Date().toISOString(),
    totalRecipesInPool: recipes.length,
    totalScenarios: results.length,
    totalSimulatedDayPlans,
    aggregate: {
      avgEligiblePoolSize: round1(mean(results.map((r) => r.filterStats.eligibleCount))),
      avgExcludedCount: round1(mean(results.map((r) => r.filterStats.excludedCount))),
      beforeMapeCaloriesPct: round1(mean(results.map((r) => r.beforeSummary.mapeCaloriesPct))),
      afterMapeCaloriesPct: round1(mean(results.map((r) => r.afterSummary.mapeCaloriesPct))),
      beforeMapeProteinPct: round1(mean(results.map((r) => r.beforeSummary.mapeProteinPct))),
      afterMapeProteinPct: round1(mean(results.map((r) => r.afterSummary.mapeProteinPct))),
      beforeMapeCarbsPct: round1(mean(results.map((r) => r.beforeSummary.mapeCarbsPct))),
      afterMapeCarbsPct: round1(mean(results.map((r) => r.beforeSummary.mapeCarbsPct))),
      beforeMapeFatPct: round1(mean(results.map((r) => r.beforeSummary.mapeFatPct))),
      afterMapeFatPct: round1(mean(results.map((r) => r.afterSummary.mapeFatPct))),
      beforeScoreMean,
      afterScoreMean,
      overallScoreImprovementPct,
      beforeSuccessRatePct:
        totalSimulatedDayPlans > 0
          ? round1((beforeSuccessDays / totalSimulatedDayPlans) * 100)
          : 0,
      afterSuccessRatePct:
        totalSimulatedDayPlans > 0
          ? round1((afterSuccessDays / totalSimulatedDayPlans) * 100)
          : 0,
      beforeFailedPlanCount: totalSimulatedDayPlans - beforeSuccessDays,
      afterFailedPlanCount: totalSimulatedDayPlans - afterSuccessDays,
      portionBoundsCompliancePct: round1(
        mean(results.map((r) => r.afterSummary.portionBoundsCompliancePct))
      ),
      naturalUnclampedPct: round1(
        mean(results.map((r) => r.afterSummary.naturalUnclampedPct))
      ),
      totalOptimizationMs,
      avgOptimizationMsPerPlan:
        totalSimulatedDayPlans > 0
          ? round2(totalOptimizationMs / totalSimulatedDayPlans)
          : 0,
    },
    scenarios: results,
  };
}

/**
 * Yalnızca sentetik araştırma sonuçlarını JSON olarak dışa aktarır.
 * Gerçek kullanıcı verisi içerdiği şüphesinde hata fırlatır.
 */
export function serializeSyntheticReportJSON(
  report: ResearchBenchmarkSuiteReport
): string {
  if (
    report.dataSource !== "synthetic_benchmark_only" ||
    report.containsRealUserData !== false
  ) {
    throw new Error(
      "Güvenlik ihlali: Yalnızca sentetik araştırma raporları dışa aktarılabilir."
    );
  }
  return JSON.stringify(report, null, 2);
}
