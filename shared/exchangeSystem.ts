/**
 * Expanded Food Exchange System (14 Groups / 95+ Bilingual Practical Items)
 * Source: Academy of Nutrition and Dietetics & American Diabetes Association
 * "Choose Your Foods: Food Lists for Diabetes" (2019/2023 Revision) + Arab Regional Staples
 */

export interface ExchangeItem {
  nameEn: string;
  nameAr: string;
  gramsPerExchange: number;
  measureEn: string;
  measureAr: string;
  notesAr?: string;
  notesEn?: string;
}

export interface ExchangeGroupSpec {
  id: string;
  nameEn: string;
  nameAr: string;
  carbsG: number;
  proteinG: number;
  fatG: number;
  calories: number;
  examples: ExchangeItem[];
  source: string;
}

const SRC = 'AND / ADA Choose Your Foods (2019/2023) & Arab Regional Measures';

export const EXCHANGE_GROUPS: ExchangeGroupSpec[] = [
  {
    id: 'milk_skim',
    nameEn: 'Milk Exchange (Skim / 1% Low-Fat)',
    nameAr: 'بدائل الحليب (خالي / 1% قليل الدسم)',
    carbsG: 12,
    proteinG: 8,
    fatG: 1.5,
    calories: 100,
    source: SRC,
    examples: [
      { nameEn: 'Skim or 1% milk', nameAr: 'حليب خالي أو 1% دسم', gramsPerExchange: 240, measureEn: '1 cup (240 ml)', measureAr: 'كوب (240 مل)' },
      { nameEn: 'Plain low-fat yogurt', nameAr: 'زبادي قليل الدسم سادة', gramsPerExchange: 180, measureEn: '3/4 cup (180 g)', measureAr: 'علبة كبيرة / 3/4 كوب' },
      { nameEn: 'Low-fat Laban (Rayeb)', nameAr: 'لبن رائب قليل الدسم', gramsPerExchange: 240, measureEn: '1 cup (240 ml)', measureAr: 'كوب (240 مل)' },
      { nameEn: 'Plain nonfat Greek yogurt', nameAr: 'زبادي يوناني خالي الدسم', gramsPerExchange: 170, measureEn: '2/3 cup (170 g)', measureAr: 'علبة (170 جم) - بروتين أعلى' },
      { nameEn: 'Kefir, plain low-fat', nameAr: 'كفير طبيعي قليل الدسم', gramsPerExchange: 240, measureEn: '1 cup (240 ml)', measureAr: 'كوب (240 مل)' },
      { nameEn: 'Skim milk powder', nameAr: 'حليب بودرة خالي الدسم', gramsPerExchange: 25, measureEn: '1/3 cup dry', measureAr: '3 ملاعق كبيرة جافة' },
      { nameEn: 'Unsweetened fortified soy milk', nameAr: 'حليب صويا غير محلى مدعّم', gramsPerExchange: 240, measureEn: '1 cup (240 ml)', measureAr: 'كوب (240 مل)' },
    ],
  },
  {
    id: 'milk_reduced',
    nameEn: 'Milk Exchange (2% Reduced-Fat)',
    nameAr: 'بدائل الحليب (متوسط الدسم 2%)',
    carbsG: 12,
    proteinG: 8,
    fatG: 5,
    calories: 120,
    source: SRC,
    examples: [
      { nameEn: '2% reduced-fat milk', nameAr: 'حليب متوسط الدسم 2%', gramsPerExchange: 240, measureEn: '1 cup (240 ml)', measureAr: 'كوب (240 مل)' },
      { nameEn: 'Plain 2% Greek yogurt', nameAr: 'زبادي يوناني 2% سادة', gramsPerExchange: 170, measureEn: '1 container (170 g)', measureAr: 'علبة (170 جم)' },
      { nameEn: 'Ayran / salty yogurt drink', nameAr: 'عيران قليل الملح', gramsPerExchange: 250, measureEn: '1 cup (250 ml)', measureAr: 'كوب (250 مل)' },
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
    source: SRC,
    examples: [
      { nameEn: 'Whole milk (3.25%)', nameAr: 'حليب كامل الدسم', gramsPerExchange: 240, measureEn: '1 cup (240 ml)', measureAr: 'كوب (240 مل)' },
      { nameEn: 'Plain whole yogurt (Baladi)', nameAr: 'زبادي بلدي كامل الدسم', gramsPerExchange: 180, measureEn: '3/4 cup (180 g)', measureAr: 'ثلاثة أرباع كوب' },
      { nameEn: 'Goat milk', nameAr: 'حليب ماعز', gramsPerExchange: 240, measureEn: '1 cup (240 ml)', measureAr: 'كوب (240 مل)' },
      { nameEn: 'Camel milk (fresh)', nameAr: 'حليب إبل طازج', gramsPerExchange: 240, measureEn: '1 cup (240 ml)', measureAr: 'كوب (240 مل)' },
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
    source: SRC,
    examples: [
      { nameEn: 'Cucumber / Tomato / Zucchini', nameAr: 'خيار / طماطم / كوسة', gramsPerExchange: 100, measureEn: '1 cup raw / 1/2 cup cooked', measureAr: 'كوب نيء أو نصف كوب مطهو' },
      { nameEn: 'Broccoli / Cauliflower', nameAr: 'بروكلي / قرنبيط', gramsPerExchange: 90, measureEn: '1/2 cup cooked / 1 cup raw', measureAr: 'نصف كوب مطهو أو كوب نيء' },
      { nameEn: 'Spinach / Molokhia / Swiss chard', nameAr: 'سبانخ / ملوخية / سلق', gramsPerExchange: 90, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'Romaine / Arugula / Watercress', nameAr: 'خس / جرجير / بقدونس', gramsPerExchange: 85, measureEn: '1-2 cups raw', measureAr: '1-2 كوب طازج' },
      { nameEn: 'Bell pepper (red/green/yellow)', nameAr: 'فلفل ألوان أو أخضر', gramsPerExchange: 100, measureEn: '1 cup sliced', measureAr: 'كوب شرائح' },
      { nameEn: 'Green beans (Fasolia Khadra)', nameAr: 'فاصوليا خضراء', gramsPerExchange: 80, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'Okra (Bamya)', nameAr: 'بامية مطهوة', gramsPerExchange: 80, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'Eggplant (roasted)', nameAr: 'باذنجان مشوي', gramsPerExchange: 90, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'Carrots', nameAr: 'جزر', gramsPerExchange: 75, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'Mushrooms / Asparagus / Cabbage', nameAr: 'مشروم / هليون / كرنب', gramsPerExchange: 90, measureEn: '1 cup raw / 1/2 cup cooked', measureAr: 'كوب نيء أو نصف كوب مطهو' },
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
    source: SRC,
    examples: [
      { nameEn: 'Apple (small)', nameAr: 'تفاحة صغيرة', gramsPerExchange: 110, measureEn: '1 small apple', measureAr: 'ثمرة صغيرة (110 جم)' },
      { nameEn: 'Orange / Tangerine', nameAr: 'برتقالة / 2 يوسفي', gramsPerExchange: 130, measureEn: '1 medium orange', measureAr: 'ثمرة متوسطة (130 جم)' },
      { nameEn: 'Banana', nameAr: 'موز', gramsPerExchange: 65, measureEn: '1/2 medium banana', measureAr: 'نصف موزة متوسطة (65 جم)' },
      { nameEn: 'Dates (Khalas/Medjool)', nameAr: 'تمر خلاص / مجدول', gramsPerExchange: 22, measureEn: '2-3 small dates', measureAr: '2-3 تمرات صغيرة' },
      { nameEn: 'Strawberries', nameAr: 'فراولة', gramsPerExchange: 185, measureEn: '1 1/4 cup', measureAr: 'كوب وربع' },
      { nameEn: 'Guava', nameAr: 'جوافة', gramsPerExchange: 110, measureEn: '2 small fruits', measureAr: 'ثمرتان صغيرتان' },
      { nameEn: 'Mango (fresh cubes)', nameAr: 'مانجو مقطعة', gramsPerExchange: 90, measureEn: '1/2 cup cubes', measureAr: 'نصف كوب مكعبات' },
      { nameEn: 'Watermelon', nameAr: 'بطيخ', gramsPerExchange: 190, measureEn: '1 1/4 cup cubes', measureAr: 'كوب وربع مكعبات' },
      { nameEn: 'Grapes', nameAr: 'عنب', gramsPerExchange: 85, measureEn: '15-17 small grapes', measureAr: '15-17 حبة صغيرة' },
      { nameEn: 'Pear / Peach', nameAr: 'كمثرى / خوخ', gramsPerExchange: 120, measureEn: '1 medium', measureAr: 'ثمرة متوسطة' },
      { nameEn: 'Kiwi', nameAr: 'كيوي', gramsPerExchange: 100, measureEn: '1.5 medium kiwi', measureAr: 'حبة ونصف متوسطة' },
      { nameEn: 'Pomegranate seeds', nameAr: 'رمان مفصص', gramsPerExchange: 85, measureEn: '1/2 cup arils', measureAr: 'نصف كوب حبوب' },
      { nameEn: 'Fresh figs', nameAr: 'تين طازج', gramsPerExchange: 90, measureEn: '2 small figs', measureAr: 'حبتان صغيرتان' },
      { nameEn: 'Raisins / Dried apricot', nameAr: 'زبيب / مشمش مجفف', gramsPerExchange: 20, measureEn: '2 tbsp / 4 halves', measureAr: 'ملعقتان كبيرتان / 4 أنصاف' },
    ],
  },
  {
    id: 'starch',
    nameEn: 'Starch Exchange (Bread, Rice & Grains)',
    nameAr: 'بدائل النشويات (الخبز والأرز والحبوب)',
    carbsG: 15,
    proteinG: 3,
    fatG: 1,
    calories: 80,
    source: SRC,
    examples: [
      { nameEn: 'Egyptian Baladi bread', nameAr: 'خبز بلدي مصري', gramsPerExchange: 30, measureEn: '1/4 loaf (30 g)', measureAr: 'ربع رغيف بلدي (30 جم)' },
      { nameEn: 'Arabic whole-wheat pita (Khubz)', nameAr: 'خبز عربي أسمر', gramsPerExchange: 30, measureEn: '1/2 small pita', measureAr: 'نصف رغيف صغير' },
      { nameEn: 'Whole-wheat toast', nameAr: 'توست قمح كامل', gramsPerExchange: 30, measureEn: '1 slice (30 g)', measureAr: 'شريحة واحدة' },
      { nameEn: 'Cooked rice (white/basmati/brown)', nameAr: 'أرز مطهو (مصري/بسمتي/بني)', gramsPerExchange: 55, measureEn: '1/3 cup cooked', measureAr: 'ثلث كوب (~3 ملاعق ممسوحة)' },
      { nameEn: 'Cooked pasta / vermicelli', nameAr: 'مكرونة / شعرية مطهوة', gramsPerExchange: 50, measureEn: '1/3 cup cooked', measureAr: 'ثلث كوب مطهو' },
      { nameEn: 'Oats (dry rolled)', nameAr: 'شوفان جاف', gramsPerExchange: 23, measureEn: '1/4 cup dry', measureAr: 'ربع كوب جاف (~3 ملاعق)' },
      { nameEn: 'Cooked bulgur / freekeh', nameAr: 'برغل أو فريك مطهو', gramsPerExchange: 65, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'Cooked quinoa', nameAr: 'كينوا مطهوة', gramsPerExchange: 70, measureEn: '1/3 cup cooked', measureAr: 'ثلث كوب مطهو' },
      { nameEn: 'Whole-wheat tortilla / wrap', nameAr: 'خبز تورتيلا أسمر', gramsPerExchange: 30, measureEn: '1 small (6 in)', measureAr: 'رغيف صغير (30 جم)' },
      { nameEn: 'Corn / Popcorn (air-popped)', nameAr: 'ذرة مسلوقة / فشار بدون زيت', gramsPerExchange: 25, measureEn: '3 cups popped / 1/2 cup corn', measureAr: '3 أكواب فشار / نصف كوب ذرة' },
      { nameEn: 'Harees / Jareesh (cooked)', nameAr: 'هريس أو جريش خليجي مطهو', gramsPerExchange: 80, measureEn: '1/3 cup cooked', measureAr: 'ثلث كوب مطهو' },
      { nameEn: 'Whole-wheat crackers / Rusk', nameAr: 'بقسماط / كراكرز أسمر', gramsPerExchange: 20, measureEn: '2 rusks / 4-6 crackers', measureAr: '2 بقسماط / 4-6 قطع' },
    ],
  },
  {
    id: 'starchy_veg',
    nameEn: 'Starchy Vegetables Exchange',
    nameAr: 'بدائل الخضروات النشوية',
    carbsG: 15,
    proteinG: 3,
    fatG: 0,
    calories: 80,
    source: SRC,
    examples: [
      { nameEn: 'Boiled potato', nameAr: 'بطاطس مسلوقة أو مشوية', gramsPerExchange: 75, measureEn: '1/2 medium (75 g)', measureAr: 'نصف حبة متوسطة' },
      { nameEn: 'Baked sweet potato', nameAr: 'بطاطا حلوة مشوية', gramsPerExchange: 75, measureEn: '1/2 cup / 1 small', measureAr: 'نصف كوب أو حبة صغيرة' },
      { nameEn: 'Green peas (cooked)', nameAr: 'بازلاء خضراء مطهوة', gramsPerExchange: 80, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'Taro / Qolqas (cooked)', nameAr: 'قلقاس مطهو', gramsPerExchange: 80, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'Pumpkin / Butternut squash', nameAr: 'قرع عسل مطهو', gramsPerExchange: 150, measureEn: '1 cup cubed', measureAr: 'كوب مكعبات' },
    ],
  },
  {
    id: 'legumes',
    nameEn: 'Legumes & Plant Protein Exchange',
    nameAr: 'بدائل البقوليات والبروتين النباتي',
    carbsG: 15,
    proteinG: 7,
    fatG: 1,
    calories: 100,
    source: SRC,
    examples: [
      { nameEn: 'Foul Medames (plain cooked)', nameAr: 'فول مدمس سادة', gramsPerExchange: 85, measureEn: '1/2 cup / 4 tbsp', measureAr: 'نصف كوب (~4 ملاعق كبيرة)' },
      { nameEn: 'Cooked lentils (brown/red)', nameAr: 'عدس مطهو (بني/أحمر)', gramsPerExchange: 85, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'Cooked chickpeas / Lupini (Termes)', nameAr: 'حمص أو ترمس مطهو', gramsPerExchange: 80, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'White / Kidney / Black beans', nameAr: 'فاصوليا بيضاء / حمراء / سوداء', gramsPerExchange: 80, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'Edamame (shelled)', nameAr: 'إدامامي مقشر', gramsPerExchange: 75, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
      { nameEn: 'Black-eyed peas (Lubya)', nameAr: 'لوبيا مطهوة', gramsPerExchange: 85, measureEn: '1/2 cup cooked', measureAr: 'نصف كوب مطهو' },
    ],
  },
  {
    id: 'meat_very_lean',
    nameEn: 'Protein / Meat Exchange (Very Lean)',
    nameAr: 'بدائل البروتين (قليلة الدهون جداً)',
    carbsG: 0,
    proteinG: 7,
    fatG: 1,
    calories: 35,
    source: SRC,
    examples: [
      { nameEn: 'Egg whites', nameAr: 'بياض بيض', gramsPerExchange: 66, measureEn: '2 egg whites', measureAr: '2 بياض بيضة' },
      { nameEn: 'Tuna in water (drained)', nameAr: 'تونة بالماء مصفاة', gramsPerExchange: 30, measureEn: '1 oz (30 g)', measureAr: '30 جم مصفى' },
      { nameEn: 'Shrimp / Lobster / Squid', nameAr: 'جمبري / سبيط / كالماري', gramsPerExchange: 30, measureEn: '1 oz (30 g) cooked', measureAr: '30 جم مطهو' },
      { nameEn: 'White fish fillet (Tilapia / Cod)', nameAr: 'فيليه سمك أبيض (بلطي/قد)', gramsPerExchange: 30, measureEn: '1 oz (30 g) cooked', measureAr: '30 جم مطهو' },
      { nameEn: 'Skinless turkey breast', nameAr: 'صدر رومي مشوي', gramsPerExchange: 28, measureEn: '1 oz (28 g)', measureAr: '28 جم مطهو' },
      { nameEn: 'Fat-free cottage / Qareesh cheese', nameAr: 'جبن قريش خالي الدسم', gramsPerExchange: 60, measureEn: '1/4 cup (60 g)', measureAr: 'ربع كوب (60 جم)' },
    ],
  },
  {
    id: 'meat_lean',
    nameEn: 'Protein / Meat Exchange (Lean)',
    nameAr: 'بدائل البروتين / اللحوم (قليلة الدهون)',
    carbsG: 0,
    proteinG: 7,
    fatG: 3,
    calories: 55,
    source: SRC,
    examples: [
      { nameEn: 'Skinless chicken breast', nameAr: 'صدر دجاج بدون جلد', gramsPerExchange: 30, measureEn: '1 oz (30 g) cooked', measureAr: '30 جم مطهو' },
      { nameEn: 'Lean beef sirloin / tenderloin', nameAr: 'لحم بقري هبر (ستيك/مفروم 90%)', gramsPerExchange: 30, measureEn: '1 oz (30 g) cooked', measureAr: '30 جم مطهو' },
      { nameEn: 'Lean lamb leg / veal', nameAr: 'لحم بتلو أو ضاني هبر', gramsPerExchange: 30, measureEn: '1 oz (30 g) cooked', measureAr: '30 جم مطهو' },
      { nameEn: 'Low-fat cottage / Qareesh cheese', nameAr: 'جبن قريش قليل الملح', gramsPerExchange: 60, measureEn: '1/4 cup (60 g)', measureAr: 'ربع كوب (60 جم)' },
      { nameEn: 'Beef liver (cooked)', nameAr: 'كبدة بقري مطهوة', gramsPerExchange: 30, measureEn: '1 oz (30 g)', measureAr: '30 جم مطهو' },
      { nameEn: 'Rabbit / Pigeon breast (lean)', nameAr: 'لحم أرنب مشوي/مسلوق', gramsPerExchange: 30, measureEn: '1 oz (30 g)', measureAr: '30 جم مطهو' },
    ],
  },
  {
    id: 'meat_medium',
    nameEn: 'Protein / Meat Exchange (Medium-Fat)',
    nameAr: 'بدائل البروتين / اللحوم (متوسطة الدهون)',
    carbsG: 0,
    proteinG: 7,
    fatG: 5,
    calories: 75,
    source: SRC,
    examples: [
      { nameEn: 'Whole egg', nameAr: 'بيضة كاملة', gramsPerExchange: 50, measureEn: '1 large egg', measureAr: 'بيضة كبيرة واحدة' },
      { nameEn: 'Salmon / Mackerel / Sardine', nameAr: 'سلمون / ماكريل / سردين', gramsPerExchange: 30, measureEn: '1 oz (30 g) cooked', measureAr: '30 جم مطهو' },
      { nameEn: 'Chicken thigh (skinless)', nameAr: 'ورك دجاج بدون جلد', gramsPerExchange: 30, measureEn: '1 oz (30 g) cooked', measureAr: '30 جم مطهو' },
      { nameEn: 'Feta / Halloumi (light)', nameAr: 'جبن فيتا أو حلوم لايت', gramsPerExchange: 30, measureEn: '1 oz (30 g)', measureAr: '30 جم' },
      { nameEn: 'Firm Tofu', nameAr: 'توفو متماسك', gramsPerExchange: 90, measureEn: '1/2 cup (90 g)', measureAr: 'نصف كوب' },
    ],
  },
  {
    id: 'meat_high_fat',
    nameEn: 'Protein / Meat Exchange (High-Fat)',
    nameAr: 'بدائل البروتين / اللحوم (عالية الدهون)',
    carbsG: 0,
    proteinG: 7,
    fatG: 8,
    calories: 100,
    source: SRC,
    examples: [
      { nameEn: 'Cheddar / Gouda / Roomy cheese', nameAr: 'جبن شيدر / جودا / رومي', gramsPerExchange: 30, measureEn: '1 oz (30 g)', measureAr: 'شريحة 30 جم' },
      { nameEn: 'Regular lamb chops / fatty beef', nameAr: 'ريش ضاني / لحم مفروم 80%', gramsPerExchange: 30, measureEn: '1 oz (30 g) cooked', measureAr: '30 جم مطهو' },
      { nameEn: 'Processed sausage / kofta (full fat)', nameAr: 'كفتة / سجق كامل الدسم', gramsPerExchange: 30, measureEn: '1 oz (30 g)', measureAr: '30 جم مطهو' },
    ],
  },
  {
    id: 'fat',
    nameEn: 'Fat Exchange (Oils, Nuts & Seeds)',
    nameAr: 'بدائل الدهون (الزيوت والمكسرات والبذور)',
    carbsG: 0,
    proteinG: 0,
    fatG: 5,
    calories: 45,
    source: SRC,
    examples: [
      { nameEn: 'Extra virgin olive oil', nameAr: 'زيت زيتون بكر ممتاز', gramsPerExchange: 5, measureEn: '1 tsp (5 ml)', measureAr: 'ملعقة صغيرة (5 مل)' },
      { nameEn: 'Almonds / Hazelnuts', nameAr: 'لوز / بندق نيء', gramsPerExchange: 8, measureEn: '6 almonds', measureAr: '6 حبات لوز' },
      { nameEn: 'Walnuts (halves)', nameAr: 'عين جمل (جوز)', gramsPerExchange: 7, measureEn: '4 halves', measureAr: '4 أنصاف' },
      { nameEn: 'Peanuts / Cashews', nameAr: 'فول سوداني / كاجو', gramsPerExchange: 10, measureEn: '10 peanuts / 6 cashews', measureAr: '10 سوداني / 6 كاجو' },
      { nameEn: 'Tahini (sesame paste)', nameAr: 'طحينة سمسم', gramsPerExchange: 9, measureEn: '2 tsp (9 g)', measureAr: 'ملعقتان صغيرتان' },
      { nameEn: 'Avocado', nameAr: 'أفوكادو', gramsPerExchange: 30, measureEn: '2 tbsp (30 g)', measureAr: 'ملعقتان كبيرتان' },
      { nameEn: 'Natural peanut/almond butter', nameAr: 'زبدة فول سوداني/لوز طبيعية', gramsPerExchange: 8, measureEn: '1.5 tsp', measureAr: 'ملعقة ونصف صغيرة' },
      { nameEn: 'Chia / Flax / Pumpkin seeds', nameAr: 'بذور شيا / كتان / قرع', gramsPerExchange: 12, measureEn: '1 tbsp', measureAr: 'ملعقة كبيرة' },
      { nameEn: 'Olives (green/black)', nameAr: 'زيتون أخضر أو أسود', gramsPerExchange: 35, measureEn: '8-10 small olives', measureAr: '8-10 حبات زيتون' },
      { nameEn: 'Butter / Ghee (saturated limit)', nameAr: 'زبدة / سمن بلدي', gramsPerExchange: 5, measureEn: '1 tsp', measureAr: 'ملعقة صغيرة (حد أقصى)' },
    ],
  },
  {
    id: 'free_foods',
    nameEn: 'Free Foods & Beverages (<20 kcal)',
    nameAr: 'الأطعمة والمشروبات الحرة (أقل من 20 سعرة)',
    carbsG: 0,
    proteinG: 0,
    fatG: 0,
    calories: 0,
    source: SRC,
    examples: [
      { nameEn: 'Water / Sparkling water', nameAr: 'ماء شرب / مياه فوارة', gramsPerExchange: 250, measureEn: 'Unlimited', measureAr: 'مفتوح' },
      { nameEn: 'Green / Black / Herbal tea (unsweetened)', nameAr: 'شاي أخضر / أسود / أعشاب بدون سكر', gramsPerExchange: 240, measureEn: '1 cup', measureAr: 'كوب' },
      { nameEn: 'Arabic / Turkish / Black coffee (unsweetened)', nameAr: 'قهوة عربية / تركية / سوداء بدون سكر', gramsPerExchange: 180, measureEn: '1 cup', measureAr: 'فنجان' },
      { nameEn: 'Lemon juice / Vinegar / Herbs / Spices', nameAr: 'ليمون / خل / توابل / أعشاب طبيعية', gramsPerExchange: 15, measureEn: '1 tbsp / as desired', measureAr: 'ملعقة كبيرة / للتتبيل' },
      { nameEn: 'Clear low-sodium broth', nameAr: 'مرق خضار أو لحم قليل الملح', gramsPerExchange: 240, measureEn: '1 cup', measureAr: 'كوب' },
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
