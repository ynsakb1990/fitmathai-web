import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const PROJECT_SRC = path.resolve(process.cwd(), "src");
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const base = path.join(PROJECT_SRC, specifier.slice(2));
      for (const cand of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
          return { url: pathToFileURL(cand).href, shortCircuit: true };
        }
      }
    }
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
      const base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
      if (!fs.existsSync(base) || fs.statSync(base).isDirectory()) {
        for (const cand of [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
          if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
            return { url: pathToFileURL(cand).href, shortCircuit: true };
          }
        }
      }
    }
    return nextResolve(specifier, context);
  },
});

const { ALL_RECIPES } = await import("../src/data/recipes200.ts");
const {
  RESEARCH_FORMULAS,
  runResearchBenchmarkSuite,
  runScenarioBenchmark,
  serializeSyntheticReportJSON,
  SYNTHETIC_BENCHMARK_PROFILES,
} = await import("../src/lib/researchAnalytics.ts");

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

console.log("=== FITMATH AI Araştırma & Performans Analiz Modülü Testleri ===");

const report = runResearchBenchmarkSuite(ALL_RECIPES, SYNTHETIC_BENCHMARK_PROFILES);

// 1. 8 matematiksel formül tanımı eksiksiz olmalı
test("1. 8 matematiksel formül tanımı eksiksiz mevcut", () => {
  assert.equal(RESEARCH_FORMULAS.length, 8);
  assert.deepEqual(
    RESEARCH_FORMULAS.map((f) => f.metricNumber),
    [1, 2, 3, 4, 5, 6, 7, 8]
  );
});

// 2. Alerji ve kısıt filtreleme sayımları (N_uygun + N_elenen = 200)
test("2. Her sentetik senaryoda N_uygun + N_elenen = 200 ve oranlar tutarlı", () => {
  assert.equal(report.totalRecipesInPool, 200);
  assert.equal(report.scenarios.length, 6);
  for (const s of report.scenarios) {
    assert.equal(
      s.filterStats.eligibleCount + s.filterStats.excludedCount,
      200,
      `${s.scenario.code} toplamı 200 olmalı`
    );
    const expectedExclPct = Number(((s.filterStats.excludedCount / 200) * 100).toFixed(1));
    assert.equal(s.filterStats.exclusionRatePct, expectedExclPct);
  }
  const s04 = report.scenarios.find((s) => s.scenario.code === "S-04");
  assert.ok(s04 && s04.filterStats.excludedCount > 90, "Süt+Gluten en az 90 tarifi elemeli");
  const s05 = report.scenarios.find((s) => s.scenario.code === "S-05");
  assert.ok(s05 && s05.filterStats.excludedCount >= 35, "Yumurta+Susam+Kabuklu çapraz bulaşmayla tarif elemeli");
});

// 3. Kalori ve makro sapma yüzdeleri (MAPE) matematiksel doğrulaması
test("3. Kalori, protein, karbonhidrat ve yağ MAPE hesaplamaları matematiksel olarak doğru", () => {
  for (const s of report.scenarios) {
    assert.equal(s.days.length, 7);
    const meanAbs = (arr) =>
      Number((arr.reduce((a, b) => a + Math.abs(b), 0) / arr.length).toFixed(1));
    assert.equal(
      s.afterSummary.mapeCaloriesPct,
      meanAbs(s.days.map((d) => d.after.calorieDevPct))
    );
    assert.equal(
      s.afterSummary.mapeProteinPct,
      meanAbs(s.days.map((d) => d.after.proteinDevPct))
    );
    assert.equal(
      s.afterSummary.mapeCarbsPct,
      meanAbs(s.days.map((d) => d.after.carbsDevPct))
    );
    assert.equal(
      s.afterSummary.mapeFatPct,
      meanAbs(s.days.map((d) => d.after.fatDevPct))
    );
  }
});

// 4. Optimizasyon öncesi vs sonrası karşılaştırma (ölçülebilir iyileşme)
test("4. Optimizasyon sonrası ortalama ceza skoru düşer ve 7 günlük başarı oranı artar", () => {
  assert.ok(
    report.aggregate.afterScoreMean < report.aggregate.beforeScoreMean,
    "Optimizasyon ortalama skoru düşürmeli"
  );
  assert.ok(report.aggregate.overallScoreImprovementPct > 50, "Skor iyileşmesi > %50 olmalı");
  assert.ok(
    report.aggregate.afterSuccessRatePct > report.aggregate.beforeSuccessRatePct,
    "7 günlük başarı oranı optimizasyonla artmalı"
  );
  assert.ok(
    report.aggregate.afterFailedPlanCount < report.aggregate.beforeFailedPlanCount,
    "Başarısız plan sayısı azalmalı"
  );
});

// 5. Gerçekçi porsiyon sınırlarına %100 uyum ve 3500 kcal sınır stres testi
test("5. Gerçekçi porsiyon sınırı uyumu %100 ve 3500 kcal stres testi dürüstçe başarısız raporlanır", () => {
  assert.equal(report.aggregate.portionBoundsCompliancePct, 100);
  for (const s of report.scenarios) {
    assert.equal(s.afterSummary.portionBoundsCompliancePct, 100);
    assert.equal(s.afterSummary.successDays + s.afterSummary.failedDays, 7);
  }
  const s06 = report.scenarios.find((s) => s.scenario.code === "S-06");
  assert.ok(s06, "S-06 3500 kcal stres senaryosu olmalı");
  assert.equal(s06.afterSummary.failedDays, 7, "3500 kcal hedefinde 1,60x tavanı nedeniyle 7/7 gün başarısız raporlanmalı");
  assert.ok(s06.afterSummary.naturalUnclampedPct < 50, "3500 kcal'da doğal (kırpılmayan) porsiyon oranı düşük olmalı");
});

// 6. Optimizasyon süresi ölçümü (ms > 0)
test("6. Optimizasyon süresi her gün ve toplu raporda ölçülür", () => {
  assert.equal(report.totalSimulatedDayPlans, 42);
  assert.ok(report.aggregate.totalOptimizationMs > 0);
  assert.ok(report.aggregate.avgOptimizationMsPerPlan > 0);
  for (const s of report.scenarios) {
    assert.ok(s.afterSummary.totalDurationMs > 0);
    assert.ok(s.afterSummary.avgDurationMs > 0);
  }
});

// 7. Katı veri ayrımı: gerçek kullanıcı verisi okunmaz, kaydedilmez, dışarı aktarılmaz
test("7. Test verileri ile gerçek kullanıcı verileri tamamen ayrılmıştır (sıfır veri sızıntısı)", () => {
  assert.equal(report.dataSource, "synthetic_benchmark_only");
  assert.equal(report.containsRealUserData, false);
  for (const sc of SYNTHETIC_BENCHMARK_PROFILES) {
    assert.equal(sc.isSynthetic, true);
  }

  // Sentetik rapor JSON dışa aktarımı çalışır
  const serialized = serializeSyntheticReportJSON(report);
  const parsed = JSON.parse(serialized);
  assert.equal(parsed.dataSource, "synthetic_benchmark_only");
  assert.equal(parsed.containsRealUserData, false);

  // Sentetik olmayan rapor dışa aktarımı reddedilir
  assert.throws(() =>
    serializeSyntheticReportJSON({ ...report, containsRealUserData: true })
  );

  // UI bileşeni hiçbir kullanıcı profili prop'u almaz ve localStorage kullanmaz
  const compSrc = fs.readFileSync("src/components/ResearchAnalyticsModule.tsx", "utf8");
  assert.ok(compSrc.includes("export function ResearchAnalyticsModule()"), "Bileşen gerçek kullanıcı prop'u almamalı");
  assert.equal(compSrc.includes("localStorage"), false, "Araştırma modülü localStorage'a erişmemeli");
  assert.equal(compSrc.includes("fitmathai_profile_v1"), false);

  const pageSrc = fs.readFileSync("src/app/page.tsx", "utf8");
  assert.ok(pageSrc.includes("<ResearchAnalyticsModule />"), "page.tsx modülü sıfır prop ile bağlamalı");

  // Sentetik olmayan profil enjekte edilirse runResearchBenchmarkSuite dışarıda bırakır
  const fakeRealUser = { ...SYNTHETIC_BENCHMARK_PROFILES[0], isSynthetic: false };
  const filteredSuite = runResearchBenchmarkSuite(ALL_RECIPES, [fakeRealUser]);
  assert.equal(filteredSuite.totalScenarios, 0);
});

// 8. Tekil senaryo çalıştırıcı doğrulaması (S-01 7/7 başarı)
test("8. Tekil sentetik senaryo (S-01) optimizasyon sonrası 7/7 gün doğrulanır", () => {
  const s01 = runScenarioBenchmark(SYNTHETIC_BENCHMARK_PROFILES[0], ALL_RECIPES);
  assert.equal(s01.afterSummary.successDays, 7);
  assert.equal(s01.afterSummary.successRate7dPct, 100);
  assert.equal(s01.afterSummary.failedDays, 0);
});

console.log(`=== SONUÇ: ${passed} BAŞARILI / ${failed} BAŞARISIZ ===`);
if (failed > 0) process.exit(1);
