/**
 * Phase 3: Pre / Intra / Post Workout Fueling Planner
 * Evidence-based ACSM/ISSN carbohydrate, protein & fluid windows by weight, duration & intensity.
 */

export type WorkoutIntensity = 'light' | 'moderate' | 'high';

export interface FuelingWindow {
  phase: 'pre' | 'intra' | 'post';
  timingAr: string;
  timingEn: string;
  carbsG: number;
  proteinG: number;
  fluidMl: number;
  exampleAr: string;
  exampleEn: string;
}

export function buildWorkoutFuelingPlan(params: {
  weightKg: number;
  durationMinutes: number;
  intensity: WorkoutIntensity;
}): {
  windows: FuelingWindow[];
  totalCarbsG: number;
  totalProteinG: number;
  totalFluidMl: number;
  summaryAr: string;
  summaryEn: string;
} {
  const weight = Math.max(35, Number(params.weightKg || 70));
  const dur = Math.max(15, Math.min(300, Math.round(params.durationMinutes || 60)));

  const preCarbFactor = params.intensity === 'high' ? 1.0 : params.intensity === 'moderate' ? 0.7 : 0.4;
  const preCarbs = Math.round(weight * preCarbFactor);
  const preProt = Math.round(weight * 0.25);
  const preFluid = Math.round(weight * 6 / 25) * 25;

  const needIntra = dur > 60 || (params.intensity === 'high' && dur >= 50);
  const intraCarbs = needIntra
    ? Math.round((params.intensity === 'high' ? 45 : 30) * (dur / 60))
    : 0;
  const intraFluid = Math.round(((params.intensity === 'high' ? 650 : 450) * (dur / 60)) / 50) * 50;

  const postCarbs = Math.round(weight * (params.intensity === 'high' ? 1.0 : params.intensity === 'moderate' ? 0.65 : 0.4));
  const postProt = Math.round(Math.max(20, Math.min(45, weight * 0.35)));
  const postFluid = Math.round((intraFluid * 1.25) / 50) * 50;

  const windows: FuelingWindow[] = [
    {
      phase: 'pre',
      timingAr: 'قبل التمرين بـ 60–120 دقيقة',
      timingEn: '60–120 min Pre-Workout',
      carbsG: preCarbs,
      proteinG: preProt,
      fluidMl: preFluid,
      exampleAr: 'شوفان بموزة وعسل خفيف + زبادي يوناني أو توست بدجاج مشوي',
      exampleEn: 'Oats with banana + Greek yogurt, or toast with lean turkey',
    },
    {
      phase: 'intra',
      timingAr: needIntra ? 'أثناء التمرين (كل 15–20 دقيقة)' : 'أثناء التمرين (ماء فقط كافٍ)',
      timingEn: needIntra ? 'During Workout (every 15–20 min)' : 'During Workout (Water only)',
      carbsG: intraCarbs,
      proteinG: 0,
      fluidMl: intraFluid,
      exampleAr: needIntra
        ? 'مشروب رياضي مخفف أو تمرتان مع رشفات ماء وإلكتروليت'
        : 'رشفات ماء بارد منتظمة (إضافة رشة إلكتروليت في الجو الحار)',
      exampleEn: needIntra
        ? 'Diluted sports drink or 2 dates + water with electrolytes'
        : 'Steady sips of cool water (add electrolytes in heat)',
    },
    {
      phase: 'post',
      timingAr: 'خلال 30–60 دقيقة بعد التمرين',
      timingEn: '30–60 min Post-Workout',
      carbsG: postCarbs,
      proteinG: postProt,
      fluidMl: postFluid,
      exampleAr: 'صدور دجاج مع أرز بسمتي وخضار، أو مخفوق واي بروتين + فاكهة',
      exampleEn: 'Grilled chicken + basmati rice + veggies, or whey shake + fruit',
    },
  ];

  const totalCarbsG = preCarbs + intraCarbs + postCarbs;
  const totalProteinG = preProt + postProt;
  const totalFluidMl = preFluid + intraFluid + postFluid;

  return {
    windows,
    totalCarbsG,
    totalProteinG,
    totalFluidMl,
    summaryAr: `إجمالي وقود التمرين: ${totalCarbsG} جم كربوهيدرات · ${totalProteinG} جم بروتين · ${totalFluidMl} مل سوائل`,
    summaryEn: `Total workout fuel: ${totalCarbsG}g carbs · ${totalProteinG}g protein · ${totalFluidMl} mL fluid`,
  };
}
