/**
 * Phase 5 Clinical Engine: Cardiometabolic/Inflammation, Bariatrics/Oncology & Practical Clinic Tools
 * Pure TypeScript, zero external dependencies.
 */
import { round } from './clinicalEngine.ts';
import type { SeverityTone } from './clinicalCare.ts';

/* =====================================================================
   1. Cardiometabolic Indices: VAI, LAP, HSI, De Ritis
   ===================================================================== */
export function calculateCardioMetabolic(params: {
  gender: 'male' | 'female';
  waistCm: number;
  bmi: number;
  tgMgDl: number;
  hdlMgDl: number;
  astUL: number;
  altUL: number;
  hasDiabetes: boolean;
}) {
  const tgMmol = Math.max(0.1, params.tgMgDl / 88.57);
  const hdlMmol = Math.max(0.1, params.hdlMgDl / 38.67);
  const wc = Math.max(40, params.waistCm);
  const bmi = Math.max(10, params.bmi);

  // VAI — Amato MC et al. Diabetes Care 2010
  const vai =
    params.gender === 'male'
      ? (wc / (39.68 + 1.88 * bmi)) * (tgMmol / 1.03) * (1.31 / hdlMmol)
      : (wc / (36.58 + 1.89 * bmi)) * (tgMmol / 0.81) * (1.52 / hdlMmol);

  // LAP — Kahn HS, BMC Cardiovasc Disord 2005 (using cm & mmol/L)
  const wcOffset = params.gender === 'male' ? 65 : 58;
  const lap = Math.max(0, (wc - wcOffset) * tgMmol);

  // HSI — Lee JH et al. Dig Liver Dis 2010
  const hsi = 8 * (Math.max(1, params.altUL) / Math.max(1, params.astUL)) + bmi + (params.hasDiabetes ? 2 : 0) + (params.gender === 'female' ? 2 : 0);

  // De Ritis (AST/ALT)
  const deRitis = Math.max(1, params.astUL) / Math.max(1, params.altUL);

  return {
    vai: round(vai, 2),
    vaiTone: (vai > 2.5 ? 'rose' : vai > 1.7 ? 'amber' : 'emerald') as SeverityTone,
    lap: round(lap, 1),
    lapTone: (lap > 60 ? 'rose' : lap > 34 ? 'amber' : 'emerald') as SeverityTone,
    hsi: round(hsi, 1),
    hsiTone: (hsi > 36 ? 'rose' : hsi >= 30 ? 'amber' : 'emerald') as SeverityTone,
    deRitis: round(deRitis, 2),
    reference: 'Amato 2010 (VAI); Kahn 2005 (LAP); Lee 2010 (HSI); Botros & Sikaris 2013 (AST/ALT)',
  };
}

/* =====================================================================
   2. MEDAS-14 Mediterranean Diet Adherence Screener (PREDIMED)
   ===================================================================== */
export interface MedasQuestion {
  id: string;
  ar: string;
  en: string;
}

export const MEDAS_QUESTIONS: MedasQuestion[] = [
  { id: 'olive_oil_main', ar: 'استخدام زيت الزيتون البكر كدهن أساسي في الطبخ', en: 'Olive oil as main culinary fat' },
  { id: 'olive_oil_4tbsp', ar: 'تناول ≥4 ملاعق كبيرة زيت زيتون يومياً', en: '≥4 tbsp olive oil per day' },
  { id: 'veg_2', ar: 'تناول ≥2 حصص خضار يومياً (إحداها نيئة/سلطة)', en: '≥2 servings vegetables/day' },
  { id: 'fruit_3', ar: 'تناول ≥3 حصص فاكهة يومياً', en: '≥3 servings fruit/day' },
  { id: 'red_meat_low', ar: 'اللحوم الحمراء/المصنعة <1 حصة يومياً', en: 'Red/processed meat <1 serving/day' },
  { id: 'butter_low', ar: 'الزبدة/المارجرين/الكريمة <1 حصة يومياً', en: 'Butter/cream/margarine <1 serving/day' },
  { id: 'soda_low', ar: 'المشروبات الغازية/المحلاة <1 كوب يومياً', en: 'Sugar-sweetened drinks <1/day' },
  { id: 'legumes_3', ar: 'تناول البقوليات ≥3 حصص أسبوعياً', en: 'Legumes ≥3 servings/week' },
  { id: 'fish_3', ar: 'تناول الأسماك/المأكولات البحرية ≥3 حصص أسبوعياً', en: 'Fish/seafood ≥3 servings/week' },
  { id: 'sweets_low', ar: 'المخبوزات والحلويات التجارية <3 مرات أسبوعياً', en: 'Commercial sweets <3/week' },
  { id: 'nuts_3', ar: 'المكسرات غير المملحة ≥3 حصص أسبوعياً', en: 'Nuts ≥3 servings/week' },
  { id: 'poultry_pref', ar: 'تفضيل الدواجن/الأسماك على اللحوم الحمراء', en: 'Prefer poultry over red meat' },
  { id: 'sofrito_2', ar: 'طبخ الخضار بالطماطم والثوم والبصل وزيت الزيتون ≥2/أسبوع', en: 'Sofrito (tomato/garlic/olive oil) ≥2/week' },
  { id: 'whole_grains', ar: 'الاعتماد على الحبوب الكاملة بدلاً من المكرّرة', en: 'Prefer whole grains over refined (adapted from alcohol item)' },
];

export function scoreMedas(answers: Record<string, boolean>) {
  const score = MEDAS_QUESTIONS.reduce((s, q) => s + (answers[q.id] ? 1 : 0), 0);
  const level = score >= 10 ? 'high' : score >= 7 ? 'moderate' : 'low';
  const tone: SeverityTone = level === 'high' ? 'emerald' : level === 'moderate' ? 'amber' : 'rose';
  return {
    score,
    max: 14,
    level,
    tone,
    labelAr: level === 'high' ? 'التزام ممتاز بحمية المتوسط (≥10)' : level === 'moderate' ? 'التزام متوسط (7–9)' : 'التزام منخفض (≤6)',
    labelEn: level === 'high' ? 'High Adherence (≥10)' : level === 'moderate' ? 'Moderate Adherence (7–9)' : 'Low Adherence (≤6)',
    reference: 'Schröder H et al. J Nutr 2011;141(6):1140–1145 (PREDIMED MEDAS-14, adapted halal-friendly)',
  };
}

/* =====================================================================
   3. Bariatric Surgery Outcomes (%TWL, %EWL) & ASMBS Guidelines
   ===================================================================== */
export function calculateBariatricOutcomes(preOpWeightKg: number, currentWeightKg: number, idealWeightKg: number) {
  const pre = Math.max(1, preOpWeightKg);
  const lostKg = round(Math.max(0, pre - currentWeightKg), 1);
  const twlPct = round((lostKg / pre) * 100, 1);
  const excessKg = Math.max(0.1, pre - idealWeightKg);
  const ewlPct = round((lostKg / excessKg) * 100, 1);
  return {
    lostKg,
    twlPct,
    ewlPct,
    success: ewlPct >= 50 || twlPct >= 20,
    tone: (ewlPct >= 50 ? 'emerald' : ewlPct >= 30 ? 'amber' : 'rose') as SeverityTone,
    reference: 'ASMBS Standardized Outcomes Reporting (Brethauer et al., SOARD 2015)',
  };
}

export const ASMBS_MICRONUTRIENTS = [
  { nameAr: 'فيتامينات متعددة كاملة (Bariatric MVI)', nameEn: 'High-Potency Multivitamin', dose: '2× adult RDA daily', noteAr: 'يجب أن تحتوي على الزنك والنحاس والسيلينيوم', noteEn: 'Must include Zn, Cu, Se, Folate' },
  { nameAr: 'فيتامين B12', nameEn: 'Vitamin B12', dose: '350–1,000 mcg/d PO (or 1,000 mcg IM/mo)', noteAr: 'أساسي مدى الحياة بعد التكميم/التحويل', noteEn: 'Lifelong post-VSG & RYGB' },
  { nameAr: 'سترات الكالسيوم', nameEn: 'Calcium Citrate', dose: '1,200–1,500 mg/d (مقسّمة)', noteAr: 'تفصل عن الحديد بـ 2 ساعة على الأقل', noteEn: 'Separate from iron by ≥2 hr' },
  { nameAr: 'فيتامين D3', nameEn: 'Vitamin D3', dose: '3,000 IU/d (هدف المصل >30 ng/mL)', noteAr: 'تزداد في حالات سوء الامتصاص', noteEn: 'Titrate to serum 25(OH)D >30' },
  { nameAr: 'الحديد الأولي', nameEn: 'Elemental Iron', dose: '45–60 mg/d (مع فيتامين C)', noteAr: 'للنساء في سن الإنجاب بعد الجراحة', noteEn: 'Higher in menstruating females' },
  { nameAr: 'الثيامين (B1)', nameEn: 'Thiamin (B1)', dose: '12 mg/d (ويرتفع عند القيء المستمر)', noteAr: 'ضروري للوقاية من اعتلال فيرنيكه', noteEn: 'Critical if persistent vomiting' },
];

export const BARIATRIC_PHASES = [
  { phase: '1', ar: 'السوائل الصافية (أيام 1–3)', en: 'Clear Liquids (Days 1–3)', targetAr: 'رشفات صغيرة، 1.2–1.5 L سوائل بدون سكر/غازات' },
  { phase: '2', ar: 'السوائل الكاملة والبروتين (أسابيع 1–2)', en: 'Full Liquids (Weeks 1–2)', targetAr: 'بروتين سائل 60–80 g/d، لبن رايب/حليب خالي الدسم' },
  { phase: '3', ar: 'الأطعمة المهروسة واللينة (أسابيع 3–6)', en: 'Pureed / Soft (Weeks 3–6)', targetAr: 'بيض مسلوق، سمك طري، زبادي يوناني، مضغ جيد' },
  { phase: '4', ar: 'النظام الصلب المتوازن (بعد الأسبوع 6)', en: 'Regular Textured (Week 6+)', targetAr: 'البروتين أولاً في كل وجبة، فصل الشرب عن الأكل 30 دقيقة' },
];

/* =====================================================================
   4. Oncology PG-SGA Short Risk Scorer
   ===================================================================== */
export function calculatePgSgaShort(params: {
  weightLossScore: number; // 0-4
  intakeScore: number; // 0-4
  symptomCount: number; // each nutrition-impact symptom adds 1-2 pts
  activityScore: number; // 0-3
  weightKg: number;
}) {
  const total = params.weightLossScore + params.intakeScore + params.symptomCount + params.activityScore;
  const triage = total >= 9 ? 'critical' : total >= 4 ? 'moderate' : total >= 2 ? 'education' : 'routine';
  const tone: SeverityTone = triage === 'critical' ? 'rose' : triage === 'moderate' ? 'amber' : 'emerald';
  return {
    total,
    triage,
    tone,
    kcalTarget: [round(params.weightKg * 25, 0), round(params.weightKg * 30, 0)] as [number, number],
    proteinTarget: [round(params.weightKg * 1.2, 0), round(params.weightKg * 1.5, 0)] as [number, number],
    labelAr:
      triage === 'critical'
        ? 'تدخل تغذوي عاجل ومتكثّف (≥9 نقاط)'
        : triage === 'moderate'
          ? 'تدخل أخصائي تغذية لعلاج الأعراض (4–8)'
          : triage === 'education'
            ? 'تثقيف غذائي ودعم وقائي (2–3)'
            : 'متابعة روتينية (0–1)',
    labelEn:
      triage === 'critical'
        ? 'Critical nutrition intervention (≥9)'
        : triage === 'moderate'
          ? 'Dietitian symptom intervention (4–8)'
          : triage === 'education'
            ? 'Patient/family education (2–3)'
            : 'Routine monitoring (0–1)',
    reference: 'Ottery FD. Oncology 1996 (PG-SGA); ESPEN Guidelines on Nutrition in Cancer Patients (2021)',
  };
}

/* =====================================================================
   5. Ramadan & Intermittent Fasting Meal Splitter
   ===================================================================== */
export function splitFastingDay(params: {
  mode: 'ramadan' | 'if_16_8';
  targetKcal: number;
  targetProteinG: number;
  targetFluidMl: number;
}) {
  if (params.mode === 'ramadan') {
    return {
      meals: [
        { nameAr: 'تمر وماء (كسر الصيام)', nameEn: 'Break-Fast (Dates & Water)', kcal: round(params.targetKcal * 0.1, 0), proteinG: round(params.targetProteinG * 0.05, 0), fluidMl: round(params.targetFluidMl * 0.2, 0) },
        { nameAr: 'وجبة الإفطار الرئيسية', nameEn: 'Main Iftar Meal', kcal: round(params.targetKcal * 0.4, 0), proteinG: round(params.targetProteinG * 0.42, 0), fluidMl: round(params.targetFluidMl * 0.2, 0) },
        { nameAr: 'وجبة خفيفة بعد التراويح', nameEn: 'Post-Tarawih Snack', kcal: round(params.targetKcal * 0.2, 0), proteinG: round(params.targetProteinG * 0.18, 0), fluidMl: round(params.targetFluidMl * 0.35, 0) },
        { nameAr: 'وجبة السحور (بطيئة الهضم)', nameEn: 'Suhoor (Slow-Digesting)', kcal: round(params.targetKcal * 0.3, 0), proteinG: round(params.targetProteinG * 0.35, 0), fluidMl: round(params.targetFluidMl * 0.25, 0) },
      ],
    };
  }
  return {
    meals: [
      { nameAr: 'الوجبة الأولى (بداية نافذة الأكل)', nameEn: 'Meal 1 (Window Open)', kcal: round(params.targetKcal * 0.4, 0), proteinG: round(params.targetProteinG * 0.4, 0), fluidMl: round(params.targetFluidMl * 0.35, 0) },
      { nameAr: 'وجبة خفيفة عالية البروتين', nameEn: 'High-Protein Snack', kcal: round(params.targetKcal * 0.2, 0), proteinG: round(params.targetProteinG * 0.2, 0), fluidMl: round(params.targetFluidMl * 0.3, 0) },
      { nameAr: 'الوجبة الثانية (نهاية النافذة)', nameEn: 'Meal 2 (Window Close)', kcal: round(params.targetKcal * 0.4, 0), proteinG: round(params.targetProteinG * 0.4, 0), fluidMl: round(params.targetFluidMl * 0.35, 0) },
    ],
  };
}

/* =====================================================================
   6. Smart Weekly Categorized Grocery List Builder
   ===================================================================== */
export interface GroceryItem {
  deptAr: string;
  deptEn: string;
  nameAr: string;
  nameEn: string;
  qty: string;
}

export function buildWeeklyGroceryList(targetKcal: number, days = 7): GroceryItem[] {
  const scale = (targetKcal / 1800) * (days / 7);
  const g = (base: number) => `${Math.max(1, Math.round(base * scale * 10) / 10)}`;
  return [
    { deptAr: 'البروتينات واللحوم', deptEn: 'Proteins', nameAr: 'صدر دجاج / ديك رومي', nameEn: 'Chicken/Turkey breast', qty: `${g(1.2)} kg` },
    { deptAr: 'البروتينات واللحوم', deptEn: 'Proteins', nameAr: 'سمك / تونة / سلمون', nameEn: 'Fish / Salmon / Tuna', qty: `${g(0.6)} kg` },
    { deptAr: 'البروتينات واللحوم', deptEn: 'Proteins', nameAr: 'بيض كامل', nameEn: 'Whole eggs', qty: `${Math.max(6, Math.round(14 * scale))} pcs` },
    { deptAr: 'الألبان', deptEn: 'Dairy', nameAr: 'زبادي يوناني / قريش قليل الدسم', nameEn: 'Greek yogurt / Cottage cheese', qty: `${g(1.0)} kg` },
    { deptAr: 'الحبوب والبقوليات', deptEn: 'Grains & Legumes', nameAr: 'شوفان أو أرز بسمتي/بني', nameEn: 'Oats / Basmati or Brown rice', qty: `${g(0.7)} kg` },
    { deptAr: 'الحبوب والبقوليات', deptEn: 'Grains & Legumes', nameAr: 'عدس / حمص / فول', nameEn: 'Lentils / Chickpeas / Fava', qty: `${g(0.4)} kg` },
    { deptAr: 'الخضروات', deptEn: 'Vegetables', nameAr: 'خضار سلطة (خيار، طماطم، جرجير، خس)', nameEn: 'Salad greens & vegetables', qty: `${g(2.0)} kg` },
    { deptAr: 'الخضروات', deptEn: 'Vegetables', nameAr: 'خضار طبخ (كوسا، بروكلي، فاصوليا)', nameEn: 'Cooking veg (zucchini, broccoli)', qty: `${g(1.5)} kg` },
    { deptAr: 'الفواكه', deptEn: 'Fruits', nameAr: 'فواكه موسمية (تفاح/برتقال/توت/موز)', nameEn: 'Seasonal fruits', qty: `${g(1.5)} kg` },
    { deptAr: 'الدهون الصحية والمكسرات', deptEn: 'Healthy Fats', nameAr: 'زيت زيتون بكر ممتاز', nameEn: 'Extra virgin olive oil', qty: `${Math.max(100, Math.round(150 * scale))} mL` },
    { deptAr: 'الدهون الصحية والمكسرات', deptEn: 'Healthy Fats', nameAr: 'لوز / جوز غير مملح', nameEn: 'Unsalted almonds / walnuts', qty: `${Math.max(100, Math.round(210 * scale))} g` },
  ];
}
