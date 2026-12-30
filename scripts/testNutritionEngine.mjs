import assert from "node:assert/strict";
import fs from "node:fs";
import {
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
} from "../src/engine/nutritionEngine.ts";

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

console.log(`=== SONUÇ: ${passed} BAŞARILI / ${failed} BAŞARISIZ ===`);
if (failed > 0) process.exit(1);
