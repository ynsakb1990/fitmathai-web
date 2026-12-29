export type AllergyId =
  | "gluten"
  | "dairy"
  | "lactose"
  | "egg"
  | "peanut"
  | "tree_nuts"
  | "shellfish"
  | "fish"
  | "soy"
  | "sesame";

export type ConditionId =
  | "celiac"
  | "diabetes"
  | "hypertension"
  | "hyperlipidemia"
  | "ibs"
  | "gout"
  | "ckd_low_potassium";

export interface HealthOption<T extends string> {
  id: T;
  label: string;
  shortTag: string;
  severity: "critical" | "moderate";
  notes: string;
  blockedIngredients: string[];
  safeSwaps: Record<string, string>;
}

export const ALLERGY_OPTIONS: HealthOption<AllergyId>[] = [
  {
    id: "gluten",
    label: "Gluten (Buğday, Arpa, Çavdar)",
    shortTag: "Glutensiz",
    severity: "critical",
    notes: "Çapraz bulaş riskine dikkat; sertifikalı glutensiz tahıl kullan.",
    blockedIngredients: ["bugday", "arpa", "cavdar", "bulgur", "irmik", "makarna", "galeta"],
    safeSwaps: { bulgur: "kinoa / karabuğday", makarna: "mercimek makarnası" },
  },
  {
    id: "dairy",
    label: "Süt Ürünleri (Kazein / Protein)",
    shortTag: "Süt İçermez",
    severity: "critical",
    notes: "Laktozsuz ürünler süt proteini alerjisinde güvenli değildir.",
    blockedIngredients: ["sut", "tereyagi", "peynir", "yogurt", "kaymak", "krema", "whey"],
    safeSwaps: { yogurt: "şekersiz hindistan cevizi yoğurdu", tereyagi: "zeytinyağı" },
  },
  {
    id: "lactose",
    label: "Laktoz İntoleransı",
    shortTag: "Laktozsuz",
    severity: "moderate",
    notes: "Düşük laktozlu süt/yoğurt veya enzim destekli porsiyonlar tolere edilebilir.",
    blockedIngredients: ["normal_sut", "krema", "taze_peynir", "dondurma"],
    safeSwaps: { normal_sut: "laktozsuz süt / badem sütü" },
  },
  {
    id: "egg",
    label: "Yumurta",
    shortTag: "Yumurtasız",
    severity: "critical",
    notes: "Hamur işleri ve soslarda bağlayıcı yerine keten/chia jeli kullan.",
    blockedIngredients: ["yumurta", "mayonez", "beze"],
    safeSwaps: { yumurta: "öğütülmüş keten tohumu + su" },
  },
  {
    id: "peanut",
    label: "Yer Fıstığı",
    shortTag: "Fıstıksız",
    severity: "critical",
    notes: "Sos ve atıştırmalıklarda gizli yer fıstığı yağı kontrol edilmeli.",
    blockedIngredients: ["yer_fistigi", "fistik_ezmesi", "fistik_yagi"],
    safeSwaps: { fistik_ezmesi: "ayçekirdeği ezmesi (alerji yoksa)" },
  },
  {
    id: "tree_nuts",
    label: "Ağaç Yemişleri (Ceviz, Badem, Fındık, Antep)",
    shortTag: "Yemişsiz",
    severity: "critical",
    notes: "Granola, pesto ve tatlılarda kuruyemiş ikamelerini çıkar.",
    blockedIngredients: ["ceviz", "badem", "findik", "antep_fistigi", "kaju"],
    safeSwaps: { badem_unu: "yulaf unu (glutensiz)" },
  },
  {
    id: "shellfish",
    label: "Kabuklu Deniz Ürünleri",
    shortTag: "Kabuksuz",
    severity: "critical",
    notes: "Karides, midye ve yengeç türevleri tamamen hariç tutulur.",
    blockedIngredients: ["karides", "midye", "yengec", "istakoz"],
    safeSwaps: { karides: "ızgara hindi göğsü" },
  },
  {
    id: "fish",
    label: "Balık",
    shortTag: "Balıksız",
    severity: "critical",
    notes: "Omega-3 hedefi için keten tohumu, ceviz veya alg kaynakları değerlendirilir.",
    blockedIngredients: ["somon", "uskumru", "ton_baligi", "hamsi", "levrek"],
    safeSwaps: { somon: "avokado + keten tohumu" },
  },
  {
    id: "soy",
    label: "Soya",
    shortTag: "Soyasız",
    severity: "moderate",
    notes: "Soya sosu, tofu ve lesitin içeren paketli ürünleri filtrele.",
    blockedIngredients: ["soya", "tofu", "tempeh", "soya_sosu", "lesitin"],
    safeSwaps: { soya_sosu: "hindistan cevizi aminosu (uygunsa)" },
  },
  {
    id: "sesame",
    label: "Susam / Tahin",
    shortTag: "Susamsız",
    severity: "moderate",
    notes: "Tahin, humus ve simit/ekmek üzeri susam kontrol edilmelidir.",
    blockedIngredients: ["susam", "tahin", "helva"],
    safeSwaps: { tahin: "kabak çekirdeği ezmesi" },
  },
];

export const CONDITION_OPTIONS: HealthOption<ConditionId>[] = [
  {
    id: "celiac",
    label: "Çölyak Hastalığı",
    shortTag: "Çölyak Uyumlu",
    severity: "critical",
    notes: "Gluten alerjisinden bağımsız olarak sıfır tolerans ve çapraz bulaş kontrolü gerekir.",
    blockedIngredients: ["bugday", "arpa", "cavdar", "bulgur", "irmik", "normal_yulaf"],
    safeSwaps: { bulgur: "kinoa" },
  },
  {
    id: "diabetes",
    label: "Diyabet (Kan Şekeri / İnsülin Dengesi)",
    shortTag: "Düşük Glisemik",
    severity: "critical",
    notes: "Rafine şeker ve yüksek glisemik yük sınırlandırılır; lif ve protein dengesi artırılır.",
    blockedIngredients: ["seker", "bal", "pekmez", "beyaz_ekmek", "meyve_suyu"],
    safeSwaps: { bal: "tarçın + chia" },
  },
  {
    id: "hypertension",
    label: "Hipertansiyon (Tansiyon)",
    shortTag: "Düşük Sodyum",
    severity: "moderate",
    notes: "Yüksek tuzlu salamura, işlenmiş et ve hazır soslar sınırlandırılır.",
    blockedIngredients: ["tuzlu_peynir", "sucuk", "pastirma", "zeytin_tuzlu", "hazir_bulyon"],
    safeSwaps: { tuz: "limon suyu + kekik + sumak" },
  },
  {
    id: "hyperlipidemia",
    label: "Yüksek Kolesterol / Dislipidemi",
    shortTag: "Düşük Doymuş Yağ",
    severity: "moderate",
    notes: "Doymuş ve trans yağ kaynakları azaltılır; çözünür lif desteklenir.",
    blockedIngredients: ["tereyagi", "kaymak", "kuyruk_yagi", "sucuk", "kizartma"],
    safeSwaps: { tereyagi: "sızma zeytinyağı" },
  },
  {
    id: "ibs",
    label: "İrritabl Bağırsak Sendromu (IBS / FODMAP)",
    shortTag: "Bağırsak Dostu",
    severity: "moderate",
    notes: "Yüksek FODMAP tetikleyicileri (soğan, sarımsak, baklagil fazlası) porsiyon bazlı kısıtlanır.",
    blockedIngredients: ["sogan", "sarimsak", "kuru_fasulye", "nohut_fazla", "elma"],
    safeSwaps: { sarimsak: "sarımsaklı yağ (süzülmüş)" },
  },
  {
    id: "gout",
    label: "Gut / Yüksek Ürik Asit",
    shortTag: "Düşük Pürin",
    severity: "moderate",
    notes: "Yüksek pürinli sakatat, bazı deniz ürünleri ve fruktoz şurubu sınırlandırılır.",
    blockedIngredients: ["sakatat", "ciger", "hamsi", "sardalya", "alkol", "misir_surubu"],
    safeSwaps: { ciger: "yumurta beyazı / lor (uygunsa)" },
  },
  {
    id: "ckd_low_potassium",
    label: "Böbrek / Potasyum-Fosfor Kısıtı",
    shortTag: "Düşük Potasyum/Fosfor",
    severity: "critical",
    notes: "Yüksek potasyumlu/fosforlu gıdalarda haşlama-süzme ve porsiyon kontrolü uygulanır.",
    blockedIngredients: ["muz", "patates_cig", "kuruyemis", "baklagil_yogun", "kakao"],
    safeSwaps: { muz: "yarım yeşil elma (plan dahilinde)" },
  },
];
