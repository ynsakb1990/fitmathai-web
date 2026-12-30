'use client';

import React, { useMemo } from 'react';
import { buildPersonalizedPlan, getProfileSignature, type UserProfile } from '@/lib/personalizedPlan';
import { getScaledRecipe, MEAL_RECIPES } from '@/lib/mealRecipes';
import { MealImage } from '@/components/MealImage';
import { RecipeCard } from '@/components/RecipeCard';
import type { MealType as CatalogMealType, RecipeItem } from '@/data/recipes200';

const SHORT_DAY_MAP: Record<string, string> = {
  Pazartesi: 'Pzt',
  Salı: 'Sal',
  Çarşamba: 'Çar',
  Perşembe: 'Per',
  Cuma: 'Cum',
  Cumartesi: 'Cmt',
  Pazar: 'Paz',
};

const FALLBACK_BY_LABEL: Record<string, string> = {
  'Kahvaltı': '/images/recipes/kahvalti-sebzeli-omlet.jpg',
  'Öğle': '/images/recipes/ogle-tavuk-kinoa.jpg',
  'Akşam': '/images/recipes/aksam-firin-somon.jpg',
  'Ara Öğün': '/images/recipes/ara-elma-badem.jpg',
};

interface ScaledDietSectionProps {
  profile: UserProfile;
  selectedDayIndex?: number;
  onSelectDay?: (index: number) => void;
  onRefreshPlan?: () => void;
}

const MEAL_IMAGES: Record<string, string> = {
  // Kahvaltı (b01 - b20)
  b01: '/images/recipes/kahvalti-yulaf-kasesi.jpg',
  b02: '/images/recipes/kahvalti-sebzeli-omlet.jpg',
  b03: '/images/recipes/kahvalti-nohut-avokado.jpg',
  b04: '/images/recipes/kahvalti-sebzeli-omlet.jpg',
  b05: '/images/recipes/kahvalti-sebzeli-omlet.jpg',
  b06: '/images/recipes/kahvalti-yulaf-kasesi.jpg',
  b07: '/images/recipes/kahvalti-nohut-avokado.jpg',
  b08: '/images/recipes/kahvalti-nohut-avokado.jpg',
  b09: '/images/recipes/ara-kefir-muz-chia.jpg',
  b10: '/images/recipes/kahvalti-yulaf-kasesi.jpg',
  b11: '/images/recipes/kahvalti-sebzeli-omlet.jpg',
  b12: '/images/recipes/kahvalti-nohut-avokado.jpg',
  b13: '/images/recipes/ara-kefir-muz-chia.jpg',
  b14: '/images/recipes/kahvalti-yulaf-kasesi.jpg',
  b15: '/images/recipes/kahvalti-sebzeli-omlet.jpg',
  b16: '/images/recipes/kahvalti-yulaf-kasesi.jpg',
  b17: '/images/recipes/kahvalti-nohut-avokado.jpg',
  b18: '/images/recipes/ara-elma-badem.jpg',
  b19: '/images/recipes/kahvalti-nohut-avokado.jpg',
  b20: '/images/recipes/ara-kefir-muz-chia.jpg',
  // Öğle (l01 - l20)
  l01: '/images/recipes/ogle-tavuk-kinoa.jpg',
  l02: '/images/recipes/aksam-firin-somon.jpg',
  l03: '/images/recipes/ogle-zeytinyagli-pirinc-nohut.jpg',
  l04: '/images/recipes/aksam-hindi-sebze-sote.jpg',
  l05: '/images/recipes/ogle-mercimek-bulgur.jpg',
  l06: '/images/recipes/ogle-tavuk-kinoa.jpg',
  l07: '/images/recipes/aksam-firin-somon.jpg',
  l08: '/images/recipes/ogle-zeytinyagli-pirinc-nohut.jpg',
  l09: '/images/recipes/aksam-hindi-sebze-sote.jpg',
  l10: '/images/recipes/ogle-tavuk-kinoa.jpg',
  l11: '/images/recipes/ogle-zeytinyagli-pirinc-nohut.jpg',
  l12: '/images/recipes/aksam-firin-somon.jpg',
  l13: '/images/recipes/ogle-mercimek-bulgur.jpg',
  l14: '/images/recipes/aksam-hindi-sebze-sote.jpg',
  l15: '/images/recipes/ogle-zeytinyagli-pirinc-nohut.jpg',
  l16: '/images/recipes/ogle-zeytinyagli-pirinc-nohut.jpg',
  l17: '/images/recipes/ogle-tavuk-kinoa.jpg',
  l18: '/images/recipes/aksam-firin-somon.jpg',
  l19: '/images/recipes/ogle-zeytinyagli-pirinc-nohut.jpg',
  l20: '/images/recipes/aksam-hindi-sebze-sote.jpg',
  // Akşam (d01 - d20)
  d01: '/images/recipes/aksam-firin-somon.jpg',
  d02: '/images/recipes/aksam-hindi-sebze-sote.jpg',
  d03: '/images/recipes/ogle-mercimek-bulgur.jpg',
  d04: '/images/recipes/aksam-hindi-sebze-sote.jpg',
  d05: '/images/recipes/aksam-firin-somon.jpg',
  d06: '/images/recipes/ogle-zeytinyagli-pirinc-nohut.jpg',
  d07: '/images/recipes/ogle-tavuk-kinoa.jpg',
  d08: '/images/recipes/aksam-zeytinyagli-kuru-fasulye-kabak.jpg',
  d09: '/images/recipes/ogle-zeytinyagli-pirinc-nohut.jpg',
  d10: '/images/recipes/aksam-firin-somon.jpg',
  d11: '/images/recipes/aksam-zeytinyagli-kuru-fasulye-kabak.jpg',
  d12: '/images/recipes/ogle-mercimek-bulgur.jpg',
  d13: '/images/recipes/ogle-zeytinyagli-pirinc-nohut.jpg',
  d14: '/images/recipes/aksam-hindi-sebze-sote.jpg',
  d15: '/images/recipes/ogle-mercimek-bulgur.jpg',
  d16: '/images/recipes/aksam-zeytinyagli-kuru-fasulye-kabak.jpg',
  d17: '/images/recipes/aksam-firin-somon.jpg',
  d18: '/images/recipes/ogle-mercimek-bulgur.jpg',
  d19: '/images/recipes/ogle-tavuk-kinoa.jpg',
  d20: '/images/recipes/aksam-hindi-sebze-sote.jpg',
  // Ara Öğün (s01 - s20)
  s01: '/images/recipes/ara-elma-badem.jpg',
  s02: '/images/recipes/ara-kefir-muz-chia.jpg',
  s03: '/images/recipes/ara-kavrulmus-nohut-meyve.jpg',
  s04: '/images/recipes/ara-kavrulmus-nohut-meyve.jpg',
  s05: '/images/recipes/ara-kavrulmus-nohut-meyve.jpg',
  s06: '/images/recipes/kahvalti-yulaf-kasesi.jpg',
  s07: '/images/recipes/kahvalti-nohut-avokado.jpg',
  s08: '/images/recipes/ara-kavrulmus-nohut-meyve.jpg',
  s09: '/images/recipes/ara-elma-badem.jpg',
  s10: '/images/recipes/ara-kefir-muz-chia.jpg',
  s11: '/images/recipes/ara-elma-badem.jpg',
  s12: '/images/recipes/ara-kavrulmus-nohut-meyve.jpg',
  s13: '/images/recipes/kahvalti-nohut-avokado.jpg',
  s14: '/images/recipes/ara-elma-badem.jpg',
  s15: '/images/recipes/ara-elma-badem.jpg',
  s16: '/images/recipes/ara-kavrulmus-nohut-meyve.jpg',
  s17: '/images/recipes/ara-kefir-muz-chia.jpg',
  s18: '/images/recipes/kahvalti-yulaf-kasesi.jpg',
  s19: '/images/recipes/ara-elma-badem.jpg',
  s20: '/images/recipes/ara-kavrulmus-nohut-meyve.jpg',
};

function getScaleFactor(profile: UserProfile, targetCalories: number): number {
  const baseCalories = 2000;
  const weightFactor = profile.weightKg / 75;
  const raw = (targetCalories / baseCalories) * 0.7 + weightFactor * 0.3;
  return Math.min(1.6, Math.max(0.65, Number(raw.toFixed(2))));
}

export function ScaledDietSection({
  profile,
  selectedDayIndex = 0,
  onSelectDay,
  onRefreshPlan,
}: ScaledDietSectionProps) {
  const signature = useMemo(() => getProfileSignature(profile), [profile]);
  const variant = profile.variant ?? 0;

  const weeklyPlan = useMemo(
    () => buildPersonalizedPlan(profile),
    [profile]
  );

  const dayPlan = weeklyPlan[selectedDayIndex] ?? weeklyPlan[0];
  const scaleFactor = getScaleFactor(profile, dayPlan.targetCalories);

  const mealEntries = [
    { key: 'breakfast', label: 'Kahvaltı', baseGrams: 260, meal: dayPlan.meals.breakfast },
    { key: 'lunch', label: 'Öğle', baseGrams: 380, meal: dayPlan.meals.lunch },
    { key: 'dinner', label: 'Akşam', baseGrams: 340, meal: dayPlan.meals.dinner },
    { key: 'snack', label: 'Ara Öğün', baseGrams: 160, meal: dayPlan.meals.snack },
  ];

  return (
    <section key={`${signature}-v${variant}`} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Günlük Diyet Programı ve Ölçeklenmiş Tarifler
          </h2>
          <p className="text-xs text-slate-400">
            {dayPlan.day} · Hedef: {dayPlan.targetCalories} kcal · Ölçek: {scaleFactor}x
            {variant > 0 ? ` · Alternatif #${variant + 1}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onRefreshPlan && (
            <button
              type="button"
              onClick={onRefreshPlan}
              className="px-2.5 py-1 rounded text-xs font-semibold border border-teal-400/60 bg-teal-500/20 hover:bg-teal-500/30 text-teal-100 transition mr-1"
            >
              ↻ Planı Yenile / Alternatif Getir
            </button>
          )}
          {onSelectDay &&
            weeklyPlan.map((item, idx) => (
              <button
                key={item.day}
                type="button"
                onClick={() => onSelectDay(idx)}
                className={`px-2.5 py-1 rounded text-xs font-medium border ${
                  idx === selectedDayIndex
                    ? 'bg-teal-500/20 text-teal-200 border-teal-400/50'
                    : 'bg-[#191A22] text-slate-300 border-white/10'
                }`}
              >
                {SHORT_DAY_MAP[item.day] ?? item.day.slice(0, 3)}
              </button>
            ))}
        </div>
      </div>

      {/* 7 Günlük Öne Çıkan Öğün + Spor Özet Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {weeklyPlan.map((planItem, idx) => {
          const featuredMeal = planItem.meals.lunch;
          const featuredRecipe = featuredMeal ? MEAL_RECIPES[featuredMeal.id] : undefined;
          const isSelected = idx === selectedDayIndex;

          return (
            <button
              key={`${signature}-${planItem.day}`}
              type="button"
              onClick={() => onSelectDay?.(idx)}
              className={`text-left rounded-xl bg-[#191A22] overflow-hidden border transition ${
                isSelected
                  ? 'border-teal-400/70 ring-1 ring-teal-400/40'
                  : 'border-white/10 hover:border-white/25'
              }`}
            >
              {featuredMeal ? (
                <MealImage
                  key={`${signature}-${featuredMeal.id}-${MEAL_IMAGES[featuredMeal.id] ?? ''}`}
                  mealId={featuredMeal.id}
                  title={featuredMeal.title}
                  calories={featuredMeal.calories}
                  imageSrc={MEAL_IMAGES[featuredMeal.id] ?? featuredRecipe?.image}
                  profileSignature={signature}
                />
              ) : (
                <div className="h-28 flex items-center justify-center bg-rose-950/40 text-xs text-rose-200 px-2 text-center">
                  Uygun tarif bulunamadı
                </div>
              )}

              <div className="p-3 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className={isSelected ? 'text-teal-300 font-semibold' : ''}>
                    {planItem.day}
                  </span>
                  <span>{planItem.targetCalories} kcal</span>
                </div>
                <p className="text-sm font-semibold text-white truncate">
                  {featuredMeal ? featuredMeal.title : 'Uygun öğün bulunamadı'}
                </p>
                <p className="text-[11px] text-teal-300 truncate">
                  {planItem.workout
                    ? `Spor: ${planItem.workout.name} (${planItem.workout.durationMin} dk)`
                    : 'Dinlenme / uygun egzersiz yok'}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div
        key={`${signature}-${selectedDayIndex}`}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {mealEntries.map(({ key, label, baseGrams, meal }) => {
          if (!meal) {
            return (
              <div
                key={key}
                className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200"
              >
                <strong className="block mb-1">{label} — Uygun Tarif Bulunamadı</strong>
                Seçili alerji ve kısıtlarla uyumlu güvenli tarif bulunamadığı için alerjenli tarif önerilmedi.
              </div>
            );
          }
          const scaledGrams = Math.round(baseGrams * scaleFactor);
          const scaledCalories = Math.round(meal.calories * scaleFactor);
          const recipeDetail = getScaledRecipe(meal.id, scaleFactor);
          const mealTypeLabel = label as CatalogMealType;
          const fallbackImg =
            FALLBACK_BY_LABEL[label] ?? '/images/recipes/fallback.jpg';
          const primaryImg = MEAL_IMAGES[meal.id] ?? fallbackImg;

          const cardRecipe: RecipeItem = {
            id: meal.id,
            code: meal.id.toUpperCase(),
            title: meal.title,
            mealType: mealTypeLabel,
            ingredientsSummary: recipeDetail
              ? recipeDetail.ingredients
                  .map((i) => `${i.name} (${i.grams} g)`)
                  .join(', ')
              : `${scaledGrams} g porsiyon`,
            instructions: recipeDetail ? recipeDetail.steps.join(' ') : '',
            caloriesKcal: scaledCalories,
            proteinG: Math.round((scaledCalories * 0.25) / 4),
            carbsG: Math.round((scaledCalories * 0.45) / 4),
            fatG: Math.round((scaledCalories * 0.3) / 9),
            allergens: meal.allergens,
            chronicRestrictions: meal.blockedConditions,
            image: primaryImg,
            fallbackImage: fallbackImg,
          };

          return (
            <div
              key={`${signature}-${selectedDayIndex}-${key}-${meal.id}`}
              className="rounded-2xl bg-[#191A22] border border-white/10 p-3 flex flex-col gap-3"
            >
              <RecipeCard recipe={cardRecipe} />

              <div className="px-1 space-y-2.5 flex-1 flex flex-col text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 text-teal-300 font-medium">
                  <span>
                    {scaledGrams} g toplam · {scaleFactor}x ölçek
                  </span>
                  {recipeDetail && (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-slate-200">
                      {recipeDetail.prepMin} dk
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {meal.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded bg-white/5 text-[11px] text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {recipeDetail && (
                  <div className="pt-2 mt-auto border-t border-white/10 space-y-2">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                        Ölçeklenmiş Malzemeler ({scaleFactor}x)
                      </div>
                      <ul className="space-y-0.5 text-slate-200">
                        {recipeDetail.ingredients.map((ing) => (
                          <li
                            key={ing.name}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-slate-300">{ing.name}</span>
                            <span className="font-mono font-semibold text-teal-200">
                              {ing.grams} g
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                        Hazırlanış
                      </div>
                      <ol className="space-y-0.5 text-slate-300 list-decimal list-inside">
                        {recipeDetail.steps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
