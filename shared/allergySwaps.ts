/**
 * Phase 3: Allergy & Intolerance Nutrient-Matched Swap Matrix
 * Bilingual replacement guide keeping protein/calcium/fiber/energy balanced.
 */

export type AllergenGroup = 'gluten' | 'dairy' | 'eggs' | 'nuts' | 'soy' | 'seafood';

export interface AllergySwapItem {
  id: string;
  allergen: AllergenGroup;
  avoidAr: string;
  avoidEn: string;
  swapAr: string;
  swapEn: string;
  nutrientNoteAr: string;
  nutrientNoteEn: string;
}

export const ALLERGEN_LABELS: Record<AllergenGroup, { ar: string; en: string }> = {
  gluten: { ar: 'الجلوتين / القمح', en: 'Gluten / Wheat' },
  dairy: { ar: 'اللاكتوز / الألبان', en: 'Lactose / Dairy' },
  eggs: { ar: 'البيض', en: 'Eggs' },
  nuts: { ar: 'المكسرات', en: 'Tree Nuts & Peanuts' },
  soy: { ar: 'الصويا', en: 'Soy' },
  seafood: { ar: 'الأسماك والمأكولات البحرية', en: 'Fish & Seafood' },
};

export const ALLERGY_SWAPS: AllergySwapItem[] = [
  // Gluten
  {
    id: 'g1', allergen: 'gluten',
    avoidAr: 'خبز القمح / العيش البلدي', avoidEn: 'Wheat Bread / Pita',
    swapAr: 'أرز بسمتي أو بطاطس/بطاطا حلوة أو خبز ذرة/أرز خالٍ من الجلوتين', swapEn: 'Basmati rice, potato/sweet potato, or GF corn/rice bread',
    nutrientNoteAr: 'يحافظ على نفس حصة النشويات (15–30 جم كرب) دون ألياف القمح المسببة للأعراض.', nutrientNoteEn: 'Matches carbohydrate exchange safely without gluten proteins.',
  },
  {
    id: 'g2', allergen: 'gluten',
    avoidAr: 'مكرونة القمح العادية', avoidEn: 'Regular Wheat Pasta',
    swapAr: 'مكرونة العدس الأحمر أو الحمص أو الأرز البني', swapEn: 'Red lentil, chickpea, or brown rice pasta',
    nutrientNoteAr: 'خيار البقوليات يرفع البروتين والألياف والشبع مع خلوه من الجلوتين.', nutrientNoteEn: 'Legume pastas add extra protein and fiber while staying GF.',
  },
  {
    id: 'g3', allergen: 'gluten',
    avoidAr: 'شوفان غير معتمد / برغل / كسكسي', avoidEn: 'Regular Oats / Bulgur / Couscous',
    swapAr: 'كينوا أو دخن أو حنطة سوداء أو شوفان معتمد خالٍ من الجلوتين', swapEn: 'Quinoa, millet, buckwheat, or certified GF oats',
    nutrientNoteAr: 'غنية بالمغنيسيوم والحديد وفيتامينات B بنفس القوام.', nutrientNoteEn: 'Preserves magnesium, iron, and B-vitamin density.',
  },
  // Dairy
  {
    id: 'd1', allergen: 'dairy',
    avoidAr: 'الحليب البقري الكامل أو خالي الدسم', avoidEn: 'Cow’s Milk',
    swapAr: 'حليب لوز/شوفان مدعّم بالكالسيوم أو حليب خالي من اللاكتوز', swapEn: 'Calcium-fortified almond/oat/soy milk or lactose-free milk',
    nutrientNoteAr: 'تحقق من وجود 300 مجم كالسيوم وفيتامين D في الكوب الواحد.', nutrientNoteEn: 'Verify ~300 mg calcium and vitamin D fortification per cup.',
  },
  {
    id: 'd2', allergen: 'dairy',
    avoidAr: 'الزبادي والجبن الطري عالي اللاكتوز', avoidEn: 'Regular Yogurt & Soft Cheese',
    swapAr: 'زبادي خالي اللاكتوز أو زبادي جوز الهند المدعّم + حمص/بقوليات', swapEn: 'Lactose-free yogurt, fortified coconut yogurt, or hummus',
    nutrientNoteAr: 'يحمي الكالسيوم والبروبيوتيك لصحة الأمعاء والعظام.', nutrientNoteEn: 'Protects calcium intake and gut probiotic support.',
  },
  {
    id: 'd3', allergen: 'dairy',
    avoidAr: 'الزبدة والسمن الحيواني', avoidEn: 'Butter / Ghee',
    swapAr: 'زيت زيتون بكر ممتاز أو زيت أفوكادو', swapEn: 'Extra-virgin olive oil or avocado oil',
    nutrientNoteAr: 'يرفع الدهون الأحادية غير المشبعة المفيدة للقلب.', nutrientNoteEn: 'Shifts fat profile toward heart-healthy MUFA.',
  },
  // Eggs
  {
    id: 'e1', allergen: 'eggs',
    avoidAr: 'بيض الإفطار (بروتين سريع)', avoidEn: 'Breakfast Eggs',
    swapAr: 'جبن قريش/توفو متبل أو فول/حمص أو زبادي يوناني', swapEn: 'Cottage cheese, scrambled tofu, fava beans, or Greek yogurt',
    nutrientNoteAr: 'يعوّض 12–18 جم بروتين صباحي كامل للحفاظ على الشبع.', nutrientNoteEn: 'Replaces 12–18g high-satiety morning protein.',
  },
  {
    id: 'e2', allergen: 'eggs',
    avoidAr: 'البيض للربط في المخبوزات', avoidEn: 'Egg as Baking Binder',
    swapAr: 'ملعقة بذور كتان أو شيا مطحونة + 3 ملاعق ماء دافئ', swapEn: '1 tbsp ground flax/chia + 3 tbsp warm water',
    nutrientNoteAr: 'يضيف أليافاً ذائبة وأوميجا 3 نباتية.', nutrientNoteEn: 'Adds soluble fiber and plant-based ALA omega-3.',
  },
  // Nuts
  {
    id: 'n1', allergen: 'nuts',
    avoidAr: 'اللوز / الجوز / الكاجو كوجبة خفيفة', avoidEn: 'Almonds / Walnuts / Cashews',
    swapAr: 'بذور اليقطين (اللب الأبيض) أو عباد الشمس أو الحمص المحمص', swapEn: 'Pumpkin seeds, sunflower seeds, or roasted chickpeas',
    nutrientNoteAr: 'توفر قرمشة ودهوناً صحية وزنك ومغنيسيوم بأمان تام.', nutrientNoteEn: 'Delivers crunch, healthy fats, zinc, and magnesium safely.',
  },
  {
    id: 'n2', allergen: 'nuts',
    avoidAr: 'زبدة الفول السوداني / اللوز', avoidEn: 'Peanut / Almond Butter',
    swapAr: 'طحينة السمسم (بدون تحسس سمسم) أو زبدة بذور عباد الشمس', swapEn: 'Sunflower seed butter or tahini (if sesame-safe)',
    nutrientNoteAr: 'مكافئة تقريباً في السعرات (90–100 سعرة/ملعقة).', nutrientNoteEn: 'Matches caloric density (~90–100 kcal/tbsp).',
  },
  // Soy
  {
    id: 's1', allergen: 'soy',
    avoidAr: 'صلصة الصويا (Soy Sauce)', avoidEn: 'Soy Sauce',
    swapAr: 'أمينو جوز الهند (Coconut Aminos) أو تتبيلة ليمون وثوم وخل', swapEn: 'Coconut aminos or lemon-garlic-vinegar glaze',
    nutrientNoteAr: 'يخفض الصوديوم بأكثر من 50% مع حفظ نكهة الأومامي.', nutrientNoteEn: 'Cuts sodium by >50% while retaining umami flavor.',
  },
  {
    id: 's2', allergen: 'soy',
    avoidAr: 'التوفو / فول الصويا الإدامامي', avoidEn: 'Tofu / Edamame',
    swapAr: 'عدس أخضر / فاصوليا حمراء / حمص / صدور دجاج', swapEn: 'Lentils, kidney beans, chickpeas, or lean poultry',
    nutrientNoteAr: 'يغطي البروتين النباتي أو الحيواني دون مركبات الصويا.', nutrientNoteEn: 'Replaces protein cleanly with zero soy exposure.',
  },
  // Seafood
  {
    id: 'f1', allergen: 'seafood',
    avoidAr: 'السلمون / السردين / التونة (أوميجا 3)', avoidEn: 'Salmon / Sardines / Tuna',
    swapAr: 'دجاج أو لحم خالي الدهن + بذور شيا/كتان/جوز (أو مكمل أوميجا طحالب)', swapEn: 'Lean poultry/meat + flax/chia/walnuts (or algal DHA/EPA)',
    nutrientNoteAr: 'أوميجا الطحالب هو المصدر النباتي المباشر لـ EPA/DHA دون تحسس أسماك.', nutrientNoteEn: 'Algal oil provides direct EPA/DHA without fish allergens.',
  },
  {
    id: 'f2', allergen: 'seafood',
    avoidAr: 'الجمبري والمحار (اليود والزنك)', avoidEn: 'Shrimp & Shellfish',
    swapAr: 'ملح مدعّم باليود بكمية معتدلة + بيض/لحوم حمراء خالية الدهن (للزنك)', swapEn: 'Modest iodized salt + eggs/lean beef (for zinc)',
    nutrientNoteAr: 'يمنع نقص اليود والزنك عند تجنب المأكولات البحرية بالكامل.', nutrientNoteEn: 'Prevents iodine and zinc shortfalls when avoiding shellfish.',
  },
];
