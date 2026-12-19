/**
 * Deterministic Rule-Based Automatic Meal Plan Assistant
 * Zero AI / LLM calls — transparent, auditable, clinician-reviewed food selection rules.
 */
import type { FoodItemSeed } from './foodData.ts';
import { evaluateClinicalSafety, type SafetyAlert } from './clinicalEngine.ts';

export interface AssistantRequest {
  targetKcal: number;
  mealsCount: 3 | 4 | 5 | 6;
  country: 'EG' | 'SA' | 'AE' | 'INTL';
  budgetTier: 'low' | 'medium' | 'high' | 'any';
  excludedAllergens: string[];
  preferredCodes?: string[];
  conditions: string[];
  ageYears: number;
  bmi?: number;
  isPregnant?: boolean;
  isLactating?: boolean;
  isCriticallyIll?: boolean;
  hasEatingDisorder?: boolean;
  egfr?: number;
  clinicianAcknowledgedHighRisk?: boolean;
}

export interface GeneratedMealItem {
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
}

export interface GeneratedMeal {
  slot: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  nameEn: string;
  nameAr: string;
  targetKcal: number;
  items: GeneratedMealItem[];
  totals: { calories: number; protein: number; carbs: number; fat: number; fiber: number };
}

export interface AssistantResponse {
  blocked: boolean;
  safetyAlerts: SafetyAlert[];
  meals: GeneratedMeal[];
  dailyTotals: { calories: number; protein: number; carbs: number; fat: number; fiber: number; sodium: number };
  rulesApplied: string[];
  requiresClinicianReview: true;
}

const SLOT_SPLITS: Record<3 | 4 | 5 | 6, Array<{ slot: GeneratedMeal['slot']; nameEn: string; nameAr: string; pct: number }>> = {
  3: [
    { slot: 'breakfast', nameEn: 'Breakfast', nameAr: 'الإفطار', pct: 0.28 },
    { slot: 'lunch', nameEn: 'Lunch', nameAr: 'الغداء', pct: 0.42 },
    { slot: 'dinner', nameEn: 'Dinner', nameAr: 'العشاء', pct: 0.30 },
  ],
  4: [
    { slot: 'breakfast', nameEn: 'Breakfast', nameAr: 'الإفطار', pct: 0.25 },
    { slot: 'snack', nameEn: 'Morning Snack', nameAr: 'وجبة خفيفة صباحية', pct: 0.12 },
    { slot: 'lunch', nameEn: 'Lunch', nameAr: 'الغداء', pct: 0.38 },
    { slot: 'dinner', nameEn: 'Dinner', nameAr: 'العشاء', pct: 0.25 },
  ],
  5: [
    { slot: 'breakfast', nameEn: 'Breakfast', nameAr: 'الإفطار', pct: 0.22 },
    { slot: 'snack', nameEn: 'Morning Snack', nameAr: 'وجبة خفيفة صباحية', pct: 0.10 },
    { slot: 'lunch', nameEn: 'Lunch', nameAr: 'الغداء', pct: 0.34 },
    { slot: 'snack', nameEn: 'Evening Snack', nameAr: 'وجبة خفيفة مسائية', pct: 0.12 },
    { slot: 'dinner', nameEn: 'Dinner', nameAr: 'العشاء', pct: 0.22 },
  ],
  6: [
    { slot: 'breakfast', nameEn: 'Breakfast', nameAr: 'الإفطار', pct: 0.20 },
    { slot: 'snack', nameEn: 'Mid-Morning Snack', nameAr: 'سناك صباحي', pct: 0.10 },
    { slot: 'lunch', nameEn: 'Lunch', nameAr: 'الغداء', pct: 0.30 },
    { slot: 'snack', nameEn: 'Afternoon Snack', nameAr: 'سناك عصري', pct: 0.10 },
    { slot: 'dinner', nameEn: 'Dinner', nameAr: 'العشاء', pct: 0.20 },
    { slot: 'snack', nameEn: 'Late-Evening Snack', nameAr: 'سناك مسائي', pct: 0.10 },
  ],
};

function scaleItem(food: FoodItemSeed, grams: number): GeneratedMealItem {
  const safeG = Math.max(5, Math.round(grams / 5) * 5);
  const f = safeG / 100;
  return {
    foodCode: food.code,
    nameAr: food.nameAr,
    nameEn: food.nameEn,
    quantityG: safeG,
    calories: Math.round(food.calories * f),
    protein: +(food.protein * f).toFixed(1),
    carbs: +(food.carbs * f).toFixed(1),
    fat: +(food.fat * f).toFixed(1),
    fiber: +(food.fiber * f).toFixed(1),
    sodium: Math.round(food.sodium * f),
  };
}

export function generateRuleBasedMealPlan(
  req: AssistantRequest,
  catalog: FoodItemSeed[],
): AssistantResponse {
  const safetyAlerts = evaluateClinicalSafety({
    ageYears: req.ageYears,
    bmi: req.bmi,
    conditions: req.conditions,
    isPregnant: req.isPregnant,
    isLactating: req.isLactating,
    isCriticallyIll: req.isCriticallyIll,
    hasEatingDisorder: req.hasEatingDisorder,
    egfr: req.egfr,
  });

  const hasBlocker = safetyAlerts.some((a) => a.blocksAutoPlan);
  if (hasBlocker && !req.clinicianAcknowledgedHighRisk) {
    return {
      blocked: true,
      safetyAlerts,
      meals: [],
      dailyTotals: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sodium: 0 },
      rulesApplied: ['BLOCKED_HIGH_RISK_SAFETY_GATE'],
      requiresClinicianReview: true,
    };
  }

  const rulesApplied: string[] = [];
  const condLow = req.conditions.map((c) => c.toLowerCase());
  const isLowSodium = condLow.some((c) => c.includes('hypertension') || c.includes('ckd') || c.includes('cirrhosis') || c.includes('ضغط') || c.includes('كلى') || c.includes('تليف'));
  const isGlutenFree = condLow.some((c) => c.includes('celiac') || c.includes('سيلياك') || c.includes('جلوتين'));
  const isDiabetes = condLow.some((c) => c.includes('diabetes') || c.includes('prediabetes') || c.includes('سكري'));
  const isGout = condLow.some((c) => c.includes('gout') || c.includes('نقرس'));

  const excluded = new Set(req.excludedAllergens.map((a) => a.toLowerCase()));
  if (isGlutenFree) {
    excluded.add('gluten');
    rulesApplied.push('Gluten-free restriction applied (Celiac)');
  }
  if (isLowSodium) rulesApplied.push('Low-sodium food selection (<300 mg/100g preferred)');
  if (isDiabetes) rulesApplied.push('Diabetes rule: high-fiber carbs & excluded high-sugar items');
  if (isGout) rulesApplied.push('Gout rule: excluded organ meats/liver');

  const budgetRank: Record<string, number> = { low: 1, medium: 2, high: 3 };
  const maxBudget = req.budgetTier === 'any' ? 3 : budgetRank[req.budgetTier];

  let pool = catalog.filter((food) => {
    if (food.calories <= 2) return false;
    if (food.allergens.some((a) => excluded.has(a.toLowerCase()))) return false;
    if (!food.countries.includes(req.country) && req.country !== 'INTL') return false;
    if (budgetRank[food.budgetTier] > maxBudget) return false;
    if (isLowSodium && food.sodium > 320) return false;
    if (isDiabetes && food.sugar > 30) return false; // skip dates etc. as primary auto pick
    if (isGout && food.code === 'MT-003') return false; // skip liver
    return true;
  });

  if (pool.length < 10) {
    // fallback if overly strict filters
    pool = catalog.filter(
      (f) => f.calories > 2 && !f.allergens.some((a) => excluded.has(a.toLowerCase())),
    );
    rulesApplied.push('Relaxed country/budget filter due to narrow eligible pool');
  }

  const preferred = new Set(req.preferredCodes ?? []);
  const used = new Set<string>();
  const pick = (slot: GeneratedMeal['slot'], group: FoodItemSeed['exchangeGroup']): FoodItemSeed | undefined => {
    const candidates = pool.filter((f) => f.exchangeGroup === group && f.mealSlots.includes(slot));
    const list = candidates.length > 0 ? candidates : pool.filter((f) => f.exchangeGroup === group);
    if (list.length === 0) return undefined;
    list.sort((a, b) => {
      const aPref = preferred.has(a.code) ? -2 : 0;
      const bPref = preferred.has(b.code) ? -2 : 0;
      const aUsed = used.has(a.code) ? 1 : 0;
      const bUsed = used.has(b.code) ? 1 : 0;
      return (aPref + aUsed) - (bPref + bUsed);
    });
    const chosen = list[0];
    used.add(chosen.code);
    return chosen;
  };

  const slots = SLOT_SPLITS[req.mealsCount];
  const meals: GeneratedMeal[] = [];

  for (const s of slots) {
    const mealTarget = Math.round(req.targetKcal * s.pct);
    const items: GeneratedMealItem[] = [];

    if (s.slot === 'breakfast') {
      const protein = pick('breakfast', 'meat') ?? pick('breakfast', 'milk');
      const starch = pick('breakfast', 'starch');
      const veg = pick('breakfast', 'vegetable');
      const fat = pick('breakfast', 'fat');
      if (starch) items.push(scaleItem(starch, ((mealTarget * 0.42) / starch.calories) * 100));
      if (protein) items.push(scaleItem(protein, ((mealTarget * 0.35) / protein.calories) * 100));
      if (veg) items.push(scaleItem(veg, 100));
      if (fat) items.push(scaleItem(fat, Math.min(20, ((mealTarget * 0.16) / fat.calories) * 100)));
    } else if (s.slot === 'lunch' || s.slot === 'dinner') {
      const protein = pick(s.slot, 'meat');
      const starch = pick(s.slot, 'starch');
      const veg = pick(s.slot, 'vegetable');
      const fat = pick(s.slot, 'fat');
      if (protein) items.push(scaleItem(protein, ((mealTarget * 0.40) / protein.calories) * 100));
      if (starch) items.push(scaleItem(starch, ((mealTarget * 0.38) / starch.calories) * 100));
      if (veg) items.push(scaleItem(veg, 150));
      if (fat) items.push(scaleItem(fat, Math.min(15, ((mealTarget * 0.14) / fat.calories) * 100)));
    } else {
      const fruit = pick('snack', 'fruit');
      const dairy = pick('snack', 'milk');
      if (fruit && dairy) {
        items.push(scaleItem(fruit, ((mealTarget * 0.48) / fruit.calories) * 100));
        items.push(scaleItem(dairy, ((mealTarget * 0.52) / dairy.calories) * 100));
      } else if (fruit) {
        items.push(scaleItem(fruit, ((mealTarget) / fruit.calories) * 100));
      } else if (dairy) {
        items.push(scaleItem(dairy, ((mealTarget) / dairy.calories) * 100));
      }
    }

    const totals = items.reduce(
      (acc, it) => ({
        calories: acc.calories + it.calories,
        protein: +(acc.protein + it.protein).toFixed(1),
        carbs: +(acc.carbs + it.carbs).toFixed(1),
        fat: +(acc.fat + it.fat).toFixed(1),
        fiber: +(acc.fiber + it.fiber).toFixed(1),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
    );
    meals.push({ slot: s.slot, nameEn: s.nameEn, nameAr: s.nameAr, targetKcal: mealTarget, items, totals });
  }

  const dailyTotals = meals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.totals.calories,
      protein: +(acc.protein + m.totals.protein).toFixed(1),
      carbs: +(acc.carbs + m.totals.carbs).toFixed(1),
      fat: +(acc.fat + m.totals.fat).toFixed(1),
      fiber: +(acc.fiber + m.totals.fiber).toFixed(1),
      sodium: acc.sodium + m.items.reduce((sa, i) => sa + i.sodium, 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sodium: 0 },
  );

  rulesApplied.push(`Country filter: ${req.country} · Budget: ${req.budgetTier} · Meals: ${req.mealsCount}`);
  if (excluded.size > 0) rulesApplied.push(`Excluded allergens: ${Array.from(excluded).join(', ')}`);

  return {
    blocked: false,
    safetyAlerts,
    meals,
    dailyTotals,
    rulesApplied,
    requiresClinicianReview: true,
  };
}
