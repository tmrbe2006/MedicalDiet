/**
 * Phase 2 Specialty Clinical Calculators (Pure TypeScript, Zero Dependencies)
 * - Diabetes & Insulin: TDD, ICR (500/450), ISF (1800/1500), Meal/Correction Bolus, GL, GDM Targets, TIR/GMI/CV%
 * - Liver: FIB-4, Child-Pugh, MELD & MELD-Na
 * - Lipids: Sampson-NIH (2020) LDL vs Friedewald
 * - Hematology: Ganzoni Iron Deficit Formula
 * - Renal Dialysis: Electrolyte/Fluid load targets + nPNA / PCR (urea nitrogen)
 */
import { round } from './clinicalEngine.ts';
import type { SeverityTone } from './clinicalCare.ts';

/* =====================================================================
   1. Insulin Dosing (TDD, ICR, ISF, Bolus Calculator)
   ===================================================================== */
export interface InsulinInput {
  weightKg: number;
  tddOverride?: number | null; // if user knows patient's actual TDD
  factorUnitsPerKg?: number; // default 0.55 U/kg/day (0.4-1.0)
  insulinType: 'rapid' | 'regular';
  mealCarbsG: number;
  currentBgMgDl: number;
  targetBgMgDl: number;
}

export interface InsulinResult {
  tddUnits: number;
  basalUnits: number;
  bolusDailyUnits: number;
  icr: number; // 1 unit per X grams carb
  isf: number; // 1 unit drops BG by X mg/dL
  mealBolusUnits: number;
  correctionBolusUnits: number;
  totalSuggestedBolus: number;
  reference: string;
}

export function calculateInsulinPlan(input: InsulinInput): InsulinResult {
  const factor = input.factorUnitsPerKg ?? 0.55;
  const tddUnits =
    input.tddOverride && input.tddOverride > 0
      ? round(input.tddOverride, 1)
      : round(Math.max(1, input.weightKg) * factor, 1);

  const basalUnits = round(tddUnits * 0.5, 1);
  const bolusDailyUnits = round(tddUnits * 0.5, 1);

  const icrConst = input.insulinType === 'rapid' ? 500 : 450;
  const isfConst = input.insulinType === 'rapid' ? 1800 : 1500;
  const icr = round(icrConst / Math.max(1, tddUnits), 1);
  const isf = round(isfConst / Math.max(1, tddUnits), 0);

  const mealBolusUnits = icr > 0 ? round(Math.max(0, input.mealCarbsG) / icr, 1) : 0;
  const bgExcess = input.currentBgMgDl - input.targetBgMgDl;
  const correctionBolusUnits = bgExcess > 0 && isf > 0 ? round(bgExcess / isf, 1) : 0;
  const totalSuggestedBolus = round(mealBolusUnits + correctionBolusUnits, 1);

  return {
    tddUnits,
    basalUnits,
    bolusDailyUnits,
    icr,
    isf,
    mealBolusUnits,
    correctionBolusUnits,
    totalSuggestedBolus,
    reference: 'Walsh & Roberts Pumping Insulin Rules (500/450 & 1800/1500); ADA Standards of Care 2024',
  };
}

/* =====================================================================
   2. Glycemic Load (GL) & Gestational Diabetes (GDM) Carb Distribution
   ===================================================================== */
export interface GlResult {
  gl: number;
  level: 'low' | 'medium' | 'high';
  tone: SeverityTone;
  labelAr: string;
  labelEn: string;
}

export function calculateGlycemicLoad(gi: number, availableCarbsG: number): GlResult {
  const gl = round((Math.max(0, gi) * Math.max(0, availableCarbsG)) / 100, 1);
  const level = gl <= 10 ? 'low' : gl < 20 ? 'medium' : 'high';
  return {
    gl,
    level,
    tone: level === 'low' ? 'emerald' : level === 'medium' ? 'amber' : 'rose',
    labelAr: level === 'low' ? 'حمل جلايسيمي منخفض (≤10)' : level === 'medium' ? 'حمل جلايسيمي متوسط (11–19)' : 'حمل جلايسيمي مرتفع (≥20)',
    labelEn: level === 'low' ? 'Low Glycemic Load (≤10)' : level === 'medium' ? 'Medium Glycemic Load (11–19)' : 'High Glycemic Load (≥20)',
  };
}

export function calculateGdmCarbDistribution(totalCarbsG: number) {
  const c = Math.max(150, totalCarbsG);
  return {
    breakfastG: round(Math.min(35, c * 0.14), 0), // ADA/ACOG: keep breakfast lower (15-30g) due to cortisol peak
    morningSnackG: round(c * 0.11, 0),
    lunchG: round(c * 0.27, 0),
    afternoonSnackG: round(c * 0.11, 0),
    dinnerG: round(c * 0.27, 0),
    bedtimeSnackG: round(c * 0.10, 0),
  };
}

/* =====================================================================
   3. Time in Range (TIR), GMI (estimated HbA1c), and Glycemic Variability (CV%)
   ===================================================================== */
export interface TirResult {
  count: number;
  meanBg: number;
  sdBg: number;
  cvPct: number;
  gmiPct: number; // Bergenstal 2018: 3.31 + 0.02392 × mean glucose (mg/dL)
  tbrSeverePct: number; // <54 mg/dL (goal <1%)
  tbrTotalPct: number; // <70 mg/dL (goal <4%)
  tirPct: number; // 70-180 mg/dL (goal >70%)
  tarTotalPct: number; // >180 mg/dL (goal <25%)
  tarSeverePct: number; // >250 mg/dL (goal <5%)
  tone: SeverityTone;
  reference: string;
}

export function analyzeBloodGlucoseReadings(rawText: string): TirResult | null {
  const nums = rawText
    .split(/[\s,;،]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n >= 20 && n <= 800);

  if (nums.length === 0) return null;
  const n = nums.length;
  const meanBg = nums.reduce((a, b) => a + b, 0) / n;
  const variance = nums.reduce((s, x) => s + Math.pow(x - meanBg, 2), 0) / n;
  const sdBg = Math.sqrt(variance);
  const cvPct = meanBg > 0 ? (sdBg / meanBg) * 100 : 0;
  const gmiPct = 3.31 + 0.02392 * meanBg;

  const tbrSeverePct = (nums.filter((x) => x < 54).length / n) * 100;
  const tbrTotalPct = (nums.filter((x) => x < 70).length / n) * 100;
  const tirPct = (nums.filter((x) => x >= 70 && x <= 180).length / n) * 100;
  const tarTotalPct = (nums.filter((x) => x > 180).length / n) * 100;
  const tarSeverePct = (nums.filter((x) => x > 250).length / n) * 100;

  return {
    count: n,
    meanBg: round(meanBg, 0),
    sdBg: round(sdBg, 1),
    cvPct: round(cvPct, 1),
    gmiPct: round(gmiPct, 2),
    tbrSeverePct: round(tbrSeverePct, 1),
    tbrTotalPct: round(tbrTotalPct, 1),
    tirPct: round(tirPct, 1),
    tarTotalPct: round(tarTotalPct, 1),
    tarSeverePct: round(tarSeverePct, 1),
    tone: tirPct >= 70 && tbrTotalPct < 4 ? 'emerald' : tirPct >= 50 ? 'amber' : 'rose',
    reference: 'Battelino T et al. Diabetes Care 2019;42:1593–1603; Bergenstal RM et al. 2018 (GMI)',
  };
}

/* =====================================================================
   4. Liver: FIB-4, Child-Pugh, MELD & MELD-Na
   ===================================================================== */
export interface Fib4Result {
  score: number;
  risk: 'low' | 'indeterminate' | 'high';
  tone: SeverityTone;
  labelAr: string;
  labelEn: string;
  reference: string;
}

export function calculateFib4(ageYears: number, astUL: number, altUL: number, plateletsK: number): Fib4Result {
  const denom = Math.max(1, plateletsK) * Math.sqrt(Math.max(1, altUL));
  const score = round((Math.max(1, ageYears) * Math.max(1, astUL)) / denom, 2);
  const lowCutoff = ageYears >= 65 ? 2.0 : 1.3;
  const risk = score < lowCutoff ? 'low' : score <= 2.67 ? 'indeterminate' : 'high';
  return {
    score,
    risk,
    tone: risk === 'low' ? 'emerald' : risk === 'indeterminate' ? 'amber' : 'rose',
    labelAr:
      risk === 'low'
        ? `خطر تليف منخفض (<${lowCutoff})`
        : risk === 'indeterminate'
          ? `منطقة رمادية (${lowCutoff}–2.67) — يُنصح بفحص Elastography`
          : 'احتمال تليف كبدي متقدم (>2.67)',
    labelEn:
      risk === 'low'
        ? `Low risk of advanced fibrosis (<${lowCutoff})`
        : risk === 'indeterminate'
          ? `Indeterminate (${lowCutoff}–2.67) — consider elastography`
          : 'High risk of advanced fibrosis (>2.67)',
    reference: 'Sterling RK et al. Hepatology 2006;43(6):1317–1325; McPherson et al. 2017 (age ≥65 cutoff)',
  };
}

export interface ChildPughInput {
  bilirubinMgDl: number;
  albuminGDl: number;
  inr: number;
  ascites: 'none' | 'mild' | 'moderate_severe';
  encephalopathy: 'none' | 'grade_1_2' | 'grade_3_4';
}

export interface ChildPughResult {
  score: number;
  childClass: 'A' | 'B' | 'C';
  tone: SeverityTone;
  labelAr: string;
  labelEn: string;
  nutritionAdviceAr: string;
  nutritionAdviceEn: string;
  reference: string;
}

export function calculateChildPugh(i: ChildPughInput): ChildPughResult {
  const biliPts = i.bilirubinMgDl < 2 ? 1 : i.bilirubinMgDl <= 3 ? 2 : 3;
  const albPts = i.albuminGDl > 3.5 ? 1 : i.albuminGDl >= 2.8 ? 2 : 3;
  const inrPts = i.inr < 1.7 ? 1 : i.inr <= 2.3 ? 2 : 3;
  const ascPts = i.ascites === 'none' ? 1 : i.ascites === 'mild' ? 2 : 3;
  const encPts = i.encephalopathy === 'none' ? 1 : i.encephalopathy === 'grade_1_2' ? 2 : 3;
  const score = biliPts + albPts + inrPts + ascPts + encPts;
  const childClass: 'A' | 'B' | 'C' = score <= 6 ? 'A' : score <= 9 ? 'B' : 'C';

  return {
    score,
    childClass,
    tone: childClass === 'A' ? 'emerald' : childClass === 'B' ? 'amber' : 'rose',
    labelAr: `الفئة ${childClass} (${score} نقاط)`,
    labelEn: `Class ${childClass} (${score} pts)`,
    nutritionAdviceAr:
      childClass === 'A'
        ? 'سعرات 30–35 kcal/kg وبروتين 1.2 g/kg مع وجبة خفيفة ليلية لمنع الهدم.'
        : 'تليف متقدم: سعرات 35 kcal/kg وبروتين 1.2–1.5 g/kg (لا تقيد البروتين في الاعتلال الدماغي المزمن)، وجبة ليلية غنية بالكارب، صوديوم <2 g/d عند الاستسقاء.',
    nutritionAdviceEn:
      childClass === 'A'
        ? 'Target 30–35 kcal/kg and 1.2 g/kg protein with late-evening snack.'
        : 'Advanced cirrhosis: 35 kcal/kg, 1.2–1.5 g/kg protein (do not restrict chronically), late-evening snack, Na <2 g/d if ascites.',
    reference: 'Pugh RN et al. Br J Surg 1973;60:646–649; EASL Clinical Nutrition in Liver Disease (2019)',
  };
}

export interface MeldResult {
  meld: number;
  meldNa: number;
  tone: SeverityTone;
  reference: string;
}

export function calculateMeld(bilirubinMgDl: number, inr: number, creatinineMgDl: number, sodiumMeqL = 138, onDialysis = false): MeldResult {
  const bili = Math.max(1.0, bilirubinMgDl);
  const cr = onDialysis ? 4.0 : Math.min(4.0, Math.max(1.0, creatinineMgDl));
  const inrVal = Math.max(1.0, inr);
  const rawMeld = 3.78 * Math.log(bili) + 11.2 * Math.log(inrVal) + 9.57 * Math.log(cr) + 6.43;
  const meld = Math.min(40, Math.max(6, Math.round(rawMeld)));

  const na = Math.min(137, Math.max(125, sodiumMeqL));
  const meldNa = meld > 11
    ? Math.min(40, Math.max(6, Math.round(meld + 1.32 * (137 - na) - 0.033 * meld * (137 - na))))
    : meld;

  return {
    meld,
    meldNa,
    tone: meldNa < 15 ? 'emerald' : meldNa < 25 ? 'amber' : 'rose',
    reference: 'UNOS/OPTN MELD & MELD-Na (2016)',
  };
}

/* =====================================================================
   5. Lipids: Sampson-NIH (2020) LDL-C vs Friedewald
   ===================================================================== */
export interface LipidCompareResult {
  nonHdl: number;
  friedewaldLdl: number | null;
  sampsonLdl: number;
  reference: string;
}

export function calculateSampsonLdl(totalChol: number, hdl: number, triglycerides: number): LipidCompareResult {
  const tc = Math.max(0, totalChol);
  const h = Math.max(0, hdl);
  const tg = Math.max(0, triglycerides);
  const nonHdl = round(tc - h, 1);

  const friedewaldLdl = tg < 400 ? round(tc - h - tg / 5, 1) : null;
  // Sampson-NIH Equation (2020), JAMA Cardiology
  const sampson =
    tc / 0.948 -
    h / 0.971 -
    (tg / 8.56 + (tg * nonHdl) / 2140 - (tg * tg) / 16100) -
    9.44;

  return {
    nonHdl,
    friedewaldLdl,
    sampsonLdl: round(Math.max(0, sampson), 1),
    reference: 'Sampson M et al. JAMA Cardiol 2020;5(5):540–548 (NIH Equation 2)',
  };
}

/* =====================================================================
   6. Hematology: Ganzoni Iron Deficit Formula
   ===================================================================== */
export interface GanzoniResult {
  ironDeficitMg: number;
  storesMg: number;
  hbDeficitGDl: number;
  reference: string;
}

export function calculateGanzoniIronDeficit(weightKg: number, currentHbGDl: number, targetHbGDl = 13.0): GanzoniResult {
  const w = Math.max(1, weightKg);
  const storesMg = w >= 35 ? 500 : round(w * 15, 0);
  const hbDeficitGDl = round(Math.max(0, targetHbGDl - currentHbGDl), 2);
  const ironDeficitMg = round(w * hbDeficitGDl * 2.4 + storesMg, 0);
  return {
    ironDeficitMg,
    storesMg,
    hbDeficitGDl,
    reference: 'Ganzoni AM. Schweiz Med Wochenschr 1970;100(7):301–303',
  };
}

/* =====================================================================
   7. Renal Dialysis Load & Protein Catabolic Rate (nPNA / PCR)
   ===================================================================== */
export interface DialysisLoadResult {
  proteinTargetG: [number, number];
  kcalTarget: [number, number];
  potassiumCapMg: number;
  phosphorusCapMg: number;
  sodiumCapMg: number;
  fluidCapMl: number;
  nPnaGPerKg: number | null;
  reference: string;
}

export function calculateDialysisTargets(params: {
  modality: 'hd' | 'pd';
  weightKg: number;
  urineOutputMl: number;
  urineUreaNitrogenG24h?: number | null; // for PCR/nPNA estimation: 6.25 * (UUN + 0.031 * weight)
}): DialysisLoadResult {
  const w = Math.max(1, params.weightKg);
  const isPd = params.modality === 'pd';
  const proteinLow = round(w * (isPd ? 1.2 : 1.1), 0);
  const proteinHigh = round(w * (isPd ? 1.3 : 1.2), 0);
  const kcalLow = round(w * 25, 0);
  const kcalHigh = round(w * 35, 0);

  const uun = params.urineUreaNitrogenG24h;
  const nPnaGPerKg =
    uun && uun > 0 ? round((6.25 * (uun + 0.031 * w)) / w, 2) : null;

  return {
    proteinTargetG: [proteinLow, proteinHigh],
    kcalTarget: [kcalLow, kcalHigh],
    potassiumCapMg: isPd ? 3000 : 2000,
    phosphorusCapMg: 900,
    sodiumCapMg: 2000,
    fluidCapMl: isPd
      ? Math.round(params.urineOutputMl + 1000)
      : Math.round(params.urineOutputMl + 750),
    nPnaGPerKg,
    reference: 'KDOQI Clinical Practice Guideline for Nutrition in CKD (2020)',
  };
}
