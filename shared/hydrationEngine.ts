/**
 * Phase 3: Hydration & Electrolyte Calculator Engine
 * Computes personalized fluid intake (mL/L/cups) and electrolyte targets.
 */

export type ClimateLevel = 'temperate' | 'warm' | 'hot';

export interface HydrationResult {
  baseMl: number;
  exerciseMl: number;
  climateMl: number;
  specialMl: number;
  totalMl: number;
  totalLiters: number;
  cups250Ml: number;
  hourlyReminderMl: number;
  sodiumMgRange: string;
  potassiumMgTarget: number;
  warningsAr: string[];
  warningsEn: string[];
}

export function calculateHydrationNeeds(params: {
  weightKg: number;
  exerciseMinutes: number;
  climate: ClimateLevel;
  isPregnant?: boolean;
  isLactating?: boolean;
  hasFever?: boolean;
  hasCkd?: boolean;
}): HydrationResult {
  const weight = Math.max(25, Number(params.weightKg || 70));
  const exMin = Math.max(0, Number(params.exerciseMinutes || 0));

  const baseMl = Math.round(weight * 32);
  const exerciseMl = Math.round((exMin / 30) * 350);
  const climateMl = params.climate === 'hot' ? 500 : params.climate === 'warm' ? 250 : 0;
  let specialMl = 0;
  if (params.isLactating) specialMl += 700;
  else if (params.isPregnant) specialMl += 300;
  if (params.hasFever) specialMl += 500;

  let totalMl = Math.round((baseMl + exerciseMl + climateMl + specialMl) / 50) * 50;
  const warningsAr: string[] = [];
  const warningsEn: string[] = [];

  if (params.hasCkd) {
    totalMl = Math.min(totalMl, 1500);
    warningsAr.push('تنبيه كلوي: تم تقليل الهدف احترازياً لمرضى الكلى — يجب الالتزام بسقف السوائل المحدد من طبيب الكلى.');
    warningsEn.push('Renal alert: Capped conservatively for CKD — strictly follow nephrologist fluid limits.');
  }
  if (totalMl > 4500) {
    warningsAr.push('تجاوز 4.5 لتر يومياً يستدعي توزيع السوائل ببطء وتعويض الإلكتروليت لتجنب نقص الصوديوم.');
    warningsEn.push('Intakes above 4.5 L/day should be paced carefully with electrolytes to avoid hyponatremia.');
  }

  const totalLiters = Math.round((totalMl / 1000) * 100) / 100;
  const cups250Ml = Math.ceil(totalMl / 250);
  const hourlyReminderMl = Math.round(totalMl / 12 / 25) * 25;

  const heavySweat = exMin >= 60 || params.climate === 'hot';
  const sodiumMgRange = params.hasCkd
    ? '< 2000 mg'
    : heavySweat
      ? '2300 – 3000 mg'
      : '1500 – 2300 mg';
  const potassiumMgTarget = params.hasCkd ? 2000 : heavySweat ? 3800 : 3400;

  return {
    baseMl,
    exerciseMl,
    climateMl,
    specialMl,
    totalMl,
    totalLiters,
    cups250Ml,
    hourlyReminderMl,
    sodiumMgRange,
    potassiumMgTarget,
    warningsAr,
    warningsEn,
  };
}
