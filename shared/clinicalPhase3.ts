/**
 * Phase 3 Specialty Clinical Engine (Pure TypeScript, Zero Dependencies)
 * - Osterkamp Amputation-Adjusted Weight & BMI
 * - Ascites / Edema Dry Weight Estimation
 * - IOM / NASEM (2009) Pregnancy Weight Gain Targets
 * - Chumlea Knee-Height & Arm-Span Height Estimation
 * - Burns Parkland Fluid & Curreri Energy
 * - Nitrogen Balance (UUN-based)
 * - Dynamic Weight Trajectory (Hall / NIH metabolic adaptation vs naive 3500 kcal rule)
 * - NCP / ADIME Clinical Note Generator
 * - Clinical Food Classification Reference (PRAL, FODMAP, Oxalate, Purine)
 */
import { round } from './clinicalEngine.ts';
import type { SeverityTone } from './clinicalCare.ts';

/* =====================================================================
   1. Osterkamp (1995) Amputation-Adjusted Body Weight
   ===================================================================== */
export interface AmputationSelection {
  hand: number; // 0, 1, or 2 (0.7% each)
  forearmHand: number; // 2.3% each (forearm 1.6 + hand 0.7)
  upperArm: number; // 2.7% each
  entireArm: number; // 5.0% each
  foot: number; // 1.5% each
  belowKnee: number; // 5.9% each (lower leg 4.4 + foot 1.5)
  entireLeg: number; // 16.0% each
}

export const AMPUTATION_PCT = {
  hand: 0.7,
  forearmHand: 2.3,
  upperArm: 2.7,
  entireArm: 5.0,
  foot: 1.5,
  belowKnee: 5.9,
  entireLeg: 16.0,
};

export function calculateAmputationAdjustedWeight(actualWeightKg: number, heightCm: number, sel: AmputationSelection) {
  const missingPct = Math.min(
    60,
    sel.hand * AMPUTATION_PCT.hand +
      sel.forearmHand * AMPUTATION_PCT.forearmHand +
      sel.upperArm * AMPUTATION_PCT.upperArm +
      sel.entireArm * AMPUTATION_PCT.entireArm +
      sel.foot * AMPUTATION_PCT.foot +
      sel.belowKnee * AMPUTATION_PCT.belowKnee +
      sel.entireLeg * AMPUTATION_PCT.entireLeg
  );
  const adjustedWeightKg = round(actualWeightKg / (1 - missingPct / 100), 1);
  const m = heightCm > 0 ? heightCm / 100 : 1.7;
  const adjustedBmi = round(adjustedWeightKg / (m * m), 1);
  return {
    missingPct: round(missingPct, 1),
    adjustedWeightKg,
    adjustedBmi,
    reference: 'Osterkamp LK. J Am Diet Assoc 1995;95(2):215–218',
  };
}

/* =====================================================================
   2. Ascites & Edema Dry Weight
   ===================================================================== */
export type FluidLevel = 'none' | 'minimal' | 'moderate' | 'severe';

const ASCITES_KG: Record<FluidLevel, number> = { none: 0, minimal: 2.2, moderate: 6.0, severe: 14.0 };
const EDEMA_KG: Record<FluidLevel, number> = { none: 0, minimal: 1.0, moderate: 5.0, severe: 10.0 };

export function calculateDryWeight(actualWeightKg: number, ascites: FluidLevel, edema: FluidLevel) {
  const deductionKg = round(ASCITES_KG[ascites] + EDEMA_KG[edema], 1);
  const dryWeightKg = round(Math.max(1, actualWeightKg - deductionKg), 1);
  return {
    deductionKg,
    dryWeightKg,
    reference: 'ASPEN/AND Clinical Pocket Guide; EASL Ascites Guidelines',
  };
}

/* =====================================================================
   3. Pregnancy Weight Gain (IOM / NASEM 2009)
   ===================================================================== */
export function calculatePregnancyGainTarget(prePregnancyBmi: number, week: number, twin = false) {
  const w = Math.min(42, Math.max(1, week));
  let totalMin: number;
  let totalMax: number;
  let weeklyMin: number;
  let weeklyMax: number;
  let categoryAr: string;
  let categoryEn: string;

  if (twin) {
    if (prePregnancyBmi < 18.5) {
      totalMin = 17.0; totalMax = 25.0; weeklyMin = 0.57; weeklyMax = 0.85;
      categoryAr = 'نقص وزن (حمل توأم)'; categoryEn = 'Underweight (Twin)';
    } else if (prePregnancyBmi < 25) {
      totalMin = 16.8; totalMax = 24.5; weeklyMin = 0.57; weeklyMax = 0.82;
      categoryAr = 'وزن طبيعي (حمل توأم)'; categoryEn = 'Normal (Twin)';
    } else if (prePregnancyBmi < 30) {
      totalMin = 14.1; totalMax = 22.7; weeklyMin = 0.45; weeklyMax = 0.77;
      categoryAr = 'زيادة وزن (حمل توأم)'; categoryEn = 'Overweight (Twin)';
    } else {
      totalMin = 11.3; totalMax = 19.1; weeklyMin = 0.36; weeklyMax = 0.64;
      categoryAr = 'سمنة (حمل توأم)'; categoryEn = 'Obese (Twin)';
    }
  } else {
    if (prePregnancyBmi < 18.5) {
      totalMin = 12.5; totalMax = 18.0; weeklyMin = 0.44; weeklyMax = 0.58;
      categoryAr = 'نقص وزن قبل الحمل (<18.5)'; categoryEn = 'Underweight (<18.5)';
    } else if (prePregnancyBmi < 25) {
      totalMin = 11.5; totalMax = 16.0; weeklyMin = 0.35; weeklyMax = 0.50;
      categoryAr = 'وزن طبيعي قبل الحمل (18.5–24.9)'; categoryEn = 'Normal (18.5–24.9)';
    } else if (prePregnancyBmi < 30) {
      totalMin = 7.0; totalMax = 11.5; weeklyMin = 0.23; weeklyMax = 0.33;
      categoryAr = 'زيادة وزن قبل الحمل (25–29.9)'; categoryEn = 'Overweight (25–29.9)';
    } else {
      totalMin = 5.0; totalMax = 9.0; weeklyMin = 0.17; weeklyMax = 0.27;
      categoryAr = 'سمنة قبل الحمل (≥30)'; categoryEn = 'Obese (≥30)';
    }
  }

  // First trimester (weeks 1–13): 0.5–2.0 kg total; then linear weekly gain
  const expMin = w <= 13 ? round((0.5 * w) / 13, 1) : round(0.5 + (w - 13) * weeklyMin, 1);
  const expMax = w <= 13 ? round((2.0 * w) / 13, 1) : round(2.0 + (w - 13) * weeklyMax, 1);

  return {
    categoryAr,
    categoryEn,
    totalRangeKg: [totalMin, totalMax] as [number, number],
    weeklyRateKg: [weeklyMin, weeklyMax] as [number, number],
    expectedAtWeekKg: [expMin, expMax] as [number, number],
    extraKcalPerDay: w <= 13 ? 0 : w <= 26 ? 340 : 452,
    reference: 'IOM / NASEM Weight Gain During Pregnancy: Reexamining the Guidelines (2009)',
  };
}

/* =====================================================================
   4. Estimated Height (Chumlea 1985 Knee Height & Demi-Span)
   ===================================================================== */
export function estimateHeightChumlea(gender: 'male' | 'female', ageYears: number, kneeHeightCm: number) {
  const heightCm =
    gender === 'male'
      ? 64.19 - 0.04 * ageYears + 2.02 * kneeHeightCm
      : 84.88 - 0.24 * ageYears + 1.83 * kneeHeightCm;
  return {
    heightCm: round(heightCm, 1),
    reference: 'Chumlea WC et al. J Am Geriatr Soc 1985;33(2):116–120',
  };
}

/* =====================================================================
   5. Burns Resuscitation (Parkland) & Energy (Curreri)
   ===================================================================== */
export function calculateBurnsTargets(weightKg: number, tbsaPct: number) {
  const w = Math.max(1, weightKg);
  const tbsa = Math.min(100, Math.max(0, tbsaPct));
  const parklandTotalMl = round(4 * w * tbsa, 0);
  const first8hMl = round(parklandTotalMl / 2, 0);
  const next16hMl = round(parklandTotalMl / 2, 0);
  const curreriKcal = round(25 * w + 40 * Math.min(50, tbsa), 0); // capped at 50% TBSA per classic Curreri
  return {
    parklandTotalMl,
    first8hMl,
    first8hRateMlHr: round(first8hMl / 8, 0),
    next16hMl,
    next16hRateMlHr: round(next16hMl / 16, 0),
    curreriKcal,
    proteinTargetG: round(w * 1.5, 0),
    reference: 'Baxter Parkland Formula (1968); Curreri PW et al. J Trauma 1974',
  };
}

/* =====================================================================
   6. Nitrogen Balance
   ===================================================================== */
export function calculateNitrogenBalance(proteinIntakeG: number, urineUreaNitrogenG24h: number, stoolSkinLossG = 4) {
  const nIn = proteinIntakeG / 6.25;
  const nOut = urineUreaNitrogenG24h + stoolSkinLossG;
  const balance = round(nIn - nOut, 2);
  const status = balance > 2 ? 'anabolic' : balance >= -2 ? 'equilibrium' : 'catabolic';
  const tone: SeverityTone = status === 'anabolic' ? 'emerald' : status === 'equilibrium' ? 'sky' : 'rose';
  return {
    nIn: round(nIn, 2),
    nOut: round(nOut, 2),
    balance,
    status,
    tone,
    labelAr: status === 'anabolic' ? 'توازن إيجابي / بنائي (Anabolic)' : status === 'equilibrium' ? 'توازن مستقر (−2 إلى +2)' : 'توازن سلبي / هدمي (Catabolic)',
    labelEn: status === 'anabolic' ? 'Positive / Anabolic (>+2 g)' : status === 'equilibrium' ? 'Equilibrium (−2 to +2 g)' : 'Negative / Catabolic (<−2 g)',
    reference: 'Mackenzie TA et al. JPEN 1985 (N_in = Protein/6.25; N_out = UUN + 4 g)',
  };
}

/* =====================================================================
   7. Hall / NIH Dynamic Weight Trajectory (Metabolic Adaptation)
   ===================================================================== */
export interface WeightTrajectoryPoint {
  week: number;
  label: string;
  dynamicKg: number;
  naiveLinearKg: number;
}

/**
 * Simplified physiological Hall (Lancet 2011) approximation:
 * Steady-state change ≈ ΔEI / 22 kcal·kg⁻¹·d⁻¹ with exponential time constant τ = 365 days
 * (~50% of steady-state weight change reached in ~1 year, ~95% in ~3 years).
 * Contrasted against the outdated linear 3500 kcal/lb (7700 kcal/kg) rule.
 */
export function simulateWeightTrajectory(startWeightKg: number, dailyCalorieDelta: number, totalWeeks = 52): WeightTrajectoryPoint[] {
  const rho = 22; // Hall ~22 kcal/day per kg steady-state energy expenditure shift (10 kcal/lb)
  const tauDays = 365;
  const steadyDeltaKg = dailyCalorieDelta / rho;

  const checkpoints = [0, 4, 8, 12, 16, 20, 24, 36, 52].filter((wk) => wk <= totalWeeks);
  if (!checkpoints.includes(totalWeeks)) checkpoints.push(totalWeeks);

  return checkpoints.map((wk) => {
    const days = wk * 7;
    const dynChange = steadyDeltaKg * (1 - Math.exp(-days / tauDays));
    const naiveChange = (dailyCalorieDelta * days) / 7700;
    return {
      week: wk,
      label: `W${wk}`,
      dynamicKg: round(Math.max(30, startWeightKg + dynChange), 1),
      naiveLinearKg: round(Math.max(30, startWeightKg + naiveChange), 1),
    };
  });
}

/* =====================================================================
   8. NCP / ADIME Note Generator
   ===================================================================== */
export interface AdimeInput {
  lang: 'ar' | 'en';
  patientName: string;
  ageYears: number;
  gender: 'male' | 'female';
  heightCm: number;
  weightKg: number;
  bmi: number | null;
  conditions: string;
  targetKcal: number;
  proteinG: number;
  pesProblem: string;
  pesEtiology: string;
  pesSigns: string;
  interventions: string;
  monitoringGoal: string;
}

export function generateAdimeNote(i: AdimeInput): string {
  const dateStr = new Date().toISOString().slice(0, 10);
  if (i.lang === 'ar') {
    return [
      `=== ملاحظة الرعاية الغذائية السريرية (NCP / ADIME) ===`,
      `التاريخ: ${dateStr}`,
      `المريض: ${i.patientName || 'غير محدد'} | العمر: ${i.ageYears} سنة | النوع: ${i.gender === 'male' ? 'ذكر' : 'أنثى'}`,
      ``,
      `[A] التقييم الغذائي (Assessment):`,
      `- الطول: ${i.heightCm} سم | الوزن: ${i.weightKg} كجم | BMI: ${i.bmi ?? '—'} كجم/م²`,
      `- التاريخ المرضي: ${i.conditions || 'لا توجد أمراض مسجلة'}`,
      `- الاحتياج التقديري: ${i.targetKcal} سعرة/يوم | البروتين المستهدف: ${i.proteinG} جم/يوم`,
      ``,
      `[D] التشخيص الغذائي (Diagnosis — PES):`,
      `${i.pesProblem} مرتبط بـ ${i.pesEtiology}، كما يتضح من ${i.pesSigns}.`,
      ``,
      `[I] التدخل الغذائي (Intervention):`,
      `${i.interventions}`,
      ``,
      `[M/E] المتابعة والتقييم (Monitoring & Evaluation):`,
      `${i.monitoringGoal}`,
    ].join('\n');
  }
  return [
    `=== Clinical Nutrition Care Note (NCP / ADIME) ===`,
    `Date: ${dateStr}`,
    `Patient: ${i.patientName || 'Unspecified'} | Age: ${i.ageYears} y | Sex: ${i.gender === 'male' ? 'Male' : 'Female'}`,
    ``,
    `[A] Assessment:`,
    `- Height: ${i.heightCm} cm | Weight: ${i.weightKg} kg | BMI: ${i.bmi ?? '—'} kg/m²`,
    `- Medical History: ${i.conditions || 'None reported'}`,
    `- Estimated Needs: ${i.targetKcal} kcal/day | Protein Target: ${i.proteinG} g/day`,
    ``,
    `[D] Nutrition Diagnosis (PES Statement):`,
    `${i.pesProblem} related to ${i.pesEtiology} as evidenced by ${i.pesSigns}.`,
    ``,
    `[I] Nutrition Intervention:`,
    `${i.interventions}`,
    ``,
    `[M/E] Monitoring & Evaluation:`,
    `${i.monitoringGoal}`,
  ].join('\n');
}

/* =====================================================================
   9. Clinical Food Classification Reference (PRAL, FODMAP, Oxalate, Purine)
   Source references: Remer & Manz (1995) PRAL, Monash FODMAP, Harvard Oxalate, Choi Purine
   ===================================================================== */
export type RiskTag = 'low' | 'moderate' | 'high';

export interface ClinicalFoodFlag {
  id: string;
  nameAr: string;
  nameEn: string;
  groupAr: string;
  groupEn: string;
  pralMEq100g: number; // <0 alkalizing, >0 acid-forming
  fodmap: RiskTag;
  oxalate: RiskTag;
  purine: RiskTag;
}

export const CLINICAL_FOOD_FLAGS: ClinicalFoodFlag[] = [
  { id: 'spinach', nameAr: 'سبانخ مطبوخة', nameEn: 'Spinach, cooked', groupAr: 'خضار', groupEn: 'Vegetable', pralMEq100g: -14.0, fodmap: 'low', oxalate: 'high', purine: 'moderate' },
  { id: 'beet', nameAr: 'بنجر (شمندر)', nameEn: 'Beetroot', groupAr: 'خضار', groupEn: 'Vegetable', pralMEq100g: -4.1, fodmap: 'high', oxalate: 'high', purine: 'low' },
  { id: 'cucumber', nameAr: 'خيار', nameEn: 'Cucumber', groupAr: 'خضار', groupEn: 'Vegetable', pralMEq100g: -0.8, fodmap: 'low', oxalate: 'low', purine: 'low' },
  { id: 'zucchini', nameAr: 'كوسا', nameEn: 'Zucchini', groupAr: 'خضار', groupEn: 'Vegetable', pralMEq100g: -2.6, fodmap: 'low', oxalate: 'low', purine: 'low' },
  { id: 'garlic', nameAr: 'ثوم', nameEn: 'Garlic', groupAr: 'خضار/منكّه', groupEn: 'Allium', pralMEq100g: -1.7, fodmap: 'high', oxalate: 'low', purine: 'low' },
  { id: 'onion', nameAr: 'بصل', nameEn: 'Onion', groupAr: 'خضار/منكّه', groupEn: 'Allium', pralMEq100g: -1.5, fodmap: 'high', oxalate: 'low', purine: 'low' },
  { id: 'cauliflower', nameAr: 'قرنبيط (زهرة)', nameEn: 'Cauliflower', groupAr: 'خضار', groupEn: 'Vegetable', pralMEq100g: -4.0, fodmap: 'high', oxalate: 'low', purine: 'moderate' },
  { id: 'carrot', nameAr: 'جزر', nameEn: 'Carrot', groupAr: 'خضار', groupEn: 'Vegetable', pralMEq100g: -4.9, fodmap: 'low', oxalate: 'low', purine: 'low' },
  { id: 'eggplant', nameAr: 'باذنجان', nameEn: 'Eggplant', groupAr: 'خضار', groupEn: 'Vegetable', pralMEq100g: -3.4, fodmap: 'low', oxalate: 'moderate', purine: 'low' },
  { id: 'apple', nameAr: 'تفاح', nameEn: 'Apple', groupAr: 'فاكهة', groupEn: 'Fruit', pralMEq100g: -2.2, fodmap: 'high', oxalate: 'low', purine: 'low' },
  { id: 'watermelon', nameAr: 'بطيخ', nameEn: 'Watermelon', groupAr: 'فاكهة', groupEn: 'Fruit', pralMEq100g: -1.9, fodmap: 'high', oxalate: 'low', purine: 'low' },
  { id: 'orange', nameAr: 'برتقال', nameEn: 'Orange', groupAr: 'فاكهة', groupEn: 'Fruit', pralMEq100g: -2.7, fodmap: 'low', oxalate: 'low', purine: 'low' },
  { id: 'banana_unripe', nameAr: 'موز متماسك (غير شديد النضج)', nameEn: 'Banana, firm', groupAr: 'فاكهة', groupEn: 'Fruit', pralMEq100g: -5.5, fodmap: 'low', oxalate: 'low', purine: 'low' },
  { id: 'dates', nameAr: 'تمر', nameEn: 'Dates', groupAr: 'فاكهة مجففة', groupEn: 'Dried Fruit', pralMEq100g: -13.7, fodmap: 'high', oxalate: 'low', purine: 'low' },
  { id: 'strawberry', nameAr: 'فراولة', nameEn: 'Strawberries', groupAr: 'فاكهة', groupEn: 'Fruit', pralMEq100g: -2.2, fodmap: 'low', oxalate: 'moderate', purine: 'low' },
  { id: 'lemon', nameAr: 'ليمون (عصير)', nameEn: 'Lemon juice', groupAr: 'فاكهة', groupEn: 'Fruit', pralMEq100g: -2.5, fodmap: 'low', oxalate: 'low', purine: 'low' },
  { id: 'white_rice', nameAr: 'أرز أبيض مطبوخ', nameEn: 'White rice, cooked', groupAr: 'نشويات', groupEn: 'Grain', pralMEq100g: 1.7, fodmap: 'low', oxalate: 'low', purine: 'low' },
  { id: 'oats', nameAr: 'شوفان', nameEn: 'Oats, rolled', groupAr: 'نشويات', groupEn: 'Grain', pralMEq100g: 10.7, fodmap: 'low', oxalate: 'moderate', purine: 'low' },
  { id: 'whole_wheat', nameAr: 'خبز قمح كامل', nameEn: 'Whole wheat bread', groupAr: 'نشويات', groupEn: 'Grain', pralMEq100g: 1.8, fodmap: 'high', oxalate: 'moderate', purine: 'low' },
  { id: 'potato', nameAr: 'بطاطس مسلوقة', nameEn: 'Potato, boiled', groupAr: 'نشويات', groupEn: 'Tuber', pralMEq100g: -4.0, fodmap: 'low', oxalate: 'high', purine: 'low' },
  { id: 'lentils', nameAr: 'عدس مطبوخ', nameEn: 'Lentils, cooked', groupAr: 'بقوليات', groupEn: 'Legume', pralMEq100g: 3.5, fodmap: 'high', oxalate: 'moderate', purine: 'moderate' },
  { id: 'chickpeas', nameAr: 'حمص مطبوخ', nameEn: 'Chickpeas, cooked', groupAr: 'بقوليات', groupEn: 'Legume', pralMEq100g: 2.8, fodmap: 'high', oxalate: 'low', purine: 'moderate' },
  { id: 'fava_beans', nameAr: 'فول مدمس', nameEn: 'Fava beans, cooked', groupAr: 'بقوليات', groupEn: 'Legume', pralMEq100g: 1.2, fodmap: 'high', oxalate: 'moderate', purine: 'moderate' },
  { id: 'chicken_breast', nameAr: 'صدر دجاج مشوي', nameEn: 'Chicken breast', groupAr: 'بروتين', groupEn: 'Protein', pralMEq100g: 8.7, fodmap: 'low', oxalate: 'low', purine: 'moderate' },
  { id: 'beef_lean', nameAr: 'لحم بقري قليل الدهن', nameEn: 'Lean beef', groupAr: 'بروتين', groupEn: 'Protein', pralMEq100g: 7.8, fodmap: 'low', oxalate: 'low', purine: 'high' },
  { id: 'liver_beef', nameAr: 'كبدة بقري', nameEn: 'Beef liver', groupAr: 'بروتين', groupEn: 'Organ Meat', pralMEq100g: 14.2, fodmap: 'low', oxalate: 'low', purine: 'high' },
  { id: 'sardines', nameAr: 'سردين', nameEn: 'Sardines', groupAr: 'أسماك', groupEn: 'Seafood', pralMEq100g: 9.5, fodmap: 'low', oxalate: 'low', purine: 'high' },
  { id: 'eggs', nameAr: 'بيض كامل', nameEn: 'Whole egg', groupAr: 'بروتين', groupEn: 'Protein', pralMEq100g: 8.2, fodmap: 'low', oxalate: 'low', purine: 'low' },
  { id: 'milk_whole', nameAr: 'حليب كامل الدسم', nameEn: 'Milk, whole', groupAr: 'ألبان', groupEn: 'Dairy', pralMEq100g: 0.7, fodmap: 'high', oxalate: 'low', purine: 'low' },
  { id: 'parmesan', nameAr: 'جبن بارميزان/شيدر صلب', nameEn: 'Hard cheese (Parmesan)', groupAr: 'ألبان', groupEn: 'Dairy', pralMEq100g: 34.2, fodmap: 'low', oxalate: 'low', purine: 'low' },
  { id: 'almonds', nameAr: 'لوز', nameEn: 'Almonds', groupAr: 'مكسرات', groupEn: 'Nuts', pralMEq100g: 4.3, fodmap: 'moderate', oxalate: 'high', purine: 'low' },
  { id: 'dark_choc', nameAr: 'شوكولاتة داكنة / كاكاو', nameEn: 'Dark chocolate / Cocoa', groupAr: 'أخرى', groupEn: 'Other', pralMEq100g: 1.5, fodmap: 'low', oxalate: 'high', purine: 'low' },
];
