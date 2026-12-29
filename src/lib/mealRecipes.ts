export interface IngredientItem {
  name: string;
  grams: number;
}

export interface MealRecipeDetail {
  id: string;
  image: string; // Öncelik: /meals/<id>.jpg (yoksa getMealImageSrc ile SVG fallback)
  prepMin: number;
  ingredients: IngredientItem[];
  steps: string[];
}

export const MEAL_RECIPES: Record<string, MealRecipeDetail> = {
  // ================= KAHVALTI (b01 - b20) =================
  b01: { id: 'b01', image: '/meals/b01.jpg', prepMin: 10, ingredients: [{ name: 'Yulaf ezmesi', grams: 50 }, { name: 'Chia tohumu', grams: 10 }, { name: 'Ceviz içi', grams: 15 }, { name: 'Sıvı', grams: 200 }], steps: ['Yulaf ve chia tohumunu sıvıyla kısık ateşte 5-6 dk pişirin.', 'Ceviz ekleyip servis edin.'] },
  b02: { id: 'b02', image: '/meals/b02.jpg', prepMin: 12, ingredients: [{ name: 'Yumurta', grams: 100 }, { name: 'Biber & ıspanak', grams: 80 }, { name: 'Tam buğday ekmeği', grams: 50 }, { name: 'Zeytinyağı', grams: 5 }], steps: ['Sebzeleri zeytinyağında soteleyin.', 'Yumurtayı ekleyip pişirin, ekmekle servis edin.'] },
  b03: { id: 'b03', image: '/meals/b03.jpg', prepMin: 15, ingredients: [{ name: 'Haşlanmış karabuğday', grams: 120 }, { name: 'Avokado', grams: 60 }, { name: 'Yeşillik & limon', grams: 80 }, { name: 'Zeytinyağı', grams: 8 }], steps: ['Karabuğdayı kaseye alın.', 'Avokado ve yeşilliklerle karıştırın.'] },
  b04: { id: 'b04', image: '/meals/b04.jpg', prepMin: 10, ingredients: [{ name: 'Laktozsuz lor', grams: 100 }, { name: 'Biber', grams: 120 }, { name: 'Zeytinyağı', grams: 8 }], steps: ['Loru zeytinyağı ve otlarla karıştırın.', 'Biberlere doldurup servis edin.'] },
  b05: { id: 'b05', image: '/meals/b05.jpg', prepMin: 10, ingredients: [{ name: 'Yumurta', grams: 110 }, { name: 'Salatalık', grams: 90 }, { name: 'Zeytin', grams: 25 }], steps: ['Yumurtayı haşlayın.', 'Salatalık ve zeytinle tabaklayın.'] },
  b06: { id: 'b06', image: '/meals/b06.jpg', prepMin: 8, ingredients: [{ name: 'Glutensiz yulaf', grams: 50 }, { name: 'Badem sütü', grams: 200 }, { name: 'Çilek', grams: 80 }], steps: ['Yulafı badem sütüyle pişirin.', 'Çilek ekleyip servis edin.'] },
  b07: { id: 'b07', image: '/meals/b07.jpg', prepMin: 15, ingredients: [{ name: 'Haşlanmış kinoa', grams: 120 }, { name: 'Taze otlar', grams: 35 }, { name: 'Zeytinyağı', grams: 8 }], steps: ['Kinoayı ısıtıp otlar ve zeytinyağıyla harmanlayın.'] },
  b08: { id: 'b08', image: '/meals/b08.jpg', prepMin: 5, ingredients: [{ name: 'Pirinç patlağı', grams: 30 }, { name: 'Avokado', grams: 60 }, { name: 'Hindi füme', grams: 60 }], steps: ['Avokadoyu ezip patlaklara sürün.', 'Hindi füme ile tamamlayın.'] },
  b09: { id: 'b09', image: '/meals/b09.jpg', prepMin: 5, ingredients: [{ name: 'Muz', grams: 110 }, { name: 'Şekersiz fıstık ezmesi', grams: 20 }], steps: ['Muzu dilimleyip fıstık ezmesiyle servis edin.'] },
  b10: { id: 'b10', image: '/meals/b10.jpg', prepMin: 5, ingredients: [{ name: 'Süzme yoğurt', grams: 160 }, { name: 'Ketentohumu', grams: 10 }, { name: 'Kivi', grams: 80 }], steps: ['Yoğurdu kaseye alın.', 'Kivi ve ketentohumu ekleyin.'] },
  b11: { id: 'b11', image: '/meals/b11.jpg', prepMin: 12, ingredients: [{ name: 'Yumurta', grams: 110 }, { name: 'Biber & domates', grams: 130 }, { name: 'Zeytinyağı', grams: 6 }], steps: ['Sebzeleri az yağda soteleyin.', 'Yumurtayı ekleyip kıvam alana kadar pişirin.'] },
  b12: { id: 'b12', image: '/meals/b12.jpg', prepMin: 7, ingredients: [{ name: 'Tuzsuz lor', grams: 100 }, { name: 'Dereotu', grams: 15 }, { name: 'Karabuğday ekmeği', grams: 60 }], steps: ['Loru dereotuyla karıştırıp ekmekle servis edin.'] },
  b13: { id: 'b13', image: '/meals/b13.jpg', prepMin: 10, ingredients: [{ name: 'Chia tohumu', grams: 25 }, { name: 'Hindistan cevizi sütü', grams: 180 }, { name: 'Rende', grams: 10 }], steps: ['Chia ve sütü karıştırıp bekletin.', 'Üzerine rendeyi ekleyin.'] },
  b14: { id: 'b14', image: '/meals/b14.jpg', prepMin: 7, ingredients: [{ name: 'Tam çavdar ekmeği', grams: 70 }, { name: 'Labne', grams: 50 }, { name: 'Yeşillik', grams: 40 }], steps: ['Ekmeği kızartıp labne sürün.', 'Yeşillikle servis edin.'] },
  b15: { id: 'b15', image: '/meals/b15.jpg', prepMin: 10, ingredients: [{ name: 'Yumurta beyazı', grams: 130 }, { name: 'Ispanak & mantar', grams: 120 }, { name: 'Zeytinyağı', grams: 4 }], steps: ['Ispanak ve mantarı soteleyin.', 'Yumurta beyazını ekleyip pişirin.'] },
  b16: { id: 'b16', image: '/meals/b16.jpg', prepMin: 6, ingredients: [{ name: 'Hurma', grams: 35 }, { name: 'Ceviz içi', grams: 20 }, { name: 'Tahin', grams: 10 }], steps: ['Hurma, ceviz ve tahini karıştırıp porsiyonlayın.'] },
  b17: { id: 'b17', image: '/meals/b17.jpg', prepMin: 20, ingredients: [{ name: 'Tatlı patates', grams: 150 }, { name: 'Lor peyniri', grams: 70 }, { name: 'Zeytinyağı', grams: 5 }], steps: ['Tatlı patatesi fırınlayın.', 'Lor peyniri ile servis edin.'] },
  b18: { id: 'b18', image: '/meals/b18.jpg', prepMin: 5, ingredients: [{ name: 'Ispanak', grams: 70 }, { name: 'Elma', grams: 100 }, { name: 'Su & zencefil', grams: 150 }], steps: ['Tüm malzemeleri blenderdan geçirin.'] },
  b19: { id: 'b19', image: '/meals/b19.jpg', prepMin: 8, ingredients: [{ name: 'Haşlanmış nohut', grams: 110 }, { name: 'Domates & otlar', grams: 100 }, { name: 'Zeytinyağı', grams: 8 }], steps: ['Nohut, sebze ve zeytinyağını karıştırın.'] },
  b20: { id: 'b20', image: '/meals/b20.jpg', prepMin: 10, ingredients: [{ name: 'Muz', grams: 100 }, { name: 'Yumurta', grams: 100 }, { name: 'Zeytinyağı', grams: 4 }], steps: ['Muz ve yumurtayı çırpın.', 'Tavada arkalı önlü pişirin.'] },

  // ================= ÖĞLE (l01 - l20) =================
  l01: { id: 'l01', image: '/meals/l01.jpg', prepMin: 20, ingredients: [{ name: 'Tavuk göğsü', grams: 160 }, { name: 'Haşlanmış kinoa', grams: 120 }, { name: 'Roka', grams: 80 }, { name: 'Zeytinyağı', grams: 8 }], steps: ['Tavuğu ızgarada pişirin.', 'Kinoa ve roka ile servis edin.'] },
  l02: { id: 'l02', image: '/meals/l02.jpg', prepMin: 25, ingredients: [{ name: 'Somon fileto', grams: 160 }, { name: 'Brokoli', grams: 130 }, { name: 'Tatlı patates', grams: 140 }], steps: ['Somon ve patatesi fırınlayın.', 'Brokoli ile servis edin.'] },
  l03: { id: 'l03', image: '/meals/l03.jpg', prepMin: 15, ingredients: [{ name: 'Baklagil karışımı', grams: 160 }, { name: 'Sebzeler', grams: 120 }, { name: 'Zeytinyağı', grams: 10 }], steps: ['Baklagil ve sebzeleri karıştırıp soslayın.'] },
  l04: { id: 'l04', image: '/meals/l04.jpg', prepMin: 20, ingredients: [{ name: 'Hindi göğsü', grams: 160 }, { name: 'Karabuğday', grams: 130 }, { name: 'Sebze', grams: 90 }], steps: ['Hindiyi soteleyip karabuğdayla servis edin.'] },
  l05: { id: 'l05', image: '/meals/l05.jpg', prepMin: 18, ingredients: [{ name: 'Yeşil mercimek', grams: 130 }, { name: 'Kinoa', grams: 100 }, { name: 'Yeşillik', grams: 80 }], steps: ['Mercimek ve kinoayı yeşilliklerle harmanlayın.'] },
  l06: { id: 'l06', image: '/meals/l06.jpg', prepMin: 25, ingredients: [{ name: 'Derisiz tavuk but', grams: 165 }, { name: 'Kabak', grams: 140 }, { name: 'Zeytinyağı', grams: 6 }], steps: ['Tavuk ve kabağı fırında pişirin.'] },
  l07: { id: 'l07', image: '/meals/l07.jpg', prepMin: 10, ingredients: [{ name: 'Ton balığı (süzülmüş)', grams: 130 }, { name: 'Marul & domates', grams: 140 }, { name: 'Zeytinyağı', grams: 7 }], steps: ['Ton balığını doğranmış sebzelerle karıştırın.'] },
  l08: { id: 'l08', image: '/meals/l08.jpg', prepMin: 30, ingredients: [{ name: 'Nohut', grams: 130 }, { name: 'Patlıcan & biber', grams: 180 }, { name: 'Zeytinyağı', grams: 8 }], steps: ['Nohut ve sebzeleri güveçte pişirin.'] },
  l09: { id: 'l09', image: '/meals/l09.jpg', prepMin: 18, ingredients: [{ name: 'Dana bonfile', grams: 155 }, { name: 'Kuşkonmaz', grams: 130 }, { name: 'Zeytinyağı', grams: 7 }], steps: ['Bonfileyi ızgarada pişirip kuşkonmazla sunun.'] },
  l10: { id: 'l10', image: '/meals/l10.jpg', prepMin: 15, ingredients: [{ name: 'Tavuk göğsü', grams: 140 }, { name: 'Buğday ruşeymi', grams: 20 }, { name: 'Salata', grams: 130 }], steps: ['Tavuğu dilimleyip ruşeymli salatayla karıştırın.'] },
  l11: { id: 'l11', image: '/meals/l11.jpg', prepMin: 15, ingredients: [{ name: 'Tofu', grams: 150 }, { name: 'Wok sebzeleri', grams: 160 }, { name: 'Az soya sosu', grams: 8 }], steps: ['Tofu ve sebzeleri yüksek ateşte çevirin.'] },
  l12: { id: 'l12', image: '/meals/l12.jpg', prepMin: 22, ingredients: [{ name: 'Uskumru', grams: 165 }, { name: 'Roka', grams: 90 }, { name: 'Limon', grams: 20 }], steps: ['Uskumruyu fırınlayıp roka ile servis edin.'] },
  l13: { id: 'l13', image: '/meals/l13.jpg', prepMin: 30, ingredients: [{ name: 'Kuru fasulye', grams: 150 }, { name: 'Esmer pirinç', grams: 120 }, { name: 'Zeytinyağı', grams: 7 }], steps: ['Fasulyeyi az yağda pişirip pirinçle sunun.'] },
  l14: { id: 'l14', image: '/meals/l14.jpg', prepMin: 22, ingredients: [{ name: 'Hindi kıyma', grams: 160 }, { name: 'Karnabahar', grams: 160 }, { name: 'Baharat', grams: 6 }], steps: ['Hindi köfteleri pişirip karnabahar ile servis edin.'] },
  l15: { id: 'l15', image: '/meals/l15.jpg', prepMin: 15, ingredients: [{ name: 'Börülce', grams: 140 }, { name: 'Yumurta', grams: 60 }, { name: 'Zeytinyağı', grams: 7 }], steps: ['Börülceyi yumurta ve zeytinyağıyla harmanlayın.'] },
  l16: { id: 'l16', image: '/meals/l16.jpg', prepMin: 25, ingredients: [{ name: 'Enginar kalbi', grams: 140 }, { name: 'Bezelye', grams: 110 }, { name: 'Zeytinyağı', grams: 8 }], steps: ['Enginar ve bezelyeyi zeytinyağında yumuşatın.'] },
  l17: { id: 'l17', image: '/meals/l17.jpg', prepMin: 18, ingredients: [{ name: 'Tavuk göğsü', grams: 140 }, { name: 'Karabuğday eriştesi', grams: 130 }, { name: 'Sebze', grams: 80 }], steps: ['Erişteyi haşlayıp tavuk ve sebzeyle karıştırın.'] },
  l18: { id: 'l18', image: '/meals/l18.jpg', prepMin: 22, ingredients: [{ name: 'Palamut', grams: 165 }, { name: 'Semizotu', grams: 120 }, { name: 'Limon', grams: 20 }], steps: ['Palamutu fırınlayıp semizotuyla servis edin.'] },
  l19: { id: 'l19', image: '/meals/l19.jpg', prepMin: 15, ingredients: [{ name: 'Humus', grams: 90 }, { name: 'Izgara kabak', grams: 150 }, { name: 'Yeşillik', grams: 70 }], steps: ['Kaseye humus koyup ızgara kabakla tamamlayın.'] },
  l20: { id: 'l20', image: '/meals/l20.jpg', prepMin: 25, ingredients: [{ name: 'Dana kıyma', grams: 140 }, { name: 'Ispanak', grams: 180 }, { name: 'Zeytinyağı', grams: 7 }], steps: ['Kıymayı kavurup ıspanakla pişirin.'] },

  // ================= AKŞAM (d01 - d20) =================
  d01: { id: 'd01', image: '/meals/d01.jpg', prepMin: 22, ingredients: [{ name: 'Levrek', grams: 170 }, { name: 'Kuşkonmaz', grams: 120 }, { name: 'Salata', grams: 80 }], steps: ['Levrek ve kuşkonmazı fırınlayın.'] },
  d02: { id: 'd02', image: '/meals/d02.jpg', prepMin: 18, ingredients: [{ name: 'Kabak spagetti', grams: 220 }, { name: 'Dana kıyma', grams: 120 }, { name: 'Domates sos', grams: 80 }], steps: ['Kıymayı soslayıp kabakla karıştırın.'] },
  d03: { id: 'd03', image: '/meals/d03.jpg', prepMin: 25, ingredients: [{ name: 'Mercimek çorbası', grams: 250 }, { name: 'Haşlanmış sebze', grams: 150 }], steps: ['Çorbayı ısıtıp sebzelerle servis edin.'] },
  d04: { id: 'd04', image: '/meals/d04.jpg', prepMin: 18, ingredients: [{ name: 'Hindi bonfile', grams: 160 }, { name: 'Semizotu', grams: 130 }], steps: ['Hindiyi ızgarada pişirip semizotuyla sunun.'] },
  d05: { id: 'd05', image: '/meals/d05.jpg', prepMin: 20, ingredients: [{ name: 'Çupra', grams: 165 }, { name: 'Brokoli', grams: 140 }], steps: ['Çupra ve brokoliyi buharda/fırında pişirin.'] },
  d06: { id: 'd06', image: '/meals/d06.jpg', prepMin: 25, ingredients: [{ name: 'Pırasa', grams: 220 }, { name: 'Zeytinyağı', grams: 8 }], steps: ['Pırasayı zeytinyağında kısık ateşte pişirin.'] },
  d07: { id: 'd07', image: '/meals/d07.jpg', prepMin: 20, ingredients: [{ name: 'Tavuk suyu çorba', grams: 240 }, { name: 'Sebze sote', grams: 120 }], steps: ['Çorba ve sebze soteyi birlikte servis edin.'] },
  d08: { id: 'd08', image: '/meals/d08.jpg', prepMin: 25, ingredients: [{ name: 'Patlıcan', grams: 200 }, { name: 'Domates sos', grams: 90 }], steps: ['Patlıcanı fırınlayıp sosla tamamlayın.'] },
  d09: { id: 'd09', image: '/meals/d09.jpg', prepMin: 25, ingredients: [{ name: 'Kereviz', grams: 200 }, { name: 'Zeytinyağı', grams: 8 }], steps: ['Kerevizi zeytinyağında yumuşayana kadar pişirin.'] },
  d10: { id: 'd10', image: '/meals/d10.jpg', prepMin: 20, ingredients: [{ name: 'Somon fileto', grams: 160 }, { name: 'Kuşkonmaz', grams: 120 }], steps: ['Somonu ızgarada pişirip kuşkonmazla sunun.'] },
  d11: { id: 'd11', image: '/meals/d11.jpg', prepMin: 22, ingredients: [{ name: 'Kabak', grams: 210 }, { name: 'Yumurta', grams: 60 }, { name: 'Otlar', grams: 25 }], steps: ['Karışımı fırın kabına alıp pişirin.'] },
  d12: { id: 'd12', image: '/meals/d12.jpg', prepMin: 20, ingredients: [{ name: 'Tarhana', grams: 260 }, { name: 'Su', grams: 200 }], steps: ['Tarhanayı karıştırarak kaynatın.'] },
  d13: { id: 'd13', image: '/meals/d13.jpg', prepMin: 25, ingredients: [{ name: 'Karnabahar', grams: 240 }, { name: 'Zeytinyağı', grams: 8 }], steps: ['Karnabaharı dilimleyip fırında kızartın.'] },
  d14: { id: 'd14', image: '/meals/d14.jpg', prepMin: 18, ingredients: [{ name: 'Hindi göğsü', grams: 160 }, { name: 'Roka', grams: 90 }], steps: ['Hindi şişleri pişirip roka ile servis edin.'] },
  d15: { id: 'd15', image: '/meals/d15.jpg', prepMin: 25, ingredients: [{ name: 'Yeşil mercimek çorbası', grams: 250 }, { name: 'Tam tahıl', grams: 40 }], steps: ['Çorbayı tahıl dilimiyle servis edin.'] },
  d16: { id: 'd16', image: '/meals/d16.jpg', prepMin: 25, ingredients: [{ name: 'Balkabağı', grams: 230 }, { name: 'Zencefil', grams: 5 }], steps: ['Balkabağını haşlayıp blenderdan geçirin.'] },
  d17: { id: 'd17', image: '/meals/d17.jpg', prepMin: 20, ingredients: [{ name: 'Mezgit', grams: 165 }, { name: 'Havuç', grams: 130 }], steps: ['Mezgiti pişirip buharda havuçla sunun.'] },
  d18: { id: 'd18', image: '/meals/d18.jpg', prepMin: 18, ingredients: [{ name: 'Semizotu', grams: 200 }, { name: 'Bulgur', grams: 45 }], steps: ['Semizotunu bulgurla kısık ateşte pişirin.'] },
  d19: { id: 'd19', image: '/meals/d19.jpg', prepMin: 20, ingredients: [{ name: 'Mantar', grams: 200 }, { name: 'Kinoa', grams: 90 }], steps: ['Mantarları fırınlayıp kinoayla servis edin.'] },
  d20: { id: 'd20', image: '/meals/d20.jpg', prepMin: 30, ingredients: [{ name: 'Etli türlü', grams: 280 }, { name: 'Zeytinyağı', grams: 7 }], steps: ['Et ve kış sebzelerini ağır ateşte pişirin.'] },

  // ================= ARA ÖĞÜN (s01 - s20) =================
  s01: { id: 's01', image: '/meals/s01.jpg', prepMin: 2, ingredients: [{ name: 'Yeşil elma', grams: 150 }, { name: 'Çiğ badem', grams: 15 }], steps: ['Dilimleyin ve bademle tüketin.'] },
  s02: { id: 's02', image: '/meals/s02.jpg', prepMin: 2, ingredients: [{ name: 'Laktozsuz kefir', grams: 200 }, { name: 'Tarçın', grams: 2 }], steps: ['Tarçın ekleyip karıştırın.'] },
  s03: { id: 's03', image: '/meals/s03.jpg', prepMin: 5, ingredients: [{ name: 'Havuç & salatalık', grams: 140 }, { name: 'Humus', grams: 40 }], steps: ['Sebzeleri doğrayıp humusla sunun.'] },
  s04: { id: 's04', image: '/meals/s04.jpg', prepMin: 2, ingredients: [{ name: 'Armut', grams: 150 }, { name: 'Ceviz içi', grams: 12 }], steps: ['Dilimleyin ve cevizle tüketin.'] },
  s05: { id: 's05', image: '/meals/s05.jpg', prepMin: 1, ingredients: [{ name: 'Kabak çekirdeği', grams: 25 }], steps: ['Porsiyonluk olarak tüketin.'] },
  s06: { id: 's06', image: '/meals/s06.jpg', prepMin: 3, ingredients: [{ name: 'Yoğurt', grams: 150 }, { name: 'Yaban mersini', grams: 60 }], steps: ['Yoğurdun üzerine meyveleri ekleyin.'] },
  s07: { id: 's07', image: '/meals/s07.jpg', prepMin: 4, ingredients: [{ name: 'Pirinç patlağı', grams: 25 }, { name: 'Avokado', grams: 50 }], steps: ['Avokadoyu ezip patlaklara sürün.'] },
  s08: { id: 's08', image: '/meals/s08.jpg', prepMin: 2, ingredients: [{ name: 'Haşlanmış kestane', grams: 80 }], steps: ['Kabuklarını soyup tüketin.'] },
  s09: { id: 's09', image: '/meals/s09.jpg', prepMin: 2, ingredients: [{ name: 'Kiraz / vişne', grams: 140 }], steps: ['Yıkayıp kaseye alın.'] },
  s10: { id: 's10', image: '/meals/s10.jpg', prepMin: 2, ingredients: [{ name: 'Az tuzlu ayran', grams: 220 }], steps: ['Soğuk olarak tüketin.'] },
  s11: { id: 's11', image: '/meals/s11.jpg', prepMin: 2, ingredients: [{ name: 'Kuru kayısı', grams: 35 }, { name: 'Badem', grams: 15 }], steps: ['Kayısı ve bademi birlikte tüketin.'] },
  s12: { id: 's12', image: '/meals/s12.jpg', prepMin: 6, ingredients: [{ name: 'Edamame', grams: 120 }], steps: ['Haşlayıp hafif tuzla servis edin.'] },
  s13: { id: 's13', image: '/meals/s13.jpg', prepMin: 3, ingredients: [{ name: 'Salatalık', grams: 160 }, { name: 'Limon', grams: 10 }], steps: ['Dilimleyip limon sıkın.'] },
  s14: { id: 's14', image: '/meals/s14.jpg', prepMin: 3, ingredients: [{ name: 'Fındık ezmesi', grams: 20 }, { name: 'Kereviz sapı', grams: 90 }], steps: ['Kereviz saplarını ezme ile tüketin.'] },
  s15: { id: 's15', image: '/meals/s15.jpg', prepMin: 2, ingredients: [{ name: 'Mandalina', grams: 140 }, { name: 'Kabak çekirdeği', grams: 15 }], steps: ['Dilimleyip çekirdekle sunun.'] },
  s16: { id: 's16', image: '/meals/s16.jpg', prepMin: 4, ingredients: [{ name: 'Kahve / bitki çayı', grams: 180 }, { name: 'Hurma', grams: 20 }], steps: ['İçecek yanında hurma tüketin.'] },
  s17: { id: 's17', image: '/meals/s17.jpg', prepMin: 4, ingredients: [{ name: 'Brokoli', grams: 120 }, { name: 'Yoğurt dip', grams: 50 }], steps: ['Çiğ çiçekleri yoğurt sosla tüketin.'] },
  s18: { id: 's18', image: '/meals/s18.jpg', prepMin: 2, ingredients: [{ name: 'Yulaf kurabiyesi', grams: 55 }], steps: ['Porsiyonluk kurabiyeyi tüketin.'] },
  s19: { id: 's19', image: '/meals/s19.jpg', prepMin: 2, ingredients: [{ name: 'Karpuz / kavun', grams: 200 }], steps: ['Soğuk dilimleyip servis edin.'] },
  s20: { id: 's20', image: '/meals/s20.jpg', prepMin: 1, ingredients: [{ name: 'Sarı leblebi', grams: 40 }], steps: ['Küçük kasede servis edin.'] },
};

export function getScaledRecipe(mealId: string, scaleFactor: number): MealRecipeDetail | null {
  const recipe = MEAL_RECIPES[mealId];
  if (!recipe) return null;

  return {
    ...recipe,
    ingredients: recipe.ingredients.map((item) => ({
      ...item,
      grams: Math.max(1, Math.round(item.grams * scaleFactor)),
    })),
  };
}

/** Her öğün ID'sine özel kod tabanlı SVG görsel (JPEG yoksa kırık kutu çıkmaz). */
export function getMealFallbackSvgDataUri(mealId: string, title: string, calories: number): string {
  const palette = mealId.startsWith('b')
    ? ['#0f766e', '#134e4a']
    : mealId.startsWith('l')
      ? ['#0369a1', '#0c4a6e']
      : mealId.startsWith('d')
        ? ['#4338ca', '#1e1b4b']
        : ['#b45309', '#451a03'];

  const safeTitle = title.replace(/[<>&"]/g, '').slice(0, 34);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${palette[0]}"/>
        <stop offset="100%" stop-color="${palette[1]}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#g)"/>
    <circle cx="540" cy="70" r="110" fill="rgba(255,255,255,0.08)"/>
    <text x="36" y="64" fill="rgba(255,255,255,0.75)" font-family="system-ui,sans-serif" font-size="20" font-weight="600">${mealId.toUpperCase()} · ${calories} kcal</text>
    <text x="36" y="190" fill="#ffffff" font-family="system-ui,sans-serif" font-size="30" font-weight="700">${safeTitle}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
