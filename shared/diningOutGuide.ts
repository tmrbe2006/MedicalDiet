/**
 * Phase 4: Smart Dining-Out & Restaurant Swap Guide
 * Curated bilingual nutrition comparisons for common Middle Eastern & fast-food orders.
 */

export interface DiningSwap {
  id: string;
  categoryAr: string;
  categoryEn: string;
  usualAr: string;
  usualEn: string;
  usualKcal: number;
  usualProtein: number;
  usualSodium: number;
  smartAr: string;
  smartEn: string;
  smartKcal: number;
  smartProtein: number;
  smartSodium: number;
  tipAr: string;
  tipEn: string;
}

export const DINING_OUT_SWAPS: DiningSwap[] = [
  {
    id: 'sw_shawarma',
    categoryAr: 'مشويات وساندويتشات', categoryEn: 'Grill & Wraps',
    usualAr: 'شاورما عربي دجاج بالثومية وبطاطس', usualEn: 'Arabic Chicken Shawarma w/ Garlic Mayo & Fries',
    usualKcal: 920, usualProtein: 32, usualSodium: 1650,
    smartAr: 'صحن شاورما مشوي مع سلطة وصوص زبادي + نصف خبز بر', smartEn: 'Grilled Shawarma Plate w/ Salad, Yogurt Sauce & Half Pita',
    smartKcal: 460, smartProtein: 42, smartSodium: 780,
    tipAr: 'اطلب الصوص جانباً وبدّل البطاطس المقلية بالسلطة لتوفير 460 سعرة.', tipEn: 'Ask for sauce on the side and swap fries for salad to save 460 kcal.',
  },
  {
    id: 'sw_burger',
    categoryAr: 'وجبات سريعة', categoryEn: 'Fast Food',
    usualAr: 'دبل برجر مقلي بالجبن + بطاطس كبيرة + صودا', usualEn: 'Double Fried Burger Meal w/ Large Fries & Soda',
    usualKcal: 1280, usualProtein: 36, usualSodium: 1920,
    smartAr: 'برجر دجاج/لحم مشوي فردي بدون مايونيز + سلطة + ماء فوار', smartEn: 'Single Grilled Burger (no mayo) + Side Salad + Sparkling Water',
    smartKcal: 470, smartProtein: 31, smartSodium: 690,
    tipAr: 'إلغاء البطاطس والصودا المحلاة يخفض السعرات بأكثر من النصف.', tipEn: 'Skipping fries and regular soda cuts calories by over 60%.',
  },
  {
    id: 'sw_pizza',
    categoryAr: 'إيطالي وبيتزا', categoryEn: 'Italian & Pizza',
    usualAr: '3 شرائح بيتزا عجينة سميكة بيبروني وجبن مضاعف', usualEn: '3 Thick-Crust Pepperoni Extra-Cheese Slices',
    usualKcal: 1050, usualProtein: 38, usualSodium: 2150,
    smartAr: 'شريحتان عجينة رقيقة بالدجاج والخضار + سلطة جرجير', smartEn: '2 Thin-Crust Grilled Chicken & Veggie Slices + Arugula Salad',
    smartKcal: 520, smartProtein: 34, smartSodium: 890,
    tipAr: 'العجينة الرقيقة والإضافات الغنية بالبروتين ترفع الشبع وتقلل الصوديوم.', tipEn: 'Thin crust with lean toppings doubles satiety per calorie.',
  },
  {
    id: 'sw_rice',
    categoryAr: 'مأكولات شرقية وأرز', categoryEn: 'Middle Eastern Rice',
    usualAr: 'طبق كبسة/مندي كبير مع جلد الدجاج وكمية سمن عالية', usualEn: 'Large Kabsa/Mandi w/ Chicken Skin & Extra Ghee',
    usualKcal: 1120, usualProtein: 44, usualSodium: 1480,
    smartAr: 'نصف كمية الأرز البسمتي + ربع دجاج مشوي بدون جلد + دقوس وسلطة', smartEn: 'Half Portion Rice + Skinless Grilled Chicken + Salsa & Salad',
    smartKcal: 540, smartProtein: 46, smartSodium: 640,
    tipAr: 'إزالة الجلد والالتزام بـ 6–8 ملاعق أرز يحفظ نكهة الوجبة بنصف السعرات.', tipEn: 'Removing skin and capping rice at 6–8 tbsp keeps flavor at half the kcal.',
  },
  {
    id: 'sw_coffee',
    categoryAr: 'المقاهي والمشروبات', categoryEn: 'Cafés & Drinks',
    usualAr: 'موكا/كراميل فرابتشينو كبير بحليب كامل وكريمة مخفوقة', usualEn: 'Large Caramel Frappuccino w/ Whole Milk & Whipped Cream',
    usualKcal: 490, usualProtein: 6, usualSodium: 280,
    smartAr: 'أمريكانو بارد أو لاتيه صغير بحليب خالي الدسم بدون سيروب', smartEn: 'Iced Americano or Small Skim Latte (no syrup)',
    smartKcal: 90, smartProtein: 7, smartSodium: 85,
    tipAr: 'استبدال القهوة المحلاة يومياً يوفر أكثر من 2800 سعرة أسبوعياً.', tipEn: 'Swapping daily sweet coffee saves over 2,800 kcal per week.',
  },
  {
    id: 'sw_breakfast',
    categoryAr: 'الإفطار والمخابز', categoryEn: 'Breakfast & Bakery',
    usualAr: '2 كرواسون بالزبدة أو فطيرة جبن + عصير برتقال جاهز', usualEn: '2 Butter Croissants + Bottled Orange Juice',
    usualKcal: 780, usualProtein: 13, usualSodium: 620,
    smartAr: 'بيضتان مسلوقتان/شكشوكة خفيفة + خبز حبوب كاملة + طماطم وخيار', smartEn: '2 Boiled/Poached Eggs + Whole-Grain Toast + Tomatoes & Cucumber',
    smartKcal: 360, smartProtein: 22, smartSodium: 410,
    tipAr: 'رفع البروتين صباحاً يمنع هبوط الطاقة والبحث عن السكريات ظهراً.', tipEn: 'Higher morning protein prevents midday energy crashes and cravings.',
  },
];
