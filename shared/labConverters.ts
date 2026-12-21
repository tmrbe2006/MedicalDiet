/**
 * Phase 5: Clinical Lab Unit Converters & Daily Supplement Upper Limits (UL) Checker
 * Sources: SI / Conventional Conversion Factors (AMA/NIST) & NASEM DRI Tolerable Upper Intake Levels.
 */

export interface LabUnitDef {
  id: string;
  labelAr: string;
  labelEn: string;
  conventionalUnit: string;
  siUnit: string;
  // valueInSi = valueInConv * factor (unless custom formula like HbA1c)
  factorToSi: number;
  decimalsConv: number;
  decimalsSi: number;
  noteAr: string;
  noteEn: string;
}

export const LAB_CONVERTERS: LabUnitDef[] = [
  { id: 'glucose', labelAr: 'السكر بالدم (Glucose)', labelEn: 'Blood Glucose', conventionalUnit: 'mg/dL', siUnit: 'mmol/L', factorToSi: 0.0555, decimalsConv: 0, decimalsSi: 2, noteAr: 'صائم طبيعي <100 mg/dL (<5.6 mmol/L)', noteEn: 'Normal fasting <100 mg/dL (<5.6 mmol/L)' },
  { id: 'cholesterol', labelAr: 'الكوليسترول / LDL / HDL', labelEn: 'Total Chol / LDL / HDL', conventionalUnit: 'mg/dL', siUnit: 'mmol/L', factorToSi: 0.0259, decimalsConv: 0, decimalsSi: 2, noteAr: 'الكوليسترول المرغوب <200 mg/dL (<5.2 mmol/L)', noteEn: 'Desirable TC <200 mg/dL (<5.2 mmol/L)' },
  { id: 'triglycerides', labelAr: 'الدهون الثلاثية (TG)', labelEn: 'Triglycerides', conventionalUnit: 'mg/dL', siUnit: 'mmol/L', factorToSi: 0.0113, decimalsConv: 0, decimalsSi: 2, noteAr: 'طبيعي <150 mg/dL (<1.7 mmol/L)', noteEn: 'Normal <150 mg/dL (<1.7 mmol/L)' },
  { id: 'creatinine', labelAr: 'الكرياتينين (Creatinine)', labelEn: 'Serum Creatinine', conventionalUnit: 'mg/dL', siUnit: 'µmol/L', factorToSi: 88.4, decimalsConv: 2, decimalsSi: 0, noteAr: 'طبيعي تقريباً 0.6–1.2 mg/dL (53–106 µmol/L)', noteEn: 'Typical ref 0.6–1.2 mg/dL (53–106 µmol/L)' },
  { id: 'urea', labelAr: 'اليوريا (BUN)', labelEn: 'Blood Urea Nitrogen (BUN)', conventionalUnit: 'mg/dL', siUnit: 'mmol/L', factorToSi: 0.357, decimalsConv: 0, decimalsSi: 1, noteAr: 'طبيعي 7–20 mg/dL (2.5–7.1 mmol/L)', noteEn: 'Typical ref 7–20 mg/dL (2.5–7.1 mmol/L)' },
  { id: 'bilirubin', labelAr: 'البيليروبين الكلي (Bilirubin)', labelEn: 'Total Bilirubin', conventionalUnit: 'mg/dL', siUnit: 'µmol/L', factorToSi: 17.1, decimalsConv: 2, decimalsSi: 1, noteAr: 'طبيعي 0.2–1.2 mg/dL (3.4–20.5 µmol/L)', noteEn: 'Typical ref 0.2–1.2 mg/dL (3.4–20.5 µmol/L)' },
  { id: 'calcium', labelAr: 'الكالسيوم بالدم (Calcium)', labelEn: 'Serum Calcium', conventionalUnit: 'mg/dL', siUnit: 'mmol/L', factorToSi: 0.25, decimalsConv: 1, decimalsSi: 2, noteAr: 'طبيعي 8.5–10.2 mg/dL (2.12–2.55 mmol/L)', noteEn: 'Typical ref 8.5–10.2 mg/dL (2.12–2.55 mmol/L)' },
  { id: 'uric_acid', labelAr: 'حمض اليوريك (Uric Acid)', labelEn: 'Uric Acid', conventionalUnit: 'mg/dL', siUnit: 'µmol/L', factorToSi: 59.48, decimalsConv: 1, decimalsSi: 0, noteAr: 'طبيعي 3.5–7.0 mg/dL (208–416 µmol/L)', noteEn: 'Typical ref 3.5–7.0 mg/dL (208–416 µmol/L)' },
  { id: 'vitamin_d', labelAr: 'فيتامين د (25-OH Vit D)', labelEn: 'Vitamin D (25-OH)', conventionalUnit: 'ng/mL', siUnit: 'nmol/L', factorToSi: 2.496, decimalsConv: 1, decimalsSi: 0, noteAr: 'كافٍ ≥30 ng/mL (≥75 nmol/L)', noteEn: 'Sufficient ≥30 ng/mL (≥75 nmol/L)' },
  { id: 'albumin', labelAr: 'الألبومين (Albumin)', labelEn: 'Serum Albumin', conventionalUnit: 'g/dL', siUnit: 'g/L', factorToSi: 10, decimalsConv: 1, decimalsSi: 0, noteAr: 'طبيعي 3.5–5.0 g/dL (35–50 g/L)', noteEn: 'Typical ref 3.5–5.0 g/dL (35–50 g/L)' },
];

export function convertLabValue(id: string, value: number, direction: 'toSi' | 'toConv'): number {
  const def = LAB_CONVERTERS.find((c) => c.id === id);
  if (!def || !Number.isFinite(value)) return 0;
  if (direction === 'toSi') return +(value * def.factorToSi).toFixed(def.decimalsSi);
  return +(value / def.factorToSi).toFixed(def.decimalsConv);
}

/** IFCC HbA1c % <-> mmol/mol */
export function convertHba1c(value: number, direction: 'pctToMmol' | 'mmolToPct'): number {
  if (!Number.isFinite(value)) return 0;
  if (direction === 'pctToMmol') return Math.round((value - 2.15) * 10.929);
  return +(value / 10.929 + 2.15).toFixed(1);
}

// ---------- Supplement Tolerable Upper Intake Level (UL) ----------
export interface SupplementUlDef {
  id: string;
  nameAr: string;
  nameEn: string;
  unit: string;
  ulAdult: number;
  noteAr: string;
  noteEn: string;
}

export const SUPPLEMENT_UL_TABLE: SupplementUlDef[] = [
  { id: 'vit_a', nameAr: 'فيتامين A (ريتينول)', nameEn: 'Vitamin A (preformed)', unit: 'mcg RAE', ulAdult: 3000, noteAr: 'خطر سمية كبدية وتشوهات جنينية عند التجاوز', noteEn: 'Liver toxicity & teratogenic risk above UL' },
  { id: 'vit_d', nameAr: 'فيتامين D3', nameEn: 'Vitamin D3', unit: 'IU', ulAdult: 4000, noteAr: 'جرعات علاجية أعلى فقط بإشراف طبي ومتابعة 25-OH', noteEn: 'Higher therapeutic doses require lab monitoring' },
  { id: 'vit_e', nameAr: 'فيتامين E', nameEn: 'Vitamin E (α-tocopherol)', unit: 'mg', ulAdult: 1000, noteAr: 'قد يرفع خطر النزيف مع مضادات التجلط', noteEn: 'May increase bleeding risk with anticoagulants' },
  { id: 'vit_c', nameAr: 'فيتامين C', nameEn: 'Vitamin C', unit: 'mg', ulAdult: 2000, noteAr: 'اضطراب معدي ورفع خطر حصوات الأوكسالات', noteEn: 'GI distress & oxalate stone risk' },
  { id: 'vit_b6', nameAr: 'فيتامين B6 (بيريدوكسين)', nameEn: 'Vitamin B6', unit: 'mg', ulAdult: 100, noteAr: 'خطر اعتلال عصبي طرفي عند الاستخدام المزمن المرتفع', noteEn: 'Peripheral neuropathy risk with chronic high dose' },
  { id: 'folate', nameAr: 'حمض الفوليك (B9 صناعي)', nameEn: 'Folic Acid (synthetic)', unit: 'mcg', ulAdult: 1000, noteAr: 'قد يخفي أعراض نقص فيتامين B12', noteEn: 'Can mask B12 deficiency anemia' },
  { id: 'iron', nameAr: 'الحديد العنصري', nameEn: 'Elemental Iron', unit: 'mg', ulAdult: 45, noteAr: 'إمساك/غثيان وخطر تراكم الحديد (إلا بوصفة أنيميا)', noteEn: 'GI side effects & overload unless prescribed' },
  { id: 'zinc', nameAr: 'الزنك العنصري', nameEn: 'Elemental Zinc', unit: 'mg', ulAdult: 40, noteAr: 'يُضعف امتصاص النحاس عند الاستخدام المزمن >40mg', noteEn: 'Depletes copper with chronic intake >40mg' },
  { id: 'calcium', nameAr: 'الكالسيوم الكلي', nameEn: 'Calcium (total)', unit: 'mg', ulAdult: 2500, noteAr: 'الحد 2000mg لمن هم فوق 50 سنة (حصوات كلى)', noteEn: '2000mg UL for age >50y' },
  { id: 'magnesium', nameAr: 'المغنيسيوم (من المكملات فقط)', nameEn: 'Magnesium (supplements only)', unit: 'mg', ulAdult: 350, noteAr: 'إسهال وتشنجات بطنية عند التجاوز', noteEn: 'Laxative effect & cramps above 350mg' },
  { id: 'selenium', nameAr: 'السيلينيوم', nameEn: 'Selenium', unit: 'mcg', ulAdult: 400, noteAr: 'تسمم السيلينيوم (تساقط شعر وهشاشة أظافر)', noteEn: 'Selenosis risk above 400mcg/d' },
  { id: 'iodine', nameAr: 'اليود', nameEn: 'Iodine', unit: 'mcg', ulAdult: 1100, noteAr: 'قد يؤثر سلباً على وظائف الغدة الدرقية', noteEn: 'May trigger thyroid dysfunction' },
];

export interface UlCheckResult {
  pctOfUl: number;
  status: 'safe' | 'caution' | 'exceeds';
  labelAr: string;
  labelEn: string;
}

export function checkSupplementUl(ulId: string, dailyDose: number): UlCheckResult {
  const def = SUPPLEMENT_UL_TABLE.find((u) => u.id === ulId);
  if (!def || def.ulAdult <= 0) {
    return { pctOfUl: 0, status: 'safe', labelAr: 'ضمن الحد الآمن', labelEn: 'Safe' };
  }
  const pct = Math.round((Math.max(0, dailyDose) / def.ulAdult) * 100);
  if (pct > 100) {
    return {
      pctOfUl: pct,
      status: 'exceeds',
      labelAr: `يتجاوز الحد الأقصى الآمن (${pct}%) — راجع الجرعة طبياً`,
      labelEn: `Exceeds Upper Limit (${pct}%) — verify medically`,
    };
  }
  if (pct >= 80) {
    return {
      pctOfUl: pct,
      status: 'caution',
      labelAr: `قريب من الحد الأقصى الآمن (${pct}%)`,
      labelEn: `Near Upper Limit (${pct}%)`,
    };
  }
  return {
    pctOfUl: pct,
    status: 'safe',
    labelAr: `ضمن النطاق الآمن (${pct}% من UL)`,
    labelEn: `Within Safe Limit (${pct}% of UL)`,
  };
}
