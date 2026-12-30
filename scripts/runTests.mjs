import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { calculateNutrition } from "../src/lib/calculateNutrition.ts";
import {
  buildNextDayAdaptedPlan,
  computeDayAdherencePct,
  estimateActualKcalFromChecks,
  normalizeSequentialDates,
} from "../src/lib/adherencePlanner.ts";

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

console.log("=== FITMATH AI 12 Maddeli Doğrulama ve Birim Testleri ===");

// 1. 18 yaş altı kontrolü
test("1. 18 yaş altı kontrolü (expert_required)", () => {
  const res = calculateNutrition({
    age: 17,
    weight: 68,
    height: 170,
    gender: "Kadın",
    activity: 1.55,
    goal: "Kilo Verme",
  });
  assert.equal(res.status, "expert_required");
  assert.equal(res.targetCalories, undefined);
});

// 2. Geçersiz boy ve kilo kontrolü
test("2. Geçersiz boy, kilo ve yaş kontrolü", () => {
  assert.throws(() =>
    calculateNutrition({ age: 0, weight: 70, height: 170, gender: "male", activity: 1.55, goal: "lose" })
  );
  assert.throws(() =>
    calculateNutrition({ age: 25, weight: -5, height: 170, gender: "male", activity: 1.55, goal: "lose" })
  );
  assert.throws(() =>
    calculateNutrition({ age: 25, weight: 70, height: 0, gender: "male", activity: 1.55, goal: "lose" })
  );
  const pageSrc = fs.readFileSync("src/app/page.tsx", "utf8");
  assert.ok(pageSrc.includes("heightCm: 0"), "İlk açılışta boy boş başlamalı");
  assert.ok(pageSrc.includes("weightKg: 0"), "İlk açılışta kilo boş başlamalı");
  assert.ok(pageSrc.includes("age: 0"), "İlk açılışta yaş boş başlamalı");
});

// 3. Kalori hesaplama testi
test("3. Kalori hesaplama testi (Mifflin-St Jeor + 1200/1500 güvenlik tabanı)", () => {
  const m = calculateNutrition({
    age: 25,
    weight: 80,
    height: 180,
    gender: "Erkek",
    activity: 1.55,
    goal: "Form Koruma",
  });
  assert.equal(m.status, "success");
  assert.equal(m.bmr, 1805);
  assert.equal(m.tdee, Math.round(1805 * 1.55));

  const fFloor = calculateNutrition({
    age: 30,
    weight: 46,
    height: 152,
    gender: "Kadın",
    activity: 1.2,
    goal: "Kilo Verme",
  });
  assert.equal(fFloor.status, "success");
  assert.equal(fFloor.safetyFloorApplied, true);
  assert.equal(fFloor.targetCalories, 1200);

  const mFloor = calculateNutrition({
    age: 40,
    weight: 50,
    height: 160,
    gender: "Erkek",
    activity: 1.2,
    goal: "Kilo Verme",
  });
  assert.equal(mFloor.status, "success");
  assert.equal(mFloor.safetyFloorApplied, true);
  assert.equal(mFloor.targetCalories, 1500);
});

// 4. Makro enerji testi (4P + 4KH + 9Y)
test("4. Makro enerji testi (4/4/9 Atwater ve yuvarlama farkı)", () => {
  const targetKcal = 2000;
  const p = Math.round((targetKcal * 0.25) / 4);
  const c = Math.round((targetKcal * 0.45) / 4);
  const f = Math.round((targetKcal * 0.30) / 9);
  const atwater = p * 4 + c * 4 + f * 9;
  assert.ok(Math.abs(atwater - targetKcal) <= 15, `Atwater farkı yüksek: ${atwater}`);

  const mathSrc = fs.readFileSync("src/lib/mathEngine.ts", "utf8");
  assert.ok(mathSrc.includes("macroEnergyCheckKcal"));
  assert.ok(mathSrc.includes("macroRoundingDiffKcal"));
});

// 5. 200 benzersiz tarif testi
test("5. 200 benzersiz tarif testi (tekrar eden ID/kod yok)", () => {
  const txt = fs.readFileSync("src/data/recipes200.ts", "utf8");
  const sectionMatches = [...txt.matchAll(/const RAW_(BREAKFAST|SNACK|LUNCH|DINNER) = `([\s\S]*?)`;/g)];
  assert.equal(sectionMatches.length, 4);
  const seenKeys = new Set();
  let total = 0;
  for (const m of sectionMatches) {
    const lines = m[2].trim().split("\n").map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      const [no] = line.split("\t");
      const key = `${m[1]}-${no.trim()}`;
      assert.equal(seenKeys.has(key), false, `Tekrarlanan tarif anahtarı: ${key}`);
      seenKeys.add(key);
      total += 1;
    }
  }
  assert.equal(total, 200);
});

// 6. 50'şer tarif kategori testi
test("6. 50'şer tarif kategori testi (Kahvaltı/Ara/Öğle/Akşam)", () => {
  const txt = fs.readFileSync("src/data/recipes200.ts", "utf8");
  const sectionMatches = [...txt.matchAll(/const RAW_(BREAKFAST|SNACK|LUNCH|DINNER) = `([\s\S]*?)`;/g)];
  const counts = Object.fromEntries(
    sectionMatches.map((m) => [
      m[1],
      m[2].trim().split("\n").map((l) => l.trim()).filter(Boolean).length,
    ])
  );
  assert.equal(counts.BREAKFAST, 50);
  assert.equal(counts.SNACK, 50);
  assert.equal(counts.LUNCH, 50);
  assert.equal(counts.DINNER, 50);
});

// 7. Alerji filtreleme testi (9 alerjen + eksik metadata reddi)
test("7. Alerji filtreleme testi (9 alerjen + eksik alerjen verisi reddi)", () => {
  const src = fs.readFileSync("src/data/recipes200.ts", "utf8");
  for (const label of [
    "Süt",
    "Yumurta",
    "Gluten",
    "Yer Fıstığı",
    "Ağaç Yemişleri",
    "Susam",
    "Soya",
    "Balık",
    "Kabuklu Deniz Ürünleri",
  ]) {
    assert.ok(src.includes(`"${label}"`), `Eksik alerjen kontrolü: ${label}`);
  }
  const engineSrc = fs.readFileSync("src/lib/integratedProgramEngine.ts", "utf8");
  assert.ok(engineSrc.includes("!Array.isArray(recipe.allergens)"));
  assert.ok(engineSrc.includes("!Array.isArray(r.allergens)"));
});

// 8. Hastalık güvenlik testi
test("8. Hastalık güvenlik testi (hamilelik, emzirme, yeme bozukluğu, ilaç, kronik)", () => {
  for (const cond of ["hamilelik", "emzirme", "yeme_bozuklugu_riski"]) {
    const r = calculateNutrition({
      age: 28,
      weight: 64,
      height: 166,
      gender: "Kadın",
      activity: 1.375,
      goal: "Kilo Verme",
      specialConditions: [cond],
    });
    assert.equal(r.status, "expert_required");
  }
  const med = calculateNutrition({
    age: 35,
    weight: 78,
    height: 175,
    gender: "Erkek",
    activity: 1.375,
    goal: "Kilo Verme",
    medications: "tiroid ilacı",
  });
  assert.equal(med.status, "expert_required");

  const chr = calculateNutrition({
    age: 40,
    weight: 84,
    height: 176,
    gender: "Erkek",
    activity: 1.2,
    goal: "Kilo Verme",
    hasChronicDisease: true,
  });
  assert.equal(chr.status, "expert_required");
});

// 9. Öğün toplamı testi (5 öğün payı toplamı = %100)
test("9. Öğün toplamı testi (5 öğün pay toplamı = 1.00)", () => {
  const src = fs.readFileSync("src/lib/integratedProgramEngine.ts", "utf8");
  const shares = [...src.matchAll(/share:\s*(0\.\d+)/g)].map((m) => Number(m[1]));
  assert.equal(shares.length, 5);
  const sum = Number(shares.reduce((a, b) => a + b, 0).toFixed(2));
  assert.equal(sum, 1.0);
});

// 10. Haftalık plan testi (seviye, ekipman, dinlenme günü ve MET yaklaşık etiketi)
test("10. Haftalık plan testi (seviye/ekipman filtresi + dinlenme günü)", () => {
  const wSrc = fs.readFileSync("src/lib/workoutEngine.ts", "utf8");
  assert.ok(wSrc.includes('level === "baslangic"'));
  assert.ok(wSrc.includes('level === "ileri"'));
  assert.ok(wSrc.includes("hasDumbbell"));
  assert.ok(wSrc.includes("hasBand"));
  assert.ok(wSrc.includes("hasBench"));
  assert.ok(wSrc.includes('makeDay("Pazar", "Dinlenme", true, [])'));
  const dSrc = fs.readFileSync("src/components/ResultsDashboard.tsx", "utf8");
  assert.ok(dSrc.includes("(tahmini / yaklaşık)"));
});

// 11. Profil kayıt ve adaptif takip testi (5 öğün + spor)
test("11. Profil kayıt ve adaptif takip testi (5 öğün, boş gün, ardışık tarih, localStorage)", () => {
  const pageSrc = fs.readFileSync("src/app/page.tsx", "utf8");
  assert.ok(pageSrc.includes('"fitmathai_profile_v1"'));
  assert.ok(pageSrc.includes('"fitmathai_tracker_v1"'));
  const empty = {
    dayIndex: 1,
    dateISO: "2026-12-30",
    targetKcal: 2000,
    checks: {
      "Kahvaltı": false,
      "Sabah Ara Öğünü": false,
      "Öğle": false,
      "İkindi Ara Öğünü": false,
      "Akşam": false,
      exercise: false,
    },
    actualKcal: 0,
  };
  assert.equal(
    buildNextDayAdaptedPlan({
      history: [empty],
      baseDailyTargetKcal: 2000,
      sex: "male",
      goal: "lose",
      remainingDays: 7,
    }).strategyLabel,
    "Henüz veri girilmedi"
  );
  const doneRow = {
    ...empty,
    checks: {
      "Kahvaltı": true,
      "Sabah Ara Öğünü": true,
      "Öğle": true,
      "İkindi Ara Öğünü": true,
      "Akşam": false,
      exercise: true,
    },
    actualKcal: 2500,
  };
  assert.equal(computeDayAdherencePct(doneRow), 83);
  assert.equal(estimateActualKcalFromChecks(empty), 0);
  const seq = normalizeSequentialDates([doneRow, { ...empty, dayIndex: 2 }], "2026-12-30");
  assert.equal(seq[0].dateISO, "2026-12-30");
  assert.equal(seq[1].dateISO, "2026-12-31");
});

// 12. Mobil ekran, yinelenen bölüm temizliği ve hash gizleme testi
test("12. Mobil uyumluluk, tek ana program ve hash kaldırma kontrolü", () => {
  const pageSrc = fs.readFileSync("src/app/page.tsx", "utf8");
  assert.equal(pageSrc.includes("İmza: {profileSignature}"), false, "Profil hash ekrandan kaldırılmış olmalı");
  assert.equal(pageSrc.includes("<ScaledDietSection"), false, "İkinci yinelenen diyet bölümü kaldırılmış olmalı");
  assert.ok(pageSrc.includes("hideLegacyMeals={true}"), "ResultsDashboard eski öğün kopyalarını gizlemeli");
  assert.ok(
    pageSrc.includes("{ALL_RECIPES.length} Tarif Havuzu"),
    "Hero rozeti gerçek veri sayısını (ALL_RECIPES.length) göstermeli"
  );
  assert.equal(
    pageSrc.includes("effectiveProfile"),
    false,
    "Sahte 170/70/25 effectiveProfile fallback kaldırılmış olmalı"
  );
  assert.ok(
    pageSrc.includes("ALL_RECIPES.map((r) =>"),
    "ClinicalSwapAccordion tek kaynak ALL_RECIPES kullanmalı"
  );

  const secretPatterns = [/sk-[a-zA-Z0-9]{20,}/, /AIza[0-9A-Za-z\-_]{30,}/, /ghp_[a-zA-Z0-9]{20,}/];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (/\.(ts|tsx|js|jsx|mjs)$/.test(e.name)) {
        const content = fs.readFileSync(full, "utf8");
        for (const p of secretPatterns) {
          assert.equal(p.test(content), false, `Olası gizli anahtar: ${full}`);
        }
      }
    }
  };
  walk("src");
});

// 13. Merkezi unifiedMathEngine ve 7 benzersiz gün kısaltması
test("13. Merkezi unifiedMathEngine (7 fonksiyon) ve benzersiz gün etiketleri", () => {
  const src = fs.readFileSync("src/lib/unifiedMathEngine.ts", "utf8");
  for (const fn of [
    "export function calculateBMR",
    "export function calculateTDEE",
    "export function calculateBMI",
    "export function calculateMacros",
    "export function calculateRecipeNutrition",
    "export function calculateDailyPlan",
    "export function calculateNutritionDeviation",
  ]) {
    assert.ok(src.includes(fn), `Eksik merkezi fonksiyon: ${fn}`);
  }
  const scaledSrc = fs.readFileSync("src/components/ScaledDietSection.tsx", "utf8");
  for (const abbr of ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"]) {
    assert.ok(scaledSrc.includes(`'${abbr}'`), `Eksik benzersiz gün kısaltması: ${abbr}`);
  }
});

// 14. Kaynak düzeyinde Atwater eşitliği ve aktif/dinlenme spor ayrımı
test("14. Kaynak düzeyinde Atwater (4P+4K+9Y) ve dinlenme/aktif spor ayrımı", () => {
  const r200 = fs.readFileSync("src/data/recipes200.ts", "utf8");
  assert.ok(
    r200.includes("Math.round(b.p * 4 + b.c * 4 + b.f * 9)"),
    "recipes200.ts kaloriyi doğrudan 4P+4K+9Y ile üretmeli"
  );
  const scaleSrc = fs.readFileSync("src/lib/scalingEngine.ts", "utf8");
  assert.ok(
    scaleSrc.includes("round1(protein * 4 + carbs * 4 + fat * 9)"),
    "scalingEngine.ts kaloriyi doğrudan Atwater ile hesaplamalı"
  );
  const wSrc = fs.readFileSync("src/lib/workoutEngine.ts", "utf8");
  assert.ok(wSrc.includes("weeklyActiveMinutes"), "Haftalık aktif dakika ayrı hesaplanmalı");
  assert.ok(wSrc.includes("restRecoveryCalories"), "Dinlenme günü enerjisi aktif spordan ayrılmalı");
  const intSrc = fs.readFileSync("src/components/IntegratedDailyProgramSection.tsx", "utf8");
  for (const abbr of ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"]) {
    assert.ok(intSrc.includes(`"${abbr}"`), `IntegratedDailyProgramSection gün eksik: ${abbr}`);
  }
});

// 15. Sert alerji güvenliği (sıfır alerjenli geri dönüş) ve esneme/dinlenme ayrımı
test("15. Sert alerji güvenliği (geri dönüş yok) ve esneme/dinlenme günü ayrımı", () => {
  for (const file of ["src/lib/integratedProgramEngine.ts", "src/lib/planEngine.ts"]) {
    const src = fs.readFileSync(file, "utf8");
    assert.equal(
      src.includes("safePool.length > 0 ? safePool : pool"),
      false,
      `${file} içinde alerjenli havuza geri dönüş kalmamalı`
    );
    assert.equal(
      src.includes("safe.length > 0 ? safe : pool"),
      false,
      `${file} içinde alerjenli havuza geri dönüş kalmamalı`
    );
  }
  const wSrc = fs.readFileSync("src/lib/workoutEngine.ts", "utf8");
  assert.equal(
    wSrc.includes('makeDay("Çarşamba", "Aktif Toparlanma", true'),
    false,
    "Çarşamba esneme/mobilite günü tam dinlenme günü olarak işaretlenmemeli"
  );
  assert.ok(
    wSrc.includes('makeDay("Pazar", "Dinlenme", true, [])'),
    "Pazar tam dinlenme günü olmalı"
  );
  assert.ok(
    wSrc.includes("tam dinlenme günü değildir"),
    "Çarşamba esneme/mobilite notu tam dinlenme olmadığını belirtmeli"
  );
});

console.log(`=== SONUÇ: ${passed} BAŞARILI / ${failed} BAŞARISIZ ===`);
if (failed > 0) process.exit(1);
