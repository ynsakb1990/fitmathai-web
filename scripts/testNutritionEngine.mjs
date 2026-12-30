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

const {
  buildWeeklyDailyPlans,
  calculateBMI,
  calculateBMR,
  calculateDailyNutrition,
  calculateDeviation,
  calculateMacroEnergy,
  calculateMacros,
  calculateRecipeNutrition,
  calculateTDEE,
  filterRecipesForEngine,
  REQUIRED_MEAL_SLOTS,
  UNIQUE_WEEKDAYS,
  validateNutrition,
  validateProfile,
} = await import("../src/engine/nutritionEngine.ts");
const {
  auditRecipesForProfile,
  buildFiveMealProgram,
  MAX_REALISTIC_SCALE,
  MIN_REALISTIC_SCALE,
  rankMacroAwareAlternatives,
  scaleRecipeForTarget,
} = await import("../src/lib/integratedProgramEngine.ts");
const { ALL_RECIPES } = await import("../src/data/recipes200.ts");
const { calculateNutrition } = await import("../src/lib/calculateNutrition.ts");
const {
  computeDayAdherencePct,
  createEmptyChecks,
  estimateActualKcalFromChecks,
  MEAL_SLOTS,
  normalizeChecklistRow,
  SLOT_WEIGHTS,
} = await import("../src/lib/adherencePlanner.ts");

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

console.log("=== src/engine/nutritionEngine.ts 15 Otomatik Test ===");

// 1. Boş profil testi
test("1. Boş profil testi", () => {
  const res = validateProfile({
    gender: "",
    age: null,
    weightKg: null,
    heightCm: null,
    activityMultiplier: null,
  });
  assert.equal(res.valid, false);
  assert.equal(res.errors.length, 5);
});

// 2. 17 yaş güvenlik testi
test("2. 17 yaş güvenlik testi", () => {
  const v = validateProfile({
    gender: "female",
    age: 17,
    weightKg: 68,
    heightCm: 170,
    activityMultiplier: 1.55,
  });
  assert.equal(v.valid, true);
  assert.equal(v.expertRequired, true);
  assert.throws(() => calculateBMR(68, 170, 17, "female"));
});

// 3. 18 yaş sınır testi
test("3. 18 yaş sınır testi", () => {
  const v = validateProfile({
    gender: "female",
    age: 18,
    weightKg: 62,
    heightCm: 165,
    activityMultiplier: 1.55,
  });
  assert.equal(v.valid, true);
  assert.equal(v.expertRequired, false);
  assert.equal(calculateBMR(62, 165, 18, "female"), 1400);
});

// 4. BMR hesaplama testi
test("4. BMR hesaplama testi (Erkek & Kadın)", () => {
  assert.equal(calculateBMR(80, 180, 25, "male"), 1805);
  assert.equal(calculateBMR(60, 165, 30, "female"), 1320);
  const bmi = calculateBMI(70, 175);
  assert.equal(bmi.value, 22.9);
  assert.equal(bmi.category, "Normal");
});

// 5. TDEE hesaplama testi
test("5. TDEE hesaplama testi", () => {
  assert.equal(calculateTDEE(1805, 1.2), 2166);
  assert.equal(calculateTDEE(1805, 1.55), 2798);
  assert.equal(calculateTDEE(1320, 1.9), 2508);
  assert.throws(() => calculateTDEE(1800, 2.5));
});

// 6. Makro enerji testi
test("6. Makro enerji testi (4/4/9 + fark ve %)", () => {
  const p1 = calculateMacroEnergy({
    protein: 112.1,
    carbs: 237.2,
    fat: 88.3,
    targetCalories: 2334,
  });
  assert.equal(p1.total, 2191.9);
  assert.equal(p1.difference, -142.1);

  const p2 = calculateMacroEnergy({
    protein: 173.2,
    carbs: 259.6,
    fat: 70.4,
    targetCalories: 2334,
  });
  assert.equal(p2.total, 2364.8);
  assert.equal(p2.difference, 30.8);

  const m = calculateMacros(2000, { proteinPct: 25, carbsPct: 45, fatPct: 30 });
  assert.equal(m.protein, 125);
  assert.equal(m.carbs, 225);
  assert.equal(m.fat, 67);
  const dev = calculateDeviation(2000, m.total);
  assert.equal(dev.difference, m.total - 2000);
});

// 7. Tarif gramaj testi
test("7. Tarif gramaj ölçekleme testi", () => {
  const nut = calculateRecipeNutrition(
    {
      id: "t1",
      title: "Test Tarif",
      mealType: "Öğle",
      proteinG: 30,
      carbsG: 40,
      fatG: 10,
      ingredients: [
        { name: "Tavuk", baseGrams: 150 },
        { name: "Pirinç", baseGrams: 100 },
      ],
    },
    1.2
  );
  assert.equal(nut.ingredients[0].grams, 180);
  assert.equal(nut.ingredients[1].grams, 120);
  assert.equal(nut.calories, Math.round(nut.protein * 4 + nut.carbs * 4 + nut.fat * 9));
});

// 8. Günlük beş öğün testi
test("8. Günlük beş öğün testi", () => {
  const samplePool = [
    { id: "k1", title: "K1", mealType: "Kahvaltı", proteinG: 20, carbsG: 30, fatG: 10, allergens: [] },
    { id: "a1", title: "A1", mealType: "Ara Öğün", proteinG: 8, carbsG: 20, fatG: 5, allergens: [] },
    { id: "a2", title: "A2", mealType: "Ara Öğün", proteinG: 10, carbsG: 18, fatG: 6, allergens: [] },
    { id: "o1", title: "O1", mealType: "Öğle", proteinG: 35, carbsG: 45, fatG: 12, allergens: [] },
    { id: "d1", title: "D1", mealType: "Akşam", proteinG: 30, carbsG: 35, fatG: 10, allergens: [] },
  ];
  const wk = buildWeeklyDailyPlans({ recipes: samplePool, startDateISO: "2026-12-30" });
  const day1 = wk.days[0];
  assert.deepEqual(
    day1.meals.map((m) => m.slot),
    REQUIRED_MEAL_SLOTS
  );
  const manualSum = calculateDailyNutrition(day1.meals);
  assert.deepEqual(day1.totals, manualSum);
});

// 9. 200 tarif sayım testi
test("9. 200 benzersiz tarif sayım testi", () => {
  const txt = fs.readFileSync("src/data/recipes200.ts", "utf8");
  const matches = [...txt.matchAll(/const RAW_(BREAKFAST|SNACK|LUNCH|DINNER) = `([\s\S]*?)`;/g)];
  const ids = new Set();
  let total = 0;
  for (const m of matches) {
    for (const line of m[2].trim().split("\n").map((l) => l.trim()).filter(Boolean)) {
      const [no] = line.split("\t");
      const id = `${m[1]}-${no.trim()}`;
      assert.equal(ids.has(id), false, `Tekrarlanan ID: ${id}`);
      ids.add(id);
      total += 1;
    }
  }
  assert.equal(total, 200);
});

// 10. 50'şer kategori testi
test("10. 50'şer kategori testi", () => {
  const txt = fs.readFileSync("src/data/recipes200.ts", "utf8");
  const matches = [...txt.matchAll(/const RAW_(BREAKFAST|SNACK|LUNCH|DINNER) = `([\s\S]*?)`;/g)];
  const map = Object.fromEntries(
    matches.map((m) => [m[1], m[2].trim().split("\n").map((l) => l.trim()).filter(Boolean).length])
  );
  assert.equal(map.BREAKFAST, 50);
  assert.equal(map.SNACK, 50);
  assert.equal(map.LUNCH, 50);
  assert.equal(map.DINNER, 50);
});

// 11. Alerji filtreleme testi
test("11. Alerji filtreleme testi", () => {
  const res = filterRecipesForEngine(
    [
      { id: "r1", title: "Omlet", mealType: "Kahvaltı", proteinG: 15, carbsG: 5, fatG: 10, allergens: ["Yumurta"] },
      { id: "r2", title: "Nohut", mealType: "Öğle", proteinG: 18, carbsG: 30, fatG: 6, allergens: [] },
    ],
    ["Yumurta"]
  );
  assert.equal(res.totalRecipes, 2);
  assert.equal(res.eligibleRecipes.length, 1);
  assert.equal(res.excludedRecipes.length, 1);
  assert.equal(res.unknownRecipes.length, 0);
});

// 12. Bilinmeyen alerjen testi
test("12. Bilinmeyen/eksik alerjen verisi güvenli kabul edilmemeli", () => {
  const res = filterRecipesForEngine(
    [
      { id: "u1", title: "Bilinmeyen", mealType: "Öğle", proteinG: 20, carbsG: 30, fatG: 10 },
      { id: "ok1", title: "Güvenli", mealType: "Öğle", proteinG: 20, carbsG: 30, fatG: 10, allergens: [] },
    ],
    []
  );
  assert.equal(res.unknownRecipes.length, 1);
  assert.equal(res.eligibleRecipes.length, 1);
  assert.equal(res.eligibleRecipes[0].id, "ok1");
});

// 13. Haftalık yedi gün testi
test("13. Haftalık yedi benzersiz gün ve toplam testi", () => {
  const pool = [
    { id: "k1", title: "K1", mealType: "Kahvaltı", proteinG: 20, carbsG: 30, fatG: 10, allergens: [] },
    { id: "a1", title: "A1", mealType: "Ara Öğün", proteinG: 8, carbsG: 20, fatG: 5, allergens: [] },
    { id: "o1", title: "O1", mealType: "Öğle", proteinG: 35, carbsG: 45, fatG: 12, allergens: [] },
    { id: "d1", title: "D1", mealType: "Akşam", proteinG: 30, carbsG: 35, fatG: 10, allergens: [] },
  ];
  const wk = buildWeeklyDailyPlans({ recipes: pool, startDateISO: "2026-12-30" });
  assert.equal(wk.days.length, 7);
  assert.deepEqual(
    wk.days.map((d) => d.dayName),
    [...UNIQUE_WEEKDAYS]
  );
  const sumDays = wk.days.reduce((s, d) => s + d.totals.calories, 0);
  assert.equal(wk.weeklyTotals.calories, sumDays);
});

// 14. Profil kayıt testi
test("14. Profil kayıt ve demo temizlik testi", () => {
  const pageSrc = fs.readFileSync("src/app/page.tsx", "utf8");
  assert.ok(pageSrc.includes('"fitmathai_profile_v1"'));
  assert.ok(pageSrc.includes('"fitmathai_tracker_v1"'));
  assert.equal(pageSrc.includes("female|17|68|170|1.55|maintain"), false);
  assert.equal(pageSrc.includes("İmza: {profileSignature}"), false);
});

// 15. Dashboard veri tutarlılığı testi
test("15. Dashboard veri tutarlılığı (tek günlük plan kaynağı)", () => {
  const pageSrc = fs.readFileSync("src/app/page.tsx", "utf8");
  assert.ok(pageSrc.includes("buildFiveMealProgram"));
  assert.ok(pageSrc.includes("unifiedTotals={fiveMealProgram.totals}"));
  assert.ok(pageSrc.includes("hideLegacyMeals={true}"));
  assert.equal(pageSrc.includes("<ScaledDietSection"), false);
});

// 16. validateNutrition doğrulama kapısı testi
test("16. validateNutrition kapısı (5 öğün + ±10 kcal Atwater toleransı)", () => {
  const validMeals = [
    { calories: 400, protein: 25, carbs: 45, fat: 13.3 },
    { calories: 200, protein: 10, carbs: 25, fat: 6.7 },
    { calories: 600, protein: 40, carbs: 65, fat: 20 },
    { calories: 200, protein: 10, carbs: 25, fat: 6.7 },
    { calories: 500, protein: 35, carbs: 55, fat: 15.6 },
  ];
  const ok = validateNutrition(validMeals, 1900);
  assert.equal(ok.validMealCount, true);
  assert.equal(ok.valid, true);

  const wrongCount = validateNutrition(validMeals.slice(0, 4), 1900);
  assert.equal(wrongCount.validMealCount, false);
  assert.equal(wrongCount.valid, false);

  const badEnergy = validateNutrition(
    [{ ...validMeals[0], calories: 540 }, ...validMeals.slice(1)],
    1900
  );
  assert.equal(badEnergy.validMealCount, true);
  assert.equal(badEnergy.valid, false);
});

// 17. buildFiveMealProgram alerjenli havuza geri dönmez (çalışma zamanı testi)
test("17. buildFiveMealProgram güvenli tarif yoksa null döndürür", () => {
  const allergenicPool = [
    {
      id: "k1",
      code: "K-01",
      title: "Peynirli Omlet",
      mealType: "Kahvaltı",
      ingredientsSummary: "Yumurta, peynir",
      instructions: "Pişir.",
      caloriesKcal: 360,
      proteinG: 20,
      carbsG: 5,
      fatG: 29,
      allergens: ["Yumurta", "Süt"],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "a1",
      code: "A-01",
      title: "Yoğurtlu Ceviz",
      mealType: "Ara Öğün",
      ingredientsSummary: "Yoğurt, ceviz",
      instructions: "Karıştır.",
      caloriesKcal: 210,
      proteinG: 8,
      carbsG: 12,
      fatG: 14,
      allergens: ["Süt", "Ağaç Yemişleri"],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "o1",
      code: "O-01",
      title: "Yoğurtlu Makarna",
      mealType: "Öğle",
      ingredientsSummary: "Makarna, yoğurt",
      instructions: "Haşla.",
      caloriesKcal: 500,
      proteinG: 18,
      carbsG: 70,
      fatG: 16,
      allergens: ["Süt", "Gluten"],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "d1",
      code: "D-01",
      title: "Sütlü Çorba",
      mealType: "Akşam",
      ingredientsSummary: "Süt, un",
      instructions: "Pişir.",
      caloriesKcal: 400,
      proteinG: 15,
      carbsG: 45,
      fatG: 18,
      allergens: ["Süt", "Gluten"],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
  ];
  const res = buildFiveMealProgram({
    recipes: allergenicPool,
    dailyTargetKcal: 2000,
    dayIndex: 1,
    allergies: ["Süt"],
  });
  assert.equal(res.entries.length, 5);
  assert.equal(res.filterAudit.safeCount, 0);
  assert.equal(res.filterAudit.excludedCount, 4);
  for (const entry of res.entries) {
    assert.equal(entry.item, null, `${entry.label} için alerjenli tarif dönmemeli`);
    assert.ok(entry.missingReason && entry.missingReason.length > 0);
  }
  assert.equal(res.totals.calories, 0);
});

// 18. Klinik güvenlik durdurucusu (18 yaş altı, hamilelik, ilaç, kronik hastalık -> program durur)
test("18. Klinik güvenlik durdurucusu otomatik diyet ve spor üretimini tamamen durdurur", () => {
  const cases = [
    { age: 16, weight: 65, height: 170, gender: "Kadın", activity: 1.55, goal: "Kilo Verme" },
    { age: 28, weight: 64, height: 165, gender: "Kadın", activity: 1.375, goal: "Kilo Verme", specialConditions: ["hamilelik"] },
    { age: 29, weight: 62, height: 165, gender: "Kadın", activity: 1.375, goal: "Form Koruma", specialConditions: ["emzirme"] },
    { age: 35, weight: 78, height: 178, gender: "Erkek", activity: 1.55, goal: "Kas Kazanma", medications: "metformin" },
    { age: 42, weight: 82, height: 176, gender: "Erkek", activity: 1.375, goal: "Kilo Verme", hasChronicDisease: true },
  ];
  for (const c of cases) {
    const res = calculateNutrition(c);
    assert.equal(res.status, "expert_required");
    assert.equal(res.targetCalories, undefined);
    assert.ok(Array.isArray(res.reasons) && res.reasons.length >= 1);

    const blockedProg = buildFiveMealProgram({
      recipes: ALL_RECIPES,
      dailyTargetKcal: 2000,
      dayIndex: 1,
      expertBlocked: true,
      expertBlockReasons: res.reasons,
    });
    assert.equal(blockedProg.programBlocked, true);
    assert.equal(blockedProg.totals.calories, 0);
    for (const entry of blockedProg.entries) {
      assert.equal(entry.item, null);
    }
  }
  const pageSrc = fs.readFileSync("src/app/page.tsx", "utf8");
  assert.ok(pageSrc.includes("const isExpertBlocked = nutritionCheck?.status === \"expert_required\""));
  assert.ok(pageSrc.includes("validProfile && !isExpertBlocked"));
  assert.ok(pageSrc.includes("Otomatik Diyet ve Egzersiz Programı Durduruldu"));
});

// 19. kahvalti-24 Simit-peynir tabağı Susam alerjeni + 200 tarif alerjen & benzersiz başlık denetimi
test("19. Simit-peynir tabağı Susam etiketi ve 200 tarif benzersiz başlık denetimi", () => {
  assert.equal(ALL_RECIPES.length, 200);
  const simit = ALL_RECIPES.find((r) => r.id === "kahvalti-24");
  assert.ok(simit, "kahvalti-24 bulunmalı");
  assert.ok(simit.allergens.includes("Susam"), "Simit-peynir tabağı Susam içermeli");
  assert.ok(simit.allergens.includes("Gluten"));
  assert.ok(simit.allergens.includes("Süt"));

  // Susam alerjisi aktifken 7 gün boyunca kahvalti-24 veya susamlı tarif önerilmemeli
  for (let d = 1; d <= 50; d++) {
    const prog = buildFiveMealProgram({
      recipes: ALL_RECIPES,
      dailyTargetKcal: 2000,
      dayIndex: d,
      allergies: ["Susam"],
    });
    for (const e of prog.entries) {
      if (!e.item) continue;
      assert.equal(e.item.id === "kahvalti-24", false, "Susam alerjisinde simit önerilmemeli");
      assert.equal(e.item.allergens.includes("Susam"), false);
    }
  }

  // 200 tarifin tamamının başlığı benzersiz olmalı
  const uniqueTitles = new Set(ALL_RECIPES.map((r) => r.title.toLocaleLowerCase("tr-TR")));
  assert.equal(uniqueTitles.size, 200, "200 tarifin tamamı benzersiz başlığa sahip olmalı");
});

// 20. Kabuklu deniz ürünü / balık çapraz bulaşma + belirsiz alerjen reddi
test("20. Kabuklu deniz ürünü çapraz bulaşma filtresi ve belirsiz alerjen reddi", () => {
  const shellfishAudit = auditRecipesForProfile(ALL_RECIPES, ["Kabuklu Deniz Ürünleri"], []);
  const fishAudit = auditRecipesForProfile(ALL_RECIPES, ["Balık"], []);
  assert.equal(
    shellfishAudit.excludedCount,
    fishAudit.excludedCount,
    "Kabuklu deniz ürünü alerjisi tüm balık tariflerini çapraz bulaşma nedeniyle elemeli"
  );
  assert.ok(shellfishAudit.excludedCount >= 6);

  const uncertainTest = filterRecipesForEngine(
    [
      { id: "u1", title: "Belirsiz 1", mealType: "Öğle", proteinG: 20, carbsG: 30, fatG: 10, allergens: ["belirsiz"] },
      { id: "u2", title: "Belirsiz 2", mealType: "Öğle", proteinG: 20, carbsG: 30, fatG: 10, allergens: [""] },
      { id: "u3", title: "Belirsiz 3", mealType: "Öğle", proteinG: 20, carbsG: 30, fatG: 10, allergens: [], allergensUnknown: true },
      { id: "ok", title: "Net Güvenli", mealType: "Öğle", proteinG: 20, carbsG: 30, fatG: 10, allergens: [] },
    ],
    []
  );
  assert.equal(uncertainTest.unknownRecipes.length, 3);
  assert.equal(uncertainTest.eligibleRecipes.length, 1);
  assert.equal(uncertainTest.eligibleRecipes[0].id, "ok");

  const crossEngine = filterRecipesForEngine(
    [{ id: "f1", title: "Fırında Somon", mealType: "Akşam", proteinG: 35, carbsG: 10, fatG: 15, allergens: ["Balık"] }],
    ["Kabuklu Deniz Ürünleri"]
  );
  assert.equal(crossEngine.eligibleRecipes.length, 0);
  assert.equal(crossEngine.excludedRecipes.length, 1);
});

// 21. Böbrek, IBS ve Gut kısıtlarının ana 5 öğünlük programda filtrelenmesi + güvenli değilse durdurma
test("21. Böbrek, IBS ve Gut kısıtları filtrelenir; güvenli 5 öğün yoksa program durur", () => {
  for (const cond of ["Böbrek Rahatsızlığı", "IBS (FODMAP)", "Gut / Yüksek Ürik Asit"]) {
    const audit = auditRecipesForProfile(ALL_RECIPES, [], [cond]);
    assert.ok(audit.excludedCount > 0, `${cond} için kısıtlı tarifler elenmeli`);
    const prog = buildFiveMealProgram({
      recipes: ALL_RECIPES,
      dailyTargetKcal: 2000,
      dayIndex: 1,
      conditions: [cond],
    });
    for (const e of prog.entries) {
      if (e.item) {
        assert.equal(
          e.item.chronicRestrictions.includes(cond),
          false,
          `${cond} kısıtlı tarif önerilmemeli`
        );
      }
    }
  }

  // Desteklenmeyen / güvenli filtrelenemeyen klinik kısıtta program tamamen durmalı
  const unmapped = buildFiveMealProgram({
    recipes: ALL_RECIPES,
    dailyTargetKcal: 2000,
    dayIndex: 1,
    conditions: ["Desteklenmeyen Nadir Hastalık"],
  });
  assert.equal(unmapped.programBlocked, true);
  assert.equal(unmapped.totals.calories, 0);
  assert.equal(unmapped.validation.valid, false);
});

// 22. Gerçekçi porsiyon sınırları (1200–3500 kcal) ve makro hedef doğrulaması
test("22. 1200–3500 kcal gerçekçi ölçek sınırları ve protein/karb/yağ doğrulaması", () => {
  // 3500 kcal'da porsiyonlar MAX_REALISTIC_SCALE (1.60x) üstüne şişirilmemeli, plan geçersiz işaretlenmeli
  const highProg = buildFiveMealProgram({
    recipes: ALL_RECIPES,
    dailyTargetKcal: 3500,
    dayIndex: 1,
    targetMacros: { protein: 262, carbs: 394, fat: 97 },
  });
  for (const e of highProg.entries) {
    assert.ok(e.item !== null);
    assert.ok(e.item.scaleFactor <= MAX_REALISTIC_SCALE, `Porsiyon ${MAX_REALISTIC_SCALE}x sınırını aşmamalı`);
    assert.ok(e.item.scaleFactor >= MIN_REALISTIC_SCALE, `Porsiyon ${MIN_REALISTIC_SCALE}x altına düşmemeli`);
  }
  assert.equal(highProg.validation.valid, false, "3500 kcal hedefine ulaşılamadığında geçersiz olmalı");
  assert.ok(highProg.validation.failureReasons.length > 0);

  // Kalori tutsa bile makro hedefleri sapıyorsa validateNutrition valid=false dönmeli
  const calorieOkBadMacros = validateNutrition(
    [
      { calories: 400, protein: 10, carbs: 50, fat: 17.8 },
      { calories: 200, protein: 5, carbs: 25, fat: 8.9 },
      { calories: 600, protein: 15, carbs: 75, fat: 26.7 },
      { calories: 200, protein: 5, carbs: 25, fat: 8.9 },
      { calories: 600, protein: 15, carbs: 75, fat: 26.7 },
    ],
    2000,
    { protein: 150, carbs: 225, fat: 56 }
  );
  assert.equal(calorieOkBadMacros.validCalorieTarget, true);
  assert.equal(calorieOkBadMacros.validAtwater, true);
  assert.equal(calorieOkBadMacros.validMacros, false);
  assert.equal(calorieOkBadMacros.valid, false);
  assert.ok(calorieOkBadMacros.failureReasons.some((r) => r.includes("Protein")));
});

// 23. AdherenceTrackerTable 5 öğünlük takip testi
test("23. 5 öğünlük takip tablosu ağırlık toplamı, uyum yüzdesi ve eski kayıt göçü", () => {
  assert.deepEqual(MEAL_SLOTS, [
    "Kahvaltı",
    "Sabah Ara Öğünü",
    "Öğle",
    "İkindi Ara Öğünü",
    "Akşam",
  ]);
  const weightSum = Number(
    Object.values(SLOT_WEIGHTS).reduce((a, b) => a + b, 0).toFixed(2)
  );
  assert.equal(weightSum, 1.0);

  const checks = createEmptyChecks();
  checks["Kahvaltı"] = true;
  checks["Sabah Ara Öğünü"] = true;
  checks["Öğle"] = true;
  const row = { dayIndex: 1, dateISO: "2026-12-30", targetKcal: 2000, checks, actualKcal: 0 };
  assert.equal(computeDayAdherencePct(row), 50); // 3/6 = 50%
  assert.equal(estimateActualKcalFromChecks(row), Math.round(2000 * (0.25 + 0.08 + 0.3)));

  // Eski 4 öğünlük "Ara Öğün" kaydı güvenle iki ara öğüne taşınmalı
  const migrated = normalizeChecklistRow({
    dayIndex: 1,
    dateISO: "2026-12-30",
    targetKcal: 2000,
    checks: { "Kahvaltı": true, "Ara Öğün": true, exercise: false },
    actualKcal: 0,
  });
  assert.equal(migrated.checks["Sabah Ara Öğünü"], true);
  assert.equal(migrated.checks["İkindi Ara Öğünü"], true);
});

// 24. Egzersiz GIF dosyalarının varlığı (sıfır 404) ve mobil başlık kesilmeme kontrolü
test("24. Egzersiz GIF yolları fiziksel olarak mevcut (404 yok) ve mobil Matematik Sapma başlığı kesilmiyor", () => {
  const labSrc = fs.readFileSync("src/components/ExerciseMotionLab.tsx", "utf8");
  assert.equal(labSrc.includes("/exercises/female-"), false, "Mevcut olmayan female-*.gif istenmemeli");
  const gifPaths = [...labSrc.matchAll(/\/exercises\/[a-z0-9-]+\.gif/g)].map((m) => m[0]);
  assert.ok(gifPaths.length > 0);
  for (const rel of new Set(gifPaths)) {
    const abs = path.join(process.cwd(), "public", rel.replace(/^\//, ""));
    assert.ok(fs.existsSync(abs), `Eksik egzersiz GIF dosyası (404 riski): ${rel}`);
  }

  const mathAccSrc = fs.readFileSync("src/components/MathDeviationAccordion.tsx", "utf8");
  assert.equal(
    mathAccSrc.includes("text-sm font-semibold text-slate-900 truncate"),
    false,
    "Matematik Sapma % başlığı mobilde truncate ile kesilmemeli"
  );
  assert.ok(mathAccSrc.includes("flex flex-wrap"), "Matematik Sapma başlığı mobilde sarılabilmeli");
});

// 25. Protein eksikliği (-%25,4 senaryosu) yüksek proteinli güvenli alternatifleri önceliklendirir
test("25. Protein sapması -%25 civarındayken yüksek proteinli alternatif öncelikli önerilir", () => {
  const lowProPool = [
    {
      id: "k-low",
      code: "K-01",
      title: "Sade Patates",
      mealType: "Kahvaltı",
      ingredientsSummary: "Patates, zeytinyağı",
      instructions: "Pişir.",
      caloriesKcal: 400,
      proteinG: 10,
      carbsG: 63,
      fatG: 12,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "a-low1",
      code: "A-01",
      title: "Elma Dilimi",
      mealType: "Ara Öğün",
      ingredientsSummary: "Elma",
      instructions: "Dilimle.",
      caloriesKcal: 160,
      proteinG: 2,
      carbsG: 34,
      fatG: 2,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "a-low2",
      code: "A-02",
      title: "Armut Dilimi",
      mealType: "Ara Öğün",
      ingredientsSummary: "Armut",
      instructions: "Dilimle.",
      caloriesKcal: 180,
      proteinG: 3,
      carbsG: 38,
      fatG: 2,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "o-low",
      code: "O-01",
      title: "Sebzeli Bulgur",
      mealType: "Öğle",
      ingredientsSummary: "Bulgur, sebze",
      instructions: "Pişir.",
      caloriesKcal: 600,
      proteinG: 20,
      carbsG: 94,
      fatG: 16,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "d-low",
      code: "D-01",
      title: "Sebze Çorbası",
      mealType: "Akşam",
      ingredientsSummary: "Havuç, kabak",
      instructions: "Haşla.",
      caloriesKcal: 560,
      proteinG: 24,
      carbsG: 75,
      fatG: 18,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "d-high-pro",
      code: "D-02",
      title: "Izgara Tavuk Göğsü",
      mealType: "Akşam",
      ingredientsSummary: "Tavuk göğsü, kekik",
      instructions: "Izgarala.",
      caloriesKcal: 560,
      proteinG: 56,
      carbsG: 48,
      fatG: 16,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "o-high-pro",
      code: "O-02",
      title: "Fırında Hindi Tabağı",
      mealType: "Öğle",
      ingredientsSummary: "Hindi, sebze",
      instructions: "Fırınla.",
      caloriesKcal: 600,
      proteinG: 54,
      carbsG: 62,
      fatG: 15,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
  ];

  // Başlangıçta ~59g protein vs 120g hedef (ciddi protein açığı) -> optimize edilince yüksek proteinliler seçilmeli
  const targetMacros = { protein: 120, carbs: 220, fat: 60 };
  const raw = buildFiveMealProgram({
    recipes: lowProPool,
    dailyTargetKcal: 1900,
    dayIndex: 1,
    targetMacros,
    enableMacroOptimization: false,
  });
  const opt = buildFiveMealProgram({
    recipes: lowProPool,
    dailyTargetKcal: 1900,
    dayIndex: 1,
    targetMacros,
    enableMacroOptimization: true,
  });

  assert.ok(opt.totals.protein > raw.totals.protein + 40, "Protein anlamlı şekilde artmalı");
  assert.ok(opt.optimizationReport.improved, "Optimizasyon skoru iyileşmeli");
  assert.ok(opt.optimizationReport.appliedSwaps.length >= 1);
  assert.ok(
    opt.entries.some((e) => e.item?.id === "d-high-pro") ||
      opt.entries.some((e) => e.item?.id === "o-high-pro"),
    "Yüksek proteinli alternatif tarif seçilmeli"
  );
  assert.ok(
    opt.optimizationReport.appliedSwaps.some((s) => s.explanation.includes("protein")),
    "Açıklamada protein nedeni yer almalı"
  );
});

// 26. Yağ fazlası (+%18,5 senaryosu) daha düşük yağlı güvenli alternatifleri seçer
test("26. Yağ sapması +%18,5 civarındayken yağ oranı daha düşük alternatif seçilir", () => {
  const highFatPool = [
    {
      id: "k-fat",
      code: "K-01",
      title: "Tereyağlı Börek",
      mealType: "Kahvaltı",
      ingredientsSummary: "Yufka, tereyağı",
      instructions: "Pişir.",
      caloriesKcal: 500,
      proteinG: 18,
      carbsG: 48,
      fatG: 26,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "k-lean",
      code: "K-02",
      title: "Yağsız Lorlu Kahvaltı",
      mealType: "Kahvaltı",
      ingredientsSummary: "Lor, domates, yulaf",
      instructions: "Hazırla.",
      caloriesKcal: 500,
      proteinG: 30,
      carbsG: 65,
      fatG: 13,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "a-1",
      code: "A-01",
      title: "Fırın Elma",
      mealType: "Ara Öğün",
      ingredientsSummary: "Elma",
      instructions: "Fırınla.",
      caloriesKcal: 160,
      proteinG: 4,
      carbsG: 30,
      fatG: 3,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "a-2",
      code: "A-02",
      title: "Leblebi",
      mealType: "Ara Öğün",
      ingredientsSummary: "Leblebi",
      instructions: "Porsiyonla.",
      caloriesKcal: 180,
      proteinG: 9,
      carbsG: 28,
      fatG: 3.5,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "o-fat",
      code: "O-01",
      title: "Kızartmalı Köfte",
      mealType: "Öğle",
      ingredientsSummary: "Kıyma, yağ",
      instructions: "Pişir.",
      caloriesKcal: 600,
      proteinG: 35,
      carbsG: 45,
      fatG: 31,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "o-lean",
      code: "O-02",
      title: "Haşlama Tavuk ve Bulgur",
      mealType: "Öğle",
      ingredientsSummary: "Tavuk, bulgur",
      instructions: "Haşla.",
      caloriesKcal: 600,
      proteinG: 45,
      carbsG: 72,
      fatG: 15,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
    {
      id: "d-1",
      code: "D-01",
      title: "Fırında Hindi Sebze",
      mealType: "Akşam",
      ingredientsSummary: "Hindi, kabak",
      instructions: "Fırınla.",
      caloriesKcal: 560,
      proteinG: 42,
      carbsG: 56,
      fatG: 18.5,
      allergens: [],
      chronicRestrictions: [],
      image: "",
      fallbackImage: "",
    },
  ];

  // Başlangıç yağ: 26 + 3 + 3.5 + 31 + 18.5 = 82g vs 67g hedef (+%22,4 yağ fazlası)
  const targetMacros = { protein: 125, carbs: 225, fat: 67 };
  const raw = buildFiveMealProgram({
    recipes: highFatPool,
    dailyTargetKcal: 2000,
    dayIndex: 1,
    targetMacros,
    enableMacroOptimization: false,
  });
  const opt = buildFiveMealProgram({
    recipes: highFatPool,
    dailyTargetKcal: 2000,
    dayIndex: 1,
    targetMacros,
    enableMacroOptimization: true,
  });

  assert.ok(raw.totals.fat > 78, "Başlangıçta belirgin yağ fazlası olmalı");
  assert.ok(opt.totals.fat < raw.totals.fat - 10, "Optimize plan yağı belirgin düşürmeli");
  assert.equal(opt.validation.valid, true, "Düşük yağlı alternatiflerle plan doğrulanmalı");
  assert.ok(
    opt.entries.some((e) => e.item?.id === "k-lean") ||
      opt.entries.some((e) => e.item?.id === "o-lean"),
    "Daha düşük yağlı alternatif tarif seçilmeli"
  );
});

// 27. Çok öğünlü optimizasyon ve tarif değişiminde günlük toplamların yeniden hesaplanması
test("27. Çok öğünlü makro optimizasyonu 7 günü iyileştirir ve tarif değişiminde toplamları günceller", () => {
  const targetKcal = 2258;
  const targetMacros = { protein: 141, carbs: 254, fat: 75 };

  let verifiedDays = 0;
  for (let d = 1; d <= 7; d++) {
    const prog = buildFiveMealProgram({
      recipes: ALL_RECIPES,
      dailyTargetKcal: targetKcal,
      dayIndex: d,
      targetMacros,
    });
    if (prog.validation.valid) verifiedDays += 1;
    // Toplamlar her zaman 5 öğünün birebir toplamı olmalı
    const sumKcal = prog.entries.reduce((s, e) => s + (e.item?.scaledCaloriesKcal ?? 0), 0);
    const sumPro = Number(
      prog.entries.reduce((s, e) => s + (e.item?.scaledProteinG ?? 0), 0).toFixed(1)
    );
    assert.equal(prog.totals.calories, sumKcal);
    assert.equal(prog.totals.protein, sumPro);
    assert.ok(Math.abs(prog.totals.roundingDiffKcal) <= 10);
  }
  assert.equal(verifiedDays, 7, "Normal profilde 7/7 gün kalori + tüm makrolarla doğrulanmalı");

  // Tarif değiştirildiğinde (slotOffsets) yeni tarif seçilir ve toplamlar güncellenir
  const before = buildFiveMealProgram({
    recipes: ALL_RECIPES,
    dailyTargetKcal: targetKcal,
    dayIndex: 1,
    targetMacros,
  });
  const after = buildFiveMealProgram({
    recipes: ALL_RECIPES,
    dailyTargetKcal: targetKcal,
    dayIndex: 1,
    targetMacros,
    slotOffsets: { dinner: 1 },
  });
  assert.notEqual(
    before.entries[4].item?.id,
    after.entries[4].item?.id,
    "Akşam öğünü değişmeli"
  );
  const recomputed = after.entries.reduce((s, e) => s + (e.item?.scaledCaloriesKcal ?? 0), 0);
  assert.equal(after.totals.calories, recomputed);
});

// 28. Optimizasyon ve alternatif önerileri alerji ve sağlık kısıtlarını ASLA ihlal etmez
test("28. Makro optimizasyonu ve alternatif önerileri alerji/kısıt güvenliğini asla ihlal etmez", () => {
  const allergies = ["Süt", "Gluten", "Susam", "Kabuklu Deniz Ürünleri"];
  const targetKcal = 2258;
  const targetMacros = { protein: 141, carbs: 254, fat: 75 };

  // Güvensiz bir tarif ID'si override olarak verilse bile sistem reddetmeli
  const prog = buildFiveMealProgram({
    recipes: ALL_RECIPES,
    dailyTargetKcal: targetKcal,
    dayIndex: 1,
    allergies,
    targetMacros,
    slotRecipeOverrides: {
      breakfast: "kahvalti-24", // Simit-peynir tabağı (Süt, Gluten, Susam!)
      dinner: "aksam-9", // Fırında somon (Balık -> Kabuklu Deniz Ürünleri çapraz bulaşma!)
    },
  });

  for (const e of prog.entries) {
    assert.ok(e.item !== null);
    assert.equal(e.item.isSafeForProfile, true);
    assert.equal(e.item.allergens.includes("Süt"), false);
    assert.equal(e.item.allergens.includes("Gluten"), false);
    assert.equal(e.item.allergens.includes("Susam"), false);
    assert.equal(e.item.allergens.includes("Balık"), false);
    assert.equal(e.item.allergens.includes("Kabuklu Deniz Ürünleri"), false);
  }

  // rankMacroAwareAlternatives çıktılarında da 0 alerjenli tarif bulunmalı
  const ranked = rankMacroAwareAlternatives({
    entries: prog.entries,
    slotKey: "dinner",
    recipes: ALL_RECIPES,
    dailyTargetKcal: targetKcal,
    targetMacros,
    allergies,
  });
  assert.ok(ranked.length > 0);
  for (const rec of ranked) {
    assert.equal(rec.recipe.isSafeForProfile, true);
    assert.equal(rec.recipe.allergens.includes("Balık"), false);
    assert.equal(rec.recipe.allergens.includes("Süt"), false);
    assert.equal(rec.recipe.allergens.includes("Gluten"), false);
  }
});

// 29. Gerçekçi porsiyon sınırları içinde ulaşılamayan hedefler doğrulanmamış kalır ve nedenini açıklar
test("29. Ulaşılamayan yüksek hedefte porsiyon şişirilmez, plan doğrulanmamış kalır ve tanılama üretilir", () => {
  const highTargetKcal = 3500;
  const highTargetMacros = { protein: 262, carbs: 394, fat: 97 };

  const prog = buildFiveMealProgram({
    recipes: ALL_RECIPES,
    dailyTargetKcal: highTargetKcal,
    dayIndex: 1,
    targetMacros: highTargetMacros,
  });

  for (const e of prog.entries) {
    assert.ok(e.item !== null);
    assert.ok(e.item.scaleFactor <= MAX_REALISTIC_SCALE);
    assert.ok(e.item.scaleFactor >= MIN_REALISTIC_SCALE);
  }
  assert.equal(prog.validation.valid, false, "Gerçekçi sınırlar içinde ulaşılamayan hedef doğrulanmamış kalmalı");
  assert.ok(prog.optimizationReport.diagnostics.length > 0, "Kullanıcıya makro tanılama açıklaması üretilmeli");
  assert.ok(
    prog.optimizationReport.diagnostics.some(
      (d) => d.metric === "protein" || d.metric === "calories"
    )
  );
});

console.log(`=== SONUÇ: ${passed} BAŞARILI / ${failed} BAŞARISIZ ===`);
if (failed > 0) process.exit(1);
