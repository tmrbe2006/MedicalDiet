/**
 * Phase E: Real-time Meal Plan Safety Scanner
 * Checks foods against:
 * 1) Patient allergies / intolerances
 * 2) Active medications (key drug-nutrient & drug-food rules)
 * 3) Clinical disease restrictions (CKD K+/Na+, Gout/Purine, Stones/Oxalate, IBS/FODMAP)
 */
import { CLINICAL_FOOD_FLAGS } from './clinicalPhase3.ts';

export interface FoodSafetyInput {
  code?: string;
  nameAr: string;
  nameEn: string;
  allergens?: string[];
  sodium?: number; // per 100g
  potassium?: number; // per 100g
  sugar?: number; // per 100g
}

export interface MealSafetyWarning {
  severity: 'critical' | 'warning';
  category: 'allergy' | 'medication' | 'clinical';
  messageAr: string;
  messageEn: string;
}

const ALLERGEN_SYNONYMS: Array<{ key: string; terms: string[] }> = [
  { key: 'milk', terms: ['milk', 'dairy', 'cheese', 'yogurt', 'butter', 'whey', 'casein', 'حليب', 'لبن', 'جبن', 'زبادي', 'زبدة', 'ألبان'] },
  { key: 'gluten', terms: ['wheat', 'gluten', 'bread', 'pasta', 'barley', 'rye', 'flour', 'خبز', 'قمح', 'مكرونة', 'دقيق', 'شعير', 'جلوتين'] },
  { key: 'peanut', terms: ['peanut', 'فول سوداني', 'سوداني'] },
  { key: 'tree_nut', terms: ['almond', 'walnut', 'cashew', 'pistachio', 'hazelnut', 'nut', 'لوز', 'جوز', 'كاجو', 'فستق', 'بندق', 'مكسرات'] },
  { key: 'egg', terms: ['egg', 'بيض'] },
  { key: 'fish', terms: ['fish', 'salmon', 'tuna', 'sardine', 'tilapia', 'سمك', 'تونة', 'سلمون', 'سردين', 'بلطي'] },
  { key: 'shellfish', terms: ['shrimp', 'prawn', 'crab', 'lobster', 'shellfish', 'جمبري', 'روبيان', 'كابوريا', 'محار'] },
  { key: 'soy', terms: ['soy', 'tofu', 'edamame', 'صويا', 'توفو'] },
  { key: 'sesame', terms: ['sesame', 'tahini', 'سمسم', 'طحينة'] },
];

export function checkFoodSafety(
  food: FoodSafetyInput,
  ctx: {
    allergiesText: string;
    diseasesText?: string;
    medicationNames?: string[];
  },
): MealSafetyWarning[] {
  const warnings: MealSafetyWarning[] = [];
  const text = `${food.nameAr} ${food.nameEn} ${(food.allergens || []).join(' ')}`.toLowerCase();
  const allergyStr = (ctx.allergiesText || '').toLowerCase();
  const diseaseStr = (ctx.diseasesText || '').toLowerCase();
  const medsStr = (ctx.medicationNames || []).join(' ').toLowerCase();

  // 1) Allergy checks
  const userTokens = allergyStr
    .split(/[,،;\/]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);

  for (const tok of userTokens) {
    let matched = text.includes(tok);
    if (!matched) {
      const synGroup = ALLERGEN_SYNONYMS.find((g) => g.key === tok || g.terms.some((t) => t === tok || tok.includes(t)));
      if (synGroup && synGroup.terms.some((t) => text.includes(t))) {
        matched = true;
      }
    }
    if (matched) {
      warnings.push({
        severity: 'critical',
        category: 'allergy',
        messageAr: `تعارض محتمل مع حساسية المريض: "${tok}"`,
        messageEn: `Possible allergen conflict: "${tok}"`,
      });
    }
  }

  // 2) Medication - Food Interactions
  if (medsStr.includes('warfarin') || medsStr.includes('وارفارين') || medsStr.includes('coumadin')) {
    if (/spinach|kale|parsley|lettuce|broccoli|cabbage|coriander|سبانخ|كرنب|بقدونس|خس|بروكلي|جرجير|ملوخية|كزبرة/.test(text)) {
      warnings.push({
        severity: 'warning',
        category: 'medication',
        messageAr: 'وارفارين: غني بفيتامين K — حافظ على ثبات الكمية أسبوعياً',
        messageEn: 'Warfarin: high Vitamin K — keep weekly intake consistent',
      });
    }
  }
  if (/statin|atorvastatin|simvastatin|rosuvastatin|nifedipine|amlodipine|tacrolimus|ستاتين|أملوديبين/.test(medsStr)) {
    if (/grapefruit|جريب فروت|جريبفروت/.test(text)) {
      warnings.push({
        severity: 'critical',
        category: 'medication',
        messageAr: 'تداخل دوائي: الجريب فروت يمنع تكسير الدواء (CYP3A4)',
        messageEn: 'Drug interaction: Grapefruit inhibits CYP3A4 metabolism',
      });
    }
  }
  if (/ace|ramipril|lisinopril|enalapril|losartan|valsartan|spironolactone|سبيرونولاكتون|لوزارتان|فالسارتان/.test(medsStr)) {
    if ((food.potassium ?? 0) >= 400) {
      warnings.push({
        severity: 'warning',
        category: 'medication',
        messageAr: `دواء يرفع البوتاسيوم: الصنف غني بالبوتاسيوم (${Math.round(food.potassium ?? 0)} mg/100g)`,
        messageEn: `K+-sparing med: High potassium (${Math.round(food.potassium ?? 0)} mg/100g)`,
      });
    }
  }
  if (/levothyroxine|eltroxin|ثيروكسين|التروكسين/.test(medsStr)) {
    if (/soy|walnut|tofu|صويا|توفو|جوز/.test(text)) {
      warnings.push({
        severity: 'warning',
        category: 'medication',
        messageAr: 'ليفوثيروكسين: افصل هذا الصنف 4 ساعات عن جرعة الغدة',
        messageEn: 'Levothyroxine: separate intake by 4h from dose',
      });
    }
  }
  if (/maoi|phenelzine|tranylcypromine/.test(medsStr)) {
    if (/aged cheese|salami|fermented|soy sauce|جبن معتق|سلامي|صويا صوص/.test(text)) {
      warnings.push({
        severity: 'critical',
        category: 'medication',
        messageAr: 'تداخل خطير (MAOI): غني بالتيرامين — خطر ارتفاع الضغط الحاد',
        messageEn: 'MAOI conflict: high tyramine hypertensive risk',
      });
    }
  }

  // 3) Disease / Clinical Nutrient Restrictions + Phase 3 clinical tags
  const isCkd = /ckd|renal|kidney|dialysis|كلى|كلوي|غسيل/.test(diseaseStr);
  const isHtnOrHf = /htn|hypertension|heart failure|ضغط|قلب|قصور/.test(diseaseStr);
  const isGout = /gout|uric|نقرس|يوريك/.test(diseaseStr);
  const isStones = /stone|oxalate|حصى|حصوات|أوكسالات/.test(diseaseStr);
  const isIbs = /ibs|fodmap|قولون/.test(diseaseStr);

  if (isCkd && (food.potassium ?? 0) >= 350) {
    warnings.push({
      severity: 'warning',
      category: 'clinical',
      messageAr: `قيد الكلى: مرتفع البوتاسيوم (${Math.round(food.potassium ?? 0)} mg/100g)`,
      messageEn: `CKD flag: high potassium (${Math.round(food.potassium ?? 0)} mg/100g)`,
    });
  }
  if ((isCkd || isHtnOrHf) && (food.sodium ?? 0) >= 400) {
    warnings.push({
      severity: 'warning',
      category: 'clinical',
      messageAr: `مرتفع الصوديوم (${Math.round(food.sodium ?? 0)} mg/100g)`,
      messageEn: `High sodium (${Math.round(food.sodium ?? 0)} mg/100g)`,
    });
  }

  const matchedTag = CLINICAL_FOOD_FLAGS.find((t) => {
    const enL = t.nameEn.toLowerCase();
    const arL = t.nameAr.toLowerCase();
    return text.includes(enL.split(' ')[0]) && enL.split(' ')[0].length >= 4 || (arL.length >= 3 && text.includes(arL.split(' ')[0]));
  });
  if (matchedTag) {
    if (isGout && matchedTag.purine === 'high') {
      warnings.push({
        severity: 'warning',
        category: 'clinical',
        messageAr: `نقرس: مرتفع البيورين (${matchedTag.nameAr})`,
        messageEn: `Gout: high purine (${matchedTag.nameEn})`,
      });
    }
    if (isStones && matchedTag.oxalate === 'high') {
      warnings.push({
        severity: 'warning',
        category: 'clinical',
        messageAr: `حصوات الكلى: مرتفع الأوكسالات (${matchedTag.nameAr})`,
        messageEn: `Renal stones: high oxalate (${matchedTag.nameEn})`,
      });
    }
    if (isIbs && matchedTag.fodmap === 'high') {
      warnings.push({
        severity: 'warning',
        category: 'clinical',
        messageAr: `قولون عصبي: مرتفع FODMAP (${matchedTag.nameAr})`,
        messageEn: `IBS: high FODMAP (${matchedTag.nameEn})`,
      });
    }
  }

  return warnings;
}
