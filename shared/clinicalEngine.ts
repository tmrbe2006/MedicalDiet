/**
 * Medical Diet Calculator Professional
 * Shared Scientific Clinical Nutrition Calculation Engine
 * Pure ES6+/TypeScript — zero database or UI dependencies.
 * Used identically by Node.js backend, React frontend, Cloudflare Workers, and scientific test suite.
 */

export type Gender = 'male' | 'female';
export type ActivityKey =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'very_active'
  | 'extra_active';

export type WeightGoal = 'loss' | 'maintain' | 'gain';

export type EnergyEquationId =
  | 'mifflin_st_jeor'
  | 'harris_benedict_original'
  | 'harris_benedict_revised'
  | 'who_fao_unu'
  | 'schofield'
  | 'owen'
  | 'katch_mcardle'
  | 'cunningham';

export interface BilingualText {
  en: string;
  ar: string;
}

// ---------- Unit Conversions (NIST / BIPM SI Exact Factors) ----------
export const KG_TO_LB = 2.2046226218;
export const IN_TO_CM = 2.54;
export const KCAL_TO_KJ = 4.184; // Thermochemical calorie

export function kgToLb(kg: number): number {
  return kg * KG_TO_LB;
}
export function lbToKg(lb: number): number {
  return lb / KG_TO_LB;
}
export function cmToIn(cm: number): number {
  return cm / IN_TO_CM;
}
export function inToCm(inches: number): number {
  return inches * IN_TO_CM;
}
export function kcalToKj(kcal: number): number {
  return kcal * KCAL_TO_KJ;
}
export function kjToKcal(kj: number): number {
  return kj / KCAL_TO_KJ;
}
export function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

// ---------- Activity Multipliers (FAO/WHO/UNU & AND) ----------
export interface ActivityFactorSpec {
  key: ActivityKey;
  factor: number;
  label: BilingualText;
  description: BilingualText;
}

export const ACTIVITY_FACTORS: ActivityFactorSpec[] = [
  {
    key: 'sedentary',
    factor: 1.2,
    label: { en: 'Sedentary', ar: 'خامل / قليل الحركة' },
    description: { en: 'Desk job, little or no structured exercise', ar: 'عمل مكتبي مع قليل من النشاط البدني أو انعدامه' },
  },
  {
    key: 'light',
    factor: 1.375,
    label: { en: 'Lightly Active', ar: 'نشاط خفيف' },
    description: { en: 'Light exercise 1–3 days/week', ar: 'تمرين خفيف ١–٣ أيام أسبوعياً' },
  },
  {
    key: 'moderate',
    factor: 1.55,
    label: { en: 'Moderately Active', ar: 'نشاط متوسط' },
    description: { en: 'Moderate exercise 3–5 days/week', ar: 'تمرين متوسط ٣–٥ أيام أسبوعياً' },
  },
  {
    key: 'very_active',
    factor: 1.725,
    label: { en: 'Very Active', ar: 'نشاط مرتفع' },
    description: { en: 'Hard exercise 6–7 days/week', ar: 'تمرين شاق ٦–٧ أيام أسبوعياً' },
  },
  {
    key: 'extra_active',
    factor: 1.9,
    label: { en: 'Extra Active', ar: 'نشاط فائق' },
    description: { en: 'Heavy physical work or twice-daily training', ar: 'عمل بدني شاق جداً أو تدريب مكثف مرتين يومياً' },
  },
];

// ---------- WHO 2007 Growth Reference Simplified LMS for BMI-for-Age (5–19 yrs) ----------
// Source: WHO Growth Reference Data for 5–19 years (2007) — BMI-for-age z-score parameters
// Approximate integer-year midpoints for clinical screening; full monthly table noted in docs.
interface LmsPoint { age: number; L: number; M: number; S: number; }
const WHO_BMI_BOYS: LmsPoint[] = [
  { age: 5, L: -0.7387, M: 15.2641, S: 0.08390 },
  { age: 6, L: -0.7662, M: 15.2788, S: 0.08700 },
  { age: 7, L: -0.8225, M: 15.4682, S: 0.09100 },
  { age: 8, L: -0.9281, M: 15.7294, S: 0.09600 },
  { age: 9, L: -1.0457, M: 16.0493, S: 0.10120 },
  { age: 10, L: -1.1642, M: 16.4433, S: 0.10660 },
  { age: 11, L: -1.2512, M: 16.9234, S: 0.11160 },
  { age: 12, L: -1.2817, M: 17.5142, S: 0.11570 },
  { age: 13, L: -1.2633, M: 18.2102, S: 0.11870 },
  { age: 14, L: -1.2133, M: 18.9693, S: 0.12040 },
  { age: 15, L: -1.1476, M: 19.7406, S: 0.12110 },
  { age: 16, L: -1.0736, M: 20.4706, S: 0.12110 },
  { age: 17, L: -0.9963, M: 21.1325, S: 0.12060 },
  { age: 18, L: -0.9167, M: 21.7204, S: 0.11990 },
  { age: 19, L: -0.8344, M: 22.1892, S: 0.11910 },
];

const WHO_BMI_GIRLS: LmsPoint[] = [
  { age: 5, L: -0.8886, M: 15.2441, S: 0.09692 },
  { age: 6, L: -0.9136, M: 15.2529, S: 0.10031 },
  { age: 7, L: -0.9602, M: 15.4240, S: 0.10459 },
  { age: 8, L: -1.0285, M: 15.7294, S: 0.10956 },
  { age: 9, L: -1.1066, M: 16.1264, S: 0.11493 },
  { age: 10, L: -1.1790, M: 16.6134, S: 0.12015 },
  { age: 11, L: -1.2244, M: 17.2072, S: 0.12462 },
  { age: 12, L: -1.2240, M: 17.9598, S: 0.12798 },
  { age: 13, L: -1.1846, M: 18.7712, S: 0.12994 },
  { age: 14, L: -1.1235, M: 19.5558, S: 0.13063 },
  { age: 15, L: -1.0575, M: 20.2194, S: 0.13022 },
  { age: 16, L: -0.9963, M: 20.7330, S: 0.12904 },
  { age: 17, L: -0.9420, M: 21.0695, S: 0.12748 },
  { age: 18, L: -0.8966, M: 21.2584, S: 0.12578 },
  { age: 19, L: -0.8588, M: 21.3728, S: 0.12412 },
];

// Standard normal CDF approximation (Abramowitz & Stegun 26.2.17)
function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const prob =
    d *
    t *
    (0.31938153 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - prob : prob;
}

export function getWhoGrowthCurve(gender: Gender): Array<{ age: number; p5: number; p15: number; p50: number; p85: number; p95: number; p97: number }> {
  const table = gender === 'male' ? WHO_BMI_BOYS : WHO_BMI_GIRLS;
  const zToBmi = (pt: LmsPoint, z: number) =>
    round(pt.M * Math.pow(1 + pt.L * pt.S * z, 1 / pt.L), 2);
  return table.map((pt) => ({
    age: pt.age,
    p5: zToBmi(pt, -1.6449),
    p15: zToBmi(pt, -1.0364),
    p50: round(pt.M, 2),
    p85: zToBmi(pt, 1.0364),
    p95: zToBmi(pt, 1.6449),
    p97: zToBmi(pt, 1.8808),
  }));
}

function interpolateLms(table: LmsPoint[], age: number): LmsPoint {
  const clamped = Math.max(5, Math.min(19, age));
  const lower = Math.floor(clamped);
  const upper = Math.ceil(clamped);
  const p1 = table.find((p) => p.age === lower) ?? table[0];
  const p2 = table.find((p) => p.age === upper) ?? table[table.length - 1];
  if (lower === upper) return p1;
  const frac = clamped - lower;
  return {
    age: clamped,
    L: p1.L + (p2.L - p1.L) * frac,
    M: p1.M + (p2.M - p1.M) * frac,
    S: p1.S + (p2.S - p1.S) * frac,
  };
}

export function calculatePediatricBmiForAge(bmi: number, ageYears: number, gender: Gender) {
  if (ageYears < 5 || ageYears > 19) {
    return null;
  }
  const table = gender === 'male' ? WHO_BMI_BOYS : WHO_BMI_GIRLS;
  const { L, M, S } = interpolateLms(table, ageYears);
  const z = (Math.pow(bmi / M, L) - 1) / (L * S);
  const percentile = round(normalCdf(z) * 100, 1);
  let classification: BilingualText;
  if (z < -3) classification = { en: 'Severe Thinness (WHO z < -3)', ar: 'نحافة شديدة (منظمة الصحة العالمية z < -3)' };
  else if (z < -2) classification = { en: 'Thinness (WHO -3 ≤ z < -2)', ar: 'نحافة (منظمة الصحة العالمية)' };
  else if (z <= 1) classification = { en: 'Normal Weight (WHO -2 ≤ z ≤ +1)', ar: 'وزن طبيعي للأطفال والمراهقين (WHO)' };
  else if (z <= 2) classification = { en: 'Overweight (WHO +1 < z ≤ +2)', ar: 'زيادة وزن (WHO +1 < z ≤ +2)' };
  else classification = { en: 'Obesity (WHO z > +2)', ar: 'سمنة (WHO z > +2)' };

  return {
    zScore: round(z, 2),
    percentile,
    classification,
    reference: 'WHO Growth Reference 2007 (Ages 5–19 years, LMS Method)',
  };
}

// ---------- Anthropometric Calculations ----------
export interface AnthropometricInput {
  gender: Gender;
  ageYears: number;
  heightCm: number;
  weightKg: number;
  waistCm?: number;
  hipCm?: number;
  neckCm?: number;
  previousWeightKg?: number;
  daysSincePrevious?: number;
  targetWeightKg?: number;
}

export interface MetricResult {
  value: number | null;
  unit: string;
  formula: string;
  reference: string;
  classification: BilingualText;
  status: 'normal' | 'warning' | 'alert' | 'info' | 'na';
  note?: BilingualText;
}

export interface AnthropometricSummary {
  isPediatric: boolean;
  bmi: MetricResult;
  pediatricGrowth: ReturnType<typeof calculatePediatricBmiForAge>;
  ibwDevine: MetricResult;
  ibwRobinson: MetricResult;
  abw: MetricResult;
  whr: MetricResult;
  whtr: MetricResult;
  bsaMosteller: MetricResult;
  bsaDuBois: MetricResult;
  percentWeightChange: MetricResult;
  weightChangeRateWeekly: MetricResult;
  estimatedBodyFatUsNavy: MetricResult;
  leanBodyMassKg: number | null;
}

export function calculateAnthropometry(input: AnthropometricInput): AnthropometricSummary {
  const { gender, ageYears, heightCm, weightKg, waistCm, hipCm, neckCm, previousWeightKg, daysSincePrevious } = input;
  const isPediatric = ageYears < 18;
  const heightM = heightCm / 100;
  const heightIn = cmToIn(heightCm);
  const bmiVal = heightM > 0 ? weightKg / (heightM * heightM) : 0;

  // 1. BMI — NEVER apply adult cutoffs to children/adolescents!
  let bmi: MetricResult;
  const pediatricGrowth = ageYears >= 5 && ageYears < 18
    ? calculatePediatricBmiForAge(bmiVal, ageYears, gender)
    : null;

  if (isPediatric) {
    if (pediatricGrowth) {
      bmi = {
        value: round(bmiVal, 2),
        unit: 'kg/m²',
        formula: 'BMI = Weight (kg) / [Height (m)]²',
        reference: pediatricGrowth.reference,
        classification: {
          en: `${pediatricGrowth.classification.en} · ${pediatricGrowth.percentile}th percentile (z=${pediatricGrowth.zScore})`,
          ar: `${pediatricGrowth.classification.ar} · المئيني ${pediatricGrowth.percentile} (z=${pediatricGrowth.zScore})`,
        },
        status: Math.abs(pediatricGrowth.zScore) > 2 ? 'alert' : pediatricGrowth.zScore > 1 ? 'warning' : 'normal',
        note: {
          en: 'Adult BMI cutoffs are NOT applied to patients under 18 years old.',
          ar: 'لا يتم تطبيق تصنيفات البالغين لمؤشر كتلة الجسم على من هم دون 18 عاماً.',
        },
      };
    } else {
      bmi = {
        value: round(bmiVal, 2),
        unit: 'kg/m²',
        formula: 'BMI = Weight (kg) / [Height (m)]²',
        reference: 'WHO Child Growth Standards (0–5 years) require exact age-in-months',
        classification: {
          en: 'Pediatric patient (<5 yrs): Use WHO Weight-for-Height / Length chart',
          ar: 'طفل أقل من 5 سنوات: يجب استخدام منحنى الوزن للطول لمنظمة الصحة العالمية',
        },
        status: 'info',
      };
    }
  } else {
    let cls: BilingualText;
    let status: MetricResult['status'];
    if (bmiVal < 16) { cls = { en: 'Severe Thinness (<16.0)', ar: 'نحافة شديدة (<16.0)' }; status = 'alert'; }
    else if (bmiVal < 17) { cls = { en: 'Moderate Thinness (16.0–16.9)', ar: 'نحافة متوسطة (16.0–16.9)' }; status = 'warning'; }
    else if (bmiVal < 18.5) { cls = { en: 'Mild Thinness / Underweight (17.0–18.4)', ar: 'نقص وزن خفيف (17.0–18.4)' }; status = 'warning'; }
    else if (bmiVal < 25) { cls = { en: 'Normal Range (18.5–24.9)', ar: 'وزن طبيعي (18.5–24.9)' }; status = 'normal'; }
    else if (bmiVal < 30) { cls = { en: 'Overweight / Pre-obese (25.0–29.9)', ar: 'زيادة وزن (25.0–29.9)' }; status = 'warning'; }
    else if (bmiVal < 35) { cls = { en: 'Obesity Class I (30.0–34.9)', ar: 'سمنة درجة أولى (30.0–34.9)' }; status = 'alert'; }
    else if (bmiVal < 40) { cls = { en: 'Obesity Class II (35.0–39.9)', ar: 'سمنة درجة ثانية (35.0–39.9)' }; status = 'alert'; }
    else { cls = { en: 'Obesity Class III (≥40.0)', ar: 'سمنة درجة ثالثة / مفرطة (≥40.0)' }; status = 'alert'; }

    bmi = {
      value: round(bmiVal, 2),
      unit: 'kg/m²',
      formula: 'BMI = Weight (kg) / [Height (m)]²',
      reference: 'WHO Expert Consultation Adult Classification (2000/2023)',
      classification: cls,
      status,
    };
  }

  // 2. Ideal Body Weight — Devine (1974) & Robinson (1983)
  const inchesOver60 = Math.max(0, heightIn - 60);
  const devineRaw = gender === 'male' ? 50 + 2.3 * inchesOver60 : 45.5 + 2.3 * inchesOver60;
  const robinsonRaw = gender === 'male' ? 52 + 1.9 * inchesOver60 : 49 + 1.7 * inchesOver60;
  const ibwValid = !isPediatric && heightCm >= 152.4;

  const ibwDevine: MetricResult = {
    value: ibwValid ? round(devineRaw, 2) : null,
    unit: 'kg',
    formula: gender === 'male'
      ? '50 + 2.3 × (Height in inches − 60)'
      : '45.5 + 2.3 × (Height in inches − 60)',
    reference: 'Devine BJ (1974), Drug Intell Clin Pharm 8:650–655',
    classification: ibwValid
      ? { en: `Reference weight for height ${heightCm} cm`, ar: `الوزن المثالي المرجعي لطول ${heightCm} سم` }
      : { en: 'Applicable for adults ≥ 152.4 cm (5 ft)', ar: 'تُطبق على البالغين بطول 152.4 سم فأكثر' },
    status: ibwValid ? 'info' : 'na',
  };

  const ibwRobinson: MetricResult = {
    value: ibwValid ? round(robinsonRaw, 2) : null,
    unit: 'kg',
    formula: gender === 'male'
      ? '52 + 1.9 × (Height in inches − 60)'
      : '49 + 1.7 × (Height in inches − 60)',
    reference: 'Robinson JD et al. (1983), Am J Hosp Pharm 40:1016–1019',
    classification: ibwValid
      ? { en: `Alternative clinical IBW estimate`, ar: `تقدير سريري بديل للوزن المثالي` }
      : { en: 'Applicable for adults ≥ 152.4 cm (5 ft)', ar: 'تُطبق على البالغين بطول 152.4 سم فأكثر' },
    status: ibwValid ? 'info' : 'na',
  };

  // 3. Adjusted Body Weight (ABW) — clinically indicated when actual weight > 120% IBW
  const abwRaw = devineRaw + 0.4 * (weightKg - devineRaw);
  const ratioToIbw = devineRaw > 0 ? weightKg / devineRaw : 1;
  const abwIndicated = ibwValid && ratioToIbw > 1.2;
  const abw: MetricResult = {
    value: ibwValid ? round(abwRaw, 2) : null,
    unit: 'kg',
    formula: 'ABW = IBW + 0.4 × (Actual Weight − IBW)',
    reference: 'Krenitsky J (2005), Practical Gastroenterology; AND Clinical Standard',
    classification: !ibwValid
      ? { en: 'Not applicable', ar: 'غير منطبقة' }
      : abwIndicated
        ? { en: `Indicated (Actual is ${round(ratioToIbw * 100, 0)}% of IBW)`, ar: `موصى باستخدامه (الوزن الفعلي ${round(ratioToIbw * 100, 0)}% من المثالي)` }
        : { en: `Actual weight is ≤120% of IBW (${round(ratioToIbw * 100, 0)}%)`, ar: `الوزن الفعلي ≤ 120% من المثالي (${round(ratioToIbw * 100, 0)}%)` },
    status: abwIndicated ? 'warning' : 'info',
  };

  // 4. Waist-to-Hip Ratio (WHO 2008)
  let whr: MetricResult;
  if (waistCm && hipCm && hipCm > 0) {
    const val = waistCm / hipCm;
    const highRisk = gender === 'male' ? val >= 0.90 : val >= 0.85;
    whr = {
      value: round(val, 2),
      unit: 'ratio',
      formula: 'WHR = Waist (cm) / Hip (cm)',
      reference: 'WHO Waist Circumference & Waist-Hip Ratio Report (2008)',
      classification: isPediatric
        ? { en: 'Adult WHR cutoffs not validated for children', ar: 'عتبات البالغين غير معتمدة للأطفال' }
        : highRisk
          ? { en: gender === 'male' ? 'Substantially increased risk (≥0.90)' : 'Substantially increased risk (≥0.85)', ar: gender === 'male' ? 'خطر أيضي مرتفع (≥0.90)' : 'خطر أيضي مرتفع (≥0.85)' }
          : { en: gender === 'male' ? 'Low risk (<0.90)' : 'Low risk (<0.85)', ar: gender === 'male' ? 'خطر منخفض (<0.90)' : 'خطر منخفض (<0.85)' },
      status: isPediatric ? 'info' : highRisk ? 'alert' : 'normal',
    };
  } else {
    whr = {
      value: null, unit: 'ratio', formula: 'WHR = Waist (cm) / Hip (cm)',
      reference: 'WHO (2008)',
      classification: { en: 'Enter waist and hip measurements', ar: 'أدخل محيط الخصر والورك' },
      status: 'na',
    };
  }

  // 5. Waist-to-Height Ratio (Ashwell & Gibson 2016)
  let whtr: MetricResult;
  if (waistCm && heightCm > 0) {
    const val = waistCm / heightCm;
    const status: MetricResult['status'] = val >= 0.6 ? 'alert' : val >= 0.5 ? 'warning' : val < 0.4 ? 'warning' : 'normal';
    const cls: BilingualText = val >= 0.6
      ? { en: 'High cardiometabolic risk (≥0.60)', ar: 'خطر قلبي أيضي مرتفع (≥0.60)' }
      : val >= 0.5
        ? { en: 'Increased risk (0.50–0.59)', ar: 'خطر متزايد (0.50–0.59)' }
        : val < 0.4
          ? { en: 'Take care / low (<0.40)', ar: 'منخفض (<0.40)' }
          : { en: 'Healthy central adiposity (0.40–0.49)', ar: 'صحي (0.40–0.49)' };
    whtr = {
      value: round(val, 2), unit: 'ratio',
      formula: 'WHtR = Waist (cm) / Height (cm)',
      reference: 'Ashwell M & Gibson S (2016), BMJ Open; NICE NG246 (2022)',
      classification: cls, status,
    };
  } else {
    whtr = {
      value: null, unit: 'ratio', formula: 'WHtR = Waist (cm) / Height (cm)',
      reference: 'NICE NG246 (2022)',
      classification: { en: 'Enter waist measurement', ar: 'أدخل محيط الخصر' },
      status: 'na',
    };
  }

  // 6. Body Surface Area — Mosteller (1987) & Du Bois (1916)
  const bsaMostVal = heightCm > 0 && weightKg > 0 ? Math.sqrt((heightCm * weightKg) / 3600) : 0;
  const bsaDuVal = heightCm > 0 && weightKg > 0 ? 0.007184 * Math.pow(weightKg, 0.425) * Math.pow(heightCm, 0.725) : 0;

  const bsaMosteller: MetricResult = {
    value: round(bsaMostVal, 2),
    unit: 'm²',
    formula: 'BSA = √[(Height_cm × Weight_kg) / 3600]',
    reference: 'Mosteller RD (1987), N Engl J Med 317:1098',
    classification: { en: 'Standard adult reference ≈ 1.7–1.9 m²', ar: 'المتوسط المرجعي للبالغين ≈ 1.7–1.9 م²' },
    status: 'info',
  };
  const bsaDuBois: MetricResult = {
    value: round(bsaDuVal, 2),
    unit: 'm²',
    formula: 'BSA = 0.007184 × W^0.425 × H^0.725',
    reference: 'Du Bois D & Du Bois EF (1916), Arch Intern Med 17:863',
    classification: { en: 'Classical pharmacological BSA reference', ar: 'المعادلة الكلاسيكية لمساحة سطح الجسم' },
    status: 'info',
  };

  // 7, 8, 9. Percentage Weight Change & Loss/Gain Rate
  let percentWeightChange: MetricResult;
  let weightChangeRateWeekly: MetricResult;
  if (previousWeightKg && previousWeightKg > 0) {
    const delta = weightKg - previousWeightKg;
    const pct = (delta / previousWeightKg) * 100;
    percentWeightChange = {
      value: round(pct, 2),
      unit: '%',
      formula: '((Current − Previous) / Previous) × 100',
      reference: 'ASPEN/AND Malnutrition Screening Criteria',
      classification: pct <= -10
        ? { en: 'Significant weight loss (≥10% — screen for malnutrition)', ar: 'فقدان وزن كبير (≥10% — يتطلب فحص سوء التغذية)' }
        : pct <= -5
          ? { en: 'Clinically notable weight loss (5–9.9%)', ar: 'انخفاض وزن ملحوظ سريرياً (5–9.9%)' }
          : pct > 0
            ? { en: `Weight gain of +${round(delta, 2)} kg`, ar: `زيادة وزن بمقدار +${round(delta, 2)} كجم` }
            : { en: `Weight loss of ${round(delta, 2)} kg`, ar: `فقدان وزن بمقدار ${round(delta, 2)} كجم` },
      status: pct <= -10 ? 'alert' : pct <= -5 ? 'warning' : 'info',
    };

    if (daysSincePrevious && daysSincePrevious > 0) {
      const weeklyRate = (delta / daysSincePrevious) * 7;
      const unsafe = Math.abs(weeklyRate) > 1.0;
      weightChangeRateWeekly = {
        value: round(weeklyRate, 2),
        unit: 'kg/week',
        formula: '((Current − Previous) / Days) × 7',
        reference: 'CDC / AHA Safe Weight Management Guideline (0.45–0.90 kg/week)',
        classification: unsafe
          ? { en: 'Rapid rate (>1.0 kg/week) — review adequacy', ar: 'معدل سريع (>1.0 كجم/أسبوع) — راجع كفاية السعرات' }
          : { en: 'Within safe sustainable range', ar: 'ضمن المعدل الآمن والمستدام' },
        status: unsafe ? 'warning' : 'normal',
      };
    } else {
      weightChangeRateWeekly = {
        value: null, unit: 'kg/week', formula: '((Current − Previous) / Days) × 7',
        reference: 'CDC / AHA',
        classification: { en: 'Enter days between measurements', ar: 'أدخل عدد الأيام بين القياسين' },
        status: 'na',
      };
    }
  } else {
    percentWeightChange = {
      value: null, unit: '%', formula: '((Current − Previous) / Previous) × 100',
      reference: 'ASPEN/AND',
      classification: { en: 'Enter previous weight to calculate', ar: 'أدخل الوزن السابق للحساب' },
      status: 'na',
    };
    weightChangeRateWeekly = {
      value: null, unit: 'kg/week', formula: '((Current − Previous) / Days) × 7',
      reference: 'CDC / AHA',
      classification: { en: 'Enter previous weight & days', ar: 'أدخل الوزن السابق وعدد الأيام' },
      status: 'na',
    };
  }

  // 10. Estimated Body Fat % — US Navy Circumference Method (Hodgdon & Beckett 1984)
  let bfValue: number | null = null;
  let bfNote: BilingualText = { en: 'Enter waist & neck (plus hip for females)', ar: 'أدخل محيط الخصر والرقبة (والورك للإناث)' };
  let bfStatus: MetricResult['status'] = 'na';
  let leanBodyMassKg: number | null = null;

  if (!isPediatric && waistCm && neckCm) {
    if (gender === 'male' && waistCm > neckCm) {
      const bf = 495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) - 450;
      if (Number.isFinite(bf) && bf >= 2 && bf <= 65) bfValue = round(bf, 1);
    } else if (gender === 'female' && hipCm && waistCm + hipCm > neckCm) {
      const bf = 495 / (1.29579 - 0.35004 * Math.log10(waistCm + hipCm - neckCm) + 0.22100 * Math.log10(heightCm)) - 450;
      if (Number.isFinite(bf) && bf >= 5 && bf <= 70) bfValue = round(bf, 1);
    }
    if (bfValue !== null) {
      leanBodyMassKg = round(weightKg * (1 - bfValue / 100), 2);
      if (gender === 'male') {
        bfNote = bfValue < 6 ? { en: 'Essential fat range (<6%)', ar: 'دهون أساسية (<6%)' }
          : bfValue < 14 ? { en: 'Athletes (6–13%)', ar: 'رياضيون (6–13%)' }
          : bfValue < 18 ? { en: 'Fitness (14–17%)', ar: 'لياقة عالية (14–17%)' }
          : bfValue < 25 ? { en: 'Acceptable (18–24%)', ar: 'مقبول (18–24%)' }
          : { en: 'Obesity threshold (≥25%)', ar: 'نسبة دهون مرتفعة (≥25%)' };
        bfStatus = bfValue >= 25 ? 'alert' : bfValue < 6 ? 'warning' : 'normal';
      } else {
        bfNote = bfValue < 14 ? { en: 'Essential fat range (<14%)', ar: 'دهون أساسية (<14%)' }
          : bfValue < 21 ? { en: 'Athletes (14–20%)', ar: 'رياضيات (14–20%)' }
          : bfValue < 25 ? { en: 'Fitness (21–24%)', ar: 'لياقة عالية (21–24%)' }
          : bfValue < 32 ? { en: 'Acceptable (25–31%)', ar: 'مقبول (25–31%)' }
          : { en: 'Obesity threshold (≥32%)', ar: 'نسبة دهون مرتفعة (≥32%)' };
        bfStatus = bfValue >= 32 ? 'alert' : bfValue < 14 ? 'warning' : 'normal';
      }
    }
  } else if (isPediatric) {
    bfNote = { en: 'US Navy equation is validated for adults only', ar: 'معادلة البحرية الأمريكية معتمدة للبالغين فقط' };
  }

  const estimatedBodyFatUsNavy: MetricResult = {
    value: bfValue,
    unit: '%',
    formula: gender === 'male'
      ? '495 / (1.0324 − 0.19077·log10(W−N) + 0.15456·log10(H)) − 450'
      : '495 / (1.29579 − 0.35004·log10(W+Hip−N) + 0.22100·log10(H)) − 450',
    reference: 'Hodgdon JA & Beckett MB (1984), U.S. Navy Health Research Center',
    classification: bfNote,
    status: bfStatus,
  };

  return {
    isPediatric,
    bmi,
    pediatricGrowth,
    ibwDevine,
    ibwRobinson,
    abw,
    whr,
    whtr,
    bsaMosteller,
    bsaDuBois,
    percentWeightChange,
    weightChangeRateWeekly,
    estimatedBodyFatUsNavy,
    leanBodyMassKg,
  };
}

// ---------- Energy Requirements Engine (8 Peer-Reviewed Equations) ----------
export interface EnergyInput {
  gender: Gender;
  ageYears: number;
  weightKg: number;
  heightCm: number;
  activityKey: ActivityKey;
  goal: WeightGoal;
  dailyDeltaKcal?: number; // signed or magnitude: negative for loss, positive for gain
  leanBodyMassKg?: number;
  isPregnant?: boolean;
  pregnancyTrimester?: 1 | 2 | 3;
  isLactating?: boolean;
  lactationStage?: '0-6m' | '7-12m';
  isCriticallyIll?: boolean;
}

export interface EnergyEquationResult {
  id: EnergyEquationId;
  name: string;
  citation: string;
  year: number;
  metricType: 'BMR' | 'REE';
  bmr: number | null;
  tdee: number | null;
  targetKcal: number | null;
  targetKj: number | null;
  formulaText: string;
  steps: string[];
  suitable: boolean;
  unsuitableReason?: BilingualText;
}

export function calculateEnergyEquation(
  id: EnergyEquationId,
  input: EnergyInput,
): EnergyEquationResult {
  const { gender, ageYears, weightKg: W, heightCm: H, activityKey, goal, leanBodyMassKg: LBM } = input;
  const activity = ACTIVITY_FACTORS.find((a) => a.key === activityKey)?.factor ?? 1.2;

  let bmr: number | null = null;
  let formulaText = '';
  let steps: string[] = [];
  let suitable = true;
  let unsuitableReason: BilingualText | undefined;
  let name = '';
  let citation = '';
  let year = 0;
  let metricType: 'BMR' | 'REE' = 'REE';

  switch (id) {
    case 'mifflin_st_jeor': {
      name = 'Mifflin-St Jeor';
      citation = 'Mifflin MD et al., Am J Clin Nutr 51(2):241–247';
      year = 1990;
      metricType = 'REE';
      const base = 10 * W + 6.25 * H - 5 * ageYears;
      bmr = gender === 'male' ? base + 5 : base - 161;
      formulaText = gender === 'male' ? '10W + 6.25H − 5A + 5' : '10W + 6.25H − 5A − 161';
      steps = [
        `10 × ${W} kg = ${round(10 * W, 1)}`,
        `6.25 × ${H} cm = ${round(6.25 * H, 1)}`,
        `5 × ${ageYears} yrs = ${round(5 * ageYears, 1)}`,
        `Constant (${gender === 'male' ? '+5' : '−161'})`,
        `REE = ${round(bmr, 0)} kcal/day`,
      ];
      if (ageYears < 18) {
        suitable = false;
        unsuitableReason = {
          en: 'Validated in adults (19–78 yrs); prefer Schofield or WHO/FAO/UNU for pediatrics.',
          ar: 'معتمدة للبالغين (19–78 سنة)؛ يفضل شوفيلد أو WHO/FAO/UNU للأطفال والمراهقين.',
        };
      }
      break;
    }

    case 'harris_benedict_original': {
      name = 'Harris-Benedict (Original)';
      citation = 'Harris JA & Benedict FG, Carnegie Institution Publication 279';
      year = 1919;
      metricType = 'BMR';
      if (gender === 'male') {
        bmr = 66.4730 + 13.7516 * W + 5.0033 * H - 6.7550 * ageYears;
        formulaText = '66.473 + 13.7516W + 5.0033H − 6.7550A';
        steps = [
          `66.473 + (13.7516 × ${W}) + (5.0033 × ${H}) − (6.7550 × ${ageYears})`,
          `= 66.473 + ${round(13.7516 * W, 1)} + ${round(5.0033 * H, 1)} − ${round(6.7550 * ageYears, 1)}`,
          `BMR = ${round(bmr, 0)} kcal/day`,
        ];
      } else {
        bmr = 655.0955 + 9.5634 * W + 1.8496 * H - 4.6756 * ageYears;
        formulaText = '655.0955 + 9.5634W + 1.8496H − 4.6756A';
        steps = [
          `655.0955 + (9.5634 × ${W}) + (1.8496 × ${H}) − (4.6756 × ${ageYears})`,
          `= 655.0955 + ${round(9.5634 * W, 1)} + ${round(1.8496 * H, 1)} − ${round(4.6756 * ageYears, 1)}`,
          `BMR = ${round(bmr, 0)} kcal/day`,
        ];
      }
      if (ageYears < 18) {
        suitable = false;
        unsuitableReason = {
          en: 'Adults only; also tends to overestimate REE by ~5–15% in obesity.',
          ar: 'للبالغين فقط؛ كما قد تبالغ في التقدير بنسبة 5–15% في حالات السمنة.',
        };
      }
      break;
    }

    case 'harris_benedict_revised': {
      name = 'Revised Harris-Benedict (Roza & Shizgal)';
      citation = 'Roza AM & Shizgal HM, Am J Clin Nutr 40(1):168–182';
      year = 1984;
      metricType = 'BMR';
      if (gender === 'male') {
        bmr = 88.362 + 13.397 * W + 4.799 * H - 5.677 * ageYears;
        formulaText = '88.362 + 13.397W + 4.799H − 5.677A';
        steps = [
          `88.362 + ${round(13.397 * W, 1)} + ${round(4.799 * H, 1)} − ${round(5.677 * ageYears, 1)}`,
          `BMR = ${round(bmr, 0)} kcal/day`,
        ];
      } else {
        bmr = 447.593 + 9.247 * W + 3.098 * H - 4.330 * ageYears;
        formulaText = '447.593 + 9.247W + 3.098H − 4.330A';
        steps = [
          `447.593 + ${round(9.247 * W, 1)} + ${round(3.098 * H, 1)} − ${round(4.330 * ageYears, 1)}`,
          `BMR = ${round(bmr, 0)} kcal/day`,
        ];
      }
      if (ageYears < 18) {
        suitable = false;
        unsuitableReason = {
          en: 'Validated in adults; not recommended for children under 18.',
          ar: 'معتمدة للبالغين فقط؛ غير موصى بها للأطفال دون 18 عاماً.',
        };
      }
      break;
    }

    case 'who_fao_unu': {
      name = 'WHO/FAO/UNU (Weight-based)';
      citation = 'FAO/WHO/UNU Expert Consultation, Technical Report Series 724';
      year = 1985;
      metricType = 'BMR';
      let a = 0; let b = 0;
      if (gender === 'male') {
        if (ageYears < 3) { a = 60.9; b = -54; }
        else if (ageYears < 10) { a = 22.7; b = 495; }
        else if (ageYears < 18) { a = 17.5; b = 651; }
        else if (ageYears < 30) { a = 15.3; b = 679; }
        else if (ageYears < 60) { a = 11.6; b = 879; }
        else { a = 13.5; b = 487; }
      } else {
        if (ageYears < 3) { a = 61.0; b = -51; }
        else if (ageYears < 10) { a = 22.5; b = 499; }
        else if (ageYears < 18) { a = 12.2; b = 746; }
        else if (ageYears < 30) { a = 14.7; b = 496; }
        else if (ageYears < 60) { a = 8.7; b = 829; }
        else { a = 10.5; b = 596; }
      }
      bmr = a * W + b;
      formulaText = `${a}W ${b >= 0 ? '+' : '−'} ${Math.abs(b)}`;
      steps = [`(${a} × ${W} kg) ${b >= 0 ? '+' : '−'} ${Math.abs(b)}`, `BMR = ${round(bmr, 0)} kcal/day`];
      break;
    }

    case 'schofield': {
      name = 'Schofield Equations';
      citation = 'Schofield WN, Hum Nutr Clin Nutr 39C(Suppl 1):5–41';
      year = 1985;
      metricType = 'BMR';
      let a = 0; let b = 0;
      if (gender === 'male') {
        if (ageYears < 3) { a = 59.512; b = -30.4; }
        else if (ageYears < 10) { a = 22.706; b = 504.3; }
        else if (ageYears < 18) { a = 17.686; b = 658.2; }
        else if (ageYears < 30) { a = 15.057; b = 692.2; }
        else if (ageYears < 60) { a = 11.472; b = 873.1; }
        else { a = 11.711; b = 587.7; }
      } else {
        if (ageYears < 3) { a = 58.317; b = -31.1; }
        else if (ageYears < 10) { a = 20.315; b = 485.9; }
        else if (ageYears < 18) { a = 13.384; b = 692.6; }
        else if (ageYears < 30) { a = 14.818; b = 486.6; }
        else if (ageYears < 60) { a = 8.126; b = 845.6; }
        else { a = 9.082; b = 658.5; }
      }
      bmr = a * W + b;
      formulaText = `${a}W ${b >= 0 ? '+' : '−'} ${Math.abs(b)}`;
      steps = [`(${a} × ${W} kg) ${b >= 0 ? '+' : '−'} ${Math.abs(b)}`, `BMR = ${round(bmr, 0)} kcal/day`];
      break;
    }

    case 'owen': {
      name = 'Owen Equation';
      citation = 'Owen OE et al., Am J Clin Nutr 44(1):1–19 (1986) & 46(6):875–885 (1987)';
      year = 1987;
      metricType = 'REE';
      if (gender === 'male') {
        bmr = 879 + 10.2 * W;
        formulaText = '879 + 10.2W';
        steps = [`879 + (10.2 × ${W}) = ${round(bmr, 0)} kcal/day`];
      } else {
        bmr = 795 + 7.18 * W;
        formulaText = '795 + 7.18W';
        steps = [`795 + (7.18 × ${W}) = ${round(bmr, 0)} kcal/day`];
      }
      if (ageYears < 18) {
        suitable = false;
        unsuitableReason = {
          en: 'Derived from adult cohort (18–82 yrs).',
          ar: 'مشتقة من عينة بالغين فقط (18–82 سنة).',
        };
      }
      break;
    }

    case 'katch_mcardle': {
      name = 'Katch-McArdle';
      citation = 'McArdle WD, Katch FI, Katch VL — Exercise Physiology';
      year = 1996;
      metricType = 'BMR';
      formulaText = '370 + (21.6 × LBM_kg)';
      if (LBM && LBM > 10) {
        bmr = 370 + 21.6 * LBM;
        steps = [`370 + (21.6 × ${round(LBM, 2)} kg LBM) = ${round(bmr, 0)} kcal/day`];
      } else {
        suitable = false;
        unsuitableReason = {
          en: 'Requires measured or estimated Lean Body Mass (LBM) in kg.',
          ar: 'تتطلب توفر الكتلة الخالية من الدهون (LBM) بالكيلوجرام.',
        };
        steps = ['Lean Body Mass (LBM) required.'];
      }
      break;
    }

    case 'cunningham': {
      name = 'Cunningham Equation';
      citation = 'Cunningham JJ, Am J Clin Nutr 33(11):2372–2374';
      year = 1980;
      metricType = 'REE';
      formulaText = '500 + (22 × LBM_kg)';
      if (LBM && LBM > 10) {
        bmr = 500 + 22 * LBM;
        steps = [`500 + (22 × ${round(LBM, 2)} kg LBM) = ${round(bmr, 0)} kcal/day`];
      } else {
        suitable = false;
        unsuitableReason = {
          en: 'Requires Fat-Free Mass / LBM (preferred for lean/athletic populations).',
          ar: 'تتطلب الكتلة الخالية من الدهون (مفضلة للرياضيين وذوي الكتلة العضلية العالية).',
        };
        steps = ['Fat-Free Mass / LBM required.'];
      }
      break;
    }
  }

  // Flag critical illness across all standard predictive equations
  if (input.isCriticallyIll) {
    suitable = false;
    unsuitableReason = {
      en: 'Do NOT use standard ambulatory predictive equations in critically ill patients; indirect calorimetry or ESPEN/ASPEN ICU dosing (20–25 kcal/kg initial) required.',
      ar: 'يُمنع استخدام معادلات التنبؤ العامة لمرضى الحالات الحرجة؛ يتطلب قياس السعرات غير المباشر أو بروتوكول ESPEN/ASPEN.',
    };
  }

  let tdee: number | null = null;
  let targetKcal: number | null = null;
  if (bmr !== null) {
    tdee = bmr * activity;
    // Pregnancy / Lactation incremental kcal (DRI / NASEM)
    let lifeStageBonus = 0;
    if (input.isPregnant) {
      lifeStageBonus += input.pregnancyTrimester === 2 ? 340 : input.pregnancyTrimester === 3 ? 452 : 0;
    }
    if (input.isLactating) {
      lifeStageBonus += input.lactationStage === '7-12m' ? 400 : 330; // Net maternal target (500-170 or 400)
    }

    const absDelta = Math.abs(input.dailyDeltaKcal ?? (goal === 'maintain' ? 0 : 500));
    const goalAdj = goal === 'loss' ? -absDelta : goal === 'gain' ? absDelta : 0;
    targetKcal = Math.max(0, tdee + lifeStageBonus + goalAdj);
    steps.push(`TDEE = ${round(bmr, 0)} × ${activity} = ${round(tdee, 0)} kcal/day`);
    if (lifeStageBonus > 0) steps.push(`Pregnancy/Lactation adjustment = +${lifeStageBonus} kcal/day`);
    if (goalAdj !== 0) steps.push(`Goal adjustment (${goal}) = ${goalAdj > 0 ? '+' : ''}${goalAdj} kcal/day`);
    steps.push(`Target Daily Energy = ${round(targetKcal, 0)} kcal/day (${round(kcalToKj(targetKcal), 0)} kJ/day)`);
  }

  return {
    id,
    name,
    citation,
    year,
    metricType,
    bmr: bmr !== null ? round(bmr, 1) : null,
    tdee: tdee !== null ? round(tdee, 0) : null,
    targetKcal: targetKcal !== null ? round(targetKcal, 0) : null,
    targetKj: targetKcal !== null ? round(kcalToKj(targetKcal), 0) : null,
    formulaText,
    steps,
    suitable,
    unsuitableReason,
  };
}

export function compareAllEnergyEquations(input: EnergyInput): EnergyEquationResult[] {
  const ids: EnergyEquationId[] = [
    'mifflin_st_jeor',
    'harris_benedict_original',
    'harris_benedict_revised',
    'who_fao_unu',
    'schofield',
    'owen',
    'katch_mcardle',
    'cunningham',
  ];
  return ids.map((id) => calculateEnergyEquation(id, input));
}

// ---------- Macronutrients & Micronutrients Calculator ----------
export interface MacroInput {
  targetKcal: number;
  weightKg: number;
  ageYears: number;
  gender: Gender;
  proteinMode: 'percent' | 'g_per_kg';
  proteinPct?: number;
  proteinPerKg?: number;
  carbsPct: number;
  fatPct: number;
  saturatedFatMaxPct?: number; // default <10% AHA/WHO
  clinicalProfile?:
    | 'general'
    | 'diabetes'
    | 'ckd_non_dialysis'
    | 'dialysis'
    | 'hypertension'
    | 'dyslipidemia'
    | 'pregnancy'
    | 'athlete'
    | 'cirrhosis';
}

export interface MacroSummary {
  totalTargetKcal: number;
  reconciledKcal: number;
  deltaKcal: number;
  isReconciled: boolean;
  protein: { grams: number; gPerKg: number; kcal: number; percent: number };
  carbs: { grams: number; gPerKg: number; kcal: number; percent: number };
  fat: { grams: number; gPerKg: number; kcal: number; percent: number };
  saturatedFatMax: { grams: number; kcal: number; percent: number };
  fiberGrams: number;
  waterMl: number;
  sodiumMaxMg: number;
  potassiumTargetMg: number;
  calciumMg: number;
  ironMg: number;
  clinicalNotes: BilingualText[];
}

export function calculateMacronutrients(input: MacroInput): MacroSummary {
  const { targetKcal, weightKg, ageYears, gender, proteinMode, clinicalProfile = 'general' } = input;

  let proteinGrams: number;
  let proteinPct: number;
  if (proteinMode === 'g_per_kg' && input.proteinPerKg) {
    proteinGrams = input.proteinPerKg * weightKg;
    proteinPct = targetKcal > 0 ? ((proteinGrams * 4) / targetKcal) * 100 : 0;
  } else {
    proteinPct = input.proteinPct ?? 20;
    proteinGrams = (targetKcal * (proteinPct / 100)) / 4;
  }

  const carbsPct = input.carbsPct;
  const fatPct = input.fatPct;
  const carbsGrams = (targetKcal * (carbsPct / 100)) / 4;
  const fatGrams = (targetKcal * (fatPct / 100)) / 9;

  const proteinKcal = proteinGrams * 4;
  const carbsKcal = carbsGrams * 4;
  const fatKcal = fatGrams * 9;
  const reconciledKcal = proteinKcal + carbsKcal + fatKcal;
  const deltaKcal = reconciledKcal - targetKcal;
  const isReconciled = Math.abs(deltaKcal) <= Math.max(15, targetKcal * 0.015);

  const satFatPct = input.saturatedFatMaxPct ?? (clinicalProfile === 'dyslipidemia' ? 7 : 10);
  const satFatGrams = (targetKcal * (satFatPct / 100)) / 9;

  // Institute of Medicine / NASEM Adequate Intake: 14 g fiber per 1000 kcal
  const fiberGrams = (targetKcal / 1000) * 14;
  // Clinical fluid baseline: 30–35 ml/kg (adjusted for CKD/cirrhosis warnings)
  const waterMl = clinicalProfile === 'dialysis' ? Math.min(1200, weightKg * 15) : weightKg * 30;

  // Micronutrient reference baselines (WHO / DRI / KDIGO / DASH)
  let sodiumMaxMg = 2300;
  let potassiumTargetMg = gender === 'male' ? 3400 : 2600;
  let calciumMg = ageYears > 50 && gender === 'female' ? 1200 : ageYears > 70 ? 1200 : 1000;
  let ironMg = gender === 'female' && ageYears >= 14 && ageYears <= 50 ? 18 : 8;
  const clinicalNotes: BilingualText[] = [];

  if (clinicalProfile === 'hypertension') {
    sodiumMaxMg = 1500;
    potassiumTargetMg = 3500;
    clinicalNotes.push({
      en: 'DASH/AHA Hypertension: Sodium capped at 1,500–2,000 mg/day; emphasize potassium if renal function is normal.',
      ar: 'ارتفاع ضغط الدم (DASH/AHA): الحد من الصوديوم إلى 1500–2000 مجم/يوم، وزيادة البوتاسيوم بشرط سلامة وظائف الكلى.',
    });
  } else if (clinicalProfile === 'ckd_non_dialysis') {
    sodiumMaxMg = 2000;
    potassiumTargetMg = 2000;
    clinicalNotes.push({
      en: 'KDIGO 2024 CKD (non-dialysis): Individualize protein (0.6–0.8 g/kg/day); restrict Na/K/P strictly according to lab trends.',
      ar: 'مرض الكلى المزمن قبل الغسيل (KDIGO 2024): تخصيص البروتين 0.6–0.8 جم/كجم/يوم وضبط الصوديوم والبوتاسيوم والفوسفور حسب التحاليل.',
    });
  } else if (clinicalProfile === 'dialysis') {
    sodiumMaxMg = 2000;
    potassiumTargetMg = 2000;
    clinicalNotes.push({
      en: 'KDIGO/KDOQI Dialysis: Higher protein (1.0–1.2 g/kg/day) required; strict fluid, potassium, and phosphorus limits apply.',
      ar: 'الغسيل الكلوي (KDOQI): احتياج بروتين مرتفع (1.0–1.2 جم/كجم/يوم) مع قيود صارمة على السوائل والبوتاسيوم والفوسفور.',
    });
  } else if (clinicalProfile === 'diabetes') {
    sodiumMaxMg = 2300;
    clinicalNotes.push({
      en: 'ADA 2024/2025 Diabetes: Prioritize fiber-rich low-GI carbohydrates and consistent carbohydrate distribution across meals.',
      ar: 'السكري (ADA 2024/2025): التركيز على الكربوهيدرات عالية الألياف وتوزيعها بانتظام عبر الوجبات.',
    });
  } else if (clinicalProfile === 'dyslipidemia') {
    clinicalNotes.push({
      en: 'ACC/AHA Dyslipidemia: Keep saturated fat <7% of kcal and maximize soluble fiber (≥10–25 g/day).',
      ar: 'اضطراب الدهون (ACC/AHA): خفض الدهون المشبعة لأقل من 7% وزيادة الألياف الذائبة.',
    });
  } else if (clinicalProfile === 'pregnancy') {
    ironMg = 27;
    calciumMg = ageYears < 19 ? 1300 : 1000;
    clinicalNotes.push({
      en: 'Pregnancy DRI: Iron rises to 27 mg/day; ensure 600 mcg DFE folate, iodine, DHA, and food-safety precautions.',
      ar: 'الحمل (DRI): يرتفع احتياج الحديد إلى 27 مجم/يوم، مع التأكيد على حمض الفوليك 600 ميكروجرام واليود وأوميجا 3 وسلامة الغذاء.',
    });
  } else if (clinicalProfile === 'cirrhosis') {
    sodiumMaxMg = 2000;
    clinicalNotes.push({
      en: 'ESPEN Liver Disease: Avoid unnecessary protein restriction (1.2–1.5 g/kg/day); include late-evening snack; limit Na for ascites.',
      ar: 'تليف الكبد (ESPEN): لا تُقيد البروتين بلا داعي (1.2–1.5 جم/كجم/يوم) وأضف وجبة مسائية متأخرة وقلل الصوديوم مع الاستسقاء.',
    });
  }

  return {
    totalTargetKcal: round(targetKcal, 0),
    reconciledKcal: round(reconciledKcal, 0),
    deltaKcal: round(deltaKcal, 0),
    isReconciled,
    protein: {
      grams: round(proteinGrams, 1),
      gPerKg: weightKg > 0 ? round(proteinGrams / weightKg, 2) : 0,
      kcal: round(proteinKcal, 0),
      percent: round(proteinPct, 1),
    },
    carbs: {
      grams: round(carbsGrams, 1),
      gPerKg: weightKg > 0 ? round(carbsGrams / weightKg, 2) : 0,
      kcal: round(carbsKcal, 0),
      percent: round(carbsPct, 1),
    },
    fat: {
      grams: round(fatGrams, 1),
      gPerKg: weightKg > 0 ? round(fatGrams / weightKg, 2) : 0,
      kcal: round(fatKcal, 0),
      percent: round(fatPct, 1),
    },
    saturatedFatMax: {
      grams: round(satFatGrams, 1),
      kcal: round(satFatGrams * 9, 0),
      percent: round(satFatPct, 1),
    },
    fiberGrams: round(fiberGrams, 1),
    waterMl: round(waterMl, 0),
    sodiumMaxMg,
    potassiumTargetMg,
    calciumMg,
    ironMg,
    clinicalNotes,
  };
}

// ---------- Clinical Safety Screening Engine ----------
export interface SafetyCheckInput {
  ageYears: number;
  bmi?: number;
  conditions: string[]; // lowercase keywords or protocol IDs
  isPregnant?: boolean;
  isLactating?: boolean;
  isCriticallyIll?: boolean;
  hasEatingDisorder?: boolean;
  egfr?: number;
}

export interface SafetyAlert {
  severity: 'high' | 'moderate';
  code: string;
  blocksAutoPlan: boolean;
  message: BilingualText;
}

export function evaluateClinicalSafety(input: SafetyCheckInput): SafetyAlert[] {
  const alerts: SafetyAlert[] = [];
  const condSet = input.conditions.map((c) => c.toLowerCase());

  if (input.isPregnant || condSet.some((c) => c.includes('pregnan') || c.includes('حمل'))) {
    alerts.push({
      severity: 'high',
      code: 'PREGNANCY',
      blocksAutoPlan: true,
      message: {
        en: 'Pregnancy: Do not use automatic weight-loss plans. Individualize with OB/GYN & registered dietitian.',
        ar: 'حالة حمل: يُمنع إصدار خطط إنقاص وزن آلية؛ يلزم التخصيص بالتنسيق مع طبيب النساء وأخصائي التغذية.',
      },
    });
  }
  if (input.isLactating || condSet.some((c) => c.includes('lactat') || c.includes('رضاع'))) {
    alerts.push({
      severity: 'moderate',
      code: 'LACTATION',
      blocksAutoPlan: false,
      message: {
        en: 'Lactation: Ensure adequate energy (+330–400 kcal) and hydration; monitor milk supply.',
        ar: 'رضاعة طبيعية: التأكد من كفاية السعرات (+330–400 سعرة) والسوائل ومراقبة إدرار الحليب.',
      },
    });
  }
  if (input.ageYears < 18) {
    alerts.push({
      severity: 'high',
      code: 'PEDIATRIC',
      blocksAutoPlan: true,
      message: {
        en: 'Pediatric patient (<18 yrs): Adult cutoffs and aggressive deficits are prohibited. Use WHO growth references.',
        ar: 'مريض طفل/مراهق (<18 سنة): يُمنع استخدام عتبات البالغين أو العجز الحاد في السعرات؛ استخدم منحنيات النمو.',
      },
    });
  }
  if (input.hasEatingDisorder || condSet.some((c) => c.includes('anorexia') || c.includes('bulimia') || c.includes('eating disorder') || c.includes('اضطراب أكل'))) {
    alerts.push({
      severity: 'high',
      code: 'EATING_DISORDER',
      blocksAutoPlan: true,
      message: {
        en: 'Eating Disorder Flag: Automated calorie plans are blocked. Refer to multidisciplinary psychiatric & dietetic team.',
        ar: 'اشتباه/وجود اضطراب أكل: تم حظر التوليد الآلي للسعرات؛ يلزم التقييم عبر فريق نفسي وغذائي متخصص.',
      },
    });
  }
  if ((input.bmi !== undefined && input.bmi < 16) || condSet.some((c) => c.includes('severe malnutrition') || c.includes('سوء تغذية شديد'))) {
    alerts.push({
      severity: 'high',
      code: 'SEVERE_MALNUTRITION',
      blocksAutoPlan: true,
      message: {
        en: 'Severe Malnutrition (BMI <16): Screen for Refeeding Syndrome risk before initiating caloric increase.',
        ar: 'سوء تغذية شديد (BMI <16): يجب فحص خطر متلازمة إعادة التغذية قبل رفع السعرات.',
      },
    });
  }
  if (input.isCriticallyIll || condSet.some((c) => c.includes('icu') || c.includes('critical') || c.includes('حرجة'))) {
    alerts.push({
      severity: 'high',
      code: 'CRITICAL_ILLNESS',
      blocksAutoPlan: true,
      message: {
        en: 'Critical Illness: Do not apply ambulatory meal plans or general equations. Physician-supervised ICU nutrition required.',
        ar: 'حالة حرجة: يُمنع استخدام البروتوكولات العامة؛ يتطلب تغذية سريرية بإشراف طبي متخصص.',
      },
    });
  }
  if (
    (input.egfr !== undefined && input.egfr < 30) ||
    condSet.some((c) => c.includes('ckd') || c.includes('dialysis') || c.includes('kidney') || c.includes('كلى') || c.includes('غسيل'))
  ) {
    alerts.push({
      severity: 'high',
      code: 'ADVANCED_RENAL',
      blocksAutoPlan: true,
      message: {
        en: 'Advanced Renal Disease: Auto-plan blocked until protein, potassium, phosphorus, and fluid limits are verified against recent labs.',
        ar: 'مرض كلى متقدم: تم تعليق التوليد الآلي لحين مطابقة البروتين والبوتاسيوم والفوسفور والسوائل مع التحاليل الحديثة.',
      },
    });
  }
  if (condSet.some((c) => c.includes('cirrhosis') || c.includes('hepatic') || c.includes('تليف الكبد') || c.includes('liver failure'))) {
    alerts.push({
      severity: 'high',
      code: 'ADVANCED_LIVER',
      blocksAutoPlan: true,
      message: {
        en: 'Advanced Liver Disease: Monitor encephalopathy, ascites, sodium restriction, and late-evening snack protocol.',
        ar: 'مرض كبد متقدم: راقب الاعتلال الدماغي والاستسقاء وتقييد الصوديوم والوجبة المسائية.',
      },
    });
  }

  return alerts;
}
