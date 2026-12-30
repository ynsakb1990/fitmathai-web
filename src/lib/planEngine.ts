export interface UserProfile {
  id?: string;
  name?: string;
  gender: 'male' | 'female';
  age: number;
  weightKg: number;
  heightCm: number;
  activityMultiplier?: number;
  goal?: 'lose' | 'maintain' | 'gain';
  variant?: number;
  allergies?: string[]; // örn: ['laktoz', 'gluten', 'fındık', 'yumurta', 'deniz ürünü']
  conditions?: string[]; // örn: ['diyabet', 'hipertansiyon', 'kolesterol', 'çölyak', 'reflü']
}

export interface MealOption {
  id: string;
  title: string;
  calories: number;
  tags: string[];
  allergens: string[];
  blockedConditions: string[];
}

export interface ExerciseItem {
  id: string;
  name: string;
  durationMin: number;
  intensity: 'Düşük' | 'Orta' | 'Yüksek';
  motionType:
    | 'cardio'
    | 'circuit'
    | 'dips'
    | 'pushup'
    | 'plank'
    | 'stretch'
    | 'row'
    | 'raise'
    | 'bridge'
    | 'walk'
    | 'calf';
}

export interface DailyPlan {
  day: string;
  targetCalories: number;
  meals: {
    breakfast: MealOption | null;
    lunch: MealOption | null;
    dinner: MealOption | null;
    snack: MealOption | null;
  };
  workout: ExerciseItem | null;
}

export const MEAL_POOL: Record<'breakfast' | 'lunch' | 'dinner' | 'snack', MealOption[]> = {
  breakfast: [
    { id: 'b01', title: 'Yulaf Lapası, Chia & Ceviz', calories: 380, tags: ['lifli', 'tok tutucu'], allergens: ['gluten', 'kuruyemiş'], blockedConditions: ['çölyak'] },
    { id: 'b02', title: 'Sebzeli Omlet & Tam Buğday Ekmek', calories: 410, tags: ['yüksek protein'], allergens: ['yumurta', 'gluten'], blockedConditions: ['çölyak'] },
    { id: 'b03', title: 'Glutensiz Karabuğday Bowl & Avokado', calories: 390, tags: ['glütensiz', 'sağlıklı yağ'], allergens: [], blockedConditions: [] },
    { id: 'b04', title: 'Laktozsuz Lorlu Biber & Zeytinyağı', calories: 360, tags: ['düşük glisemik'], allergens: ['laktoz'], blockedConditions: [] },
    { id: 'b05', title: 'Haşlanmış Yumurta, Salatalık & Zeytin', calories: 330, tags: ['düşük karbonhidrat'], allergens: ['yumurta'], blockedConditions: ['kolesterol'] },
    { id: 'b06', title: 'Glutensiz Yulaf, Badem Sütü & Çilek', calories: 370, tags: ['antioksidan'], allergens: ['kuruyemiş'], blockedConditions: [] },
    { id: 'b07', title: 'Kinoalı Kahvaltı Tabağı & Otlar', calories: 385, tags: ['bitkisel protein'], allergens: [], blockedConditions: [] },
    { id: 'b08', title: 'Avokadolu Pirinç Patlağı & Hindi Füme', calories: 350, tags: ['hafif', 'glütensiz'], allergens: [], blockedConditions: ['hipertansiyon'] },
    { id: 'b09', title: 'Şekersiz Fıstık Ezmeli Muz Dilimleri', calories: 340, tags: ['enerji'], allergens: ['yer fıstığı'], blockedConditions: ['diyabet'] },
    { id: 'b10', title: 'Süzme Yoğurt, Ketentohumu & Kivi', calories: 320, tags: ['probiyotik'], allergens: ['laktoz'], blockedConditions: [] },
    { id: 'b11', title: 'Menemen (Az Yağlı, Domatessiz Opsiyonlu)', calories: 345, tags: ['sıcak', 'protein'], allergens: ['yumurta'], blockedConditions: ['reflü'] },
    { id: 'b12', title: 'Tuzsuz Lor, Dereotu & Karabuğday Ekmeği', calories: 355, tags: ['düşük sodyum'], allergens: ['laktoz'], blockedConditions: [] },
    { id: 'b13', title: 'Chia Puding & Hindistan Cevizi Rendesi', calories: 365, tags: ['lifli', 'sütFree'], allergens: [], blockedConditions: [] },
    { id: 'b14', title: 'Tam Çavdar Tost & Labne', calories: 400, tags: ['tok tutucu'], allergens: ['gluten', 'laktoz'], blockedConditions: ['çölyak'] },
    { id: 'b15', title: 'Ispanaklı Yumurta Beyazı & Mantar', calories: 290, tags: ['düşük kalori'], allergens: ['yumurta'], blockedConditions: [] },
    { id: 'b16', title: 'Tahin-Pekmez Yerine Hurma & Ceviz Ezmesi', calories: 395, tags: ['doğal tatlı'], allergens: ['susam', 'kuruyemiş'], blockedConditions: ['diyabet'] },
    { id: 'b17', title: 'Fırında Tatlı Patates Dilimleri & Lor', calories: 375, tags: ['düşük glisemik'], allergens: ['laktoz'], blockedConditions: [] },
    { id: 'b18', title: 'Yeşil Smoothie (Ispanak, Elma, Zencefil)', calories: 280, tags: ['detoks', 'hafif'], allergens: [], blockedConditions: [] },
    { id: 'b19', title: 'Haşlanmış Nohutlu Akdeniz Kahvaltısı', calories: 390, tags: ['baklagil'], allergens: [], blockedConditions: [] },
    { id: 'b20', title: 'Glutensiz Pankek (Muz & Yumurta)', calories: 360, tags: ['pratik'], allergens: ['yumurta'], blockedConditions: [] },
  ],
  lunch: [
    { id: 'l01', title: 'Izgara Tavuk Göğsü, Kinoa & Roka', calories: 540, tags: ['protein', 'dengeli'], allergens: [], blockedConditions: [] },
    { id: 'l02', title: 'Fırın Somon, Brokoli & Tatlı Patates', calories: 590, tags: ['omega-3'], allergens: ['deniz ürünü'], blockedConditions: [] },
    { id: 'l03', title: 'Zeytinyağlı Baklagil Salatası', calories: 510, tags: ['lifli'], allergens: [], blockedConditions: [] },
    { id: 'l04', title: 'Hindi Sote & Karabuğday Pilavı', calories: 530, tags: ['yağsız protein'], allergens: [], blockedConditions: [] },
    { id: 'l05', title: 'Mercimekli Kinoa Salatası & Nar Ekşisiz Sos', calories: 500, tags: ['bitkisel'], allergens: [], blockedConditions: [] },
    { id: 'l06', title: 'Fırın Tavuk But (Derisiz) & Kabak', calories: 550, tags: ['doyurucu'], allergens: [], blockedConditions: ['kolesterol'] },
    { id: 'l07', title: 'Ton Balıklı Akdeniz Kasesi (Süzülmüş)', calories: 520, tags: ['omega-3'], allergens: ['deniz ürünü'], blockedConditions: [] },
    { id: 'l08', title: 'Nohutlu Sebze Güveç', calories: 495, tags: ['lifli', 'glütensiz'], allergens: [], blockedConditions: [] },
    { id: 'l09', title: 'Izgara Dana Bonfile & Kuşkonmaz', calories: 580, tags: ['demir'], allergens: [], blockedConditions: ['kolesterol'] },
    { id: 'l10', title: 'Buğday Ruşeymli Tavuklu Salata', calories: 515, tags: ['vitaminli'], allergens: ['gluten'], blockedConditions: ['çölyak'] },
    { id: 'l11', title: 'Tofu & Sebze Wok (Az Soya Soslu)', calories: 485, tags: ['vegan'], allergens: ['soya'], blockedConditions: ['hipertansiyon'] },
    { id: 'l12', title: 'Fırın Uskumru & Roka Salatası', calories: 570, tags: ['omega-3'], allergens: ['deniz ürünü'], blockedConditions: [] },
    { id: 'l13', title: 'Kuru Fasulye (Az Yağlı) & Esmer Pirinç', calories: 535, tags: ['geleneksel'], allergens: [], blockedConditions: [] },
    { id: 'l14', title: 'Hindi Köfte & Haşlanmış Karnabahar', calories: 490, tags: ['düşük karbonhidrat'], allergens: [], blockedConditions: [] },
    { id: 'l15', title: 'Börülce Salatası & Haşlanmış Yumurta', calories: 475, tags: ['hafif'], allergens: ['yumurta'], blockedConditions: [] },
    { id: 'l16', title: 'Zeytinyağlı Enginar Kalbi & Bezelye', calories: 465, tags: ['karaciğer dostu'], allergens: [], blockedConditions: [] },
    { id: 'l17', title: 'Tavuklu Karabuğday Eriştesi', calories: 525, tags: ['glütensiz'], allergens: [], blockedConditions: [] },
    { id: 'l18', title: 'Fırın Palamut & Limonlu Semizotu', calories: 560, tags: ['omega-3'], allergens: ['deniz ürünü'], blockedConditions: [] },
    { id: 'l19', title: 'Humuslu & Izgara Kabaklı Bowl', calories: 505, tags: ['lifli'], allergens: ['susam'], blockedConditions: [] },
    { id: 'l20', title: 'Dana Kıymalı Ispanak Yemeği', calories: 545, tags: ['demir', 'protein'], allergens: [], blockedConditions: [] },
  ],
  dinner: [
    { id: 'd01', title: 'Fırın Levrek, Kuşkonmaz & Salata', calories: 460, tags: ['hafif', 'omega-3'], allergens: ['deniz ürünü'], blockedConditions: [] },
    { id: 'd02', title: 'Kabak Spagetti & Kıymalı Sos', calories: 440, tags: ['düşük karbonhidrat'], allergens: [], blockedConditions: ['reflü'] },
    { id: 'd03', title: 'Mercimek Çorbası & Haşlanmış Sebze', calories: 410, tags: ['sindirim dostu'], allergens: [], blockedConditions: [] },
    { id: 'd04', title: 'Izgara Hindi Bonfile & Semizotu', calories: 450, tags: ['düşük sodyum'], allergens: [], blockedConditions: [] },
    { id: 'd05', title: 'Buharda Çupra & Brokoli', calories: 435, tags: ['hafif'], allergens: ['deniz ürünü'], blockedConditions: [] },
    { id: 'd06', title: 'Pırasa Yemeği (Zeytinyağlı, Az Limon)', calories: 395, tags: ['lifli'], allergens: [], blockedConditions: [] },
    { id: 'd07', title: 'Tavuk Suyu Çorba & Sebze Sote', calories: 405, tags: ['toparlayıcı'], allergens: [], blockedConditions: [] },
    { id: 'd08', title: 'Fırın Patlıcan & Yoğurtsuz Domates Sos', calories: 420, tags: ['laktozsuz'], allergens: [], blockedConditions: ['reflü'] },
    { id: 'd09', title: 'Kereviz Yemeği & Portakal Suyu Opsiyonsuz', calories: 400, tags: ['düşük kalori'], allergens: [], blockedConditions: [] },
    { id: 'd10', title: 'Izgara Somon Fileto & Kuşkonmaz', calories: 495, tags: ['omega-3'], allergens: ['deniz ürünü'], blockedConditions: [] },
    { id: 'd11', title: 'Kabak Mücver (Fırında, Unsuz)', calories: 385, tags: ['hafif'], allergens: ['yumurta'], blockedConditions: [] },
    { id: 'd12', title: 'Tarhana Çorbası (Ev Yapımı, Az Acılı)', calories: 415, tags: ['geleneksel'], allergens: ['gluten', 'laktoz'], blockedConditions: ['çölyak', 'reflü'] },
    { id: 'd13', title: 'Fırında Karnabahar Steak & Otlar', calories: 375, tags: ['düşük karbonhidrat'], allergens: [], blockedConditions: [] },
    { id: 'd14', title: 'Hindi Göğüs Şiş & Roka', calories: 445, tags: ['yağsız'], allergens: [], blockedConditions: [] },
    { id: 'd15', title: 'Yeşil Mercimek Çorbası & Tam Tahıl', calories: 430, tags: ['tok tutucu'], allergens: ['gluten'], blockedConditions: ['çölyak'] },
    { id: 'd16', title: 'Balkabağı Çorbası (Zencefilli)', calories: 365, tags: ['sıcak', 'hafif'], allergens: [], blockedConditions: [] },
    { id: 'd17', title: 'Izgara Mezgit & Buharda Havuç', calories: 410, tags: ['hafif protein'], allergens: ['deniz ürünü'], blockedConditions: [] },
    { id: 'd18', title: 'Semizotu Yemeği & Bulgur (Az)', calories: 405, tags: ['serinletici'], allergens: ['gluten'], blockedConditions: ['çölyak'] },
    { id: 'd19', title: 'Fırın Mantar & Kinoa', calories: 390, tags: ['vegan'], allergens: [], blockedConditions: [] },
    { id: 'd20', title: 'Etli Kış Türlüsü (Az Yağlı)', calories: 470, tags: ['dengeli'], allergens: [], blockedConditions: [] },
  ],
  snack: [
    { id: 's01', title: 'Yeşil Elma & 10 Çiğ Badem', calories: 180, tags: ['ara öğün'], allergens: ['kuruyemiş'], blockedConditions: [] },
    { id: 's02', title: 'Laktozsuz Kefir & Tarçın', calories: 150, tags: ['probiyotik'], allergens: ['laktoz'], blockedConditions: [] },
    { id: 's03', title: 'Havuç & Salatalık + Humus', calories: 160, tags: ['lifli'], allergens: ['susam'], blockedConditions: [] },
    { id: 's04', title: 'Armut & 2 Ceviz İçi', calories: 175, tags: ['lifli'], allergens: ['kuruyemiş'], blockedConditions: [] },
    { id: 's05', title: 'Kabak Çekirdeği (1 Avuç)', calories: 165, tags: ['çinko'], allergens: [], blockedConditions: [] },
    { id: 's06', title: 'Yoğurt & Yaban Mersini', calories: 155, tags: ['antioksidan'], allergens: ['laktoz'], blockedConditions: [] },
    { id: 's07', title: 'Pirinç Patlağı & Avokado Ezmesi', calories: 170, tags: ['glütensiz'], allergens: [], blockedConditions: [] },
    { id: 's08', title: 'Haşlanmış Kestane (4-5 Adet)', calories: 160, tags: ['doyurucu'], allergens: ['kuruyemiş'], blockedConditions: ['diyabet'] },
    { id: 's09', title: 'Kiraz / Vişne Kasesi', calories: 120, tags: ['düşük kalori'], allergens: [], blockedConditions: [] },
    { id: 's10', title: 'Ayran (Az Tuzlu) & Galeta Opsiyonsuz', calories: 110, tags: ['ferahlatıcı'], allergens: ['laktoz'], blockedConditions: [] },
    { id: 's11', title: 'Kuru Kayısı (3 Adet) & Badem', calories: 185, tags: ['potasyum'], allergens: ['kuruyemiş'], blockedConditions: ['diyabet'] },
    { id: 's12', title: 'Edamame (Haşlanmış Soya)', calories: 150, tags: ['bitkisel protein'], allergens: ['soya'], blockedConditions: [] },
    { id: 's13', title: 'Salatalık Dilimleri & Limon', calories: 60, tags: ['çok hafif'], allergens: [], blockedConditions: [] },
    { id: 's14', title: 'Fındık Ezmesi (Şekersiz) & Kereviz Sapı', calories: 175, tags: ['sağlıklı yağ'], allergens: ['kuruyemiş'], blockedConditions: [] },
    { id: 's15', title: 'Mandalina & Kabak Çekirdeği', calories: 145, tags: ['C vitamini'], allergens: [], blockedConditions: ['reflü'] },
    { id: 's16', title: 'Sade Türk Kahvesi / Bitki Çayı + 1 Hurma', calories: 115, tags: ['kısa mola'], allergens: [], blockedConditions: ['diyabet'] },
    { id: 's17', title: 'Çiğ Brokoli Çiçekleri & Yoğurt Dip', calories: 130, tags: ['kıtır'], allergens: ['laktoz'], blockedConditions: [] },
    { id: 's18', title: 'Yulaf Kurabiyesi (Şekersiz, Ev Yapımı)', calories: 190, tags: ['tok tutucu'], allergens: ['gluten'], blockedConditions: ['çölyak', 'diyabet'] },
    { id: 's19', title: 'Karpuz / Kavun Dilimi (Porsiyonluk)', calories: 100, tags: ['su oranı yüksek'], allergens: [], blockedConditions: [] },
    { id: 's20', title: 'Leblebi (Sarı, 1 Küçük Kase)', calories: 140, tags: ['pratik'], allergens: [], blockedConditions: [] },
  ],
};

const WORKOUT_POOL: ExerciseItem[] = [
  { id: 'w1', name: 'Devre / Squat', durationMin: 20, intensity: 'Orta', motionType: 'circuit' },
  { id: 'w2', name: 'Tempolu Yürüyüş veya Bisiklet', durationMin: 30, intensity: 'Orta', motionType: 'cardio' },
  { id: 'w3', name: 'Hafif Esneme Rutini', durationMin: 15, intensity: 'Düşük', motionType: 'stretch' },
  { id: 'w4', name: 'Direnç Bandı Kürek', durationMin: 20, intensity: 'Orta', motionType: 'row' },
  { id: 'w5', name: 'Omuz Açış', durationMin: 15, intensity: 'Düşük', motionType: 'raise' },
  { id: 'w6', name: 'Glute Bridge', durationMin: 20, intensity: 'Orta', motionType: 'bridge' },
  { id: 'w7', name: 'Orta Tempolu Yürüyüş', durationMin: 25, intensity: 'Düşük', motionType: 'walk' },
  { id: 'w8', name: 'Core / Plank', durationMin: 15, intensity: 'Orta', motionType: 'plank' },
];

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getProfileSignature(profile: UserProfile): string {
  const allergies = (profile.allergies ?? []).map((s) => s.trim().toLowerCase()).sort().join(',');
  const conditions = (profile.conditions ?? []).map((s) => s.trim().toLowerCase()).sort().join(',');
  return [
    profile.id ?? profile.name ?? '',
    profile.gender,
    profile.age,
    profile.weightKg,
    profile.heightCm,
    profile.activityMultiplier ?? 1.35,
    profile.goal ?? 'maintain',
    allergies,
    conditions,
  ].join('|');
}

function estimateTargetCalories(profile: UserProfile): number {
  const base =
    profile.gender === 'male'
      ? 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + 5
      : 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age - 161;

  const tdee = base * (profile.activityMultiplier ?? 1.35);
  if (profile.goal === 'lose') return Math.round(tdee - 400);
  if (profile.goal === 'gain') return Math.round(tdee + 300);
  return Math.round(tdee);
}

function filterMeals(pool: MealOption[], profile: UserProfile): MealOption[] {
  const allergies = new Set((profile.allergies ?? []).map((s) => s.trim().toLowerCase()));
  const conditions = new Set((profile.conditions ?? []).map((s) => s.trim().toLowerCase()));

  const safe = pool.filter((meal) => {
    const hasAllergen = meal.allergens.some((a) => allergies.has(a.toLowerCase()));
    const hasConditionConflict = meal.blockedConditions.some((c) => conditions.has(c.toLowerCase()));
    return !hasAllergen && !hasConditionConflict;
  });

  // Güvenlik: Alerji/kısıtlarla uyumlu tarif yoksa asla alerjenli havuza geri dönme
  return safe;
}

function filterWorkouts(profile: UserProfile): ExerciseItem[] {
  const conditions = new Set((profile.conditions ?? []).map((s) => s.trim().toLowerCase()));
  const hasHeartOrBp = conditions.has('hipertansiyon') || conditions.has('kalp');

  if (hasHeartOrBp || profile.age >= 60) {
    return WORKOUT_POOL.filter((w) => w.intensity !== 'Yüksek');
  }
  return WORKOUT_POOL;
}

export function buildPersonalizedPlan(profile: UserProfile): DailyPlan[] {
  const signature = getProfileSignature(profile);
  const seed = hashString(signature);
  const targetCalories = estimateTargetCalories(profile);

  const breakfasts = filterMeals(MEAL_POOL.breakfast, profile);
  const lunches = filterMeals(MEAL_POOL.lunch, profile);
  const dinners = filterMeals(MEAL_POOL.dinner, profile);
  const snacks = filterMeals(MEAL_POOL.snack, profile);
  const workouts = filterWorkouts(profile);

  return DAYS.map((day, idx) => {
    const offset = seed + (profile.variant ?? 0) * 5 + idx * 7;
    return {
      day,
      targetCalories,
      meals: {
        breakfast:
          breakfasts.length > 0 ? breakfasts[offset % breakfasts.length] : null,
        lunch:
          lunches.length > 0 ? lunches[(offset + 1) % lunches.length] : null,
        dinner:
          dinners.length > 0 ? dinners[(offset + 2) % dinners.length] : null,
        snack:
          snacks.length > 0 ? snacks[(offset + 3) % snacks.length] : null,
      },
      workout:
        workouts.length > 0 ? workouts[(offset + 4) % workouts.length] : null,
    };
  });
}
