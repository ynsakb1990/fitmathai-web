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
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  [PASS] ${name}`);
}

console.log("=== FITMATH AI Birim Test Paketi ===");

test("Mifflin-St Jeor Erkek BMR & TDEE (1.55)", () => {
  const res = calculateNutrition({
    age: 25,
    weight: 80,
    height: 180,
    gender: "Erkek",
    activity: 1.55,
    goal: "Form Koruma",
  });
  assert.equal(res.status, "success");
  // 10*80 + 6.25*180 - 5*25 + 5 = 800 + 1125 - 125 + 5 = 1805
  assert.equal(res.bmr, 1805);
  assert.equal(res.tdee, Math.round(1805 * 1.55));
  assert.equal(res.targetCalories, res.tdee);
});

test("Mifflin-St Jeor Kadın BMR & Aşırı Aktif (1.9)", () => {
  const res = calculateNutrition({
    age: 30,
    weight: 60,
    height: 165,
    gender: "Kadın",
    activity: 1.9,
    goal: "Kas Kazanma",
  });
  assert.equal(res.status, "success");
  // 10*60 + 6.25*165 - 5*30 - 161 = 600 + 1031.25 - 150 - 161 = 1320.25 -> 1320
  assert.equal(res.bmr, 1320);
  assert.equal(res.adjustment, 300);
});

test("18 yaş altı kullanıcı -> expert_required", () => {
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

test("Hamilelik / emzirme / yeme bozukluğu -> expert_required", () => {
  for (const cond of ["hamilelik", "emzirme", "yeme_bozuklugu_riski"]) {
    const res = calculateNutrition({
      age: 29,
      weight: 65,
      height: 168,
      gender: "Kadın",
      activity: 1.375,
      goal: "Kilo Verme",
      specialConditions: [cond],
    });
    assert.equal(res.status, "expert_required");
  }
});

test("İlaç kullanımı ve kronik hastalık -> expert_required", () => {
  const med = calculateNutrition({
    age: 35,
    weight: 78,
    height: 175,
    gender: "Erkek",
    activity: 1.375,
    goal: "Kilo Verme",
    medications: "tansiyon ilacı",
  });
  assert.equal(med.status, "expert_required");

  const chr = calculateNutrition({
    age: 42,
    weight: 85,
    height: 176,
    gender: "Erkek",
    activity: 1.2,
    goal: "Kilo Verme",
    hasChronicDisease: true,
  });
  assert.equal(chr.status, "expert_required");
});

test("Güvenlik tabanı: Kadın 1200 kcal / Erkek 1500 kcal", () => {
  const f = calculateNutrition({
    age: 30,
    weight: 46,
    height: 152,
    gender: "female",
    activity: 1.2,
    goal: "lose",
  });
  assert.equal(f.status, "success");
  assert.equal(f.safetyFloorApplied, true);
  assert.equal(f.targetCalories, 1200);

  const m = calculateNutrition({
    age: 40,
    weight: 50,
    height: 160,
    gender: "male",
    activity: 1.2,
    goal: "lose",
  });
  assert.equal(m.status, "success");
  assert.equal(m.safetyFloorApplied, true);
  assert.equal(m.targetCalories, 1500);
});

test("Adaptif takip: boş gün -> Henüz veri girilmedi", () => {
  const empty = {
    dayIndex: 1,
    dateISO: "2026-12-30",
    targetKcal: 2000,
    checks: {
      "Kahvaltı": false,
      "Öğle": false,
      "Akşam": false,
      "Ara Öğün": false,
      exercise: false,
    },
    actualKcal: 0,
  };
  const adapted = buildNextDayAdaptedPlan({
    history: [empty],
    baseDailyTargetKcal: 2000,
    sex: "male",
    goal: "lose",
    remainingDays: 7,
  });
  assert.equal(adapted.strategyLabel, "Henüz veri girilmedi");
});

test("Adaptif takip: yumuşak dengeleme, uyum % ve ardışık tarihler", () => {
  const row = {
    dayIndex: 1,
    dateISO: "2026-12-30",
    targetKcal: 1800,
    checks: {
      "Kahvaltı": true,
      "Öğle": true,
      "Akşam": false,
      "Ara Öğün": true,
      exercise: true,
    },
    actualKcal: 2500,
  };
  assert.equal(computeDayAdherencePct(row), 80);
  const adapted = buildNextDayAdaptedPlan({
    history: [row],
    baseDailyTargetKcal: 1800,
    sex: "female",
    goal: "lose",
    remainingDays: 7,
  });
  assert.equal(adapted.strategy, "soft_rebalance");
  assert.equal(adapted.carryoverKcal, -100);
  assert.equal(adapted.nextDayTargetKcal, 1700);

  const emptyNext = {
    ...row,
    dayIndex: 2,
    checks: {
      "Kahvaltı": false,
      "Öğle": false,
      "Akşam": false,
      "Ara Öğün": false,
      exercise: false,
    },
    actualKcal: 0,
  };
  assert.equal(estimateActualKcalFromChecks(emptyNext), 0);
  const normalized = normalizeSequentialDates([row, emptyNext], "2026-12-30");
  assert.equal(normalized[0].dateISO, "2026-12-30");
  assert.equal(normalized[1].dateISO, "2026-12-31");
});

test("200 tarif kataloğu kapsamı (8 katalog x 25 = 200) ve görsel bütünlüğü", () => {
  const txt = fs.readFileSync("src/data/recipes200.ts", "utf8");
  const re = /prefix:\s*"([^"]+)",\s*startNo:\s*(\d+),\s*endNo:\s*(\d+),\s*src:\s*"([^"]+)"/g;
  const rules = [...txt.matchAll(re)];
  const covered = rules.reduce((s, r) => s + (Number(r[3]) - Number(r[2]) + 1), 0);
  assert.equal(covered, 200);

  const recipesJson = JSON.parse(fs.readFileSync("src/data/recipes.json", "utf8"));
  assert.ok(recipesJson.length >= 100);
  for (const r of recipesJson) {
    const imgPath = path.join(process.cwd(), "public", (r.imageUrl || "").replace(/^\//, ""));
    assert.equal(fs.existsSync(imgPath), true, `Eksik görsel: ${r.imageUrl}`);
  }
});

test("Frontend kaynak kodunda gizli API anahtarı bulunmamalı", () => {
  const secretPatterns = [/sk-[a-zA-Z0-9]{20,}/, /AIza[0-9A-Za-z\-_]{30,}/, /ghp_[a-zA-Z0-9]{20,}/];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (/\.(ts|tsx|js|jsx|mjs)$/.test(e.name)) {
        const content = fs.readFileSync(full, "utf8");
        for (const p of secretPatterns) {
          assert.equal(p.test(content), false, `Olası gizli anahtar bulundu: ${full}`);
        }
      }
    }
  };
  walk("src");
});

console.log(`=== TÜM TESTLER BAŞARILI (${passed} / ${passed}) ===`);
