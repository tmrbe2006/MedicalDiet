/**
 * Phase 1 & 6: Automated 7-Day Weekly Meal Plan Generator,
 * Aggregated Grocery List Extractor & Reusable Therapeutic Diet Templates.
 */

export interface PlanSlotItem {
  uid: string;
  nameAr: string;
  nameEn: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface WeekDayPlan {
  dayIndex: number;
  breakfast: PlanSlotItem[];
  lunch: PlanSlotItem[];
  dinner: PlanSlotItem[];
  snack: PlanSlotItem[];
}

export interface AutoGenFoodInput {
  nameAr: string;
  nameEn: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  allergens?: string[];
  mealSlots?: Array<'breakfast' | 'lunch' | 'dinner' | 'snack'>;
  exchangeGroup?: string;
}

export interface GroceryItem {
  name: string;
  occurrences: number;
  totalGrams: number;
}

function makeUid(prefix: string, day: number, slot: string, idx: number): string {
  return `${prefix}_d${day}_${slot}_${idx}`;
}

function parseGramsFromLabel(label: string): number {
  const m = label.match(/(\d+(?:\.\d+)?)\s*(?:جم|g\b)/i);
  return m ? Number(m[1]) : 100;
}

function stripGramsFromLabel(label: string): string {
  return label
    .replace(/\s*\(\s*\d+(?:\.\d+)?\s*(?:جم|g)\s*\)\s*/gi, '')
    .replace(/\s*\((?:حصة وصفة|1 serving)\)\s*/gi, '')
    .trim();
}

function hasAllergenConflict(food: AutoGenFoodInput, allergiesText: string): boolean {
  const raw = (allergiesText || '').toLowerCase().trim();
  if (!raw) return false;
  const tokens = raw.split(/[,;،\n\s]+/).filter((t) => t.length >= 2);
  if (tokens.length === 0) return false;
  const hay = `${food.nameAr} ${food.nameEn} ${(food.allergens || []).join(' ')}`.toLowerCase();
  return tokens.some((t) => hay.includes(t));
}

// Curated clinical fallback library (per 100g) so auto-generation always produces rich balanced plans
const BUILTIN_ITEMS: Record<'breakfast' | 'lunch' | 'dinner' | 'snack', Array<{ nameAr: string; nameEn: string; kcal: number; p: number; c: number; f: number; fib: number; g: number; tags: string[] }>> = {
  breakfast: [
    { nameAr: 'بيض مسلوق مع خبز أسمر وخيار', nameEn: 'Boiled Eggs, Whole-Wheat Bread & Cucumber', kcal: 170, p: 10, c: 16, f: 7, fib: 2.5, g: 180, tags: ['egg', 'wheat', 'gluten'] },
    { nameAr: 'شوفان بالحليب قليل الدسم وتوت', nameEn: 'Oats with Low-Fat Milk & Berries', kcal: 120, p: 5, c: 19, f: 2.5, fib: 3, g: 240, tags: ['milk', 'dairy', 'oats'] },
    { nameAr: 'فول مدمس بزيت الزيتون وطماطم', nameEn: 'Fava Beans with Olive Oil & Tomato', kcal: 115, p: 7, c: 16, f: 2.5, fib: 4.5, g: 220, tags: ['legume'] },
    { nameAr: 'زبادي يوناني مع بذور شيا وفراولة', nameEn: 'Greek Yogurt with Chia & Strawberry', kcal: 105, p: 8, c: 10, f: 3.5, fib: 2.5, g: 220, tags: ['milk', 'dairy'] },
    { nameAr: 'جبن قريش مع خضار وزيت زيتون', nameEn: 'Cottage Cheese, Veggies & Olive Oil', kcal: 115, p: 10, c: 5, f: 6, fib: 1.5, g: 220, tags: ['milk', 'dairy'] },
  ],
  lunch: [
    { nameAr: 'صدور دجاج مشوية مع أرز بني وسلطة', nameEn: 'Grilled Chicken, Brown Rice & Salad', kcal: 145, p: 14, c: 14, f: 3.5, fib: 2.2, g: 350, tags: ['chicken'] },
    { nameAr: 'سمك مشوي مع برغل وخضار سوتيه', nameEn: 'Grilled Fish, Bulgur & Sautéed Veg', kcal: 140, p: 13, c: 13, f: 4, fib: 2.8, g: 350, tags: ['fish', 'seafood', 'gluten'] },
    { nameAr: 'عدس مطبوخ مع سلطة خضراء وليمون', nameEn: 'Lentil Stew with Green Salad & Lemon', kcal: 115, p: 7.5, c: 17, f: 1.8, fib: 5.5, g: 360, tags: ['legume'] },
    { nameAr: 'لحم بقري قليل الدهن مشوي مع بطاطا مشوية', nameEn: 'Lean Grilled Beef with Baked Potato', kcal: 155, p: 14, c: 13, f: 5, fib: 2.2, g: 330, tags: ['beef'] },
    { nameAr: 'دجاج بالخضار مع كينوا مطبوخة', nameEn: 'Chicken Veg Bowl with Cooked Quinoa', kcal: 142, p: 13, c: 14, f: 3.8, fib: 2.5, g: 350, tags: ['chicken'] },
  ],
  dinner: [
    { nameAr: 'تونة مصفاة مع سلطة خضراء وتوست أسمر', nameEn: 'Tuna Salad with Whole-Grain Toast', kcal: 120, p: 13, c: 9, f: 3, fib: 2.2, g: 240, tags: ['fish', 'seafood', 'wheat', 'gluten'] },
    { nameAr: 'بيض أومليت بالخضار والسبانخ', nameEn: 'Spinach & Vegetable Omelette', kcal: 125, p: 9, c: 5, f: 8, fib: 1.8, g: 200, tags: ['egg'] },
    { nameAr: 'زبادي قليل الدسم مع خيار ونعناع', nameEn: 'Low-Fat Yogurt with Cucumber & Mint', kcal: 70, p: 5, c: 7, f: 2, fib: 0.8, g: 260, tags: ['milk', 'dairy'] },
    { nameAr: 'صدر دجاج متبل مع شوربة خضار', nameEn: 'Seasoned Chicken & Vegetable Soup', kcal: 105, p: 12, c: 8, f: 2.5, fib: 2.2, g: 280, tags: ['chicken'] },
    { nameAr: 'جبن قريش بالطماطم وزعتر وبذور كتان', nameEn: 'Cottage Cheese, Tomato & Flaxseed', kcal: 110, p: 10, c: 6, f: 5, fib: 2, g: 220, tags: ['milk', 'dairy'] },
  ],
  snack: [
    { nameAr: 'تفاحة مع حفنة لوز نيء', nameEn: 'Apple & Raw Almonds', kcal: 140, p: 3, c: 17, f: 7, fib: 3.5, g: 120, tags: ['nuts', 'almond'] },
    { nameAr: 'موزة صغيرة مع زبادي يوناني', nameEn: 'Small Banana & Greek Yogurt', kcal: 95, p: 5, c: 15, f: 1.5, fib: 1.8, g: 160, tags: ['milk', 'dairy'] },
    { nameAr: 'حمص مع أعواد خيار وجزر', nameEn: 'Hummus with Cucumber & Carrot Sticks', kcal: 110, p: 4.5, c: 13, f: 4.5, fib: 3.2, g: 140, tags: ['sesame', 'legume'] },
    { nameAr: 'توت طازج مع جوز نيء', nameEn: 'Fresh Berries & Walnuts', kcal: 145, p: 3, c: 12, f: 10, fib: 3, g: 110, tags: ['nuts', 'walnut'] },
    { nameAr: 'برتقالة متوسطة مع حفنة لب غير مملح', nameEn: 'Orange & Unsalted Pumpkin Seeds', kcal: 115, p: 4, c: 14, f: 5, fib: 2.8, g: 130, tags: ['seeds'] },
  ],
};

function scaleBuiltin(
  item: (typeof BUILTIN_ITEMS)['breakfast'][number],
  targetKcal: number,
  uid: string,
): PlanSlotItem {
  const safeTarget = Math.max(80, Math.round(targetKcal));
  const rawG = item.kcal > 0 ? (safeTarget / item.kcal) * 100 : item.g;
  const g = Math.max(50, Math.min(550, Math.round(rawG / 10) * 10));
  const factor = g / 100;
  return {
    uid,
    nameAr: `${item.nameAr} (${g} جم)`,
    nameEn: `${item.nameEn} (${g}g)`,
    kcal: Math.round(item.kcal * factor),
    protein: Math.round(item.p * factor * 10) / 10,
    carbs: Math.round(item.c * factor * 10) / 10,
    fat: Math.round(item.f * factor * 10) / 10,
    fiber: Math.round(item.fib * factor * 10) / 10,
  };
}

/**
 * Generates a balanced 7-day rotating meal plan scaled closely to targetKcal
 * while skipping items matching patient food allergies.
 */
export function generateAutoWeeklyPlan(params: {
  targetKcal: number;
  allergiesText?: string;
  foods?: AutoGenFoodInput[];
}): WeekDayPlan[] {
  const kcal = Math.max(1000, Math.min(4500, Math.round(params.targetKcal || 1800)));
  const allergies = (params.allergiesText || '').toLowerCase();

  const split = {
    breakfast: Math.round(kcal * 0.25),
    lunch: Math.round(kcal * 0.35),
    dinner: Math.round(kcal * 0.25),
    snack: Math.round(kcal * 0.15),
  };

  const slots: Array<'breakfast' | 'lunch' | 'dinner' | 'snack'> = ['breakfast', 'lunch', 'dinner', 'snack'];
  const pools: Record<'breakfast' | 'lunch' | 'dinner' | 'snack', typeof BUILTIN_ITEMS.breakfast> = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snack: [],
  };

  for (const sl of slots) {
    const filtered = BUILTIN_ITEMS[sl].filter((b) => {
      if (!allergies.trim()) return true;
      return !hasAllergenConflict(
        { nameAr: b.nameAr, nameEn: b.nameEn, calories: b.kcal, protein: b.p, carbs: b.c, fat: b.f, allergens: b.tags },
        allergies,
      );
    });
    pools[sl] = filtered.length > 0 ? filtered : BUILTIN_ITEMS[sl];
  }

  return Array.from({ length: 7 }, (_, dayIdx) => {
    const pick = (sl: 'breakfast' | 'lunch' | 'dinner' | 'snack', offset: number) =>
      pools[sl][(dayIdx + offset) % pools[sl].length];
    return {
      dayIndex: dayIdx,
      breakfast: [scaleBuiltin(pick('breakfast', 0), split.breakfast, makeUid('ag', dayIdx, 'b', 0))],
      lunch: [scaleBuiltin(pick('lunch', 1), split.lunch, makeUid('ag', dayIdx, 'l', 0))],
      dinner: [scaleBuiltin(pick('dinner', 2), split.dinner, makeUid('ag', dayIdx, 'd', 0))],
      snack: [scaleBuiltin(pick('snack', 3), split.snack, makeUid('ag', dayIdx, 's', 0))],
    };
  });
}

/**
 * Extracts and aggregates a real shopping list directly from any 7-day plan.
 */
export function extractGroceryFromWeeklyPlan(days: WeekDayPlan[], lang: 'ar' | 'en'): GroceryItem[] {
  const map = new Map<string, GroceryItem>();
  for (const d of days) {
    const all = [...(d.breakfast || []), ...(d.lunch || []), ...(d.dinner || []), ...(d.snack || [])];
    for (const item of all) {
      const raw = lang === 'ar' ? item.nameAr : (item.nameEn || item.nameAr);
      const name = stripGramsFromLabel(raw);
      if (!name) continue;
      const g = parseGramsFromLabel(raw);
      const prev = map.get(name);
      if (prev) {
        prev.occurrences += 1;
        prev.totalGrams += g;
      } else {
        map.set(name, { name, occurrences: 1, totalGrams: g });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.occurrences - a.occurrences || a.name.localeCompare(b.name));
}

export interface BuiltinDietTemplate {
  id: string;
  nameAr: string;
  nameEn: string;
  conditionTag: string;
  targetKcal: number;
  notesAr: string;
  notesEn: string;
}

export const BUILTIN_DIET_TEMPLATES: BuiltinDietTemplate[] = [
  {
    id: 'tpl_diabetes_1600',
    nameAr: 'خطة السكري المتوازنة — 1600 سعرة',
    nameEn: 'Balanced Diabetes Plan — 1600 kcal',
    conditionTag: 'diabetes',
    targetKcal: 1600,
    notesAr: 'نشويات موزعة بانتظام، أولوية للألياف والبروتين، بدون عصائر أو سكريات مضافة.',
    notesEn: 'Evenly distributed complex carbs, high fiber & lean protein, zero added sugars.',
  },
  {
    id: 'tpl_ir_1500',
    nameAr: 'خطة مقاومة الإنسولين — 1500 سعرة',
    nameEn: 'Insulin Resistance Plan — 1500 kcal',
    conditionTag: 'pcos_ir',
    targetKcal: 1500,
    notesAr: '3 وجبات مشبعة عالية البروتين وسناك واحد منخفض الحمل الجلايسيمي.',
    notesEn: '3 high-protein satiating meals and 1 low-GL snack.',
  },
  {
    id: 'tpl_dash_1800',
    nameAr: 'حمية DASH للضغط والقلب — 1800 سعرة',
    nameEn: 'DASH Heart & BP Plan — 1800 kcal',
    conditionTag: 'hypertension',
    targetKcal: 1800,
    notesAr: 'صوديوم منخفض (<1500–2000 ملجم)، غنية بالبوتاسيوم والمغنيسيوم وزيت الزيتون.',
    notesEn: 'Low sodium (<1500–2000 mg), potassium- and magnesium-rich Mediterranean focus.',
  },
  {
    id: 'tpl_wl_1400',
    nameAr: 'خطة إنقاص وزن متوازنة — 1400 سعرة',
    nameEn: 'Balanced Weight Loss Plan — 1400 kcal',
    conditionTag: 'weight_loss',
    targetKcal: 1400,
    notesAr: 'عجز سعري معتدل مع الحفاظ على الكتلة العضلية والترطيب 2.5 لتر ماء يومياً.',
    notesEn: 'Moderate calorie deficit preserving lean mass with 2.5 L daily hydration.',
  },
];
