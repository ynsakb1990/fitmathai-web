import {
  ExerciseMotionType,
  MathPlan,
  UserProfile,
  WorkoutDay,
  WorkoutExercise,
  WorkoutExerciseSteps,
  WorkoutPlan,
} from "@/types";

function detectMotionType(name: string): ExerciseMotionType {
  const n = name.toLowerCase();
  if (n.includes("plank")) return "plank";
  if (n.includes("esneme") || n.includes("soğuma") || n.includes("mobilite")) {
    return "stretch";
  }
  if (n.includes("kürek") || n.includes("row")) return "row";
  if (n.includes("omuz")) return "raise";
  if (n.includes("glute bridge") || n.includes("köprü")) return "bridge";
  if (n.includes("şınav")) return "pushup";
  if (n.includes("dips")) return "dips";
  if (n.includes("baldır") || n.includes("calf")) return "calf";
  if (n.includes("yürüyüş")) return "walk";
  if (
    n.includes("jogging") ||
    n.includes("koşu") ||
    n.includes("bisiklet") ||
    n.includes("rekreasyon")
  ) {
    return "cardio";
  }
  return "circuit";
}

function calcExerciseCalories(met: number, weightKg: number, minutes: number): number {
  return Math.round(met * weightKg * (minutes / 60));
}

function getExerciseVisuals(name: string): {
  imageUrl: string;
  formTip: string;
  steps: WorkoutExerciseSteps;
} {
  const n = name.toLowerCase();

  if (n.includes("plank")) {
    return {
      imageUrl: "/images/exercises/plank.svg",
      formTip:
        "Dirsekler tam omuz hizasında olmalı; baş, sırt, kalça ve topuklar tek bir düz çizgi oluşturmalı.",
      steps: {
        start:
          "Mat üzerine yüzüstü uzanın, dirseklerinizi omuzlarınızın tam altına yerleştirin ve ayak parmak uçlarınızı yere sabitleyin.",
        execution:
          "Karın ve kalça kaslarınızı sıkarak gövdenizi yerden kaldırın; bel çukuru veya kamburluk oluşturmadan düz çizgide sabit bekleyin.",
        finish:
          "Süre dolduğunda dizlerinizi kontrollüce yere indirin. Duruş boyunca nefesinizi tutmadan burundan alıp ağızdan yavaşça verin.",
      },
    };
  }
  if (n.includes("squat")) {
    return {
      imageUrl: "/images/exercises/squat.svg",
      formTip:
        "Ayakları omuz genişliğinde açın, dizleri ayak ucu yönünde hizalayın ve topuklardan güç alarak kalkın.",
      steps: {
        start:
          "Ayakları omuz genişliğinde açın, ayak uçlarını hafifçe dışa çevirin, göğsü dik ve omuzları geride tutun.",
        execution:
          "Nefes alarak kalçanızı geriye ve aşağı doğru itin; uyluklar yere paralel olana dek kontrollü şekilde çömelin.",
        finish:
          "Topuklardan zemini itip nefes vererek başlangıç pozisyonuna yükselin; üst noktada kalçayı hafifçe sıkın.",
      },
    };
  }
  if (n.includes("şınav")) {
    return {
      imageUrl: "/images/exercises/pushup.svg",
      formTip:
        "Eller omuz genişliğinden biraz açık olmalı; dirsekler yaklaşık 45° açıyla geriye bakmalı.",
      steps: {
        start:
          "Elleri omuz genişliğinden biraz açık yere koyun (gerekirse eğimli yüzeyde veya diz üstünde); baş-topuk düz çizgi oluşturun.",
        execution:
          "Nefes alarak dirsekleri 45° açıyla geriye bükün ve göğsünüzü kontrollü biçimde zemine yaklaştırın.",
        finish:
          "Nefes vererek avuç içleriyle zemini itin ve kolları düzleştirip başlangıç konumuna dönün.",
      },
    };
  }
  if (n.includes("lunge")) {
    return {
      imageUrl: "/images/exercises/lunge.svg",
      formTip:
        "Her iki diz yaklaşık 90° bükülmeli, ön diz içe çökmemeli ve gövde dik kalmalıdır.",
      steps: {
        start:
          "Ayaklar kalça genişliğinde dik durun, bakışlar ileriye odaklı olsun; ellerinizi belinize veya yana alın.",
        execution:
          "Nefes alarak kontrollü bir adım atın ve her iki diz yaklaşık 90° bükülene kadar kalçayı aşağı indirin.",
        finish:
          "Öndeki topuktan güç alıp nefes vererek başlangıç pozisyonuna dönün, ardından diğer bacağa geçin.",
      },
    };
  }
  if (n.includes("kürek") || n.includes("row")) {
    return {
      imageUrl: "/images/exercises/row.svg",
      formTip:
        "Bel düz olacak şekilde kalçadan hafif öne eğilin ve üst noktada kürek kemiklerini sıkıştırın.",
      steps: {
        start:
          "Ağırlık veya direnç bandını kavrayın; sırt düz kalacak biçimde kalçadan yaklaşık 45° öne eğilin.",
        execution:
          "Nefes vererek dirsekleri gövdeye yakın tutup geriye ve yukarı çekin; üstte kürek kemiklerini 1 saniye sıkın.",
        finish:
          "Nefes alarak kolları kontrollü biçimde uzatıp başlangıç pozisyonuna indirin; belden sallanmayın.",
      },
    };
  }
  if (n.includes("omuz açış")) {
    return {
      imageUrl: "/images/exercises/lateral_raise.svg",
      formTip:
        "Dirsekleri hafif bükülü tutun, gövdeyi sallamadan kolları omuz hizasına kadar kaldırın.",
      steps: {
        start:
          "Hafif ağırlıklarla ayakta dik durun, kolları gövdenin iki yanında ve dirsekleri hafifçe bükülü tutun.",
        execution:
          "Nefes vererek omuzları yukarı çekmeden kolları yana doğru omuz hizasına kadar kaldırın.",
        finish:
          "Üst noktada kısa süre durup nefes alarak ağırlıkları yavaş ve kontrollü şekilde aşağı indirin.",
      },
    };
  }
  if (n.includes("omuz pres")) {
    return {
      imageUrl: "/images/exercises/shoulder_press.svg",
      formTip:
        "Karın kaslarını sıkarak belinizi sabit tutun; dirsekleri tepe noktada kilitlemeyin.",
      steps: {
        start:
          "Ayakta veya dik oturarak ağırlıkları omuz hizasında, avuç içleri öne bakacak biçimde tutun.",
        execution:
          "Nefes vererek ağırlıkları baş üstüne düz bir hatta itin; karın sıkı kalarak beli çukurlaştırmayın.",
        finish:
          "Nefes alarak ağırlıkları kontrollü şekilde tekrar omuz hizasına indirin.",
      },
    };
  }
  if (n.includes("glute bridge") || n.includes("köprü")) {
    return {
      imageUrl: "/images/exercises/glute_bridge.svg",
      formTip:
        "Sırtüstü yatıp ayak tabanlarını yere tam basın; belden aşırı geriye kavis vermeyin.",
      steps: {
        start:
          "Sırtüstü uzanın, dizleri büküp ayak tabanlarını kalça genişliğinde yere sabitleyin; kollar yanda rahat olsun.",
        execution:
          "Nefes vererek topuklardan güç alın ve kalçayı sıkarak omuz-kalça-diz düz çizgi oluşturana kadar kaldırın.",
        finish:
          "Üstte 1-2 saniye bekleyin, nefes alarak omurları kontrollü biçimde yere indirin.",
      },
    };
  }
  if (n.includes("biceps curl")) {
    return {
      imageUrl: "/images/exercises/biceps_curl.svg",
      formTip:
        "Dirsekleri gövdenin yanında sabit tutun, belden destek almadan sadece ön kolu bükün.",
      steps: {
        start:
          "Ayakta dik durun, ağırlıkları avuç içleri öne dönük biçimde tutun ve dirsekleri gövdeye yaslayın.",
        execution:
          "Nefes vererek dirsekleri öne kaydırmadan ağırlıkları omuzlarınıza doğru bükerek kaldırın.",
        finish:
          "Üstte pazı kasını sıkın ve nefes alarak kolları tam kontrollü şekilde aşağı indirin.",
      },
    };
  }
  if (n.includes("deadlift")) {
    return {
      imageUrl: "/images/exercises/deadlift.svg",
      formTip:
        "Dizler hafif bükülü ve sırt tamamen düzken kalçayı geriye iterek öne eğilin.",
      steps: {
        start:
          "Ayakları kalça genişliğinde açın, ağırlıkları uyluk önünde tutun, omuzları geride ve sırtı düz tutun.",
        execution:
          "Nefes alarak dizleri hafif bükülü tutun ve kalçayı geriye itip ağırlıkları bacaklara yakın kaydırarak eğilin.",
        finish:
          "Arka bacakta esneme hissedince kalçayı sıkarak nefes verin ve dik konuma dönün.",
      },
    };
  }
  if (n.includes("triceps dips")) {
    return {
      imageUrl: "/images/exercises/triceps_dips.svg",
      formTip:
        "Omuzları kulaklardan uzak tutun, dirsekleri geriye doğru bükerek alçalın.",
      steps: {
        start:
          "Ellerinizi sağlam bir sandalye veya bench kenarına omuz genişliğinde koyun, ayaklarınızı öne uzatın.",
        execution:
          "Nefes alarak sırtı kenara yakın tutup dirsekleri geriye bükerek kalçayı kontrollüce aşağı indirin.",
        finish:
          "Nefes vererek arka kol kaslarından güç alın ve başlangıç seviyesine yükselin.",
      },
    };
  }
  if (n.includes("bird-dog")) {
    return {
      imageUrl: "/images/exercises/bird_dog.svg",
      formTip:
        "Kalça ve omuzları yere paralel tutun, belinizi sağa sola döndürmeden dengeyi koruyun.",
      steps: {
        start:
          "Mat üzerinde eller omuzların, dizler kalçaların tam altında olacak şekilde dört ayak pozisyonuna geçin.",
        execution:
          "Nefes vererek zıt kol ve bacağınızı aynı anda yere paralel düz bir çizgide uzatın.",
        finish:
          "1-2 saniye dengede bekleyin, nefes alarak kontrollüce geri dönüp diğer tarafa geçin.",
      },
    };
  }
  if (n.includes("calf raise") || n.includes("baldır")) {
    return {
      imageUrl: "/images/exercises/calf_raise.svg",
      formTip:
        "Ağırlığı ayak parmak köklerine dengeli verin; tepe noktada 1 saniye sıkın.",
      steps: {
        start:
          "Ayaklar kalça genişliğinde düz zeminde dik durun (gerekirse destek için duvara hafif dokunun).",
        execution:
          "Nefes vererek topuklarınızı olabildiğince yukarı kaldırın ve parmak uçlarında yükselin.",
        finish:
          "Üstte 1 saniye bekleyin, nefes alarak topukları yavaşça yere indirin.",
      },
    };
  }
  if (n.includes("esneme") || n.includes("soğuma") || n.includes("mobilite")) {
    return {
      imageUrl: "/images/exercises/stretch.svg",
      formTip:
        "Ağrı sınırına girmeden hafif gerginlik hissedecek şekilde 20-30 saniye sabit tutun.",
      steps: {
        start:
          "Rahat ve dengeli bir oturma veya ayakta duruş pozisyonuna geçin, omuzları gevşetin.",
        execution:
          "Hedef kas grubunu ani hareket yapmadan, nazik ve kontrollü biçimde esneme noktasına getirin.",
        finish:
          "Derin burun nefesi alıp ağızdan yavaşça vererek 20-30 saniye bekleyin ve sakince gevşeyin.",
      },
    };
  }
  return {
    imageUrl: "/images/exercises/walking.svg",
    formTip:
      "Baş dik, omuzlar rahat ve bakışlar ileriye dönük olsun; adımları yumuşak atın.",
    steps: {
      start:
        "Uygun spor ayakkabısı ile dik duruşta başlayın, ilk 2-3 dakika hafif tempoda ısının.",
      execution:
        "Konuşabileceğiniz ama nabzı hafif yükselten ritmik tempoda, kolları doğal sallayarak ilerleyin.",
      finish:
        "Son 2 dakikada tempoyu yavaşlatarak nabzı düşürün; hareket boyunca doğal ve ritmik nefes alın.",
    },
  };
}

/**
 * Hedef, BMİ, yaş ve hastalık bilgilerine göre kişiselleştirilmiş haftalık spor programı
 * üretir. Yakılan enerji MET formülüyle (kcal = MET × kg × saat) hesaplanır.
 */
export function buildWorkoutPlan(
  profile: UserProfile,
  mathPlan: MathPlan
): WorkoutPlan {
  const safetyAdaptations: string[] = [];
  const lowImpact =
    mathPlan.bmi >= 30 ||
    profile.age >= 55 ||
    profile.diseases.includes("hipertansiyon");

  if (lowImpact) {
    safetyAdaptations.push(
      "Eklem ve kalp sağlığı için yüksek sıçramalı hareketler yerine düşük darbeli egzersizler tercih edildi."
    );
  }
  if (profile.diseases.includes("hipertansiyon")) {
    safetyAdaptations.push(
      "Hipertansiyon: Ağırlık kaldırırken nefes tutma (Valsalva) yapılmamalı, düzenli nefes verilmelidir."
    );
  }
  if (profile.diseases.includes("diyabet")) {
    safetyAdaptations.push(
      "Diyabet: Egzersiz öncesi ve sonrası su tüketimine ve kan şekeri takibine dikkat edilmelidir."
    );
  }

  const level = profile.experienceLevel ?? "orta";
  const equipment =
    profile.equipment && profile.equipment.length > 0
      ? profile.equipment
      : ["vucut_agirligi", "dambil", "direnc_bandi", "bench"];
  const hasDumbbell = equipment.includes("dambil");
  const hasBand = equipment.includes("direnc_bandi");
  const hasBench = equipment.includes("bench");

  if (level === "baslangic") {
    safetyAdaptations.push(
      "Başlangıç seviyesi: Set sayıları ve süreler kademeli uyum için hafifletildi; form kalitesine öncelik verin."
    );
  } else if (level === "ileri") {
    safetyAdaptations.push(
      "İleri seviye: Hareket yoğunluğu ve set hacmi artırıldı; aşırı yüklenmeden kaçının."
    );
  }

  const adaptExerciseForEquipmentAndLevel = (name: string): string => {
    const lower = name.toLowerCase();
    if (!hasDumbbell && (lower.includes("dambıl") || lower.includes("goblet") || lower.includes("biceps curl") || lower.includes("omuz pres") || lower.includes("deadlift"))) {
      if (hasBand) return `${name.replace(/dambıl/i, "Direnç Bandı")} (Bant Uyarlaması)`;
      if (lower.includes("goblet")) return "Vücut Ağırlığı Squat";
      if (lower.includes("deadlift")) return "Glute Bridge / Kalça Menteşesi (Ekipmansız)";
      if (lower.includes("omuz pres")) return "Pike / Duvar Şınavı (Ekipmansız)";
      if (lower.includes("biceps curl")) return "İzometrik Havlu / Su Şişesi Curl";
      return "Vücut Ağırlığı Kürek / Superman Çekiş";
    }
    if (!hasBand && lower.includes("direnç bandı")) {
      return hasDumbbell ? name.replace(/direnç bandı/i, "Dambıl") : "Superman Sırt Çekiş (Ekipmansız)";
    }
    if (!hasBench && lower.includes("dips")) {
      return "Elmas / Dar Şınav (Bench Yok Alternatifi)";
    }
    return name;
  };

  const makeEx = (
    name: string,
    durationMinutes: number,
    setsReps: string,
    met: number,
    note: string
  ): WorkoutExercise => {
    const adaptedName = adaptExerciseForEquipmentAndLevel(name);
    const levelFactor = level === "baslangic" ? 0.85 : level === "ileri" ? 1.15 : 1.0;
    const adaptedMinutes = Math.max(5, Math.round(durationMinutes * levelFactor));
    const visuals = getExerciseVisuals(adaptedName);
    return {
      name: adaptedName,
      motionType: detectMotionType(adaptedName),
      durationMinutes: adaptedMinutes,
      setsReps:
        level === "baslangic"
          ? setsReps.replace(/^4 ×/, "3 ×").replace(/^3 ×/, "2 ×")
          : level === "ileri"
            ? setsReps.replace(/^3 ×/, "4 ×")
            : setsReps,
      met,
      estimatedCalories: calcExerciseCalories(met, profile.weightKg, adaptedMinutes),
      note,
      formTip: visuals.formTip,
      steps: visuals.steps,
      imageUrl: visuals.imageUrl,
    };
  };

  const makeDay = (
    day: string,
    focus: string,
    isRest: boolean,
    exercises: WorkoutExercise[]
  ): WorkoutDay => ({
    day,
    focus,
    isRest,
    exercises,
    totalMinutes: exercises.reduce((s, e) => s + e.durationMinutes, 0),
    totalCalories: exercises.reduce((s, e) => s + e.estimatedCalories, 0),
  });

  let title = "Dengeli Form Koruma Programı";
  let days: WorkoutDay[];

  if (profile.goal === "kilo_verme") {
    title = "Yağ Yakımı ve Dayanıklılık Odaklı Program";
    days = [
      makeDay("Pazartesi", "Kardiyo + Core", false, [
        makeEx("Tempolu Yürüyüş", 30, "Kesintisiz", 4.3, "Konuşabilecek ama terletecek tempo."),
        makeEx("Plank", 10, "3 × 30-45 sn", 3.5, "Bel çukuru oluşmadan düz duruş."),
        makeEx("Esneme / Soğuma", 5, "Tüm vücut", 2.3, "Nefes kontrolü ile esneme."),
      ]),
      makeDay("Salı", "Tüm Vücut Direnç", false, [
        makeEx("Vücut Ağırlığı Squat", 12, "3 × 12 tekrar", 5.0, "Dizler ayak ucunu geçmeden."),
        makeEx("Eğimli / Duvar Şınavı", 10, "3 × 10 tekrar", 3.8, "Kontrollü iniş ve çıkış."),
        makeEx("Dambıl / Su Şişesi Kürek", 10, "3 × 12 tekrar", 3.8, "Sırt kaslarını sıkarak çekiş."),
      ]),
      makeDay("Çarşamba", "Esneme / Aktif Toparlanma", false, [
        makeEx("Hafif Yürüyüş ve Esneme", 20, "Rahat tempo", 2.8, "Esneme ve düşük tempolu toparlanma günü (tam dinlenme günü değildir)."),
      ]),
      makeDay("Perşembe", "Kardiyo İnterval", false, [
        makeEx(
          lowImpact ? "Hızlı-Yavaş Yürüyüş İntervali" : "Bisiklet veya Hafif Jogging",
          30,
          "2 dk hızlı / 2 dk yavaş",
          lowImpact ? 4.8 : 7.0,
          "Kalp ritmini kademeli yükseltin."
        ),
        makeEx("Glute Bridge (Köprü)", 10, "3 × 15 tekrar", 3.5, "Kalça ve bel stabilitesi için."),
      ]),
      makeDay("Cuma", "Tüm Vücut Fonksiyonel", false, [
        makeEx("Ters Lunge (Geri Adım)", 12, "3 × 10 (her bacak)", 4.5, "Dengeli ve yavaş hareket."),
        makeEx("Omuz Pres (Hafif Ağırlık)", 10, "3 × 12 tekrar", 3.5, "Nefes tutmadan yukarı itiş."),
        makeEx("Bird-Dog (Denge)", 8, "3 × 10 (her taraf)", 3.0, "Core ve sırt kontrolü."),
      ]),
      makeDay("Cumartesi", "Açık Hava Kardiyo", false, [
        makeEx("Doğa / Park Yürüyüşü", 45, "Orta tempo", 4.0, "Günlük adım hedefini destekler."),
      ]),
      makeDay("Pazar", "Dinlenme", true, []),
    ];
  } else if (profile.goal === "kas_kazanma") {
    title = "Kuvvet ve Kas Gelişimi (Hipertrofi) Programı";
    days = [
      makeDay("Pazartesi", "Üst Vücut İtiş", false, [
        makeEx("Şınav / Göğüs Pres", 15, "4 × 10-12 tekrar", 4.5, "Set arası 60-90 sn dinlenme."),
        makeEx("Omuz Pres", 12, "3 × 10-12 tekrar", 4.0, "Kontrollü tekrarlar."),
        makeEx("Triceps Dips (Sandalyede)", 10, "3 × 12 tekrar", 3.8, "Dirsekler geriye bakacak şekilde."),
      ]),
      makeDay("Salı", "Alt Vücut Kuvvet", false, [
        makeEx("Goblet Squat", 15, "4 × 10-12 tekrar", 5.5, "Ağırlık göğüs hizasında."),
        makeEx("Lunge", 12, "3 × 10 (her bacak)", 5.0, "Denge ve bacak hacmi için."),
        makeEx("Baldır Kaldırma (Calf Raise)", 10, "3 × 15 tekrar", 3.0, "Üst noktada 1 sn bekleme."),
      ]),
      makeDay("Çarşamba", "Esneme / Mobilite", false, [
        makeEx("Hafif Yürüyüş ve Mobilite", 25, "Rahat tempo", 2.8, "Kas onarımını destekleyen mobilite günü (tam dinlenme günü değildir)."),
      ]),
      makeDay("Perşembe", "Üst Vücut Çekiş + Core", false, [
        makeEx("Dambıl / Direnç Bandı Row", 15, "4 × 12 tekrar", 4.5, "Kürek kemiklerini yaklaştırın."),
        makeEx("Biceps Curl", 10, "3 × 12 tekrar", 3.5, "Belden sallanmadan kaldırma."),
        makeEx("Plank & Yan Plank", 12, "3 × 40 sn", 3.5, "Karın bölgesini sabit tutun."),
      ]),
      makeDay("Cuma", "Tüm Vücut Güç", false, [
        makeEx("Romanian Deadlift (Hafif)", 15, "3 × 12 tekrar", 5.0, "Düz sırtla kalçadan eğilme."),
        makeEx("Incline Şınav", 10, "3 × 12 tekrar", 4.0, "Kontrollü tempo."),
        makeEx("Hafif Kondisyon Yürüyüşü", 15, "Orta tempo", 4.0, "Toparlanma kardiyosu."),
      ]),
      makeDay("Cumartesi", "Esneklik ve Core", false, [
        makeEx("Esneme ve Foam Roll / Mobilite", 25, "Tüm vücut", 2.5, "Eklem hareket açıklığı."),
      ]),
      makeDay("Pazar", "Dinlenme", true, []),
    ];
  } else {
    title = "Sağlıklı Yaşam ve Form Koruma Programı";
    days = [
      makeDay("Pazartesi", "Genel Kuvvet", false, [
        makeEx("Squat", 12, "3 × 12 tekrar", 4.8, "Doğru form öncelikli."),
        makeEx("Şınav", 10, "3 × 10 tekrar", 3.8, "Gerekirse diz üstünde."),
        makeEx("Plank", 8, "3 × 30 sn", 3.5, "Core stabilizasyonu."),
      ]),
      makeDay("Salı", "Kardiyo", false, [
        makeEx("Tempolu Yürüyüş veya Bisiklet", 30, "Orta tempo", 4.3, "Kalp-damar dayanıklılığı."),
      ]),
      makeDay("Çarşamba", "Esneme / Mobilite", false, [
        makeEx("Hafif Esneme Rutini", 15, "Tüm vücut", 2.3, "Duruş ve esneklik için hafif esneme günü (tam dinlenme günü değildir)."),
      ]),
      makeDay("Perşembe", "Üst Vücut & Denge", false, [
        makeEx("Direnç Bandı Kürek", 12, "3 × 12 tekrar", 3.8, "Sırt postürünü destekler."),
        makeEx("Omuz Açış", 10, "3 × 12 tekrar", 3.2, "Hafif dirençle."),
        makeEx("Glute Bridge", 10, "3 × 15 tekrar", 3.5, "Bel sağlığı için."),
      ]),
      makeDay("Cuma", "Kardiyo", false, [
        makeEx("Orta Tempolu Yürüyüş", 35, "Kesintisiz", 4.0, "Günlük aktif yaşam desteği."),
      ]),
      makeDay("Cumartesi", "Rekreasyon Aktivitesi", false, [
        makeEx("Park Yürüyüşü / Yüzme / Spor", 40, "Keyifli tempo", 4.5, "Sürdürülebilir alışkanlık."),
      ]),
      makeDay("Pazar", "Dinlenme", true, []),
    ];
  }

  const activeDays = days.filter((d) => !d.isRest);
  const restDays = days.filter((d) => d.isRest);
  // Haftalık aktif spor enerjisi ve süresi dinlenme günlerinden ayrı hesaplanır
  const weeklyCalories = activeDays.reduce((s, d) => s + d.totalCalories, 0);
  const weeklyActiveMinutes = activeDays.reduce((s, d) => s + d.totalMinutes, 0);
  const restRecoveryCalories = restDays.reduce((s, d) => s + d.totalCalories, 0);

  return {
    title,
    weeklyFrequency: activeDays.length,
    weeklyCalories,
    weeklyActiveMinutes,
    restDaysCount: restDays.length,
    restRecoveryCalories,
    safetyAdaptations,
    days,
  };
}
