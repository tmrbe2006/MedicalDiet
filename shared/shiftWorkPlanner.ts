/**
 * Phase 4: Shift-Work & Night-Shift Nutrition Planner
 * Schedules meals, protein anchors, caffeine cutoff, and hydration across rotating shifts.
 */

export type ShiftPattern = 'night' | 'evening' | 'early_morning';

export interface ShiftScheduleEntry {
  time: string;
  labelAr: string;
  labelEn: string;
  tipAr: string;
  tipEn: string;
  kcal: number;
  kind: 'meal' | 'snack' | 'caffeine_cutoff' | 'sleep';
}

export function buildShiftNutritionPlan(params: {
  pattern: ShiftPattern;
  dailyKcal: number;
  weightKg: number;
}): {
  caffeineCutoff: string;
  waterMl: number;
  entries: ShiftScheduleEntry[];
  headlineAr: string;
  headlineEn: string;
} {
  const kcal = Math.max(1100, Math.round(params.dailyKcal || 1900));
  const weight = Math.max(35, Number(params.weightKg || 70));
  const waterMl = Math.round(Math.max(2000, weight * 35) / 50) * 50;

  const main1 = Math.round(kcal * 0.30);
  const main2 = Math.round(kcal * 0.32);
  const snk1 = Math.round(kcal * 0.19);
  const snk2 = kcal - main1 - main2 - snk1;

  if (params.pattern === 'night') {
    return {
      headlineAr: 'نظام الشفت الليلي (11:00 م – 7:00 ص)',
      headlineEn: 'Night Shift Protocol (11:00 PM – 7:00 AM)',
      caffeineCutoff: '02:00',
      waterMl,
      entries: [
        { time: '17:00', kind: 'meal', kcal: main1, labelAr: 'الاستيقاظ والوجبة الرئيسية الأولى', labelEn: 'Wake-Up Main Meal', tipAr: 'بروتين مشوي + نشويات معقدة + خضار لبدء اليوم بطاقة مستقرة', tipEn: 'Lean protein + complex carbs + veggies to anchor energy' },
        { time: '21:30', kind: 'meal', kcal: main2, labelAr: 'عشاء قبل بدء الشفت', labelEn: 'Pre-Shift Dinner', tipAr: 'تجنب المقليات والأكل الدسم لتقليل الخمول وحموضة الليل', tipEn: 'Avoid heavy fried foods to prevent nocturnal sluggishness & reflux' },
        { time: '02:00', kind: 'caffeine_cutoff', kcal: 0, labelAr: 'آخر موعد للكافيين', labelEn: 'Caffeine Cutoff', tipAr: 'توقف عن القهوة والشاي ومشروبات الطاقة قبل 6 ساعات من النوم', tipEn: 'Stop coffee/tea/energy drinks 6h prior to morning sleep' },
        { time: '03:00', kind: 'snack', kcal: snk1, labelAr: 'وجبة ليلية خفيفة عالية البروتين', labelEn: 'Light High-Protein Night Snack', tipAr: 'زبادي يوناني + توت، أو بيضتان مسلوقتان، أو مكسرات نيئة (تجنب السكريات)', tipEn: 'Greek yogurt + berries, boiled eggs, or raw nuts (low sugar)' },
        { time: '07:15', kind: 'snack', kcal: snk2, labelAr: 'وجبة خفيفة جداً قبل النوم النهاري', labelEn: 'Light Pre-Sleep Bite', tipAr: 'حصة خفيفة من الشوفان أو كوب حليب دافئ/موزة لتجنب الجوع أثناء النوم', tipEn: 'Small oats/banana/warm milk bite so hunger doesn’t break sleep' },
        { time: '08:00', kind: 'sleep', kcal: 0, labelAr: 'نوم النهار العميق (7–8 ساعات)', labelEn: 'Daytime Recovery Sleep (7–8h)', tipAr: 'غرفة مظلمة تماماً وباردة + إيقاف الشاشات 30 دقيقة قبل النوم', tipEn: 'Blackout curtains, cool room, screens off 30 min prior' },
      ],
    };
  }

  if (params.pattern === 'evening') {
    return {
      headlineAr: 'نظام الشفت المسائي (3:00 م – 11:00 م)',
      headlineEn: 'Evening Shift Protocol (3:00 PM – 11:00 PM)',
      caffeineCutoff: '18:00',
      waterMl,
      entries: [
        { time: '09:30', kind: 'meal', kcal: main1, labelAr: 'إفطار متكامل بعد الاستيقاظ', labelEn: 'Balanced Breakfast', tipAr: 'بيض/فول/جبن قريش + خبز كامل وخضار', tipEn: 'Eggs/legumes/cottage cheese + whole grain + veggies' },
        { time: '14:00', kind: 'meal', kcal: main2, labelAr: 'الغداء الرئيسي قبل الشفت', labelEn: 'Pre-Shift Main Lunch', tipAr: 'وجبة مشبعة ومتوازنة قبل الخروج للعمل', tipEn: 'Full balanced meal prior to commuting' },
        { time: '18:00', kind: 'caffeine_cutoff', kcal: 0, labelAr: 'آخر موعد للكافيين', labelEn: 'Caffeine Cutoff', tipAr: 'احمِ نوم ما بعد منتصف الليل بالتوقف عن الكافيين هنا', tipEn: 'Cut caffeine here to protect post-midnight sleep quality' },
        { time: '19:30', kind: 'snack', kcal: snk1, labelAr: 'استراحة المساء', labelEn: 'Evening Work Break', tipAr: 'ساندويتش دجاج خفيف أو تونة + سلطة', tipEn: 'Light chicken/tuna wrap or salad bowl' },
        { time: '23:30', kind: 'snack', kcal: snk2, labelAr: 'وجبة خفيفة مهدّئة بعد العودة', labelEn: 'Post-Shift Light Bite', tipAr: 'زبادي أو فاكهة وحفنة مكسرات صغيرة دون وجبة ثقيلة', tipEn: 'Yogurt or fruit + small nuts; skip heavy late takeout' },
        { time: '01:00', kind: 'sleep', kcal: 0, labelAr: 'موعد النوم (7–8 ساعات)', labelEn: 'Sleep Window (7–8h)', tipAr: 'حافظ على توقيت نوم ثابت حتى في أيام الإجازة', tipEn: 'Keep consistent sleep timing within ±1h on days off' },
      ],
    };
  }

  return {
    headlineAr: 'نظام الشفت الصباحي المبكر (6:00 ص – 2:00 م)',
    headlineEn: 'Early Morning Shift (6:00 AM – 2:00 PM)',
    caffeineCutoff: '14:00',
    waterMl,
    entries: [
      { time: '05:15', kind: 'snack', kcal: snk1, labelAr: 'وقود سريع قبل الانطلاق', labelEn: 'Pre-Commute Fuel', tipAr: 'موزة + حفنة لوز أو توست بزبدة فول سوداني + كوب ماء', tipEn: 'Banana + almonds or toast + water' },
      { time: '09:30', kind: 'meal', kcal: main1, labelAr: 'إفطار منتصف الصباح بالعمل', labelEn: 'Mid-Morning Work Breakfast', tipAr: 'بروتين عالٍ (بيض/جبن/زبادي يوناني) لمنع هبوط الساعة 12', tipEn: 'High-protein anchor to prevent noon energy crash' },
      { time: '14:00', kind: 'caffeine_cutoff', kcal: 0, labelAr: 'آخر موعد للكافيين', labelEn: 'Caffeine Cutoff', tipAr: 'توقف عن الكافيين بعد الظهر للنوم مبكراً في 9:30–10 م', tipEn: 'Stop caffeine early to enable 9:30–10:00 PM sleep' },
      { time: '15:00', kind: 'meal', kcal: main2, labelAr: 'الغداء الرئيسي بعد العودة', labelEn: 'Post-Shift Main Meal', tipAr: 'طبق متوازن مع خضار ونشويات معقدة وبروتين كافٍ', tipEn: 'Full balanced lunch with protein, fiber, and complex carbs' },
      { time: '19:00', kind: 'snack', kcal: snk2, labelAr: 'عشاء مبكر خفيف', labelEn: 'Early Light Dinner', tipAr: 'شوربة/سلطة وبروتين خفيف قبل النوم بـ 2–3 ساعات', tipEn: 'Soup/salad + lean protein 2–3h before bedtime' },
      { time: '21:30', kind: 'sleep', kcal: 0, labelAr: 'موعد النوم المبكر (7.5 ساعات)', labelEn: 'Early Bedtime (7.5h)', tipAr: 'تجهيز وجبات الغد مسبقاً يقلل الاعتماد على مخبوزات الصباح', tipEn: 'Prep next morning’s fuel ahead to avoid bakery reliance' },
    ],
  };
}
