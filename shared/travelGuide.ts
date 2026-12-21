/**
 * Phase 5: Travel & Emergency Nutrition Guide Generator
 * Builds practical portable meal kits, hydration targets, and timezone medication tips.
 */

export type TravelMode = 'flight' | 'road' | 'work_trip';

export interface TravelPlanResult {
  portableSnacks: Array<{ nameAr: string; nameEn: string; kcal: number; proteinG: number }>;
  hydrationTargetMl: number;
  checklistAr: string[];
  checklistEn: string[];
  timezoneAdviceAr: string;
  timezoneAdviceEn: string;
}

export function buildTravelNutritionPlan(params: {
  days: number;
  mode: TravelMode;
  dailyKcal: number;
  timezoneShiftHours: number;
  weightKg: number;
}): TravelPlanResult {
  const days = Math.max(1, Math.min(30, Math.round(params.days || 3)));
  const shift = Number(params.timezoneShiftHours || 0);
  const weight = Math.max(35, Number(params.weightKg || 70));
  const baseFluid = weight * 33;
  const flightBonus = params.mode === 'flight' ? 600 : params.mode === 'road' ? 300 : 200;
  const hydrationTargetMl = Math.round((baseFluid + flightBonus) / 50) * 50;

  const portableSnacks = [
    { nameAr: `مكسرات نيئة مقسّمة (${days} أكياس × 30 جم)`, nameEn: `Portioned Raw Nuts (${days} packs × 30g)`, kcal: 180, proteinG: 6 },
    { nameAr: 'أصابع بروتين قليلة السكر', nameEn: 'Low-Sugar Protein Bars', kcal: 200, proteinG: 20 },
    { nameAr: 'تونة سريعة الفتح أو تيركي مشوي جاف', nameEn: 'Tear-Open Tuna Pouch / Lean Jerky', kcal: 140, proteinG: 26 },
    { nameAr: 'تفاح / تمر مقسّم (3 حبات)', nameEn: 'Apples / Portioned Dates (3 pcs)', kcal: 95, proteinG: 1 },
    { nameAr: 'أكياس شوفان فوري غير محلى (تُحضّر بماء ساخن)', nameEn: 'Unsweetened Instant Oats Packets', kcal: 150, proteinG: 5 },
    { nameAr: 'أكياس إلكتروليت بدون سكر مضاف', nameEn: 'Zero-Sugar Electrolyte Sticks', kcal: 10, proteinG: 0 },
  ];

  const checklistAr = [
    'زجاجة ماء فارغة قابلة لإعادة التعبئة بعد بوابة التفتيش بالمطار.',
    'حقيبة مبردة صغيرة للأدوية الحساسة للحرارة (مثل الإنسولين أو حقن GLP-1).',
    'تقرير طبي أو قائمة أدوية محدثة احتياطياً لرحلات الطيران.',
    'اختيار مشويات أو سلطات في المطاعم وتقليل الصلصات الدسمة والخبز الأبيض.',
    `شرب كوب ماء كل ساعتين أثناء ${params.mode === 'flight' ? 'الطيران لمواجهة جفاف المقصورة' : 'التنقل'}.`,
  ];

  const checklistEn = [
    'Empty refillable water bottle to fill right after airport security.',
    'Insulated cooling pouch for temperature-sensitive meds (insulin / GLP-1 pens).',
    'Backup copy of prescription list & dosing card for travel clearance.',
    'Default to grilled proteins + vegetables and request dressings on the side.',
    `Sip a glass of water every 2 hours during ${params.mode === 'flight' ? 'flight (cabin dryness)' : 'transit'}.`,
  ];

  const absShift = Math.abs(shift);
  const timezoneAdviceAr =
    absShift === 0
      ? 'لا يوجد فرق توقيت — التزم بمواعيد الأدوية والوجبات المعتادة.'
      : absShift <= 3
        ? `فرق توقيت بسيط (${shift > 0 ? '+' : ''}${shift} ساعة): اضبط مواعيد الوجبات والأدوية تدريجياً للتوقيت المحلي خلال يوم واحد.`
        : `فرق توقيت كبير (${shift > 0 ? '+' : ''}${shift} ساعة): حافظ على فواصل زمنية ثابتة للأدوية الأساسية (مثل الغدة الدرقية أو السكري) واستشر الطبيب قبل تعديل جرعة الإنسولين.`;

  const timezoneAdviceEn =
    absShift === 0
      ? 'No timezone shift — keep regular meal and medication schedule.'
      : absShift <= 3
        ? `Minor shift (${shift > 0 ? '+' : ''}${shift}h): Transition meal and dosing schedule to local time within 1 day.`
        : `Major shift (${shift > 0 ? '+' : ''}${shift}h): Preserve dosing intervals for critical meds (thyroid/diabetes) and consult prescriber before shifting insulin.`;

  return { portableSnacks, hydrationTargetMl, checklistAr, checklistEn, timezoneAdviceAr, timezoneAdviceEn };
}
