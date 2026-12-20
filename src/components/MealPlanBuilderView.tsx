import React, { useEffect, useState } from 'react';
import { GripVertical, Plus, Trash2, Save, Copy, Wand2, AlertTriangle, Search } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord, FoodItemDto } from '../types.ts';
import type { AssistantResponse } from '../../shared/mealAssistant.ts';
import { checkFoodSafety } from '../../shared/mealSafety.ts';
import { apiFetch } from '../api.ts';

interface BuilderItem {
  uid: string;
  foodCode: string;
  nameAr: string;
  nameEn: string;
  quantityG: number;
  baseCalories: number;
  baseProtein: number;
  baseCarbs: number;
  baseFat: number;
  baseFiber: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

interface BuilderMeal {
  id: string;
  name: string;
  slot: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  items: BuilderItem[];
}

interface SavedPlanDto {
  id: string;
  patient_id: string | null;
  patient_name: string | null;
  title: string;
  plan_type: string;
  meals_per_day: number;
  target_kcal: number;
  is_template: number;
  created_at: string;
  meals: Array<{
    meal_name: string;
    slot: BuilderMeal['slot'];
    items: Array<{
      food_code: string;
      food_name_ar: string;
      food_name_en: string;
      quantity_g: number;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber: number;
    }>;
  }>;
}

interface MealPlanBuilderViewProps {
  lang: Lang;
  selectedPatient: PatientRecord | null;
  initialKcal: number;
}

function defaultMeals(count: 3 | 4 | 5 | 6, lang: Lang): BuilderMeal[] {
  const templates: Record<3 | 4 | 5 | 6, Array<{ nameAr: string; nameEn: string; slot: BuilderMeal['slot'] }>> = {
    3: [
      { nameAr: 'الإفطار', nameEn: 'Breakfast', slot: 'breakfast' },
      { nameAr: 'الغداء', nameEn: 'Lunch', slot: 'lunch' },
      { nameAr: 'العشاء', nameEn: 'Dinner', slot: 'dinner' },
    ],
    4: [
      { nameAr: 'الإفطار', nameEn: 'Breakfast', slot: 'breakfast' },
      { nameAr: 'سناك صباحي', nameEn: 'Morning Snack', slot: 'snack' },
      { nameAr: 'الغداء', nameEn: 'Lunch', slot: 'lunch' },
      { nameAr: 'العشاء', nameEn: 'Dinner', slot: 'dinner' },
    ],
    5: [
      { nameAr: 'الإفطار', nameEn: 'Breakfast', slot: 'breakfast' },
      { nameAr: 'سناك صباحي', nameEn: 'Morning Snack', slot: 'snack' },
      { nameAr: 'الغداء', nameEn: 'Lunch', slot: 'lunch' },
      { nameAr: 'سناك مسائي', nameEn: 'Afternoon Snack', slot: 'snack' },
      { nameAr: 'العشاء', nameEn: 'Dinner', slot: 'dinner' },
    ],
    6: [
      { nameAr: 'الإفطار', nameEn: 'Breakfast', slot: 'breakfast' },
      { nameAr: 'سناك صباحي', nameEn: 'Mid-Morning', slot: 'snack' },
      { nameAr: 'الغداء', nameEn: 'Lunch', slot: 'lunch' },
      { nameAr: 'سناك عصري', nameEn: 'Afternoon', slot: 'snack' },
      { nameAr: 'العشاء', nameEn: 'Dinner', slot: 'dinner' },
      { nameAr: 'سناك مسائي', nameEn: 'Late-Evening', slot: 'snack' },
    ],
  };
  return templates[count].map((t, i) => ({
    id: `m_${i}_${Date.now()}`,
    name: lang === 'ar' ? t.nameAr : t.nameEn,
    slot: t.slot,
    items: [],
  }));
}

export const MealPlanBuilderView: React.FC<MealPlanBuilderViewProps> = ({
  lang,
  selectedPatient,
  initialKcal,
}) => {
  const [foods, setFoods] = useState<FoodItemDto[]>([]);
  const [savedPlans, setSavedPlans] = useState<SavedPlanDto[]>([]);
  const [foodSearch, setFoodSearch] = useState('');
  const [planTitle, setPlanTitle] = useState('');
  const [planType, setPlanType] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [mealsCount, setMealsCount] = useState<3 | 4 | 5 | 6>(4);
  const [targetKcal, setTargetKcal] = useState(initialKcal || 1850);
  const [isTemplate, setIsTemplate] = useState(false);
  const [meals, setMeals] = useState<BuilderMeal[]>(() => defaultMeals(4, lang));
  const [activeMealId, setActiveMealId] = useState<string>('');
  const [savedMsg, setSavedMsg] = useState('');

  // Rule-Based Automatic Assistant Controls
  const [country, setCountry] = useState<'EG' | 'SA' | 'AE' | 'INTL'>('EG');
  const [budgetTier, setBudgetTier] = useState<'low' | 'medium' | 'high' | 'any'>('any');
  const [allergens, setAllergens] = useState('');
  const [assistantNote, setAssistantNote] = useState<AssistantResponse | null>(null);
  const [ackHighRisk, setAckHighRisk] = useState(false);
  const [patientMedNames, setPatientMedNames] = useState<string[]>([]);

  const loadPlans = () => {
    apiFetch<SavedPlanDto[]>('/api/meal-plans').then(setSavedPlans);
  };

  useEffect(() => {
    apiFetch<FoodItemDto[]>('/api/foods').then(setFoods);
    loadPlans();
  }, []);

  useEffect(() => {
    if (initialKcal > 0) setTargetKcal(initialKcal);
  }, [initialKcal]);

  useEffect(() => {
    if (selectedPatient) {
      setPlanTitle(
        lang === 'ar'
          ? `خطة غذائية — ${selectedPatient.full_name}`
          : `Meal Plan — ${selectedPatient.full_name}`,
      );
      setAllergens(selectedPatient.food_allergies || '');
      apiFetch<{ medications: Array<{ product_name: string }> }>(`/api/medications/${selectedPatient.id}`)
        .then((res) => setPatientMedNames((res.medications || []).map((m) => String(m.product_name || ''))))
        .catch(() => setPatientMedNames([]));
    } else {
      setPatientMedNames([]);
    }
  }, [selectedPatient, lang]);

  useEffect(() => {
    if (!activeMealId && meals[0]) setActiveMealId(meals[0].id);
  }, [meals, activeMealId]);

  const changeMealsCount = (c: 3 | 4 | 5 | 6) => {
    setMealsCount(c);
    const fresh = defaultMeals(c, lang);
    setMeals(fresh);
    setActiveMealId(fresh[0].id);
  };

  const makeBuilderItem = (food: FoodItemDto, qtyG?: number): BuilderItem => {
    const q = qtyG ?? food.servingSizeG ?? 100;
    const f = q / 100;
    return {
      uid: `it_${Math.random().toString(36).slice(2, 9)}`,
      foodCode: food.code,
      nameAr: food.nameAr,
      nameEn: food.nameEn,
      quantityG: q,
      baseCalories: food.calories,
      baseProtein: food.protein,
      baseCarbs: food.carbs,
      baseFat: food.fat,
      baseFiber: food.fiber,
      calories: Math.round(food.calories * f),
      protein: +(food.protein * f).toFixed(1),
      carbs: +(food.carbs * f).toFixed(1),
      fat: +(food.fat * f).toFixed(1),
      fiber: +(food.fiber * f).toFixed(1),
    };
  };

  const addFoodToMeal = (mealId: string, food: FoodItemDto) => {
    setMeals((prev) =>
      prev.map((m) => (m.id === mealId ? { ...m, items: [...m.items, makeBuilderItem(food)] } : m)),
    );
  };

  const updateItemQty = (mealId: string, uid: string, grams: number) => {
    const g = Math.max(0, grams);
    const f = g / 100;
    setMeals((prev) =>
      prev.map((m) =>
        m.id !== mealId
          ? m
          : {
              ...m,
              items: m.items.map((it) =>
                it.uid !== uid
                  ? it
                  : {
                      ...it,
                      quantityG: g,
                      calories: Math.round(it.baseCalories * f),
                      protein: +(it.baseProtein * f).toFixed(1),
                      carbs: +(it.baseCarbs * f).toFixed(1),
                      fat: +(it.baseFat * f).toFixed(1),
                      fiber: +(it.baseFiber * f).toFixed(1),
                    },
              ),
            },
      ),
    );
  };

  const removeItem = (mealId: string, uid: string) => {
    setMeals((prev) => prev.map((m) => (m.id === mealId ? { ...m, items: m.items.filter((i) => i.uid !== uid) } : m)));
  };

  const handleDropFood = (e: React.DragEvent, mealId: string) => {
    e.preventDefault();
    const code = e.dataTransfer.getData('text/food-code');
    const food = foods.find((f) => f.code === code);
    if (food) addFoodToMeal(mealId, food);
  };

  const runAssistant = async () => {
    setAssistantNote(null);
    const res = await apiFetch<AssistantResponse>('/api/meal-assistant/generate', {
      method: 'POST',
      body: JSON.stringify({
        targetKcal: Number(targetKcal),
        mealsCount,
        country,
        budgetTier,
        excludedAllergens: allergens.split(',').map((s) => s.trim()).filter(Boolean),
        conditions: selectedPatient ? (selectedPatient.current_diseases || '').split(',').map((s) => s.trim()).filter(Boolean) : [],
        ageYears: selectedPatient?.age_years ?? 35,
        bmi: selectedPatient?.bmi ?? undefined,
        isPregnant: selectedPatient?.is_pregnant === 1,
        isLactating: selectedPatient?.is_lactating === 1,
        isCriticallyIll: selectedPatient?.is_critically_ill === 1,
        hasEatingDisorder: selectedPatient?.has_eating_disorder === 1,
        clinicianAcknowledgedHighRisk: ackHighRisk,
      }),
    });
    setAssistantNote(res);
    if (!res.blocked && res.meals.length > 0) {
      const converted: BuilderMeal[] = res.meals.map((gm, idx) => ({
        id: `auto_${idx}_${Date.now()}`,
        name: lang === 'ar' ? gm.nameAr : gm.nameEn,
        slot: gm.slot,
        items: gm.items.map((gi) => {
          const ref = foods.find((f) => f.code === gi.foodCode);
          return ref
            ? makeBuilderItem(ref, gi.quantityG)
            : {
                uid: `ai_${Math.random().toString(36).slice(2, 8)}`,
                foodCode: gi.foodCode,
                nameAr: gi.nameAr,
                nameEn: gi.nameEn,
                quantityG: gi.quantityG,
                baseCalories: (gi.calories / gi.quantityG) * 100,
                baseProtein: (gi.protein / gi.quantityG) * 100,
                baseCarbs: (gi.carbs / gi.quantityG) * 100,
                baseFat: (gi.fat / gi.quantityG) * 100,
                baseFiber: (gi.fiber / gi.quantityG) * 100,
                calories: gi.calories,
                protein: gi.protein,
                carbs: gi.carbs,
                fat: gi.fat,
                fiber: gi.fiber,
              };
        }),
      }));
      setMeals(converted);
      setActiveMealId(converted[0].id);
    }
  };

  const savePlan = async () => {
    await apiFetch('/api/meal-plans', {
      method: 'POST',
      body: JSON.stringify({
        patientId: isTemplate ? null : selectedPatient?.id ?? null,
        title: planTitle || (lang === 'ar' ? 'خطة غذائية جديدة' : 'New Meal Plan'),
        planType,
        mealsPerDay: mealsCount,
        targetKcal: Number(targetKcal),
        isTemplate,
        meals: meals.map((m, idx) => ({ dayIndex: 1, mealOrder: idx + 1, name: m.name, slot: m.slot, items: m.items })),
      }),
    });
    setSavedMsg(lang === 'ar' ? 'تم حفظ الخطة الغذائية في قاعدة البيانات بنجاح.' : 'Meal plan saved to SQLite database.');
    loadPlans();
  };

  const loadSavedIntoEditor = (pl: SavedPlanDto) => {
    setPlanTitle(`${pl.title} (${lang === 'ar' ? 'نسخة' : 'Copy'})`);
    setTargetKcal(pl.target_kcal);
    setPlanType((pl.plan_type as 'daily' | 'weekly' | 'monthly') || 'daily');
    setMealsCount(([3, 4, 5, 6].includes(pl.meals_per_day) ? pl.meals_per_day : 4) as 3 | 4 | 5 | 6);
    const loaded: BuilderMeal[] = pl.meals.map((m, idx) => ({
      id: `ld_${idx}_${Date.now()}`,
      name: m.meal_name,
      slot: m.slot || 'lunch',
      items: m.items.map((it) => {
        const ref = foods.find((f) => f.code === it.food_code);
        return ref
          ? makeBuilderItem(ref, it.quantity_g)
          : {
              uid: `li_${Math.random().toString(36).slice(2, 8)}`,
              foodCode: it.food_code,
              nameAr: it.food_name_ar,
              nameEn: it.food_name_en,
              quantityG: it.quantity_g,
              baseCalories: it.quantity_g > 0 ? (it.calories / it.quantity_g) * 100 : 0,
              baseProtein: it.quantity_g > 0 ? (it.protein / it.quantity_g) * 100 : 0,
              baseCarbs: it.quantity_g > 0 ? (it.carbs / it.quantity_g) * 100 : 0,
              baseFat: it.quantity_g > 0 ? (it.fat / it.quantity_g) * 100 : 0,
              baseFiber: it.quantity_g > 0 ? (it.fiber / it.quantity_g) * 100 : 0,
              calories: it.calories,
              protein: it.protein,
              carbs: it.carbs,
              fat: it.fat,
              fiber: it.fiber,
            };
      }),
    }));
    setMeals(loaded);
    if (loaded[0]) setActiveMealId(loaded[0].id);
  };

  const deleteSavedPlan = async (id: string) => {
    await apiFetch(`/api/meal-plans/${id}`, { method: 'DELETE' });
    loadPlans();
  };

  const dailyTotals = meals.reduce(
    (acc, m) => {
      m.items.forEach((it) => {
        acc.calories += it.calories;
        acc.protein += it.protein;
        acc.carbs += it.carbs;
        acc.fat += it.fat;
        acc.fiber += it.fiber;
      });
      return acc;
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
  );

  const filteredFoods = foods.filter((f) => {
    const q = foodSearch.trim().toLowerCase();
    if (!q) return true;
    return f.nameAr.toLowerCase().includes(q) || f.nameEn.toLowerCase().includes(q);
  });

  const pct = targetKcal > 0 ? Math.min(130, Math.round((dailyTotals.calories / targetKcal) * 100)) : 0;

  const getItemSafety = (foodCode: string, nameAr: string, nameEn: string) => {
    const ref = foods.find((f) => f.code === foodCode);
    return checkFoodSafety(
      {
        code: foodCode,
        nameAr,
        nameEn,
        allergens: ref?.allergens,
        sodium: ref?.sodium,
        potassium: ref?.potassium,
        sugar: ref?.sugar,
      },
      {
        allergiesText: allergens || selectedPatient?.food_allergies || '',
        diseasesText: selectedPatient?.current_diseases || '',
        medicationNames: patientMedNames,
      },
    );
  };

  const planSafetyAlerts = meals.flatMap((m) =>
    m.items.flatMap((it) =>
      getItemSafety(it.foodCode, it.nameAr, it.nameEn).map((w) => ({
        ...w,
        mealName: m.name,
        foodName: lang === 'ar' ? it.nameAr : it.nameEn,
      })),
    ),
  );

  return (
    <div className="space-y-5">
      {/* Top Designer Toolbar */}
      <div className="skin-bg-surface border skin-border rounded-lg p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          <div className="lg:col-span-2">
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'عنوان الخطة' : 'Plan Title'}</label>
            <input value={planTitle} onChange={(e) => setPlanTitle(e.target.value)} placeholder={lang === 'ar' ? 'خطة غذائية متوازنة' : 'Balanced Diet Plan'} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'النوع' : 'Duration'}</label>
            <select value={planType} onChange={(e) => setPlanType(e.target.value as 'daily' | 'weekly' | 'monthly')} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              <option value="daily">{lang === 'ar' ? 'خطة يوم واحد' : 'Daily Plan'}</option>
              <option value="weekly">{lang === 'ar' ? 'خطة أسبوعية' : 'Weekly Plan'}</option>
              <option value="monthly">{lang === 'ar' ? 'خطة شهرية' : 'Monthly Plan'}</option>
            </select>
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'عدد الوجبات' : 'Meals / Day'}</label>
            <select value={mealsCount} onChange={(e) => changeMealsCount(Number(e.target.value) as 3 | 4 | 5 | 6)} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              <option value={3}>3</option>
              <option value={4}>4</option>
              <option value={5}>5</option>
              <option value={6}>6</option>
            </select>
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'السعرات المستهدفة' : 'Target kcal'}</label>
            <input type="number" step="50" value={targetKcal} onChange={(e) => setTargetKcal(Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div className="flex items-end gap-2">
            <button type="button" onClick={savePlan} className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded skin-accent-bg font-medium cursor-pointer">
              <Save className="w-3.5 h-3.5" />
              {lang === 'ar' ? 'حفظ الخطة' : 'Save Plan'}
            </button>
          </div>
        </div>

        {/* Rule-Based Automatic Assistant Controls */}
        <div className="pt-3 border-t skin-border flex flex-wrap items-end gap-3 text-xs">
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'توافر الأغذية (الدولة)' : 'Country Availability'}</label>
            <select value={country} onChange={(e) => setCountry(e.target.value as 'EG' | 'SA' | 'AE' | 'INTL')} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              <option value="EG">{lang === 'ar' ? 'مصر' : 'Egypt'}</option>
              <option value="SA">{lang === 'ar' ? 'السعودية' : 'Saudi Arabia'}</option>
              <option value="AE">{lang === 'ar' ? 'الإمارات' : 'UAE'}</option>
              <option value="INTL">{lang === 'ar' ? 'عالمي' : 'International'}</option>
            </select>
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الميزانية الغذائية' : 'Budget Tier'}</label>
            <select value={budgetTier} onChange={(e) => setBudgetTier(e.target.value as 'low' | 'medium' | 'high' | 'any')} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              <option value="any">{lang === 'ar' ? 'أي ميزانية' : 'Any'}</option>
              <option value="low">{lang === 'ar' ? 'اقتصادية' : 'Low / Economical'}</option>
              <option value="medium">{lang === 'ar' ? 'متوسطة' : 'Medium'}</option>
              <option value="high">{lang === 'ar' ? 'مرتفعة' : 'High'}</option>
            </select>
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'استبعاد مسببات الحساسية' : 'Exclude Allergens (comma-sep)'}</label>
            <input value={allergens} onChange={(e) => setAllergens(e.target.value)} placeholder="peanuts, gluten, milk, fish" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
          </div>
          <label className="flex items-center gap-1.5 pb-1.5 cursor-pointer">
            <input type="checkbox" checked={isTemplate} onChange={(e) => setIsTemplate(e.target.checked)} />
            <span>{lang === 'ar' ? 'حفظ كقالب' : 'Save as template'}</span>
          </label>
          <button
            type="button"
            onClick={runAssistant}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border skin-accent-border skin-accent-text font-medium hover:opacity-80 cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" />
            {lang === 'ar' ? 'اقتراح خطة بالقواعد' : 'Rule-Based Draft'}
          </button>
        </div>

        {savedMsg && <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">{savedMsg}</div>}

        {assistantNote && assistantNote.safetyAlerts.length > 0 && (
          <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 space-y-2">
            {assistantNote.safetyAlerts.map((al, i) => (
              <div key={i} className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{al.message[lang]}</span>
              </div>
            ))}
            {assistantNote.blocked && (
              <label className="flex items-center gap-2 font-medium pt-1 cursor-pointer">
                <input type="checkbox" checked={ackHighRisk} onChange={(e) => setAckHighRisk(e.target.checked)} />
                <span>
                  {lang === 'ar'
                    ? 'أُقرّ بصفتي أخصائياً مختصاً بمسؤوليتي عن مراجعة وتعديل أي مسودة قبل اعتمادها لهذه الحالة عالية الخطورة.'
                    : 'As the supervising clinician, I will manually verify and adjust any draft before approval for this high-risk case.'}
                </span>
              </label>
            )}
          </div>
        )}

        {/* Daily Totals vs Target */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t skin-border text-xs">
          <div className="flex items-center gap-4 font-mono-num">
            <span className="font-bold skin-text">
              {dailyTotals.calories} / {targetKcal} kcal ({pct}%)
            </span>
            <span className="skin-text-muted">P: {dailyTotals.protein.toFixed(1)}g</span>
            <span className="skin-text-muted">C: {dailyTotals.carbs.toFixed(1)}g</span>
            <span className="skin-text-muted">F: {dailyTotals.fat.toFixed(1)}g</span>
            <span className="skin-text-muted">Fiber: {dailyTotals.fiber.toFixed(1)}g</span>
          </div>
          <div className="w-56 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full transition-all"
              style={{
                width: `${Math.min(100, pct)}%`,
                backgroundColor: pct > 110 ? '#dc2626' : pct >= 90 ? '#16a34a' : 'var(--skin-accent)',
              }}
            />
          </div>
        </div>

        {planSafetyAlerts.length > 0 && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900 text-xs space-y-1">
            <div className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {lang === 'ar'
                ? `تحذيرات سلامة غذائية/دوائية في الخطة (${planSafetyAlerts.length})`
                : `Food Safety & Interaction Warnings (${planSafetyAlerts.length})`}
            </div>
            {planSafetyAlerts.slice(0, 6).map((al, i) => (
              <div key={i} className={al.severity === 'critical' ? 'text-rose-700 dark:text-rose-300 font-semibold' : 'text-amber-800 dark:text-amber-300'}>
                • [{al.mealName}] {al.foodName}: {lang === 'ar' ? al.messageAr : al.messageEn}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Drag & Drop Builder Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Draggable Food Palette */}
        <div className="lg:col-span-4 skin-bg-surface border skin-border rounded-lg flex flex-col max-h-[640px]">
          <div className="p-3 border-b skin-border space-y-2">
            <div className="text-xs font-semibold skin-text">
              {lang === 'ar' ? 'اسحب الطعام وأفلته في أي وجبة (أو اضغط +)' : 'Drag Food into Any Meal (or click +)'}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 skin-text-subtle absolute top-1/2 -translate-y-1/2 start-2.5" />
              <input value={foodSearch} onChange={(e) => setFoodSearch(e.target.value)} placeholder={lang === 'ar' ? 'بحث في الأغذية...' : 'Search foods...'} className="w-full ps-8 pe-2 py-1.5 text-xs rounded border skin-border skin-bg-surface skin-text" />
            </div>
          </div>
          <div className="overflow-y-auto divide-y skin-border">
            {filteredFoods.slice(0, 60).map((f) => (
              <div
                key={f.code}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/food-code', f.code)}
                className="px-3 py-2 flex items-center justify-between gap-2 text-xs hover:skin-bg-surface-alt cursor-grab"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <GripVertical className="w-3.5 h-3.5 skin-text-subtle shrink-0" />
                  <div className="min-w-0">
                    <div className="font-medium skin-text truncate">{lang === 'ar' ? f.nameAr : f.nameEn}</div>
                    <div className="text-[11px] skin-text-subtle font-mono-num">{f.calories} kcal/100g</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => activeMealId && addFoodToMeal(activeMealId, f)}
                  className="p-1 rounded border skin-border hover:skin-accent-bg transition cursor-pointer shrink-0"
                  title={lang === 'ar' ? 'إضافة للوجبة المحددة' : 'Add to selected meal'}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Meal Drop Zones */}
        <div className="lg:col-span-8 space-y-3">
          {meals.map((m) => {
            const mTot = m.items.reduce(
              (acc, it) => ({
                cal: acc.cal + it.calories,
                p: acc.p + it.protein,
                c: acc.c + it.carbs,
                f: acc.f + it.fat,
              }),
              { cal: 0, p: 0, c: 0, f: 0 },
            );
            return (
              <div
                key={m.id}
                onClick={() => setActiveMealId(m.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDropFood(e, m.id)}
                className={`skin-bg-surface border rounded-lg p-4 transition ${
                  activeMealId === m.id ? 'skin-accent-border' : 'skin-border'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <input
                    value={m.name}
                    onChange={(e) => setMeals((prev) => prev.map((x) => (x.id === m.id ? { ...x, name: e.target.value } : x)))}
                    className="text-sm font-semibold skin-text bg-transparent border-none focus:outline-none"
                  />
                  <div className="text-xs font-mono-num skin-text-muted">
                    <span className="font-bold skin-text">{mTot.cal} kcal</span> · P {mTot.p.toFixed(1)} · C {mTot.c.toFixed(1)} · F {mTot.f.toFixed(1)}
                  </div>
                </div>
                {m.items.length === 0 ? (
                  <div className="py-5 text-center text-xs skin-text-subtle border border-dashed skin-border rounded">
                    {lang === 'ar' ? 'أفلت الأطعمة هنا أو اخترها من القائمة' : 'Drop food items here or click + from catalog'}
                  </div>
                ) : (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b skin-border skin-text-subtle">
                        <th className="py-1 text-start font-medium">{lang === 'ar' ? 'الصنف' : 'Item'}</th>
                        <th className="py-1 text-end font-medium">{lang === 'ar' ? 'الكمية (جم)' : 'Qty (g)'}</th>
                        <th className="py-1 text-end font-medium">kcal</th>
                        <th className="py-1 text-end font-medium">P / C / F</th>
                        <th className="py-1 text-end"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {m.items.map((it) => {
                        const rowAlerts = getItemSafety(it.foodCode, it.nameAr, it.nameEn);
                        return (
                        <tr key={it.uid} className="border-b skin-border last:border-b-0">
                          <td className="py-1.5 font-medium skin-text">
                            <div>{lang === 'ar' ? it.nameAr : it.nameEn}</div>
                            {rowAlerts.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-0.5">
                                {rowAlerts.map((ra, ri) => (
                                  <span key={ri} className={`inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded border ${ra.severity === 'critical' ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800' : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'}`}>
                                    <AlertTriangle className="w-2.5 h-2.5" />
                                    {lang === 'ar' ? ra.messageAr : ra.messageEn}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="py-1.5 text-end">
                            <input
                              type="number"
                              min={5}
                              step="5"
                              value={it.quantityG}
                              onChange={(e) => updateItemQty(m.id, it.uid, Number(e.target.value))}
                              className="w-16 text-end px-1.5 py-0.5 rounded border skin-border skin-bg-surface skin-text font-mono-num"
                            />
                          </td>
                          <td className="py-1.5 text-end font-mono-num font-semibold">{it.calories}</td>
                          <td className="py-1.5 text-end font-mono-num skin-text-muted">{it.protein} / {it.carbs} / {it.fat}</td>
                          <td className="py-1.5 text-end">
                            <button type="button" onClick={() => removeItem(m.id, it.uid)} className="p-1 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Saved Meal Plans & Templates */}
      {savedPlans.length > 0 && (
        <div className="skin-bg-surface border skin-border rounded-lg p-5">
          <h3 className="text-sm font-semibold skin-text mb-3">
            {lang === 'ar' ? 'الخطط والقوالب المحفوظة' : 'Saved Meal Plans & Templates'}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b skin-border skin-text-subtle">
                  <th className="py-2 text-start font-medium">{lang === 'ar' ? 'العنوان' : 'Title'}</th>
                  <th className="py-2 text-start font-medium">{lang === 'ar' ? 'المريض / قالب' : 'Patient / Type'}</th>
                  <th className="py-2 text-end font-medium">{lang === 'ar' ? 'السعرات' : 'Target kcal'}</th>
                  <th className="py-2 text-end font-medium">{lang === 'ar' ? 'الوجبات' : 'Meals'}</th>
                  <th className="py-2 text-end font-medium">{lang === 'ar' ? 'الإجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {savedPlans.map((pl) => (
                  <tr key={pl.id} className="border-b skin-border last:border-b-0">
                    <td className="py-2 font-medium skin-text">{pl.title}</td>
                    <td className="py-2 skin-text-muted">{pl.is_template ? (lang === 'ar' ? 'قالب قابل للنسخ' : 'Reusable Template') : pl.patient_name || '—'}</td>
                    <td className="py-2 text-end font-mono-num">{pl.target_kcal}</td>
                    <td className="py-2 text-end font-mono-num">{pl.meals_per_day}</td>
                    <td className="py-2 text-end whitespace-nowrap">
                      <button type="button" onClick={() => loadSavedIntoEditor(pl)} className="inline-flex items-center gap-1 px-2 py-1 text-xs skin-accent-text hover:underline cursor-pointer">
                        <Copy className="w-3 h-3" /> {lang === 'ar' ? 'نسخ / تعديل' : 'Clone / Edit'}
                      </button>
                      <button type="button" onClick={() => deleteSavedPlan(pl.id)} className="p-1 text-red-600 ms-2 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
