/**
 * Phase 2: Hourly Intermittent Fasting & Ramadan Nutrition Planner
 * Generates safe hourly meal & hydration windows with clinical guardrails.
 */

export type FastingProtocol = '16:8' | '18:6' | '20:4' | 'ramadan';

export interface FastingScheduleItem {
  hour: string;
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
  kcal: number;
  waterMl: number;
  kind: 'meal' | 'hydration' | 'fast';
}

export interface FastingSafetyAlert {
  severity: 'high' | 'moderate';
  messageAr: string;
  messageEn: string;
}

export function buildFastingSchedule(params: {
  protocol: FastingProtocol;
  dailyKcal: number;
  eatingStartHour?: number; // 0..23 (ignored for ramadan)
  hasDiabetes?: boolean;
  isPregnantOrLactating?: boolean;
  hasEatingDisorder?: boolean;
  weightKg?: number;
}): {
  items: FastingScheduleItem[];
  safetyAlerts: FastingSafetyAlert[];
  eatingWindowLabelAr: string;
  eatingWindowLabelEn: string;
  totalWaterMl: number;
} {
  const kcal = Math.max(1000, Math.round(params.dailyKcal || 1800));
  const weight = Math.max(35, Number(params.weightKg || 70));
  const totalWaterMl = Math.round(Math.max(2000, weight * 35) / 50) * 50;
  const fmt = (h: number) => `${String(((h % 24) + 24) % 24).padStart(2, '0')}:00`;

  const safetyAlerts: FastingSafetyAlert[] = [];
  if (params.hasEatingDisorder) {
    safetyAlerts.push({
      severity: 'high',
      messageAr: 'تنبيه حرج: لا يُنصح بالصيام المتقطع لوجود تاريخ لاضطراب أكل — راجع الطبيب.',
      messageEn: 'Critical: Intermittent fasting is contraindicated with eating disorder history.',
    });
  }
  if (params.isPregnantOrLactating) {
    safetyAlerts.push({
      severity: 'high',
      messageAr: 'تنبيه مهم: أثناء الحمل أو الرضاعة يُفضّل عدم تقليص نافذة الأكل إلا بإشراف طبي مباشر.',
      messageEn: 'Important: Avoid prolonged fasting windows during pregnancy or lactation unless cleared by OB.',
    });
  }
  if (params.hasDiabetes) {
    safetyAlerts.push({
      severity: 'moderate',
      messageAr: 'تنبيه سكري: راقب سكر الدم لتجنب الهبوط ونسّق تعديل الإنسولين أو السلفونيل يوريا مع الطبيب.',
      messageEn: 'Diabetes caution: Monitor glucose closely for hypoglycemia and adjust insulin/sulfonylureas with prescriber.',
    });
  }

  if (params.protocol === 'ramadan') {
    const iftarStart = Math.round(kcal * 0.15);
    const iftarMain = Math.round(kcal * 0.40);
    const snack = Math.round(kcal * 0.15);
    const suhoor = kcal - iftarStart - iftarMain - snack;
    const cup = Math.round(totalWaterMl / 6 / 50) * 50;

    return {
      eatingWindowLabelAr: 'من أذان المغرب حتى السحور (نحو 9 ساعات)',
      eatingWindowLabelEn: 'From Maghrib (Iftar) to Suhoor (~9 hours)',
      totalWaterMl,
      safetyAlerts,
      items: [
        { hour: '18:15', kind: 'meal', kcal: iftarStart, waterMl: cup, titleAr: 'كسر الصيام (الإفطار الخفيف)', titleEn: 'Break Fast (Starter)', detailAr: '1–3 تمرات + كوب ماء + شوربة دافئة خفيفة ثم راحة 15 دقيقة', detailEn: '1–3 dates + water + light soup, then pause 15 min' },
        { hour: '18:45', kind: 'meal', kcal: iftarMain, waterMl: cup, titleAr: 'الوجبة الرئيسية (الإفطار)', titleEn: 'Main Iftar Meal', detailAr: 'نصف الطبق خضار + بروتين مشوي + نشويات معقدة بكمية معتدلة', detailEn: 'Half plate veggies + lean protein + complex carbs' },
        { hour: '20:30', kind: 'hydration', kcal: 0, waterMl: cup, titleAr: 'دفعة سوائل بعد التراويح', titleEn: 'Post-Prayer Hydration', detailAr: 'اشرب الماء تدريجياً وتجنب المشروبات المحلاة والقهوة بكثرة', detailEn: 'Sip water steadily; limit sugary drinks & excess caffeine' },
        { hour: '22:00', kind: 'meal', kcal: snack, waterMl: cup, titleAr: 'وجبة خفيفة مسائية', titleEn: 'Evening Snack', detailAr: 'زبادي يوناني أو حفنة مكسرات غير مملحة + ثمرة فاكهة', detailEn: 'Greek yogurt or unsalted nuts + piece of fruit' },
        { hour: '00:00', kind: 'hydration', kcal: 0, waterMl: cup, titleAr: 'سوائل منتصف الليل', titleEn: 'Late Hydration', detailAr: 'كوبان من الماء قبل النوم (يمكن إضافة شريحة خيار أو نعناع)', detailEn: 'Slow water intake before sleep' },
        { hour: '03:45', kind: 'meal', kcal: suhoor, waterMl: cup, titleAr: 'السحور (قبل الفجر)', titleEn: 'Suhoor (Pre-Dawn)', detailAr: 'بروتين بطيء الامتصاص (فول/بيض/جبن قريش) + حبوب كاملة + خضار غنية بالماء', detailEn: 'Slow protein (eggs/legumes/cottage cheese) + whole grains + hydrating veggies' },
        { hour: '04:30', kind: 'fast', kcal: 0, waterMl: 0, titleAr: 'بداية الإمساك والصيام', titleEn: 'Fasting Window Begins', detailAr: 'تجنب المجهود الحراري الشديد وتوقف عن الصيام فوراً عند أعراض الهبوط', detailEn: 'Avoid heat stress; break fast if hypoglycemia/dizziness occurs' },
      ],
    };
  }

  const start = ((Math.round(params.eatingStartHour ?? 12) % 24) + 24) % 24;
  const windowHours = params.protocol === '16:8' ? 8 : params.protocol === '18:6' ? 6 : 4;
  const end = start + windowHours;
  const meal1 = Math.round(kcal * 0.40);
  const snack = Math.round(kcal * (windowHours >= 6 ? 0.20 : 0.15));
  const meal2 = kcal - meal1 - snack;
  const wFast = Math.round((totalWaterMl * 0.55) / 3 / 50) * 50;
  const wEat = Math.round((totalWaterMl * 0.45) / 3 / 50) * 50;

  return {
    eatingWindowLabelAr: `نافذة الأكل: ${fmt(start)} – ${fmt(end)} (${windowHours} ساعات)`,
    eatingWindowLabelEn: `Eating window: ${fmt(start)} – ${fmt(end)} (${windowHours}h)`,
    totalWaterMl,
    safetyAlerts,
    items: [
      { hour: fmt(start - 4), kind: 'fast', kcal: 0, waterMl: wFast, titleAr: 'صباح الصيام + ماء وإلكتروليت', titleEn: 'Morning Fast & Water', detailAr: 'ماء فقط أو قهوة/شاي بدون سكر أو حليب', detailEn: 'Plain water, black coffee, or unsweetened tea' },
      { hour: fmt(start - 2), kind: 'hydration', kcal: 0, waterMl: wFast, titleAr: 'ترطيب قبل كسر الصيام', titleEn: 'Pre-Break Hydration', detailAr: 'كوبان ماء مع رشة ملح خفيفة عند التمرين الصباحي', detailEn: 'Water + light electrolytes if training fasted' },
      { hour: fmt(start), kind: 'meal', kcal: meal1, waterMl: wEat, titleAr: 'الوجبة الأولى (كسر الصيام)', titleEn: 'Meal 1 (Break Fast)', detailAr: 'ابدأ ببروتين كافٍ + ألياف لثبات سكر الدم وتقليل النهم', detailEn: 'High-protein + fiber start to blunt glucose spike' },
      { hour: fmt(start + Math.floor(windowHours / 2)), kind: 'meal', kcal: snack, waterMl: wEat, titleAr: 'وجبة خفيفة متوازنة', titleEn: 'Balanced Snack', detailAr: 'فاكهة + بروتين خفيف أو مكسرات نيئة', detailEn: 'Fruit + light protein or raw nuts' },
      { hour: fmt(end - 1), kind: 'meal', kcal: meal2, waterMl: wEat, titleAr: 'الوجبة الأخيرة قبل الإغلاق', titleEn: 'Final Meal', detailAr: 'بروتين مشوي + خضار + نشويات معتدلة لدعم الشبع الطويل', detailEn: 'Lean protein + veggies + steady carbs for satiety' },
      { hour: fmt(end), kind: 'fast', kcal: 0, waterMl: wFast, titleAr: 'بداية فترة الصيام', titleEn: 'Fast Begins', detailAr: 'اكتفِ بالماء والمشروبات العشبية غير المحلاة حتى موعد الغد', detailEn: 'Stick to water & unsweetened herbal teas until tomorrow' },
    ],
  };
}
