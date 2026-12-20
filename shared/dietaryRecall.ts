/**
 * Phase B: 24-Hour Dietary Recall & Food Frequency Questionnaire (FFQ)
 * Pure TypeScript calculation & gap analysis engine.
 */

export interface RecallItem {
  uid: string;
  mealSlot: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  foodCode: string;
  nameAr: string;
  nameEn: string;
  quantityG: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sodium: number;
  potassium: number;
  calcium: number;
  iron: number;
}

export interface RecallTargets {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  sodiumMg: number; // upper limit
  potassiumMg: number;
  calciumMg: number;
  ironMg: number;
}

export interface NutrientGapRow {
  key: keyof RecallTargets;
  labelAr: string;
  labelEn: string;
  unit: string;
  actual: number;
  target: number;
  delta: number;
  pctOfTarget: number;
  status: 'low' | 'optimal' | 'high';
  isUpperLimit?: boolean;
}

export function sumRecallItems(items: RecallItem[]): RecallTargets {
  const acc = items.reduce(
    (s, it) => ({
      calories: s.calories + (Number(it.calories) || 0),
      proteinG: s.proteinG + (Number(it.protein) || 0),
      carbsG: s.carbsG + (Number(it.carbs) || 0),
      fatG: s.fatG + (Number(it.fat) || 0),
      fiberG: s.fiberG + (Number(it.fiber) || 0),
      sodiumMg: s.sodiumMg + (Number(it.sodium) || 0),
      potassiumMg: s.potassiumMg + (Number(it.potassium) || 0),
      calciumMg: s.calciumMg + (Number(it.calcium) || 0),
      ironMg: s.ironMg + (Number(it.iron) || 0),
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0, sodiumMg: 0, potassiumMg: 0, calciumMg: 0, ironMg: 0 },
  );
  return {
    calories: Math.round(acc.calories),
    proteinG: +acc.proteinG.toFixed(1),
    carbsG: +acc.carbsG.toFixed(1),
    fatG: +acc.fatG.toFixed(1),
    fiberG: +acc.fiberG.toFixed(1),
    sodiumMg: Math.round(acc.sodiumMg),
    potassiumMg: Math.round(acc.potassiumMg),
    calciumMg: Math.round(acc.calciumMg),
    ironMg: +acc.ironMg.toFixed(1),
  };
}

export function calculateRecallGaps(actual: RecallTargets, target: RecallTargets): NutrientGapRow[] {
  const defs: Array<{ key: keyof RecallTargets; labelAr: string; labelEn: string; unit: string; isUpperLimit?: boolean }> = [
    { key: 'calories', labelAr: 'السعرات الحرارية', labelEn: 'Energy', unit: 'kcal' },
    { key: 'proteinG', labelAr: 'البروتين', labelEn: 'Protein', unit: 'g' },
    { key: 'carbsG', labelAr: 'الكربوهيدرات', labelEn: 'Carbs', unit: 'g' },
    { key: 'fatG', labelAr: 'الدهون', labelEn: 'Fat', unit: 'g' },
    { key: 'fiberG', labelAr: 'الألياف', labelEn: 'Fiber', unit: 'g' },
    { key: 'sodiumMg', labelAr: 'الصوديوم (حد أقصى)', labelEn: 'Sodium (Upper)', unit: 'mg', isUpperLimit: true },
    { key: 'potassiumMg', labelAr: 'البوتاسيوم', labelEn: 'Potassium', unit: 'mg' },
    { key: 'calciumMg', labelAr: 'الكالسيوم', labelEn: 'Calcium', unit: 'mg' },
    { key: 'ironMg', labelAr: 'الحديد', labelEn: 'Iron', unit: 'mg' },
  ];

  return defs.map((d) => {
    const a = actual[d.key];
    const t = Math.max(1, target[d.key]);
    const pct = Math.round((a / t) * 100);
    let status: NutrientGapRow['status'] = 'optimal';
    if (d.isUpperLimit) {
      status = pct > 100 ? 'high' : 'optimal';
    } else if (pct < 80) {
      status = 'low';
    } else if (pct > 120) {
      status = 'high';
    }
    return {
      key: d.key,
      labelAr: d.labelAr,
      labelEn: d.labelEn,
      unit: d.unit,
      actual: a,
      target: target[d.key],
      delta: +(a - target[d.key]).toFixed(1),
      pctOfTarget: pct,
      status,
      isUpperLimit: d.isUpperLimit,
    };
  });
}

export type FfqFrequency = 'never' | 'weekly_1_2' | 'weekly_3_5' | 'daily' | 'multi_daily';

export interface FfqItemDef {
  id: string;
  labelAr: string;
  labelEn: string;
  direction: 'protective' | 'limit';
}

export const FFQ_ITEMS: FfqItemDef[] = [
  { id: 'vegetables', labelAr: 'الخضروات والورقيات الطازجة', labelEn: 'Fresh Vegetables & Greens', direction: 'protective' },
  { id: 'fruits', labelAr: 'الفواكه الكاملة', labelEn: 'Whole Fruits', direction: 'protective' },
  { id: 'legumes', labelAr: 'البقوليات (عدس/فول/حمص)', labelEn: 'Legumes (lentils/beans)', direction: 'protective' },
  { id: 'whole_grains', labelAr: 'الحبوب الكاملة (شوفان/برغل/قمح كامل)', labelEn: 'Whole Grains', direction: 'protective' },
  { id: 'fish', labelAr: 'الأسماك والمأكولات البحرية', labelEn: 'Fish & Seafood', direction: 'protective' },
  { id: 'olive_nuts', labelAr: 'زيت الزيتون والمكسرات النيئة', labelEn: 'Olive Oil & Raw Nuts', direction: 'protective' },
  { id: 'dairy', labelAr: 'الحليب والألبان الطبيعية', labelEn: 'Natural Dairy / Yogurt', direction: 'protective' },
  { id: 'red_processed_meat', labelAr: 'اللحوم المصنعة والمقلية', labelEn: 'Processed / Fried Meats', direction: 'limit' },
  { id: 'sugary_drinks', labelAr: 'المشروبات الغازية والعصائر المحلاة', labelEn: 'Sugary Drinks & Juices', direction: 'limit' },
  { id: 'ultra_processed', labelAr: 'المخبوزات والحلويات والوجبات السريعة', labelEn: 'Ultra-Processed Sweets / Fast Food', direction: 'limit' },
];

const FREQ_WEIGHT: Record<FfqFrequency, number> = {
  never: 0,
  weekly_1_2: 1,
  weekly_3_5: 2,
  daily: 3,
  multi_daily: 4,
};

export interface FfqScoreResult {
  score: number; // 0..100
  rawPoints: number;
  maxPoints: number;
  tierAr: string;
  tierEn: string;
  tone: 'emerald' | 'amber' | 'rose';
  redFlagsAr: string[];
  redFlagsEn: string[];
}

export function evaluateFfq(answers: Record<string, FfqFrequency>): FfqScoreResult {
  let rawPoints = 0;
  const maxPoints = FFQ_ITEMS.length * 4;
  const redFlagsAr: string[] = [];
  const redFlagsEn: string[] = [];

  for (const item of FFQ_ITEMS) {
    const f = answers[item.id] ?? 'weekly_1_2';
    const w = FREQ_WEIGHT[f] ?? 0;
    if (item.direction === 'protective') {
      rawPoints += w;
      if (w === 0) {
        redFlagsAr.push(`انعدام أو ضعف شديد في تناول: ${item.labelAr}`);
        redFlagsEn.push(`Very low intake of: ${item.labelEn}`);
      }
    } else {
      rawPoints += 4 - w;
      if (w >= 3) {
        redFlagsAr.push(`استهلاك مرتفع يومياً من: ${item.labelAr}`);
        redFlagsEn.push(`High daily intake of: ${item.labelEn}`);
      }
    }
  }

  const score = Math.round((rawPoints / maxPoints) * 100);
  if (score >= 72) {
    return {
      score,
      rawPoints,
      maxPoints,
      tierAr: 'نمط غذائي صحي ومرتفع الجودة',
      tierEn: 'High Diet Quality Pattern',
      tone: 'emerald',
      redFlagsAr,
      redFlagsEn,
    };
  }
  if (score >= 48) {
    return {
      score,
      rawPoints,
      maxPoints,
      tierAr: 'نمط غذائي متوسط — يحتاج تحسيناً انتقائياً',
      tierEn: 'Moderate Diet Quality — Targeted Optimization',
      tone: 'amber',
      redFlagsAr,
      redFlagsEn,
    };
  }
  return {
    score,
    rawPoints,
    maxPoints,
    tierAr: 'نمط غذائي منخفض الجودة — يحتاج تدخلاً تغذوياً',
    tierEn: 'Low Diet Quality — Intervention Needed',
    tone: 'rose',
    redFlagsAr,
    redFlagsEn,
  };
}
