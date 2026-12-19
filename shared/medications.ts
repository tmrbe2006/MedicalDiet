/**
 * Curated Drug-Nutrient Interaction Reference Library
 * Informational clinical decision-support ONLY — never prescribes drugs or doses.
 * Sources: FDA Drug Labeling, Natural Medicines Database, AND Pocket Guide to Drug-Nutrient Interactions.
 */

export interface DrugNutrientInteraction {
  keywords: string[];
  drugClassEn: string;
  drugClassAr: string;
  severity: 'high' | 'moderate';
  interactionEn: string;
  interactionAr: string;
  recommendationEn: string;
  recommendationAr: string;
  reference: string;
}

export const DRUG_NUTRIENT_INTERACTIONS: DrugNutrientInteraction[] = [
  {
    keywords: ['metformin', 'glucophage', 'ميتفورمين', 'جلوكوفاج'],
    drugClassEn: 'Biguanide (Metformin)',
    drugClassAr: 'ميتفورمين (خافض للسكر)',
    severity: 'moderate',
    interactionEn: 'Long-term use may reduce intestinal Vitamin B12 absorption.',
    interactionAr: 'الاستخدام طويل المدى قد يقلل امتصاص فيتامين B12.',
    recommendationEn: 'Monitor serum Vitamin B12 periodically per ADA Standards of Care.',
    recommendationAr: 'متابعة مستوى فيتامين B12 بالدم دورياً وفق إرشادات ADA.',
    reference: 'ADA Standards of Care in Diabetes (2024/2025)',
  },
  {
    keywords: ['warfarin', 'coumadin', 'marevan', 'وارفارين', 'ماريفان'],
    drugClassEn: 'Vitamin K Antagonist (Warfarin)',
    drugClassAr: 'وارفارين (مضاد للتجلط)',
    severity: 'high',
    interactionEn: 'Vitamin K intake fluctuates INR/anticoagulation stability; cranberry/high-dose omega-3 may also interact.',
    interactionAr: 'التذبذب في تناول فيتامين K يؤثر مباشرة على سيولة الدم (INR).',
    recommendationEn: 'Maintain consistent daily intake of dark leafy greens; avoid abrupt diet or herbal supplement changes.',
    recommendationAr: 'الحفاظ على كمية يومية ثابتة من الخضروات الورقية وعدم تغيير المكملات دون إشراف طبي.',
    reference: 'FDA Prescribing Information — Warfarin',
  },
  {
    keywords: ['lisinopril', 'enalapril', 'ramipril', 'valsartan', 'losartan', 'telmisartan', 'acei', 'arb', 'ليسينوبريل', 'فالسارتان', 'لوسارتان'],
    drugClassEn: 'ACE Inhibitors / ARBs',
    drugClassAr: 'مثبطات ACE / مستقبلات الأنجيوتنسين',
    severity: 'high',
    interactionEn: 'May cause potassium retention (hyperkalemia), especially with CKD or salt substitutes.',
    interactionAr: 'قد تسبب احتباس البوتاسيوم خاصة مع القصور الكلوي أو بدائل الملح المحتوية على البوتاسيوم.',
    recommendationEn: 'Avoid potassium-based salt substitutes; review serum K+ before prescribing high-potassium diets.',
    recommendationAr: 'تجنب بدائل الملح الغنية بالبوتاسيوم ومراجعة تحليل البوتاسيوم قبل رفع مصادره الغذائية.',
    reference: 'KDIGO / AHA Hypertension Guidelines',
  },
  {
    keywords: ['furosemide', 'lasix', 'torsemide', 'bumetanide', 'لازيكس', 'فيوروسيميد'],
    drugClassEn: 'Loop Diuretics',
    drugClassAr: 'مدرات البول العروية',
    severity: 'moderate',
    interactionEn: 'Increase urinary excretion of potassium, magnesium, calcium, and thiamine (B1).',
    interactionAr: 'تزيد إخراج البوتاسيوم والمغنيسيوم والكالسيوم والثيامين في البول.',
    recommendationEn: 'Monitor electrolytes and ensure adequate dietary intake per physician labs.',
    recommendationAr: 'متابعة الأملاح بالدم بالتنسيق مع الطبيب المعالج.',
    reference: 'FDA Labeling / ASPEN Micronutrient Considerations',
  },
  {
    keywords: ['atorvastatin', 'rosuvastatin', 'simvastatin', 'lipitor', 'crestor', 'ستاتين', 'ليبيتور', 'كريستور'],
    drugClassEn: 'Statins (HMG-CoA Reductase Inhibitors)',
    drugClassAr: 'أدوية الستاتين لخفض الكوليسترول',
    severity: 'moderate',
    interactionEn: 'Grapefruit / pomelo inhibits CYP3A4 (especially simvastatin/atorvastatin), increasing toxicity risk.',
    interactionAr: 'الجريب فروت يثبط تكسير بعض أنواع الستاتين وقد يرفع آثارها الجانبية.',
    recommendationEn: 'Avoid grapefruit and grapefruit juice with susceptible statins.',
    recommendationAr: 'تجنب الجريب فروت وعصيره مع الستاتينات الحساسة له.',
    reference: 'ACC/AHA Cholesterol Guideline & FDA Consumer Update',
  },
  {
    keywords: ['levothyroxine', 'eltroxin', 'euthyrox', 'synthroid', 'التروكسين', 'ليفوثيروكسين', 'يوثيروكس'],
    drugClassEn: 'Thyroid Hormone (Levothyroxine)',
    drugClassAr: 'هرمون الغدة الدرقية (ليفوثيروكسين)',
    severity: 'high',
    interactionEn: 'Calcium, iron, soy, coffee, and high-fiber meals markedly reduce absorption.',
    interactionAr: 'الكالسيوم والحديد والصويا والقهوة والألياف العالية تقلل امتصاص الدواء بشكل ملحوظ.',
    recommendationEn: 'Take on empty stomach; separate calcium/iron supplements by at least 4 hours.',
    recommendationAr: 'يُفصل بين الدواء وبين مكملات الكالسيوم والحديد بمدة لا تقل عن 4 ساعات.',
    reference: 'American Thyroid Association / FDA Labeling',
  },
  {
    keywords: ['omeprazole', 'pantoprazole', 'esomeprazole', 'nexium', 'controloc', 'أوميبرازول', 'بانتوبرازول', 'كونترولوك', 'نيكسيوم'],
    drugClassEn: 'Proton Pump Inhibitors (PPIs)',
    drugClassAr: 'مثبطات مضخة البروتون (أدوية المعدة)',
    severity: 'moderate',
    interactionEn: 'Chronic acid suppression impairs absorption of Vitamin B12, iron, calcium, and magnesium.',
    interactionAr: 'الاستخدام المزمن قد يقلل امتصاص فيتامين B12 والحديد والكالسيوم والمغنيسيوم.',
    recommendationEn: 'Screen B12, ferritin, and Mg in chronic users; prefer calcium citrate if calcium supplementation is ordered.',
    recommendationAr: 'فحص B12 ومخزون الحديد والمغنيسيوم في حالات الاستخدام طويل المدى.',
    reference: 'AGA Clinical Practice Update (2022)',
  },
  {
    keywords: ['prednisone', 'prednisolone', 'dexamethasone', 'cortisone', 'كورتيزون', 'بريدنيزون', 'بريدنيزولون'],
    drugClassEn: 'Systemic Corticosteroids',
    drugClassAr: 'الكورتيكوستيرويدات الجهازية',
    severity: 'high',
    interactionEn: 'Causes hyperglycemia, sodium/fluid retention, potassium loss, and accelerated bone density loss.',
    interactionAr: 'تسبب ارتفاع السكر واحتباس الصوديوم والسوائل وفقدان البوتاسيوم وهشاشة العظام.',
    recommendationEn: 'Lower refined carbs and sodium; emphasize calcium, Vitamin D, and lean protein.',
    recommendationAr: 'خفض الصوديوم والسكريات البسيطة ودعم الكالسيوم وفيتامين D والبروتين.',
    reference: 'ACR Glucocorticoid-Induced Osteoporosis Guideline',
  },
  {
    keywords: ['empagliflozin', 'dapagliflozin', 'jardiance', 'forxiga', 'sglt2', 'جارديانس', 'فورسيجا'],
    drugClassEn: 'SGLT2 Inhibitors',
    drugClassAr: 'مثبطات SGLT2 للسكري',
    severity: 'high',
    interactionEn: 'Very-low-carbohydrate / ketogenic diets increase risk of euglycemic diabetic ketoacidosis (eDKA).',
    interactionAr: 'الأنظمة شديدة الانخفاض في الكربوهيدرات (الكيتو) ترفع خطر الحماض الكيتوني السكري.',
    recommendationEn: 'Avoid strict ketogenic diets and ensure adequate daily hydration.',
    recommendationAr: 'تجنب نظام الكيتو الصارم والحفاظ على الترطيب اليومي الجيد.',
    reference: 'FDA Safety Communication & ADA Standards of Care',
  },
  {
    keywords: ['lithium', 'ليثيوم'],
    drugClassEn: 'Lithium',
    drugClassAr: 'الليثيوم',
    severity: 'high',
    interactionEn: 'Abrupt reductions in sodium or fluid intake can precipitate dangerous lithium toxicity.',
    interactionAr: 'الخفض المفاجئ للصوديوم أو السوائل قد يؤدي إلى تسمم خطير بالليثيوم.',
    recommendationEn: 'Maintain consistent daily sodium and fluid intake; coordinate dietary changes with psychiatry.',
    recommendationAr: 'الحفاظ على ثبات الصوديوم والسوائل يومياً بالتنسيق مع الطبيب النفسي.',
    reference: 'FDA Prescribing Information — Lithium',
  },
];

export function detectDrugNutrientInteractions(medicationNames: string[]): DrugNutrientInteraction[] {
  const found = new Set<string>();
  const results: DrugNutrientInteraction[] = [];
  for (const name of medicationNames) {
    const low = name.toLowerCase();
    for (const item of DRUG_NUTRIENT_INTERACTIONS) {
      if (!found.has(item.drugClassEn) && item.keywords.some((kw) => low.includes(kw))) {
        found.add(item.drugClassEn);
        results.push(item);
      }
    }
  }
  return results;
}
