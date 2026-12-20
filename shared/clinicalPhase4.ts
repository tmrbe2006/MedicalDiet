/**
 * Phase 4 Clinical Engine: Sports Nutrition, Skinfolds & Pediatrics
 * Pure TypeScript, zero external dependencies.
 */
import { round } from './clinicalEngine.ts';
import type { SeverityTone } from './clinicalCare.ts';

/* =====================================================================
   1. Energy Availability (EA) — RED-S Screening (Loucks / IOC Consensus)
   ===================================================================== */
export interface EaResult {
  eaKcalPerKgFfm: number;
  status: 'low_reds' | 'subclinical' | 'optimal';
  tone: SeverityTone;
  labelAr: string;
  labelEn: string;
  actionAr: string;
  actionEn: string;
  reference: string;
}

export function calculateEnergyAvailability(intakeKcal: number, exerciseEnergyExpKcal: number, ffmKg: number): EaResult {
  const ffm = Math.max(10, ffmKg);
  const ea = round((intakeKcal - exerciseEnergyExpKcal) / ffm, 1);
  const status = ea < 30 ? 'low_reds' : ea < 45 ? 'subclinical' : 'optimal';
  return {
    eaKcalPerKgFfm: ea,
    status,
    tone: status === 'low_reds' ? 'rose' : status === 'subclinical' ? 'amber' : 'emerald',
    labelAr:
      status === 'low_reds'
        ? 'نقص طاقة متاحة خطير — خطر RED-S (<30)'
        : status === 'subclinical'
          ? 'نقص طاقة تحت سريري (30–44)'
          : 'طاقة متاحة مثالية (≥45)',
    labelEn:
      status === 'low_reds'
        ? 'Low Energy Availability — RED-S Risk (<30)'
        : status === 'subclinical'
          ? 'Subclinical / Reduced EA (30–44)'
          : 'Optimal Energy Availability (≥45)',
    actionAr:
      status === 'low_reds'
        ? 'ارفع السعرات أو خفّض حجم التمرين فوراً لحماية العظام والهرمونات والمناعة.'
        : status === 'subclinical'
          ? 'مناسبة لخسارة دهون قصيرة المدى فقط مع متابعة الإجهاد والدورة الشهرية.'
          : 'كافية لدعم الأداء الرياضي والتعافي العضلي والوظائف الهرمونية.',
    actionEn:
      status === 'low_reds'
        ? 'Increase energy intake or reduce training load to prevent bone/endocrine dysfunction.'
        : status === 'subclinical'
          ? 'Acceptable for short-term weight loss phases with fatigue/hormonal monitoring.'
          : 'Supports optimal athletic performance, recovery, and endocrine health.',
    reference: 'Mountjoy M et al. IOC Consensus Statement on REDs, Br J Sports Med 2023;57:1073–1097',
  };
}

/* =====================================================================
   2. Sweat Rate & Sodium Replacement
   ===================================================================== */
export interface SweatResult {
  totalLossL: number;
  sweatRateLPerHr: number;
  rehydration150L: number;
  sodiumLossMg: number;
  dehydrationPct: number;
  tone: SeverityTone;
  reference: string;
}

export function calculateSweatRate(params: {
  preWeightKg: number;
  postWeightKg: number;
  fluidConsumedL: number;
  urineOutputL: number;
  durationHr: number;
  sodiumConcMgPerL?: number; // avg athlete ~920 mg/L (range 400–1800)
}): SweatResult {
  const dur = Math.max(0.25, params.durationHr);
  const weightDropKg = params.preWeightKg - params.postWeightKg;
  const totalLossL = round(Math.max(0, weightDropKg + params.fluidConsumedL - params.urineOutputL), 2);
  const sweatRateLPerHr = round(totalLossL / dur, 2);
  const rehydration150L = round(totalLossL * 1.5, 2);
  const naConc = params.sodiumConcMgPerL ?? 920;
  const sodiumLossMg = round(totalLossL * naConc, 0);
  const dehydrationPct = params.preWeightKg > 0 ? round((weightDropKg / params.preWeightKg) * 100, 1) : 0;

  return {
    totalLossL,
    sweatRateLPerHr,
    rehydration150L,
    sodiumLossMg,
    dehydrationPct,
    tone: dehydrationPct >= 3 ? 'rose' : dehydrationPct >= 2 ? 'amber' : 'emerald',
    reference: 'ACSM Fluid Replacement Guidelines (Sawka et al., Med Sci Sports Exerc 2007)',
  };
}

/* =====================================================================
   3. Peri-Workout Sports Fueling Targets (ISSN / ACSM)
   ===================================================================== */
export function calculateSportsFueling(weightKg: number, sport: 'endurance' | 'strength' | 'team') {
  const w = Math.max(20, weightKg);
  const carbRange: [number, number] =
    sport === 'endurance' ? [round(w * 6, 0), round(w * 10, 0)]
      : sport === 'team' ? [round(w * 5, 0), round(w * 7, 0)]
        : [round(w * 4, 0), round(w * 6, 0)];
  const proteinRange: [number, number] =
    sport === 'strength' ? [round(w * 1.6, 0), round(w * 2.2, 0)]
      : sport === 'endurance' ? [round(w * 1.2, 0), round(w * 1.6, 0)]
        : [round(w * 1.4, 0), round(w * 1.8, 0)];
  return {
    dailyCarbG: carbRange,
    dailyProteinG: proteinRange,
    preWorkoutCarbG: round(w * 1.0, 0),
    postWorkoutProteinG: round(Math.min(40, Math.max(20, w * 0.3)), 0),
    postWorkoutCarbG: round(w * 1.0, 0),
    reference: 'ACSM/AND/DC Joint Position Statement: Nutrition and Athletic Performance (2016)',
  };
}

/* =====================================================================
   4. Jackson-Pollock 3-Site Skinfold Body Fat % + Siri Equation
   ===================================================================== */
export interface SkinfoldResult {
  sumMm: number;
  bodyDensity: number;
  bodyFatPct: number;
  fatMassKg: number;
  leanMassKg: number;
  categoryAr: string;
  categoryEn: string;
  reference: string;
}

export function calculateJacksonPollock3Site(params: {
  gender: 'male' | 'female';
  ageYears: number;
  weightKg: number;
  site1Mm: number; // Male: Chest | Female: Triceps
  site2Mm: number; // Male: Abdomen | Female: Suprailiac
  site3Mm: number; // Both: Thigh
}): SkinfoldResult {
  const sum = Math.max(3, params.site1Mm + params.site2Mm + params.site3Mm);
  const age = Math.max(10, params.ageYears);
  const bd =
    params.gender === 'male'
      ? 1.10938 - 0.0008267 * sum + 0.0000016 * sum * sum - 0.0002574 * age
      : 1.0994921 - 0.0009929 * sum + 0.0000023 * sum * sum - 0.0001392 * age;

  // Siri equation: %BF = (495 / BD) - 450
  const bfPct = Math.min(60, Math.max(3, 495 / bd - 450));
  const fatMassKg = round(params.weightKg * (bfPct / 100), 1);
  const leanMassKg = round(params.weightKg - fatMassKg, 1);

  let categoryAr = '';
  let categoryEn = '';
  if (params.gender === 'male') {
    if (bfPct < 6) { categoryAr = 'دهون أساسية (منخفض جداً)'; categoryEn = 'Essential fat'; }
    else if (bfPct < 14) { categoryAr = 'رياضي'; categoryEn = 'Athletic'; }
    else if (bfPct < 18) { categoryAr = 'لياقة عالية'; categoryEn = 'Fitness'; }
    else if (bfPct < 25) { categoryAr = 'متوسط مقبول'; categoryEn = 'Acceptable'; }
    else { categoryAr = 'مرتفع (سمنة)'; categoryEn = 'Obese range'; }
  } else {
    if (bfPct < 14) { categoryAr = 'دهون أساسية (منخفض جداً)'; categoryEn = 'Essential fat'; }
    else if (bfPct < 21) { categoryAr = 'رياضية'; categoryEn = 'Athletic'; }
    else if (bfPct < 25) { categoryAr = 'لياقة عالية'; categoryEn = 'Fitness'; }
    else if (bfPct < 32) { categoryAr = 'متوسط مقبول'; categoryEn = 'Acceptable'; }
    else { categoryAr = 'مرتفع (سمنة)'; categoryEn = 'Obese range'; }
  }

  return {
    sumMm: round(sum, 1),
    bodyDensity: round(bd, 5),
    bodyFatPct: round(bfPct, 1),
    fatMassKg,
    leanMassKg,
    categoryAr,
    categoryEn,
    reference: 'Jackson & Pollock (1978, 1980); Siri WE (1961)',
  };
}

/* =====================================================================
   5. Pediatric Catch-Up Growth Calculator
   ===================================================================== */
export function calculateCatchUpGrowth(params: {
  actualWeightKg: number;
  idealWeightForHeightAgeKg: number;
  driKcalForHeightAge: number;
  driProteinForHeightAgeGKg: number;
}) {
  const actualW = Math.max(1, params.actualWeightKg);
  const idealW = Math.max(1, params.idealWeightForHeightAgeKg);
  const kcalPerKg = round((params.driKcalForHeightAge * idealW) / actualW, 1);
  const totalKcal = round(kcalPerKg * actualW, 0);
  const proteinPerKg = round((params.driProteinForHeightAgeGKg * idealW) / actualW, 2);
  const totalProteinG = round(proteinPerKg * actualW, 1);
  return {
    kcalPerKg,
    totalKcal,
    proteinPerKg,
    totalProteinG,
    reference: 'AND Pediatric Nutrition Care Manual — Catch-Up Growth Formula',
  };
}

/* =====================================================================
   6. Pediatric MUAC Malnutrition Screening (6–59 months — WHO/UNICEF)
   ===================================================================== */
export function evaluatePediatricMuac(muacCm: number) {
  const status = muacCm < 11.5 ? 'sam' : muacCm < 12.5 ? 'mam' : 'normal';
  const tone: SeverityTone = status === 'sam' ? 'rose' : status === 'mam' ? 'amber' : 'emerald';
  return {
    status,
    tone,
    labelAr:
      status === 'sam'
        ? 'سوء تغذية حاد شديد — SAM (<11.5 سم)'
        : status === 'mam'
          ? 'سوء تغذية حاد متوسط — MAM (11.5–12.4 سم)'
          : 'طبيعي (≥12.5 سم)',
    labelEn:
      status === 'sam'
        ? 'Severe Acute Malnutrition — SAM (<11.5 cm)'
        : status === 'mam'
          ? 'Moderate Acute Malnutrition — MAM (11.5–12.4 cm)'
          : 'Normal Nutritional Status (≥12.5 cm)',
    reference: 'WHO & UNICEF Joint Statement on Child Growth Standards & MUAC (6–59 mo)',
  };
}

/* =====================================================================
   7. Pediatric Maintenance Fluid (Holliday-Segar) + Dehydration Deficit
   ===================================================================== */
export function calculatePediatricFluid(weightKg: number, dehydrationPct: 0 | 5 | 10 = 0) {
  const w = Math.max(0.5, weightKg);
  let maintMl = 0;
  if (w <= 10) maintMl = w * 100;
  else if (w <= 20) maintMl = 1000 + (w - 10) * 50;
  else maintMl = 1500 + (w - 20) * 20;

  const deficitMl = round(w * (dehydrationPct / 100) * 1000, 0);
  const total24hMl = round(maintMl + deficitMl, 0);
  return {
    maintenanceMl: round(maintMl, 0),
    maintenanceMlHr: round(maintMl / 24, 1),
    deficitMl,
    total24hMl,
    totalMlHr: round(total24hMl / 24, 1),
    reference: 'Holliday MA & Segar WE. Pediatrics 1957;19:823–832; AAP Dehydration Guidelines',
  };
}

/* =====================================================================
   8. Infant Formula & Concentration Calculator
   ===================================================================== */
export function calculateInfantFormula(params: {
  weightKg: number;
  targetKcalPerKg: number; // e.g., 100–120 for term infants
  concentrationKcalPerOz: 20 | 24 | 27 | 30;
  feedsPerDay: number; // typically 8 (q3h) or 6 (q4h)
}) {
  const kcalPerMl = params.concentrationKcalPerOz / 29.5735;
  const totalKcal = round(params.weightKg * params.targetKcalPerKg, 0);
  const totalVolumeMl = round(totalKcal / kcalPerMl, 0);
  const mlPerKgDay = params.weightKg > 0 ? round(totalVolumeMl / params.weightKg, 0) : 0;
  const feeds = Math.max(1, params.feedsPerDay);
  const volumePerFeedMl = round(totalVolumeMl / feeds, 0);

  return {
    kcalPerMl: round(kcalPerMl, 2),
    totalKcal,
    totalVolumeMl,
    mlPerKgDay,
    volumePerFeedMl,
    fluidAdequate: mlPerKgDay >= 100 && mlPerKgDay <= 180,
    reference: 'AAP Pediatric Nutrition Handbook (Infant Formula Fortification)',
  };
}
