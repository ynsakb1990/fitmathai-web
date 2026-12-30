import {
  RECIPE_IMAGE_FALLBACK,
  RECIPE_IMAGE_FILES,
} from "./recipeImageManifest";

export type MealType = "Kahvaltı" | "Ara Öğün" | "Öğle" | "Akşam";

export interface CatalogSheetCrop {
  /** Katalog görsel dosya yolu (public/images/recipes/catalog/<dosya>) */
  src: string;
  /** 0 tabanlı sütun indeksi */
  col: number;
  /** 0 tabanlı satır indeksi */
  row: number;
  /** Toplam sütun sayısı */
  cols: number;
  /** Toplam satır sayısı */
  rows: number;
}

export interface RecipeItem {
  id: string;
  code: string;
  title: string;
  mealType: MealType;
  ingredientsSummary: string;
  instructions: string;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  allergens: string[];
  /** Çapraz bulaşma / gizli içerik risk notu */
  crossContaminationNote?: string;
  /** Besin değerlerinin tahmini olup olmadığını açıkça belirtir */
  isNutritionEstimated?: boolean;
  chronicRestrictions: string[];
  image: string;
  fallbackImage: string;
  /** Opsiyonel 5x5 katalog sayfası kırpma koordinatları */
  catalogSheet?: CatalogSheetCrop;
  /** onError durumunda sırayla denenecek yedek görsel zinciri */
  fallbackChain?: string[];
}

const SNACK_FALLBACK_CHAIN: string[] = [
  "/images/recipes/ara-elma-badem.jpg",
  "/images/recipes/ara-kavrulmus-nohut-meyve.jpg",
  "/images/recipes/ara-kefir-muz-chia.jpg",
  "/images/recipes/fallback.jpg",
];

const CATALOG_SHEET_RULES: {
  prefix: string;
  startNo: number;
  endNo: number;
  src: string;
  cols: number;
  rows: number;
}[] = [
  {
    prefix: "kahvalti",
    startNo: 1,
    endNo: 25,
    src: "/images/recipes/catalog/7cc881-1-draft.jpg",
    cols: 5,
    rows: 5,
  },
  {
    prefix: "kahvalti",
    startNo: 26,
    endNo: 50,
    src: "/images/recipes/catalog/d1dbdf-7-new_version.jpg",
    cols: 5,
    rows: 5,
  },
  {
    prefix: "ara",
    startNo: 1,
    endNo: 25,
    src: "/images/recipes/ara-ogun-01-25.jpg",
    cols: 5,
    rows: 5,
  },
  {
    prefix: "ara",
    startNo: 26,
    endNo: 50,
    src: "/images/recipes/ara-ogun-26-50.jpg",
    cols: 5,
    rows: 5,
  },
  {
    prefix: "ogle",
    startNo: 1,
    endNo: 25,
    src: "/images/recipes/catalog/5zvUlAZLVjehXimx.jpg",
    cols: 5,
    rows: 5,
  },
  {
    prefix: "ogle",
    startNo: 26,
    endNo: 50,
    src: "/images/recipes/catalog/report_0f1f3b_1.jpg",
    cols: 5,
    rows: 5,
  },
  {
    prefix: "aksam",
    startNo: 1,
    endNo: 25,
    src: "/images/recipes/catalog/archive_4c4a08_2.jpg",
    cols: 5,
    rows: 5,
  },
  {
    prefix: "aksam",
    startNo: 26,
    endNo: 50,
    src: "/images/recipes/catalog/attachment_962978_v3.jpg",
    cols: 5,
    rows: 5,
  },
];

function resolveCatalogSheet(
  prefix: string,
  no: number
): CatalogSheetCrop | undefined {
  const rule = CATALOG_SHEET_RULES.find(
    (r) => r.prefix === prefix && no >= r.startNo && no <= r.endNo
  );
  if (!rule) return undefined;
  const offset = no - rule.startNo;
  return {
    src: rule.src,
    col: offset % rule.cols,
    row: Math.floor(offset / rule.cols),
    cols: rule.cols,
    rows: rule.rows,
  };
}

const MEAL_PREFIX_BY_TYPE: Record<MealType, string> = {
  "Kahvaltı": "kahvalti",
  "Ara Öğün": "ara",
  "Öğle": "ogle",
  "Akşam": "aksam",
};

function getFileStem(url: string): string {
  const file = url.split("/").pop() ?? "";
  return file.replace(/\.(jpg|jpeg|png|webp)$/i, "").toLowerCase();
}

function slugifyTr(text: string): string {
  return text
    .toLocaleLowerCase("tr-TR")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

const IMAGE_BY_STEM = new Map<string, string>(
  RECIPE_IMAGE_FILES.map((url) => [getFileStem(url), url])
);

function getMealImagePool(mealType: MealType): string[] {
  const prefix = MEAL_PREFIX_BY_TYPE[mealType];
  const matched = RECIPE_IMAGE_FILES.filter((url) =>
    getFileStem(url).startsWith(`${prefix}-`)
  );
  return matched.length > 0 ? matched : RECIPE_IMAGE_FILES;
}

const MEAL_FALLBACKS: Record<MealType, string> = {
  "Kahvaltı": getMealImagePool("Kahvaltı")[0] ?? RECIPE_IMAGE_FALLBACK,
  "Ara Öğün": getMealImagePool("Ara Öğün")[0] ?? RECIPE_IMAGE_FALLBACK,
  "Öğle": getMealImagePool("Öğle")[0] ?? RECIPE_IMAGE_FALLBACK,
  "Akşam": getMealImagePool("Akşam")[0] ?? RECIPE_IMAGE_FALLBACK,
};

function resolveRecipeImage(
  mealType: MealType,
  id: string,
  title: string,
  index: number,
  prevImage: string | null
): string {
  const prefix = MEAL_PREFIX_BY_TYPE[mealType];
  const slug = slugifyTr(title);

  // 1) Tarifin kendi id veya slug'ına birebir uyan dosya varsa onu kullan
  const exactCandidates = [id.toLowerCase(), slug, `${prefix}-${slug}`];
  for (const candidate of exactCandidates) {
    const exact = IMAGE_BY_STEM.get(candidate);
    if (exact) return exact;
  }

  // 2) Yoksa aynı mealType içindeki mevcut görselleri index/hash ile dağıt
  const pool = getMealImagePool(mealType);
  if (pool.length === 0) return RECIPE_IMAGE_FALLBACK;

  let pick = (hashString(`${id}|${slug}`) + index) % pool.length;
  // Yan yana kartların aynı görselde takılmasını önle
  if (pool.length > 1 && pool[pick] === prevImage) {
    pick = (pick + 1) % pool.length;
  }
  return pool[pick];
}

function tHasMeat(s: string): boolean {
  return /(^|[\s,.;])(dana|kuzu|kıyma|kıymalı|köfte|cağ|kuşbaşı|etli|etleri|eti)($|[\s,.;])/.test(
    s
  );
}

function estimateMacros(mealType: MealType, rawText: string) {
  const s = rawText.toLocaleLowerCase("tr-TR");
  const baseByMeal: Record<
    MealType,
    { kcal: number; p: number; c: number; f: number }
  > = {
    "Kahvaltı": { kcal: 360, p: 18, c: 36, f: 12 },
    "Ara Öğün": { kcal: 210, p: 9, c: 24, f: 6 },
    "Öğle": { kcal: 520, p: 32, c: 54, f: 15 },
    "Akşam": { kcal: 440, p: 29, c: 40, f: 13 },
  };

  const b = { ...baseByMeal[mealType] };

  // Protein zenginliği (yağsız / yüksek protein kaynakları)
  if (s.includes("somon") || s.includes("levrek") || s.includes("balık") || s.includes("balığ") || /(^|[\s,.;])ton($|[\s,.;])/.test(s)) {
    b.p += 10;
  }
  if (s.includes("tavuk") || s.includes("hindi")) {
    b.p += 9;
  }
  if (tHasMeat(s)) {
    b.p += 7;
  }
  if (s.includes("yumurta") || s.includes("omlet") || s.includes("menemen") || s.includes("çılbır")) {
    b.p += 5;
  }
  if (/(^|[\s,.;])(lor|lorla|lorlu)($|[\s,.;-])/.test(s) || s.includes("yoğurt") || s.includes("kefir") || s.includes("süt")) {
    b.p += 4;
  }
  if (s.includes("nohut") || s.includes("mercimek") || s.includes("fasulye") || s.includes("barbunya") || s.includes("leblebi") || s.includes("kinoa")) {
    b.p += 4;
  }

  // Yağ profili (yüksek yağlı vs yağsız/hafif tarif ayrımı)
  if (
    s.includes("kızart") ||
    s.includes("tereyağ") ||
    s.includes("tahin") ||
    s.includes("ceviz") ||
    s.includes("badem") ||
    s.includes("fındık") ||
    s.includes("fıstık ezmesi") ||
    s.includes("avokado") ||
    s.includes("kaymak") ||
    s.includes("kaşar")
  ) {
    b.f += 6;
  }
  if (
    s.includes("fırınlanmış elma") ||
    s.includes("fırınlanmış armut") ||
    s.includes("ayva") ||
    s.includes("komposto") ||
    s.includes("patlamış mısır") ||
    s.includes("haşlanmış mısır") ||
    s.includes("leblebi") ||
    s.includes("tavuk göğsü") ||
    s.includes("hindi") ||
    s.includes("ton balığı") ||
    s.includes("sebze çorbası") ||
    s.includes("mercimek çorbası") ||
    s.includes("haşlama") ||
    s.includes("buğulama") ||
    /(^|[\s,.;])(lor|lorla|lorlu)($|[\s,.;-])/.test(s)
  ) {
    b.f = Math.max(2, b.f - 4);
  }

  // Karbonhidrat profili
  if (
    s.includes("pilav") ||
    s.includes("makarna") ||
    s.includes("erişte") ||
    s.includes("börek") ||
    s.includes("bazlama") ||
    s.includes("pişi") ||
    s.includes("simit") ||
    s.includes("poğaça") ||
    s.includes("açma") ||
    s.includes("kete") ||
    s.includes("yulaf") ||
    s.includes("sütlaç") ||
    s.includes("irmik")
  ) {
    b.c += 14;
  } else if (
    s.includes("salata") ||
    s.includes("omlet") ||
    s.includes("menemen") ||
    s.includes("ızgara") ||
    s.includes("sote")
  ) {
    b.c = Math.max(6, b.c - 8);
  }

  // Enerji değeri doğrudan Atwater (4P + 4K + 9Y) formülünden türetilir (sıfır tutarsızlık)
  const caloriesKcal = Math.round(b.p * 4 + b.c * 4 + b.f * 9);
  return { caloriesKcal, proteinG: b.p, carbsG: b.c, fatG: b.f };
}

function detectAllergens(rawText: string): string[] {
  const s = rawText.toLocaleLowerCase("tr-TR");
  const out = new Set<string>();
  if (s.includes("yumurta")) out.add("Yumurta");
  if (
    s.includes("peynir") ||
    s.includes("süt") ||
    s.includes("yoğurt") ||
    s.includes("yoğurd") ||
    s.includes("kefir") ||
    s.includes("tereyağ") ||
    s.includes("ayran") ||
    s.includes("kaşar") ||
    /(^|[\s,.;])(lor|lorla|lorlu|labne|kaymak)($|[\s,.;-])/.test(s)
  ) {
    out.add("Süt");
  }
  if (
    /(^|[\s,.;])(un|unlu|unu|buğday|ekmek|ekmeği|ekmeğe|yufka|yufkaya|bulgur|bulgurla|bulguru|makarna|makarnayı|erişte|erişteyi|yulaf|yulafı|yulaflı|şehriye|şehriyeyi|simit|bazlama|lavaş|lavaşa|galeta|galetayla|kraker|irmik|irmiği|poğaça|açma|börek|böreği|pişi|kete|krep|krepleri|mantı|mantıları|hamur|hamuru)($|[\s,.;-])/.test(
      s
    ) &&
    !s.includes("mısır unu") &&
    !s.includes("nohut unu")
  ) {
    out.add("Gluten");
  }
  if (s.includes("yer fıstığı") || s.includes("fıstık ezmesi") || s.includes("fıstıklı")) {
    out.add("Yer Fıstığı");
  }
  if (
    s.includes("ceviz") ||
    s.includes("badem") ||
    s.includes("fındık") ||
    s.includes("kaju") ||
    s.includes("antep fıstığı")
  ) {
    out.add("Ağaç Yemişleri");
  }
  if (s.includes("tahin") || s.includes("susam") || s.includes("simit")) {
    out.add("Susam");
  }
  if (s.includes("soya") || s.includes("tofu") || s.includes("edamame")) {
    out.add("Soya");
  }
  if (
    s.includes("balık") ||
    s.includes("balığ") ||
    s.includes("somon") ||
    s.includes("levrek") ||
    /(^|[\s,.;])ton($|[\s,.;])/.test(s)
  ) {
    out.add("Balık");
  }
  if (
    s.includes("karides") ||
    s.includes("midye") ||
    s.includes("kalamar") ||
    s.includes("yengeç")
  ) {
    out.add("Kabuklu Deniz Ürünleri");
  }
  return Array.from(out);
}

function detectCrossContamination(allergens: string[], rawText: string): string | undefined {
  const s = rawText.toLocaleLowerCase("tr-TR");
  const notes: string[] = [];
  if (allergens.includes("Gluten") || s.includes("yulaf")) {
    notes.push("Gluten çapraz bulaşma riski olabilir (sertifikalı ürün kontrol edin).");
  }
  if (allergens.includes("Susam") || allergens.includes("Ağaç Yemişleri") || allergens.includes("Yer Fıstığı")) {
    notes.push("Aynı üretim bandında iz miktarda kuruyemiş/susam bulunabilir.");
  }
  if (allergens.includes("Balık") || allergens.includes("Kabuklu Deniz Ürünleri")) {
    notes.push("Deniz ürünlerinde balık ve kabuklu deniz ürünleri arasında çapraz bulaşma riski olabilir.");
  }
  if (s.includes("salça") || s.includes("sos") || s.includes("hazır")) {
    notes.push("Hazır sos/salçada gizli şeker, sodyum veya alerjen etiketini kontrol edin.");
  }
  return notes.length > 0 ? notes.join(" ") : undefined;
}

function detectChronicFlags(rawText: string): string[] {
  const s = rawText.toLocaleLowerCase("tr-TR");
  const out: string[] = [];
  if (
    s.includes("şeker") ||
    s.includes("pekmez") ||
    /(^|[\s,.;])bal($|[\s,.;])/.test(s) ||
    s.includes("tatlı") ||
    s.includes("pirinç") ||
    s.includes("pirinci")
  ) {
    out.push("Diyabet / İnsülin Direnci");
  }
  if (
    s.includes("tereyağ") ||
    s.includes("kuyruk") ||
    s.includes("sucuk") ||
    s.includes("kıyma") ||
    s.includes("kaymak")
  ) {
    out.push("Hiperlipidemi");
  }
  if (
    /(^|[\s,.;])(tuz|tuzla|zeytin|zeytinli|salça|salçalı|turşu)/.test(s)
  ) {
    out.push("Hipertansiyon");
  }
  if (
    s.includes("patates") ||
    s.includes("muz") ||
    s.includes("ıspanak") ||
    s.includes("domates") ||
    s.includes("salça") ||
    s.includes("mercimek") ||
    s.includes("nohut") ||
    s.includes("fasulye") ||
    s.includes("barbunya") ||
    s.includes("ceviz") ||
    s.includes("badem") ||
    s.includes("fındık") ||
    s.includes("peynir") ||
    s.includes("süt") ||
    s.includes("yoğurt") ||
    s.includes("balık") ||
    s.includes("somon") ||
    s.includes("levrek") ||
    tHasMeat(s)
  ) {
    out.push("Böbrek Rahatsızlığı");
  }
  if (
    s.includes("soğan") ||
    s.includes("sarımsak") ||
    s.includes("elma") ||
    s.includes("armut") ||
    s.includes("mercimek") ||
    s.includes("nohut") ||
    s.includes("kuru fasulye") ||
    s.includes("barbunya") ||
    s.includes("bezelye") ||
    s.includes("lahana") ||
    s.includes("karnabahar") ||
    s.includes("mantar") ||
    s.includes("buğday") ||
    s.includes("bulgur") ||
    s.includes("makarna") ||
    s.includes("süt") ||
    s.includes("yoğurt") ||
    /(^|[\s,.;])bal($|[\s,.;])/.test(s) ||
    s.includes("kuru kayısı") ||
    s.includes("kuru incir") ||
    s.includes("kuru erik") ||
    s.includes("kuru üzüm") ||
    s.includes("hurma")
  ) {
    out.push("IBS (FODMAP)");
  }
  if (
    s.includes("balık") ||
    s.includes("balığ") ||
    s.includes("somon") ||
    s.includes("levrek") ||
    /(^|[\s,.;])ton($|[\s,.;])/.test(s) ||
    tHasMeat(s) ||
    s.includes("mercimek") ||
    s.includes("nohut") ||
    s.includes("kuru fasulye") ||
    s.includes("bezelye") ||
    s.includes("ıspanak") ||
    s.includes("mantar")
  ) {
    out.push("Gut / Yüksek Ürik Asit");
  }
  return out;
}

function parseRawSection(
  mealType: MealType,
  prefix: string,
  rawLines: string
): RecipeItem[] {
  let prevImage: string | null = null;
  return rawLines
    .trim()
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [noStr, title, detail] = line.split("\t").map((x) => x.trim());
      const no = Number(noStr);
      const id = `${prefix}-${no}`;
      const fullText = `${title} ${detail ?? ""}`;
      const [ingredientsPart, ...restSteps] = (detail ?? "").split(". ");
      const macros = estimateMacros(mealType, fullText);
      const image = resolveRecipeImage(mealType, id, title, index, prevImage);
      prevImage = image;

      const allergens = detectAllergens(fullText);
      return {
        id,
        code: `${prefix.toUpperCase()}-${String(no).padStart(2, "0")}`,
        title,
        mealType,
        ingredientsSummary: ingredientsPart ?? "",
        instructions: restSteps.join(". ") || detail || "",
        ...macros,
        allergens,
        crossContaminationNote: detectCrossContamination(allergens, fullText),
        isNutritionEstimated: true,
        chronicRestrictions: detectChronicFlags(fullText),
        image,
        fallbackImage:
          mealType === "Ara Öğün"
            ? SNACK_FALLBACK_CHAIN[0]
            : RECIPE_IMAGE_FALLBACK || MEAL_FALLBACKS[mealType],
        catalogSheet: resolveCatalogSheet(prefix, no),
        fallbackChain: mealType === "Ara Öğün" ? SNACK_FALLBACK_CHAIN : undefined,
      };
    });
}

const RAW_BREAKFAST = `
1	Menemen	Domates, biber, yumurta, zeytinyağı. Biberi kavur, domatesi ekle, yumurtaları kırıp pişir.
2	Peynirli omlet	2 yumurta, beyaz peynir, maydanoz. Yumurtayı çırp, peynirle karıştırıp tavada pişir.
3	Sebzeli omlet (Kahvaltı — biberli domatesli)	Yumurta, biber, domates, maydanoz. Sebzeleri sotele, yumurtayı ekle.
4	Haşlanmış yumurta tabağı	Yumurta, domates, salatalık, peynir. Yumurtayı haşla, sebzelerle servis et.
5	Patatesli yumurta	Patates, yumurta, zeytinyağı. Patatesi küp doğrayıp pişir, yumurtayı ekle.
6	Ispanaklı yumurta	Ispanak, yumurta, soğan. Soğanı ve ıspanağı sotele, yumurtayı kır.
7	Kaşarlı tost	Tam buğday ekmeği, kaşar. Peyniri ekmeğin arasına koyup tost makinesinde pişir.
8	Peynirli gözleme	Yufka, beyaz peynir, maydanoz. İç harcı koy, katla ve tavada pişir.
9	Patatesli gözleme	Yufka, haşlanmış patates, soğan. Patatesli harcı yufkaya koyup pişir.
10	Ispanaklı gözleme	Yufka, ıspanak, peynir. Harcı yufkaya koyup sacda veya tavada pişir.
11	Lor peynirli kahvaltı	Lor peyniri, domates, salatalık, zeytin. Malzemeleri tabağa yerleştir.
12	Zeytinli peynir tabağı	Beyaz peynir, zeytin, domates, salatalık. Birlikte servis et.
13	Sütlü yulaf	Süt, yulaf, tarçın. Yulafı sütle pişir, tarçın ekle.
14	Yoğurtlu yulaf	Yoğurt, yulaf, elma. Malzemeleri karıştırıp beklet.
15	Tahin-pekmezli ekmek	Tam buğday ekmeği, tahin, pekmez. Karıştırıp ekmeğe sür.
16	Bal ve cevizli peynir	Beyaz peynir, ceviz, az bal. Peynirin üzerine ceviz ve bal ekle.
17	Kabak mücveri	Kabak, yumurta, un, dereotu. Karıştırıp az yağlı tavada pişir.
18	Fırında sebzeli yumurta	Yumurta, biber, domates. Sebzeleri fırın kabına koy, yumurtayı ekleyip pişir.
19	Kaşarlı mantarlı omlet	Yumurta, mantar, kaşar. Mantarı sotele, yumurta ve kaşarı ekle.
20	Sucuksuz yumurtalı ekmek	Ekmek, yumurta, süt. Ekmekleri karışıma batırıp tavada pişir.
21	Bazlama tost	Bazlama, peynir, domates. İç malzemeyi koyup tost makinesinde ısıt.
22	Peynirli poğaça	Un, yoğurt, yumurta, peynir. Hamur hazırla, iç koyup fırında pişir.
23	Açma	Un, süt, maya, yumurta, yağ. Hamuru yoğur, şekillendir ve fırınla.
24	Simit-peynir tabağı	Simit, beyaz peynir, domates, salatalık. Birlikte servis et.
25	Pişi	Un, yoğurt, kabartma tozu. Hamuru yoğur, aç, parçalayıp pişir.
26	Patatesli omlet	Yumurta, patates, soğan. Patatesi pişir, yumurta karışımını ekle.
27	Peynirli biber dolması	Dolmalık biber, lor, maydanoz. Biberleri peynirli harçla doldur.
28	Domatesli lor	Domates, lor, zeytinyağı, kekik. Domatesi doğra, lorla karıştır.
29	Çılbır	Yumurta, yoğurt, sarımsak, pul biber. Yumurtayı suda pişir, sarımsaklı yoğurtla servis et.
30	Kaygana	Yumurta, süt, un, maydanoz. Malzemeleri çırpıp ince şekilde tavada pişir.
31	Kuymak	Mısır unu, tereyağı, kolot peyniri, su. Unu kavur, su ve peynir ekleyerek karıştır.
32	Erzurum kete	Un, süt, maya, tereyağı. Hamuru hazırla, iç harç koyup fırında pişir.
33	Erzurum lor dolması (Kahvaltı — pazılı)	Pazı yaprağı, lor, bulgur, soğan. Harcı yaprağa sarıp pişir.
34	Van usulü otlu peynir tabağı	Otlu peynir, domates, salatalık, ekmek. Birlikte servis et.
35	Sade bazlama	Un, maya, su, tuz. Hamuru mayalandır, bezeler yapıp tavada pişir.
36	Domatesli biberli peynir	Domates, biber, beyaz peynir. Sebzeleri sotele, peyniri ekle.
37	Yumurtalı ıspanaklı tost	Ekmek, yumurta, ıspanak, peynir. Ispanağı sotele, tostun içine koy.
38	Yoğurtlu meyve kasesi	Yoğurt, muz, elma, yulaf. Doğrayıp karıştır.
39	Elmalı tarçınlı yulaf	Yulaf, süt, elma, tarçın. Sütle pişir, elma ekle.
40	Peynirli krep	Un, süt, yumurta, peynir. Krep hamurunu pişir, peynirle doldur.
41	Ispanaklı krep	Un, süt, yumurta, ıspanak. Krepleri pişir, ıspanaklı harçla doldur.
42	Fırında patatesli yumurta	Patates, yumurta, biber. Patatesi fırınla, üzerine yumurta ekle.
43	Nohut unlu omlet	Nohut unu, su, maydanoz, baharat. Karıştırıp tavada pişir.
44	Sebzeli peynir tabağı	Peynir, havuç, salatalık, domates. Sebzeleri doğrayıp servis et.
45	Cevizli yoğurt kasesi	Yoğurt, ceviz, tarçın. Karıştırıp servis et.
46	Haşlanmış patatesli kahvaltı	Patates, maydanoz, zeytinyağı, limon. Haşlayıp baharatlarla karıştır.
47	Yumurtalı avokado ekmeği	Tam buğday ekmeği, yumurta, avokado. Avokadoyu ez, ekmeğe sür, yumurta ekle.
48	Peynirli domatesli sandviç	Tam buğday ekmeği, peynir, domates. Malzemeleri ekmeğe yerleştir.
49	Fırında lorlu kabak	Kabak, lor, yumurta, dereotu. Karıştırıp fırında pişir.
50	Geleneksel kahvaltı tabağı	Yumurta, peynir, zeytin, domates, salatalık, ekmek. Porsiyonlayıp servis et.
`;

const RAW_SNACK = `
1	Elma-ceviz	Elmayı dilimle, cevizle birlikte tüket.
2	Muz ve süt	Bir muz ve bir bardak sütü birlikte tüket.
3	Yoğurtlu meyve	Yoğurda doğranmış meyve ekle.
4	Tarçınlı yoğurt	Yoğurda tarçın ekleyip karıştır.
5	Kefir ve badem	Kefiri bademle birlikte tüket.
6	Armut ve ceviz	Armutu dilimle, cevizle servis et.
7	Mandalina ve fındık	Mandalinayı fındıkla birlikte tüket.
8	Sütlü muzlu yulaf	Süt, muz ve yulafı karıştır.
9	Kuru kayısı ve ceviz	Kuru kayısıları cevizle birlikte tüket.
10	Kuru incir ve badem	İnciri bademle servis et.
11	Havuç ve yoğurt dip sos	Havuçları çubuk doğra, sarımsaklı yoğurda batır.
12	Salatalık ve lor	Salatalığı dilimle, lorla tüket.
13	Peynirli tam buğday kraker	Kraker üzerine peynir koy.
14	Cevizli kuru üzüm	Üzüm ve cevizi karıştır.
15	Elmalı yoğurt	Rendelenmiş elmayı yoğurda ekle.
16	Ev yapımı sütlaç	Süt, pirinç ve az şekerle pişir.
17	Fırınlanmış elma	Elmayı tarçınla fırında yumuşat.
18	Fırınlanmış armut	Armutu tarçınla fırınla.
19	Meyveli kefir	Kefir ve mevsim meyvesini blenderdan geçir.
20	Cevizli lor	Lor peynirine ceviz ve kekik ekle.
21	Nohutlu salata	Haşlanmış nohut, maydanoz, limon ve zeytinyağını karıştır.
22	Humus	Haşlanmış nohut, tahin, limon ve sarımsağı ez.
23	Mercimek köftesi (Ara Öğün — mini porsiyon)	Haşlanmış kırmızı mercimek, ince bulgur, soğan ve baharatla yoğur.
24	Mini peynirli sandviç	Tam buğday ekmeğine peynir ve domates koy.
25	Haşlanmış mısır	Mısırı haşla, az tuzla servis et.
26	Leblebi	Kavrulmuş leblebiyi porsiyonlayarak tüket.
27	Kabak çekirdeği	İç kabak çekirdeğini porsiyonlayarak tüket.
28	Bademli yoğurt	Yoğurda badem ekle.
29	Fıstıklı muz	Muz dilimlerinin üzerine az miktarda fıstık ezmesi sür.
30	Yulaflı kurabiye	Yulaf, muz ve tarçını karıştırıp fırınla.
31	Tahinli muz	Muz dilimlerinin üzerine az tahin sür.
32	Ev yapımı meyve kompostosu	Meyveleri su ve az şekerle pişir, soğut.
33	Ayran ve galeta	Ev yapımı ayranı tam tahıllı galetayla tüket.
34	Peynirli salatalık sandviç	Salatalık dilimleri arasına lor koy.
35	Yoğurtlu semizotu (Ara Öğün — küçük kase)	Semizotunu yoğurt ve sarımsakla karıştır.
36	Kuru erik ve ceviz	Kuru eriği cevizle birlikte tüket.
37	Fırınlanmış nohut	Haşlanmış nohudu baharatlayıp fırınla.
38	Meyveli chia puding	Süt, chia tohumu ve meyveyi karıştırıp beklet.
39	Sütlü irmik tatlısı	Süt ve irmiği pişir, tarçınla servis et.
40	Tahinli yoğurt	Yoğurda az tahin ekleyip karıştır.
41	Domatesli peynir lokmaları	Domates ve peynir dilimlerini birlikte servis et.
42	Ev yapımı patlamış mısır	Mısırı az yağla tencerede patlat.
43	Çilekli yoğurt	Çilekleri doğrayıp yoğurda ekle.
44	Muzlu süt	Süt ve muzu blenderdan geçir.
45	Fırında tarçınlı ayva	Ayvayı dilimle, tarçınla fırınla.
46	Zeytinli peynirli mini dürüm	Küçük lavaşa peynir ve zeytin koyup sar.
47	Cevizli hurma	Hurmanın çekirdeğini çıkar, cevizle doldur.
48	Yoğurtlu pancar	Haşlanmış pancarı rendele, yoğurtla karıştır.
49	Meyveli lor kasesi	Lor peynirine doğranmış meyve ekle.
50	Süt ve ceviz	Bir bardak sütü cevizle birlikte tüket.
`;

const RAW_LUNCH = `
1	Kuru fasulye	Kuru fasulye, soğan, domates salçası. Fasulyeyi haşla, soğanlı salçalı sosla pişir.
2	Etli nohut	Nohut, kuşbaşı et, soğan. Et ve soğanı kavur, nohut ve su ekleyip pişir.
3	Mercimek çorbası	Kırmızı mercimek, soğan, havuç. Hepsini haşla ve blenderdan geçir.
4	Tavuk sote	Tavuk, biber, domates. Tavukları pişir, sebzeleri ekleyerek sotele.
5	İzmir köfte	Kıyma, patates, domates sosu. Köfteleri ve patatesleri sosla fırınla.
6	Etli sebze güveç	Kuşbaşı et, patlıcan, biber, domates. Güveçte yavaşça pişir.
7	Zeytinyağlı taze fasulye	Taze fasulye, domates, soğan. Tencerede zeytinyağıyla pişir.
8	Kabak yemeği	Kabak, soğan, domates, dereotu. Malzemeleri tencerede pişir.
9	Karnıyarık	Patlıcan, kıyma, domates. Patlıcanları fırınla, kıymalı harçla doldur.
10	İmam bayıldı	Patlıcan, soğan, domates, sarımsak. Patlıcanı pişir, soğanlı harçla doldur.
11	Tavuklu bulgur pilavı	Tavuk, bulgur, soğan. Tavukları pişir, bulgurla birlikte demle.
12	Sebzeli bulgur pilavı	Bulgur, biber, domates, soğan. Sebzeleri kavurup bulgurla pişir.
13	Etli yaprak sarma	Asma yaprağı, kıyma, pirinç. Harcı yaprağa sarıp tencerede pişir.
14	Zeytinyağlı yaprak sarma	Asma yaprağı, pirinç, soğan, kuş üzümü. İç harcı sarıp pişir.
15	Tavuklu mantar sote	Tavuk, mantar, biber. Tavuk ve mantarı tavada pişir.
16	Kıymalı kabak dolması	Kabak, kıyma, pirinç, soğan. Kabakları doldurup pişir.
17	Biber dolması	Dolmalık biber, pirinç, soğan, domates. Harçla doldurup pişir.
18	Etli bezelye	Bezelye, kuşbaşı et, havuç. Etleri pişir, sebzeleri ekle.
19	Tavuklu şehriye çorbası	Tavuk, tel şehriye, havuç. Tavuk suyunda şehriyeyi pişir.
20	Yayla çorbası (Öğle — yumurtalı terbiyeli)	Yoğurt, pirinç, yumurta, nane. Pirinci haşla, yoğurtlu terbiyeyle pişir.
21	Tas kebabı	Dana eti, patates, havuç, salça. Etleri mühürle, sebzelerle pişir.
22	Kıymalı ıspanak	Ispanak, kıyma, soğan. Kıymayı kavur, ıspanakları ekleyip pişir.
23	Etli türlü (Öğle — patatesli)	Et, patlıcan, kabak, patates. Bütün malzemeleri tencerede pişir.
24	Patates oturtma	Patates, kıyma, domates. Patatesleri dilimle, kıymalı sosla fırınla.
25	Fırında tavuk but	Tavuk but, patates, kekik. Baharatlayıp fırında pişir.
26	Balık buğulama	Balık, soğan, domates, limon. Sebzelerle birlikte kapalı tencerede pişir.
27	Fırında levrek (Öğle — maydanozlu)	Levrek, limon, soğan, maydanoz. Sebzelerle fırında pişir.
28	Ton balıklı salata	Ton balığı, marul, domates, mısır. Malzemeleri karıştır.
29	Ezogelin çorbası	Kırmızı mercimek, bulgur, pirinç, salça. Malzemeleri haşlayıp pişir.
30	Nohutlu bulgur pilavı	Nohut, bulgur, soğan. Nohudu haşla, bulgurla pişir.
31	Kıymalı makarna	Makarna, kıyma, domates sosu. Makarnayı haşla, kıymalı sosla birleştir.
32	Peynirli erişte	Erişte, beyaz peynir, tereyağı. Erişteyi haşla, peynirle karıştır.
33	Mantı	Hamur, kıyma, soğan, yoğurt. Mantıları hazırlayıp haşla, sarımsaklı yoğurtla servis et.
34	Tavuklu keşkek	Buğday, tavuk, tereyağı. Buğdayı ve tavuğu yumuşayana kadar pişirip ez.
35	Etli lahana sarması	Lahana, kıyma, pirinç. Harcı lahanaya sarıp pişir.
36	Kıymalı pırasa (Öğle — kavurma usulü)	Pırasa, kıyma, havuç. Kıymayı kavur, sebzeleri ekle.
37	Zeytinyağlı enginar (Öğle — patatesli)	Enginar, bezelye, havuç, patates. Sebzelerle tencerede pişir.
38	Kuru patlıcan dolması	Kuru patlıcan, pirinç, kıyma, baharat. Dolmaları hazırlayıp pişir.
39	Tavuklu nohut yemeği	Tavuk, nohut, soğan. Tavukları pişir, nohutla birleştir.
40	Sebzeli tavuk haşlama (Öğle — tam tabak)	Tavuk, patates, havuç, soğan. Tüm malzemeleri suda haşla.
41	Etli bamya	Bamya, dana eti, domates. Etleri pişir, bamyayı ekleyip limonla pişir.
42	Kıymalı karnabahar	Karnabahar, kıyma, domates. Kıymalı sosla tencerede pişir.
43	Yeşil mercimek yemeği	Yeşil mercimek, soğan, salça. Mercimeği haşla, salçalı sosla pişir.
44	Sebzeli mücver	Kabak, havuç, yumurta, un. Karıştırıp fırında pişir.
45	Fırında köfte	Kıyma, soğan, maydanoz, patates. Köfte ve patatesleri fırında pişir.
46	Erzurum cağ kebabı	Kuzu eti, soğan, karabiber, tuz. Eti marine et, şişte pişir.
47	Erzurum su böreği	Yufka hamuru, peynir, tereyağı. Katları haşla, peynirle dizip fırınla.
48	Erzurum ayran aşı (Öğle — ana porsiyon)	Yoğurt, buğday, nohut, nane. Buğday ve nohudu haşla, yoğurtla birleştir.
49	Analı kızlı	Bulgur, kıyma, nohut, salça. Büyük ve küçük köfteler hazırla, nohutlu sosta pişir.
50	Etli bulgur pilavı	Bulgur, kuşbaşı et, soğan. Eti pişir, bulguru ekleyip demle.
`;

const RAW_DINNER = `
1	Sebze çorbası	Havuç, patates, kabak, soğan. Sebzeleri haşla ve blenderdan geçir.
2	Tavuklu sebze çorbası	Tavuk, havuç, kabak. Tavukla sebzeleri haşla.
3	Fırında sebzeli tavuk	Tavuk, patates, kabak, biber. Baharatlayıp fırınla.
4	Zeytinyağlı kabak	Kabak, soğan, domates. Tencerede zeytinyağıyla pişir.
5	Sebzeli omlet (Akşam — mantarlı biberli)	Yumurta, biber, mantar. Sebzeleri sotele, yumurtayı ekle.
6	Mercimek köftesi (Akşam — ana porsiyon)	Mercimek, bulgur, soğan. Mercimeği haşla, bulgur ve baharatlarla yoğur.
7	Fırında karnabahar	Karnabahar, yoğurt, yumurta. Soslayıp fırında pişir.
8	Zeytinyağlı pırasa	Pırasa, havuç, pirinç. Tencerede pişir.
9	Fırında somon	Somon, limon, kekik. Baharatlayıp fırınla.
10	Izgara tavuk	Tavuk göğsü, kekik, karabiber. Marine edip ızgarada pişir.
11	Sebzeli bulgur	Bulgur, domates, biber, soğan. Sebzelerle pişir.
12	Yoğurtlu semizotu (Akşam — ana kase)	Semizotu, yoğurt, sarımsak. Karıştırıp servis et.
13	Fırında kabak mücver	Kabak, yumurta, dereotu, un. Karıştırıp fırınla.
14	Zeytinyağlı barbunya	Barbunya, domates, havuç. Sebzelerle pişir.
15	Izgara köfte	Kıyma, soğan, maydanoz, baharat. Yoğurup şekillendir ve ızgarada pişir.
16	Tavuklu salata	Tavuk, marul, domates, salatalık. Tavuğu pişirip sebzelerle birleştir.
17	Domates çorbası	Domates, un, süt. Domatesi pişir, sütlü unlu karışımla kıvam ver.
18	Yayla çorbası (Akşam — hafif terbiyeli)	Yoğurt, pirinç, nane. Pirinci haşla, yoğurtlu terbiye ekle.
19	Fırında patlıcan	Patlıcan, domates, biber. Dilimleyip sebzelerle fırınla.
20	Mantarlı tavuk	Tavuk, mantar, soğan. Tavuk ve mantarı tavada pişir.
21	Ispanak yemeği	Ispanak, soğan, pirinç. Soğanı kavur, ıspanak ve pirinci ekle.
22	Kabak dolması	Kabak, pirinç, soğan, dereotu. İç harcı doldurup pişir.
23	Sebzeli kinoa	Kinoa, havuç, biber, kabak. Kinoayı haşla, sebzelerle karıştır.
24	Fırında levrek (Akşam — soğanlı)	Levrek, limon, soğan. Sebzelerle fırında pişir.
25	Etli mantar	Dana eti, mantar, soğan. Eti pişir, mantarları ekle.
26	Brokoli çorbası	Brokoli, süt, soğan. Haşlayıp blenderdan geçir.
27	Zeytinyağlı enginar (Akşam — hafif sebzeli)	Enginar, bezelye, havuç. Sebzelerle pişir.
28	Fırında patatesli köfte	Kıyma, patates, domates. Köfteleri patatesle fırınla.
29	Yoğurtlu kabak	Kabak, yoğurt, sarımsak. Kabağı pişir, yoğurtla servis et.
30	Etli türlü (Akşam — biberli)	Dana eti, patlıcan, kabak, biber. Tencerede pişir.
31	Sebzeli tavuk haşlama (Akşam — hafif çorba usulü)	Tavuk, havuç, patates, soğan. Suda haşla.
32	Kıymalı bezelye	Bezelye, kıyma, soğan. Kıymayı kavur, bezelyeyi ekle.
33	Fırında mantar dolması	Mantar, lor peyniri, maydanoz. Mantarları doldurup fırınla.
34	Nohut salatası	Haşlanmış nohut, domates, salatalık, limon. Karıştırıp servis et.
35	Patatesli ıspanak	Ispanak, patates, soğan. Tencerede birlikte pişir.
36	Sebzeli mercimek yemeği	Yeşil mercimek, havuç, soğan. Haşlayıp sebzelerle pişir.
37	Fırında hindi	Hindi eti, kekik, sarımsak. Marine edip fırında pişir.
38	Kıymalı pırasa (Akşam — hafif tencere)	Pırasa, kıyma, havuç. Tencerede pişir.
39	Domatesli bulgur çorbası	Bulgur, domates, soğan. Salçalı suda bulguru pişir.
40	Fırında sebzeli balık	Balık, kabak, soğan, limon. Sebzelerle fırınla.
41	Erzurum ayran aşı (Akşam — hafif porsiyon)	Yoğurt, buğday, nohut, nane. Haşlanmış tahıl ve bakliyatı yoğurtla birleştir.
42	Erzurum lor dolması (Akşam — sıcak servis)	Pazı, lor, bulgur, soğan. Harcı yaprağa sarıp pişir.
43	Erzurum kesme aşı	Erişte, yeşil mercimek, soğan. Mercimeği haşla, erişteyi ekleyip pişir.
44	Erzurum çiriş yemeği	Çiriş otu, soğan, bulgur. Soğanı kavur, çiriş ve bulguru ekleyip pişir.
45	Erzurum evelik dolması	Evelik yaprağı, bulgur, kıyma. İç harcı yaprağa sarıp pişir.
46	Ekşili köfte	Kıyma, pirinç, yoğurt, limon. Küçük köfteleri hazırla, terbiyeli sosta pişir.
47	Tavuklu sebzeli güveç	Tavuk, patlıcan, kabak, domates. Güveçte fırınla.
48	Zeytinyağlı kereviz	Kereviz, havuç, patates, limon. Sebzeleri tencerede pişir.
49	Fırında kabak sandal	Kabak, kıyma, domates, soğan. Kabakları oy, kıymalı harçla doldurup fırınla.
50	Sebzeli kuru fasulye	Kuru fasulye, havuç, biber, domates. Fasulyeyi haşla, sebzelerle pişir.
`;

export const ALL_RECIPES: RecipeItem[] = [
  ...parseRawSection("Kahvaltı", "kahvalti", RAW_BREAKFAST),
  ...parseRawSection("Ara Öğün", "ara", RAW_SNACK),
  ...parseRawSection("Öğle", "ogle", RAW_LUNCH),
  ...parseRawSection("Akşam", "aksam", RAW_DINNER),
];
