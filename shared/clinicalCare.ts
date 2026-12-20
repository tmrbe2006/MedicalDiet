/**
 * Phase 1 Clinical Care Engine (Pure TypeScript, Zero Dependencies)
 * - Malnutrition Screening & Diagnosis: NRS-2002 (ESPEN), MUST, MNA-SF, GLIM Criteria
 * - Refeeding Syndrome Risk & Ramp Plan (NICE CG32 / ASPEN 2020)
 * - Enteral Nutrition (EN) Tube-Feeding Calculator
 * - Parenteral Nutrition (TPN/PPN) Calculator (GIR, NPC:N, Osmolarity, Line Access)
 */
import { round } from './clinicalEngine.ts';

export type SeverityTone = 'emerald' | 'amber' | 'rose' | 'sky';

/* =====================================================================
   1. NRS-2002 (Kondrup et al., Clin Nutr 2003 — ESPEN Recommended)
   ===================================================================== */
export interface Nrs2002Input {
  ageYears: number;
  bmi: number | null;
  weightLossOver3Mo: boolean;
  reducedIntakeLastWeek: boolean;
  severelyIll: boolean;
  /** 0 = Normal, 1 = Mild (>5% loss in 3mo or 50-75% intake), 2 = Moderate (>5% in 2mo / BMI 18.5-20.5 / 25-50% intake), 3 = Severe (>5% in 1mo or >15% in 3mo / BMI<18.5 / 0-25% intake) */
  nutritionScore: 0 | 1 | 2 | 3;
  /** 0 = Normal, 1 = Mild (hip fracture/chronic disease), 2 = Moderate (major abdominal surgery/stroke/pneumonia), 3 = Severe (head injury/BMT/ICU APACHE>10) */
  diseaseSeverityScore: 0 | 1 | 2 | 3;
}

export interface Nrs2002Result {
  initialScreenPositive: boolean;
  ageBonus: 0 | 1;
  totalScore: number;
  atRisk: boolean;
  tone: SeverityTone;
  labelAr: string;
  labelEn: string;
  actionAr: string;
  actionEn: string;
  reference: string;
}

export function calculateNrs2002(input: Nrs2002Input): Nrs2002Result {
  const initialScreenPositive = Boolean(
    (input.bmi !== null && input.bmi < 20.5) ||
    input.weightLossOver3Mo ||
    input.reducedIntakeLastWeek ||
    input.severelyIll
  );
  const ageBonus: 0 | 1 = input.ageYears >= 70 ? 1 : 0;
  const totalScore = Math.min(7, input.nutritionScore + input.diseaseSeverityScore + ageBonus);
  const atRisk = totalScore >= 3;

  return {
    initialScreenPositive,
    ageBonus,
    totalScore,
    atRisk,
    tone: totalScore >= 5 ? 'rose' : atRisk ? 'amber' : 'emerald',
    labelAr: totalScore >= 5 ? 'خطر سوء تغذية مرتفع جداً' : atRisk ? 'معرّض لخطر سوء التغذية (≥3)' : 'خطر منخفض (<3)',
    labelEn: totalScore >= 5 ? 'High Nutritional Risk (≥5)' : atRisk ? 'Nutritionally at Risk (≥3)' : 'Low Risk (<3)',
    actionAr: atRisk
      ? 'ابدأ خطة دعم غذائي علاجية فورية مع تقييم أخصائي تغذية ومتابعة يومية للمآخوذ والوزن.'
      : 'أعد الفحص أسبوعياً أثناء الإقامة بالمستشفى، أو حضّر خطة وقائية قبل العمليات الكبرى.',
    actionEn: atRisk
      ? 'Initiate formal nutrition care plan with dietitian assessment and daily intake monitoring.'
      : 'Rescreen weekly while hospitalized; prepare preventive plan before major surgery.',
    reference: 'Kondrup J et al. Clin Nutr 2003;22(4):415–421 (ESPEN NRS-2002)',
  };
}

/* =====================================================================
   2. MUST (BAPEN Malnutrition Universal Screening Tool)
   ===================================================================== */
export interface MustInput {
  bmi: number;
  unplannedWeightLossPct: number; // over past 3-6 months
  acuteDiseaseNoIntake5Days: boolean;
}

export interface MustResult {
  bmiScore: 0 | 1 | 2;
  weightLossScore: 0 | 1 | 2;
  acuteDiseaseScore: 0 | 2;
  totalScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  tone: SeverityTone;
  labelAr: string;
  labelEn: string;
  actionAr: string;
  actionEn: string;
  reference: string;
}

export function calculateMust(input: MustInput): MustResult {
  const bmiScore: 0 | 1 | 2 = input.bmi > 20 ? 0 : input.bmi >= 18.5 ? 1 : 2;
  const weightLossScore: 0 | 1 | 2 =
    input.unplannedWeightLossPct < 5 ? 0 : input.unplannedWeightLossPct <= 10 ? 1 : 2;
  const acuteDiseaseScore: 0 | 2 = input.acuteDiseaseNoIntake5Days ? 2 : 0;
  const totalScore = bmiScore + weightLossScore + acuteDiseaseScore;

  const riskLevel = totalScore >= 2 ? 'high' : totalScore === 1 ? 'medium' : 'low';
  return {
    bmiScore,
    weightLossScore,
    acuteDiseaseScore,
    totalScore,
    riskLevel,
    tone: riskLevel === 'high' ? 'rose' : riskLevel === 'medium' ? 'amber' : 'emerald',
    labelAr: riskLevel === 'high' ? 'خطر مرتفع (≥2)' : riskLevel === 'medium' ? 'خطر متوسط (1)' : 'خطر منخفض (0)',
    labelEn: riskLevel === 'high' ? 'High Risk (≥2)' : riskLevel === 'medium' ? 'Medium Risk (1)' : 'Low Risk (0)',
    actionAr:
      riskLevel === 'high'
        ? 'العلاج الفوري: تحويل لأخصائي تغذية، تحسين المحتوى الغذائي ومراقبة أسبوعية/يومية.'
        : riskLevel === 'medium'
          ? 'المراقبة: توثيق المآخوذ الغذائي لثلاثة أيام وإعادة التقييم خلال شهر.'
          : 'رعاية روتينية: إعادة الفحص أسبوعياً بالمستشفى أو شهرياً بالعيادة.',
    actionEn:
      riskLevel === 'high'
        ? 'Treat: Refer to dietitian, optimize/supplement intake, review weekly to monthly.'
        : riskLevel === 'medium'
          ? 'Observe: Document 3-day food intake; repeat screening in 1 month (or weekly inpatient).'
          : 'Routine care: Repeat screening weekly (hospital) or monthly/annually (community).',
    reference: 'BAPEN Malnutrition Advisory Group (MUST, 2003/2023)',
  };
}

/* =====================================================================
   3. MNA-SF (Mini Nutritional Assessment — Short Form, 0–14)
   ===================================================================== */
export interface MnaSfInput {
  /** A: Food intake decline over 3mo (0=severe, 1=moderate, 2=none) */
  foodIntake: 0 | 1 | 2;
  /** B: Weight loss last 3mo (0=>3kg, 1=unknown, 2=1-3kg, 3=none) */
  weightLoss: 0 | 1 | 2 | 3;
  /** C: Mobility (0=bed/chair, 1=able to get out but stays in, 2=goes out) */
  mobility: 0 | 1 | 2;
  /** D: Psychological stress or acute disease past 3mo (0=yes, 2=no) */
  stressOrDisease: 0 | 2;
  /** E: Neuropsychological problems (0=severe dementia/depression, 1=mild dementia, 2=none) */
  neuropsych: 0 | 1 | 2;
  /** F: BMI (0=<19, 1=19-<21, 2=21-<23, 3=>=23) OR Calf Circumference (0=<31, 3=>=31) */
  bmiOrCc: 0 | 1 | 2 | 3;
}

export interface MnaSfResult {
  totalScore: number;
  status: 'normal' | 'at_risk' | 'malnourished';
  tone: SeverityTone;
  labelAr: string;
  labelEn: string;
  reference: string;
}

export function calculateMnaSf(input: MnaSfInput): MnaSfResult {
  const totalScore =
    input.foodIntake +
    input.weightLoss +
    input.mobility +
    input.stressOrDisease +
    input.neuropsych +
    input.bmiOrCc;
  const status = totalScore >= 12 ? 'normal' : totalScore >= 8 ? 'at_risk' : 'malnourished';
  return {
    totalScore,
    status,
    tone: status === 'normal' ? 'emerald' : status === 'at_risk' ? 'amber' : 'rose',
    labelAr:
      status === 'normal'
        ? 'حالة تغذوية طبيعية (12–14)'
        : status === 'at_risk'
          ? 'معرّض لخطر سوء التغذية (8–11)'
          : 'سوء تغذية فعلي (0–7)',
    labelEn:
      status === 'normal'
        ? 'Normal Nutritional Status (12–14)'
        : status === 'at_risk'
          ? 'At Risk of Malnutrition (8–11)'
          : 'Malnourished (0–7)',
    reference: 'Kaiser MJ et al. J Nutr Health Aging 2009;13(9):782–788 (MNA-SF)',
  };
}

/* =====================================================================
   4. GLIM Criteria (Global Leadership Initiative on Malnutrition, 2019)
   ===================================================================== */
export interface GlimInput {
  ageYears: number;
  asianPopulation?: boolean;
  bmi: number;
  weightLossPct: number;
  weightLossWindow: 'within_6m' | 'over_6m';
  reducedMuscleMass: 'none' | 'mild_moderate' | 'severe';
  reducedIntakeOrAssimilation: boolean;
  inflammationBurden: boolean;
}

export interface GlimResult {
  phenotypicPositive: boolean;
  etiologicPositive: boolean;
  diagnosed: boolean;
  stage: 'none' | 'stage_1_moderate' | 'stage_2_severe';
  phenotypicReasonsAr: string[];
  phenotypicReasonsEn: string[];
  tone: SeverityTone;
  labelAr: string;
  labelEn: string;
  reference: string;
}

export function evaluateGlim(input: GlimInput): GlimResult {
  const isOlder = input.ageYears >= 70;
  const modBmiCutoff = input.asianPopulation ? (isOlder ? 20.0 : 18.5) : isOlder ? 22.0 : 20.0;
  const sevBmiCutoff = input.asianPopulation ? 17.0 : isOlder ? 20.0 : 18.5;

  let modWl = false;
  let sevWl = false;
  if (input.weightLossWindow === 'within_6m') {
    if (input.weightLossPct > 10) sevWl = true;
    else if (input.weightLossPct >= 5) modWl = true;
  } else {
    if (input.weightLossPct > 20) sevWl = true;
    else if (input.weightLossPct >= 10) modWl = true;
  }

  const modBmi = input.bmi < modBmiCutoff;
  const sevBmi = input.bmi < sevBmiCutoff;
  const modMuscle = input.reducedMuscleMass === 'mild_moderate';
  const sevMuscle = input.reducedMuscleMass === 'severe';

  const phenotypicReasonsAr: string[] = [];
  const phenotypicReasonsEn: string[] = [];
  if (sevWl || modWl) {
    phenotypicReasonsAr.push(sevWl ? 'فقدان وزن شديد غير مقصود' : 'فقدان وزن متوسط غير مقصود');
    phenotypicReasonsEn.push(sevWl ? 'Severe unintentional weight loss' : 'Moderate unintentional weight loss');
  }
  if (sevBmi || modBmi) {
    phenotypicReasonsAr.push(`انخفاض BMI (${round(input.bmi, 1)} < ${sevBmi ? sevBmiCutoff : modBmiCutoff})`);
    phenotypicReasonsEn.push(`Low BMI (${round(input.bmi, 1)} < ${sevBmi ? sevBmiCutoff : modBmiCutoff})`);
  }
  if (sevMuscle || modMuscle) {
    phenotypicReasonsAr.push(sevMuscle ? 'نقص شديد في الكتلة العضلية' : 'نقص بسيط/متوسط في الكتلة العضلية');
    phenotypicReasonsEn.push(sevMuscle ? 'Severe reduced muscle mass' : 'Mild–moderate reduced muscle mass');
  }

  const phenotypicPositive = modWl || sevWl || modBmi || sevBmi || modMuscle || sevMuscle;
  const etiologicPositive = input.reducedIntakeOrAssimilation || input.inflammationBurden;
  const diagnosed = phenotypicPositive && etiologicPositive;

  let stage: GlimResult['stage'] = 'none';
  if (diagnosed) {
    stage = sevWl || sevBmi || sevMuscle ? 'stage_2_severe' : 'stage_1_moderate';
  }

  return {
    phenotypicPositive,
    etiologicPositive,
    diagnosed,
    stage,
    phenotypicReasonsAr,
    phenotypicReasonsEn,
    tone: stage === 'stage_2_severe' ? 'rose' : stage === 'stage_1_moderate' ? 'amber' : 'emerald',
    labelAr:
      stage === 'stage_2_severe'
        ? 'سوء تغذية شديد — المرحلة 2 (GLIM)'
        : stage === 'stage_1_moderate'
          ? 'سوء تغذية متوسط — المرحلة 1 (GLIM)'
          : 'لا يستوفي معايير تشخيص سوء التغذية (GLIM)',
    labelEn:
      stage === 'stage_2_severe'
        ? 'Severe Malnutrition — Stage 2 (GLIM)'
        : stage === 'stage_1_moderate'
          ? 'Moderate Malnutrition — Stage 1 (GLIM)'
          : 'Does Not Meet GLIM Malnutrition Criteria',
    reference: 'Cederholm T et al. Clin Nutr 2019;38(1):1–9 (GLIM Consensus)',
  };
}

/* =====================================================================
   5. Refeeding Syndrome Risk (NICE CG32 / ASPEN Consensus 2020)
   ===================================================================== */
export interface RefeedingInput {
  weightKg: number;
  bmi: number;
  weightLossPct3to6m: number;
  minimalIntakeDays: number;
  lowBaselineElectrolytes: boolean; // K, PO4, or Mg low before feeding
  alcoholOrMedRisk: boolean; // Alcohol abuse, insulin, chemo, antacids, diuretics
}

export interface RefeedingResult {
  riskLevel: 'low' | 'moderate' | 'high' | 'extreme';
  tone: SeverityTone;
  labelAr: string;
  labelEn: string;
  day1to2KcalPerKg: string;
  day1to2KcalRange: [number, number];
  thiaminPlanAr: string;
  thiaminPlanEn: string;
  monitoringAr: string[];
  monitoringEn: string[];
  reference: string;
}

export function assessRefeedingRisk(input: RefeedingInput): RefeedingResult {
  const majorCount =
    (input.bmi < 16 ? 1 : 0) +
    (input.weightLossPct3to6m > 15 ? 1 : 0) +
    (input.minimalIntakeDays >= 10 ? 1 : 0) +
    (input.lowBaselineElectrolytes ? 1 : 0);

  const minorCount =
    (input.bmi >= 16 && input.bmi < 18.5 ? 1 : 0) +
    (input.weightLossPct3to6m > 10 && input.weightLossPct3to6m <= 15 ? 1 : 0) +
    (input.minimalIntakeDays >= 5 && input.minimalIntakeDays < 10 ? 1 : 0) +
    (input.alcoholOrMedRisk ? 1 : 0);

  let riskLevel: RefeedingResult['riskLevel'] = 'low';
  if (input.bmi < 14 || input.minimalIntakeDays >= 15) riskLevel = 'extreme';
  else if (majorCount >= 1 || minorCount >= 2) riskLevel = 'high';
  else if (minorCount === 1) riskLevel = 'moderate';

  const w = Math.max(1, input.weightKg);
  const kcalPerKgBounds: Record<RefeedingResult['riskLevel'], [number, number]> = {
    extreme: [5, 5],
    high: [10, 10],
    moderate: [15, 20],
    low: [25, 30],
  };
  const [lo, hi] = kcalPerKgBounds[riskLevel];

  return {
    riskLevel,
    tone: riskLevel === 'extreme' || riskLevel === 'high' ? 'rose' : riskLevel === 'moderate' ? 'amber' : 'emerald',
    labelAr:
      riskLevel === 'extreme'
        ? 'خطر فائق لإعادة التغذية (Extreme Risk)'
        : riskLevel === 'high'
          ? 'خطر مرتفع لإعادة التغذية (High Risk)'
          : riskLevel === 'moderate'
            ? 'خطر متوسط لإعادة التغذية (Moderate Risk)'
            : 'خطر منخفض لإعادة التغذية (Low Risk)',
    labelEn:
      riskLevel === 'extreme'
        ? 'Extreme Refeeding Risk'
        : riskLevel === 'high'
          ? 'High Refeeding Risk'
          : riskLevel === 'moderate'
            ? 'Moderate Refeeding Risk'
            : 'Low Refeeding Risk',
    day1to2KcalPerKg: lo === hi ? `≤ ${lo} kcal/kg/d` : `${lo}–${hi} kcal/kg/d`,
    day1to2KcalRange: [round(w * lo, 0), round(w * hi, 0)],
    thiaminPlanAr:
      riskLevel === 'low'
        ? 'جرعة قياسية يومية (1.2–1.5 mg/day) ضمن الفيتامينات المتعددة.'
        : 'ثيامين (B1) 200–300 mg/يوم قبل بدء التغذية بـ 30 دقيقة ثم 100 mg/يوم لمدة 5–7 أيام.',
    thiaminPlanEn:
      riskLevel === 'low'
        ? 'Standard daily thiamin (1.2–1.5 mg/d) in multivitamin.'
        : 'Thiamin 200–300 mg/d ≥30 min before feeding, then 100 mg/d × 5–7 days.',
    monitoringAr:
      riskLevel === 'low'
        ? ['متابعة روتينية للوزن والأملاح حسب الحالة السريرية.']
        : [
            'قياس البوتاسيوم (K)، الفوسفور (PO4)، والمغنيسيوم (Mg) يومياً أول 3 أيام (أو كل 12 ساعة في الخطر الفائق).',
            'رفع السعرات تدريجياً بمقدار 33% من الهدف كل 1–2 يوم مع استقرار الإلكتروليتات.',
            'تقييد الصوديوم والسوائل مبدئياً لمنع احتباس السوائل وفشل القلب.',
          ],
    monitoringEn:
      riskLevel === 'low'
        ? ['Routine weight and electrolyte monitoring per clinical course.']
        : [
            'Check K, PO4, Mg daily for first 3 days (q12h if extreme risk).',
            'Advance calories by ~33% of goal every 1–2 days only if electrolytes stay stable.',
            'Avoid aggressive fluid/sodium overload to prevent edema and cardiac strain.',
          ],
    reference: 'NICE CG32 (2006/2017); da Silva JSV et al. ASPEN Consensus, Nutr Clin Pract 2020;35:178–195',
  };
}

/* =====================================================================
   6. Enteral Nutrition (EN) Tube-Feeding Catalog & Calculator
   ===================================================================== */
export interface EnteralFormulaSpec {
  id: string;
  nameAr: string;
  nameEn: string;
  kcalPerMl: number;
  proteinGPerL: number;
  carbGPerL: number;
  fatGPerL: number;
  freeWaterPct: number; // % of volume that is free water
  fiberGPerL: number;
  osmolalityMOsmKg: number;
  indicationAr: string;
  indicationEn: string;
}

export const ENTERAL_FORMULAS: EnteralFormulaSpec[] = [
  {
    id: 'std_1_0',
    nameAr: 'قياسية متوازنة (1.0 kcal/mL)',
    nameEn: 'Standard Isotonic (1.0 kcal/mL)',
    kcalPerMl: 1.0, proteinGPerL: 40, carbGPerL: 136, fatGPerL: 34, freeWaterPct: 84, fiberGPerL: 0, osmolalityMOsmKg: 300,
    indicationAr: 'أغلب مرضى المستشفى بوظيفة هضمية سليمة',
    indicationEn: 'Most hospitalized patients with intact GI function',
  },
  {
    id: 'std_fiber_1_0',
    nameAr: 'قياسية غنية بالألياف (1.0 kcal/mL)',
    nameEn: 'Standard with Fiber (1.0 kcal/mL)',
    kcalPerMl: 1.0, proteinGPerL: 40, carbGPerL: 140, fatGPerL: 34, freeWaterPct: 84, fiberGPerL: 14, osmolalityMOsmKg: 310,
    indicationAr: 'التغذية طويلة المدى ودعم حركة الأمعاء',
    indicationEn: 'Long-term EN and bowel regularity support',
  },
  {
    id: 'hp_1_2',
    nameAr: 'عالية البروتين (1.2 kcal/mL)',
    nameEn: 'High-Protein Formula (1.2 kcal/mL)',
    kcalPerMl: 1.2, proteinGPerL: 65, carbGPerL: 145, fatGPerL: 39, freeWaterPct: 81, fiberGPerL: 10, osmolalityMOsmKg: 420,
    indicationAr: 'العناية المركزة، الجروح، الحروق وما بعد الجراحة',
    indicationEn: 'ICU, wound healing, burns, post-operative stress',
  },
  {
    id: 'dense_1_5',
    nameAr: 'مركّزة السعرات (1.5 kcal/mL)',
    nameEn: 'Energy-Dense (1.5 kcal/mL)',
    kcalPerMl: 1.5, proteinGPerL: 62, carbGPerL: 185, fatGPerL: 58, freeWaterPct: 77, fiberGPerL: 12, osmolalityMOsmKg: 490,
    indicationAr: 'مرضى تقييد السوائل أو صعوبة تحمل الحجم الكبير',
    indicationEn: 'Fluid restriction or poor volume tolerance',
  },
  {
    id: 'dense_2_0',
    nameAr: 'فائقة التركيز (2.0 kcal/mL)',
    nameEn: 'Very High-Density (2.0 kcal/mL)',
    kcalPerMl: 2.0, proteinGPerL: 84, carbGPerL: 215, fatGPerL: 90, freeWaterPct: 70, fiberGPerL: 0, osmolalityMOsmKg: 650,
    indicationAr: 'فشل القلب/تقييد شديد للسوائل (أضف ماء شطف كافياً)',
    indicationEn: 'Severe fluid restriction (monitor free water closely)',
  },
  {
    id: 'diabetic_1_2',
    nameAr: 'مخصصة لمرضى السكري (1.2 kcal/mL)',
    nameEn: 'Glycemic-Control / Diabetic (1.2 kcal/mL)',
    kcalPerMl: 1.2, proteinGPerL: 60, carbGPerL: 112, fatGPerL: 54, freeWaterPct: 81, fiberGPerL: 15, osmolalityMOsmKg: 410,
    indicationAr: 'مرضى السكري أو فرط سكر الدم بالـ ICU (أقل كارب + MUFA)',
    indicationEn: 'Diabetes / stress hyperglycemia (lower CHO, higher MUFA)',
  },
  {
    id: 'renal_1_8',
    nameAr: 'مخصصة للكلى (1.8 kcal/mL — K/PO4 منخفض)',
    nameEn: 'Renal Dialysis/CKD (1.8 kcal/mL)',
    kcalPerMl: 1.8, proteinGPerL: 81, carbGPerL: 180, fatGPerL: 86, freeWaterPct: 71, fiberGPerL: 0, osmolalityMOsmKg: 610,
    indicationAr: 'الفشل الكلوي المزمن أو الغسيل مع تقييد البوتاسيوم والفوسفور',
    indicationEn: 'CKD / Dialysis requiring reduced K, PO4, and fluid volume',
  },
  {
    id: 'peptide_1_5',
    nameAr: 'ببتيدية سهلة الامتصاص (1.5 kcal/mL)',
    nameEn: 'Semi-Elemental / Peptide (1.5 kcal/mL)',
    kcalPerMl: 1.5, proteinGPerL: 68, carbGPerL: 177, fatGPerL: 56, freeWaterPct: 77, fiberGPerL: 0, osmolalityMOsmKg: 540,
    indicationAr: 'سوء الامتصاص، التهاب البنكرياس الحاد، أو الإسهال المزمن',
    indicationEn: 'Malabsorption, acute pancreatitis, or refractory diarrhea',
  },
];

export type EnDeliveryMode = 'continuous' | 'cyclic' | 'bolus';

export interface EnteralCalcInput {
  formulaId: string;
  targetKcal: number;
  targetProteinG: number;
  targetFluidMl: number;
  mode: EnDeliveryMode;
  hoursPerDay: number; // for continuous (24) or cyclic (e.g., 16, 12)
  bolusFeedsPerDay: number; // e.g. 5 or 6
}

export interface EnteralCalcResult {
  formula: EnteralFormulaSpec;
  totalVolumeMl: number;
  rateLabel: string;
  rateValue: number;
  deliveredKcal: number;
  deliveredProteinG: number;
  deliveredCarbG: number;
  deliveredFatG: number;
  deliveredFiberG: number;
  freeWaterFromFormulaMl: number;
  recommendedWaterFlushMl: number;
  waterFlushPer6hMl: number;
  kcalAdequacyPct: number;
  proteinAdequacyPct: number;
  proteinGapG: number;
}

export function calculateEnteralRegimen(input: EnteralCalcInput): EnteralCalcResult {
  const formula = ENTERAL_FORMULAS.find((f) => f.id === input.formulaId) ?? ENTERAL_FORMULAS[0];
  const rawVolMl = input.targetKcal / formula.kcalPerMl;
  // Round to nearest practical 25 mL
  const totalVolumeMl = Math.max(0, Math.round(rawVolMl / 25) * 25);

  let rateValue = 0;
  let rateLabel = '';
  if (input.mode === 'bolus') {
    const feeds = Math.max(1, Math.min(10, Math.round(input.bolusFeedsPerDay)));
    rateValue = Math.round(totalVolumeMl / feeds);
    rateLabel = `${rateValue} mL × ${feeds}/day`;
  } else {
    const hrs = input.mode === 'continuous' ? 24 : Math.max(4, Math.min(23, input.hoursPerDay));
    rateValue = round(totalVolumeMl / hrs, 0);
    rateLabel = `${rateValue} mL/hr × ${hrs} hr`;
  }

  const liters = totalVolumeMl / 1000;
  const deliveredKcal = round(totalVolumeMl * formula.kcalPerMl, 0);
  const deliveredProteinG = round(liters * formula.proteinGPerL, 1);
  const deliveredCarbG = round(liters * formula.carbGPerL, 1);
  const deliveredFatG = round(liters * formula.fatGPerL, 1);
  const deliveredFiberG = round(liters * formula.fiberGPerL, 1);
  const freeWaterFromFormulaMl = round(totalVolumeMl * (formula.freeWaterPct / 100), 0);
  const recommendedWaterFlushMl = Math.max(0, round(input.targetFluidMl - freeWaterFromFormulaMl, 0));
  const waterFlushPer6hMl = Math.round(recommendedWaterFlushMl / 4 / 10) * 10;

  return {
    formula,
    totalVolumeMl,
    rateLabel,
    rateValue,
    deliveredKcal,
    deliveredProteinG,
    deliveredCarbG,
    deliveredFatG,
    deliveredFiberG,
    freeWaterFromFormulaMl,
    recommendedWaterFlushMl,
    waterFlushPer6hMl,
    kcalAdequacyPct: input.targetKcal > 0 ? round((deliveredKcal / input.targetKcal) * 100, 0) : 0,
    proteinAdequacyPct: input.targetProteinG > 0 ? round((deliveredProteinG / input.targetProteinG) * 100, 0) : 0,
    proteinGapG: round(input.targetProteinG - deliveredProteinG, 1),
  };
}

/* =====================================================================
   7. Parenteral Nutrition (TPN / PPN) Calculator
   ===================================================================== */
export interface ParenteralInput {
  weightKg: number;
  totalVolumeL: number;
  dextroseG: number; // 3.4 kcal/g monohydrate
  aminoAcidG: number; // 4.0 kcal/g (N = aa / 6.25)
  lipidG: number; // 10.0 kcal/g (20% emulsion incl. glycerol)
  infusionHours: number; // typically 24 hr
  naMeq?: number;
  kMeq?: number;
  caMeq?: number;
  mgMeq?: number;
  po4Mmol?: number;
}

export interface ParenteralResult {
  dextroseKcal: number;
  aminoAcidKcal: number;
  lipidKcal: number;
  totalKcal: number;
  kcalPerKg: number;
  nonProteinKcal: number;
  nitrogenG: number;
  npcToNRatio: number;
  dextrosePct: number;
  proteinPct: number;
  lipidPct: number;
  proteinGPerKg: number;
  lipidGPerKg: number;
  girMgKgMin: number; // Glucose Infusion Rate (mg/kg/min)
  estimatedOsmolarity: number; // mOsm/L
  accessRoute: 'peripheral' | 'central';
  rateMlPerHr: number;
  alertsAr: string[];
  alertsEn: string[];
  reference: string;
}

export function calculateParenteralNutrition(input: ParenteralInput): ParenteralResult {
  const w = Math.max(1, input.weightKg);
  const volL = Math.max(0.25, input.totalVolumeL);
  const hrs = Math.max(1, input.infusionHours);

  const dextroseKcal = round(input.dextroseG * 3.4, 0);
  const aminoAcidKcal = round(input.aminoAcidG * 4.0, 0);
  const lipidKcal = round(input.lipidG * 10.0, 0);
  const totalKcal = dextroseKcal + aminoAcidKcal + lipidKcal;
  const nonProteinKcal = dextroseKcal + lipidKcal;
  const nitrogenG = round(input.aminoAcidG / 6.25, 2);
  const npcToNRatio = nitrogenG > 0 ? round(nonProteinKcal / nitrogenG, 0) : 0;

  // GIR (mg/kg/min) = (dextrose g * 1000) / (weight kg * infusionHours * 60)
  const girMgKgMin = round((input.dextroseG * 1000) / (w * hrs * 60), 2);

  // ASPEN Osmolarity estimation (mOsm/L):
  // (Dex g/L * 5) + (AA g/L * 10) + (Lipid g/L * 1.5) + ((Na+K+Ca+Mg mEq/L) * 2) + (PO4 mmol/L * 2)
  const electrolytesMeq = (input.naMeq ?? 0) + (input.kMeq ?? 0) + (input.caMeq ?? 0) + (input.mgMeq ?? 0);
  const estimatedOsmolarity = round(
    (input.dextroseG / volL) * 5 +
      (input.aminoAcidG / volL) * 10 +
      (input.lipidG / volL) * 1.5 +
      ((electrolytesMeq / volL) * 2) +
      (((input.po4Mmol ?? 0) / volL) * 2),
    0
  );

  const accessRoute = estimatedOsmolarity > 900 ? 'central' : 'peripheral';
  const lipidGPerKg = round(input.lipidG / w, 2);
  const proteinGPerKg = round(input.aminoAcidG / w, 2);

  const alertsAr: string[] = [];
  const alertsEn: string[] = [];
  if (accessRoute === 'central') {
    alertsAr.push(`الأسمولية المقدّرة (${estimatedOsmolarity} mOsm/L) > 900: يلزم خط وريدي مركزي (CVC / PICC).`);
    alertsEn.push(`Estimated osmolarity (${estimatedOsmolarity} mOsm/L) > 900: Central venous access required (CVC / PICC).`);
  }
  if (girMgKgMin > 5) {
    alertsAr.push(`معدل ضخ الجلوكوز (GIR = ${girMgKgMin} mg/kg/min) مرتفع (>5): يزيد خطر ارتفاع السكر والكبد الدهني.`);
    alertsEn.push(`GIR (${girMgKgMin} mg/kg/min) exceeds 5 mg/kg/min: risk of hyperglycemia and hepatic steatosis.`);
  }
  if (lipidGPerKg > 1.5) {
    alertsAr.push(`جرعة الدهون (${lipidGPerKg} g/kg/d) مرتفعة (>1.5 g/kg/d): راقب الدهون الثلاثية (TG < 400 mg/dL).`);
    alertsEn.push(`Lipid dose (${lipidGPerKg} g/kg/d) > 1.5 g/kg/d: monitor serum triglycerides (<400 mg/dL).`);
  }
  if (proteinGPerKg > 2.5) {
    alertsAr.push(`جرعة البروتين/الأحماض الأمينية (${proteinGPerKg} g/kg/d) مرتفعة جداً.`);
    alertsEn.push(`Amino acid dose (${proteinGPerKg} g/kg/d) is very high (>2.5 g/kg/d).`);
  }

  return {
    dextroseKcal,
    aminoAcidKcal,
    lipidKcal,
    totalKcal,
    kcalPerKg: round(totalKcal / w, 1),
    nonProteinKcal,
    nitrogenG,
    npcToNRatio,
    dextrosePct: totalKcal > 0 ? round((dextroseKcal / totalKcal) * 100, 0) : 0,
    proteinPct: totalKcal > 0 ? round((aminoAcidKcal / totalKcal) * 100, 0) : 0,
    lipidPct: totalKcal > 0 ? round((lipidKcal / totalKcal) * 100, 0) : 0,
    proteinGPerKg,
    lipidGPerKg,
    girMgKgMin,
    estimatedOsmolarity,
    accessRoute,
    rateMlPerHr: round((volL * 1000) / hrs, 0),
    alertsAr,
    alertsEn,
    reference: 'ASPEN Parenteral Nutrition Safety Consensus Recommendations (JPEN 2014/2020)',
  };
}
