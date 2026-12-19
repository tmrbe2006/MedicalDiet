/**
 * Food Exchange System
 * Source: Academy of Nutrition and Dietetics & American Diabetes Association
 * "Choose Your Foods: Food Lists for Diabetes" (2019/2023 Revision)
 */

export interface ExchangeGroupSpec {
  id: string;
  nameEn: string;
  nameAr: string;
  carbsG: number;
  proteinG: number;
  fatG: number;
  calories: number;
  examples: Array<{
    nameEn: string;
    nameAr: string;
    gramsPerExchange: number;
    measureEn: string;
    measureAr: string;
  }>;
  source: string;
}

export const EXCHANGE_GROUPS: ExchangeGroupSpec[] = [
  {
    id: 'milk_skim',
    nameEn: 'Milk Exchange (Skim / Low-Fat)',
    nameAr: 'بدائل الحليب (خالي / قليل الدسم)',
    carbsG: 12,
    proteinG: 8,
    fatG: 1.5,
    calories: 100,
    source: 'AND / ADA Choose Your Foods (2019/2023)',
    examples: [
      { nameEn: 'Skim or 1% milk', nameAr: 'حليب خالي أو 1% دسم', gramsPerExchange: 240, measureEn: '1 cup (240 ml)', measureAr: 'كوب (240 مل)' },
      { nameEn: 'Plain low-fat yogurt', nameAr: 'زبادي قليل الدسم سادة', gramsPerExchange: 180, measureEn: '3/4 cup (180 g)', measureAr: 'ثلاثة أرباع كوب (180 جم)' },
      { nameEn: 'Low-fat Laban', nameAr: 'لبن رائب قليل الدسم', gramsPerExchange: 240, measureEn: '1 cup (240 ml)', measureAr: 'كوب (240 مل)' },
    ],
  },
  {
    id: 'milk_whole',
    nameEn: 'Milk Exchange (Whole)',
    nameAr: 'بدائل الحليب (كامل الدسم)',
    carbsG: 12,
    proteinG: 8,
    fatG: 8,
    calories: 160,
    source: 'AND / ADA Choose Your Foods (2019/2023)',
    examples: [
      { nameEn: 'Whole milk', nameAr: 'حليب كامل الدسم', gramsPerExchange: 240, measureEn: '1 cup (240 ml)', measureAr: 'كوب (240 مل)' },
      { nameEn: 'Plain whole yogurt', nameAr: 'زبادي كامل الدسم', gramsPerExchange: 180, measureEn: '3/4 cup (180 g)', measureAr: 'ثلاثة أرباع كوب' },
    ],
  },
  {
    id: 'vegetable',
    nameEn: 'Vegetable Exchange (Non-Starchy)',
    nameAr: 'بدائل الخضروات (غير النشوية)',
    carbsG: 5,
    proteinG: 2,
    fatG: 0,
    calories: 25,
    source: 'AND / ADA Choose Your Foods (2019/2023)',
    examples: [
      { nameEn: 'Cucumber / Tomato / Zucchini', nameAr: 'خيار / طماطم / كوسة', gramsPerExchange: 100, measureEn: '1 cup raw / 1/2 cup cooked', measureAr: 'كوب نيء أو نصف كوب مطهو' },
      { nameEn: 'Broccoli / Spinach', nameAr: 'بروكلي / سبانخ', gramsPerExchange: 90, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'Romaine lettuce / Leafy greens', nameAr: 'خس / ورقيات خضراء', gramsPerExchange: 85, measureEn: '1–2 cups raw', measureAr: '1–2 كوب طازج' },
    ],
  },
  {
    id: 'fruit',
    nameEn: 'Fruit Exchange',
    nameAr: 'بدائل الفواكه',
    carbsG: 15,
    proteinG: 0,
    fatG: 0,
    calories: 60,
    source: 'AND / ADA Choose Your Foods (2019/2023)',
    examples: [
      { nameEn: 'Apple (small/medium)', nameAr: 'تفاحة صغيرة', gramsPerExchange: 110, measureEn: '1 small apple', measureAr: 'ثمرة صغيرة (110 جم)' },
      { nameEn: 'Orange', nameAr: 'برتقالة', gramsPerExchange: 130, measureEn: '1 small-medium', measureAr: 'ثمرة متوسطة (130 جم)' },
      { nameEn: 'Banana', nameAr: 'موز', gramsPerExchange: 65, measureEn: '1/2 medium banana', measureAr: 'نصف موزة متوسطة (65 جم)' },
      { nameEn: 'Dates (Medjool/Khalas)', nameAr: 'تمر', gramsPerExchange: 22, measureEn: '2–3 small dates', measureAr: '2–3 تمرات صغيرة' },
      { nameEn: 'Strawberries', nameAr: 'فراولة', gramsPerExchange: 185, measureEn: '1 1/4 cup', measureAr: 'كوب وربع' },
    ],
  },
  {
    id: 'starch',
    nameEn: 'Starch Exchange',
    nameAr: 'بدائل النشويات',
    carbsG: 15,
    proteinG: 3,
    fatG: 1,
    calories: 80,
    source: 'AND / ADA Choose Your Foods (2019/2023)',
    examples: [
      { nameEn: 'Egyptian Baladi bread', nameAr: 'خبز بلدي مصري', gramsPerExchange: 30, measureEn: '1/4 loaf (30 g)', measureAr: 'ربع رغيف بلدي (30 جم)' },
      { nameEn: 'Whole-wheat toast', nameAr: 'توست قمح كامل', gramsPerExchange: 30, measureEn: '1 slice (30 g)', measureAr: 'شريحة واحدة (30 جم)' },
      { nameEn: 'Cooked rice (white/basmati/brown)', nameAr: 'أرز مطهو (أبيض/بسمتي/بني)', gramsPerExchange: 55, measureEn: '1/3 cup cooked', measureAr: 'ثلث كوب مطهو (~3 ملاعق)' },
      { nameEn: 'Cooked pasta', nameAr: 'مكرونة مطهوة', gramsPerExchange: 50, measureEn: '1/3 cup cooked', measureAr: 'ثلث كوب مطهو' },
      { nameEn: 'Oats (dry rolled)', nameAr: 'شوفان جاف', gramsPerExchange: 23, measureEn: '1/4 cup dry', measureAr: 'ربع كوب جاف' },
      { nameEn: 'Boiled potato', nameAr: 'بطاطس مسلوقة', gramsPerExchange: 75, measureEn: '1/2 small (75 g)', measureAr: 'نصف حبة متوسطة (75 جم)' },
      { nameEn: 'Cooked lentils / Foul Medames', nameAr: 'عدس مطهو / فول مدمس', gramsPerExchange: 80, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
    ],
  },
  {
    id: 'meat_lean',
    nameEn: 'Meat Exchange (Lean)',
    nameAr: 'بدائل البروتين / اللحوم (قليلة الدهون)',
    carbsG: 0,
    proteinG: 7,
    fatG: 3,
    calories: 55,
    source: 'AND / ADA Choose Your Foods (2019/2023)',
    examples: [
      { nameEn: 'Skinless chicken breast', nameAr: 'صدر دجاج بدون جلد', gramsPerExchange: 30, measureEn: '1 oz (30 g) cooked', measureAr: '30 جم مطهو' },
      { nameEn: 'Lean beef / lamb', nameAr: 'لحم بقري أو ضاني هبر', gramsPerExchange: 30, measureEn: '1 oz (30 g) cooked', measureAr: '30 جم مطهو' },
      { nameEn: 'Fish fillet / tuna in water', nameAr: 'فيليه سمك / تونة بالماء', gramsPerExchange: 30, measureEn: '1 oz (30 g) cooked', measureAr: '30 جم مطهو' },
      { nameEn: 'Low-fat cottage / Qareesh cheese', nameAr: 'جبن قريش قليل الملح', gramsPerExchange: 60, measureEn: '1/4 cup (60 g)', measureAr: 'ربع كوب (60 جم)' },
      { nameEn: 'Egg whites', nameAr: 'بياض بيض', gramsPerExchange: 66, measureEn: '2 egg whites', measureAr: '2 بياض بيضة' },
    ],
  },
  {
    id: 'meat_medium',
    nameEn: 'Meat Exchange (Medium-Fat)',
    nameAr: 'بدائل البروتين / اللحوم (متوسطة الدهون)',
    carbsG: 0,
    proteinG: 7,
    fatG: 5,
    calories: 75,
    source: 'AND / ADA Choose Your Foods (2019/2023)',
    examples: [
      { nameEn: 'Whole egg', nameAr: 'بيضة كاملة', gramsPerExchange: 50, measureEn: '1 whole egg', measureAr: 'بيضة كاملة واحدة' },
      { nameEn: 'Salmon / mackerel', nameAr: 'سلمون / ماكريل', gramsPerExchange: 30, measureEn: '1 oz (30 g) cooked', measureAr: '30 جم مطهو' },
    ],
  },
  {
    id: 'fat',
    nameEn: 'Fat Exchange',
    nameAr: 'بدائل الدهون',
    carbsG: 0,
    proteinG: 0,
    fatG: 5,
    calories: 45,
    source: 'AND / ADA Choose Your Foods (2019/2023)',
    examples: [
      { nameEn: 'Olive oil', nameAr: 'زيت زيتون', gramsPerExchange: 5, measureEn: '1 tsp (5 ml)', measureAr: 'ملعقة صغيرة (5 مل)' },
      { nameEn: 'Almonds / Walnuts', nameAr: 'لوز / عين جمل', gramsPerExchange: 8, measureEn: '6 almonds / 4 walnut halves', measureAr: '6 لوزات / 4 أنصاف جوز' },
      { nameEn: 'Tahini', nameAr: 'طحينة سمسم', gramsPerExchange: 9, measureEn: '2 tsp (9 g)', measureAr: 'ملعقتان صغيرتان (9 جم)' },
      { nameEn: 'Avocado', nameAr: 'أفوكادو', gramsPerExchange: 30, measureEn: '2 tbsp (30 g)', measureAr: 'ملعقتان كبيرتان (30 جم)' },
    ],
  },
];

export function calculateExchangeTotals(counts: Record<string, number>) {
  let carbsG = 0;
  let proteinG = 0;
  let fatG = 0;
  let calories = 0;
  for (const grp of EXCHANGE_GROUPS) {
    const qty = counts[grp.id] ?? 0;
    carbsG += grp.carbsG * qty;
    proteinG += grp.proteinG * qty;
    fatG += grp.fatG * qty;
    calories += grp.calories * qty;
  }
  return { carbsG, proteinG, fatG, calories };
}
