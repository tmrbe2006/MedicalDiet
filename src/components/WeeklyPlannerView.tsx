import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  CalendarRange,
  ChefHat,
  Plus,
  Trash2,
  Save,
  Copy,
  Printer,
  Search,
  CheckCircle2,
  Wand2,
  ShoppingCart,
  Bookmark,
  MessageCircle,
} from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import {
  generateAutoWeeklyPlan,
  extractGroceryFromWeeklyPlan,
  BUILTIN_DIET_TEMPLATES,
} from '../../shared/weeklyAutoGen.ts';
import type { FoodItemDto, PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';
import { useClinic } from '../contexts/ClinicContext.tsx';

interface SlotItem {
  uid: string;
  nameAr: string;
  nameEn: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

interface DayPlan {
  dayIndex: number;
  breakfast: SlotItem[];
  lunch: SlotItem[];
  dinner: SlotItem[];
  snack: SlotItem[];
}

interface SavedWeeklyPlan {
  id: string;
  patientId: string | null;
  patientName: string | null;
  title: string;
  targetKcal: number;
  days: DayPlan[];
  notes: string;
  createdAt: string;
}

interface RecipeIngredient {
  foodCode: string;
  nameAr: string;
  nameEn: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

interface ClinicalRecipe {
  id: string;
  nameAr: string;
  nameEn: string;
  mealSlot: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  servings: number;
  ingredients: RecipeIngredient[];
  kcalPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
  fiberPerServing: number;
  instructions: string;
}

const DAY_NAMES = [
  { ar: 'السبت', en: 'Saturday' },
  { ar: 'الأحد', en: 'Sunday' },
  { ar: 'الإثنين', en: 'Monday' },
  { ar: 'الثلاثاء', en: 'Tuesday' },
  { ar: 'الأربعاء', en: 'Wednesday' },
  { ar: 'الخميس', en: 'Thursday' },
  { ar: 'الجمعة', en: 'Friday' },
];

const SLOTS: Array<{ key: 'breakfast' | 'lunch' | 'dinner' | 'snack'; ar: string; en: string }> = [
  { key: 'breakfast', ar: 'الإفطار', en: 'Breakfast' },
  { key: 'lunch', ar: 'الغداء', en: 'Lunch' },
  { key: 'dinner', ar: 'العشاء', en: 'Dinner' },
  { key: 'snack', ar: 'سناك', en: 'Snack' },
];

function emptyDays(): DayPlan[] {
  return Array.from({ length: 7 }, (_, i) => ({
    dayIndex: i,
    breakfast: [],
    lunch: [],
    dinner: [],
    snack: [],
  }));
}

function sumSlot(items: SlotItem[]) {
  return items.reduce(
    (a, b) => ({
      kcal: a.kcal + b.kcal,
      protein: a.protein + b.protein,
      carbs: a.carbs + b.carbs,
      fat: a.fat + b.fat,
      fiber: a.fiber + (b.fiber || 0),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
  );
}

export const WeeklyPlannerView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
  initialKcal: number;
}> = ({ lang, selectedPatient, initialKcal }) => {
  const isAr = lang === 'ar';
  const { clinic } = useClinic();
  const [tab, setTab] = useState<'planner' | 'grocery' | 'templates' | 'recipes'>('planner');

  // Shared catalogs
  const [foods, setFoods] = useState<FoodItemDto[]>([]);
  const [recipes, setRecipes] = useState<ClinicalRecipe[]>([]);
  const [savedPlans, setSavedPlans] = useState<SavedWeeklyPlan[]>([]);
  const [customTemplates, setCustomTemplates] = useState<Array<{
    id: string;
    nameAr: string;
    nameEn: string;
    conditionTag: string;
    targetKcal: number;
    days: DayPlan[];
    notes: string;
  }>>([]);
  const [tplNameAr, setTplNameAr] = useState('');
  const [tplTag, setTplTag] = useState('general');

  // Planner state
  const [title, setTitle] = useState(
    isAr ? 'خطة أسبوعية متوازنة (7 أيام)' : '7-Day Balanced Weekly Plan',
  );
  const [targetKcal, setTargetKcal] = useState(initialKcal || 1800);
  const [days, setDays] = useState<DayPlan[]>(emptyDays);
  const [activeDay, setActiveDay] = useState(0);
  const [activeSlot, setActiveSlot] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('lunch');
  const [notes, setNotes] = useState('');
  const [foodQuery, setFoodQuery] = useState('');
  const [grams, setGrams] = useState(100);
  const [toast, setToast] = useState('');

  // Recipe builder state
  const [recNameAr, setRecNameAr] = useState('');
  const [recNameEn, setRecNameEn] = useState('');
  const [recSlot, setRecSlot] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('lunch');
  const [recServings, setRecServings] = useState(2);
  const [recInstructions, setRecInstructions] = useState('');
  const [recIngredients, setRecIngredients] = useState<RecipeIngredient[]>([]);
  const [recFoodQuery, setRecFoodQuery] = useState('');
  const [recGrams, setRecGrams] = useState(100);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const loadAll = useCallback(async () => {
    try {
      const [foodRes, recRes, planRes, tplRes] = await Promise.all([
        apiFetch<FoodItemDto[]>('/api/foods?limit=250'),
        apiFetch<ClinicalRecipe[]>('/api/recipes'),
        apiFetch<SavedWeeklyPlan[]>(
          selectedPatient
            ? `/api/weekly-plans?patientId=${encodeURIComponent(selectedPatient.id)}`
            : '/api/weekly-plans',
        ),
        apiFetch<Array<{ id: string; nameAr: string; nameEn: string; conditionTag: string; targetKcal: number; days: DayPlan[]; notes: string }>>('/api/diet-templates').catch(() => []),
      ]);
      setFoods(Array.isArray(foodRes) ? foodRes : []);
      setRecipes(Array.isArray(recRes) ? recRes : []);
      setSavedPlans(Array.isArray(planRes) ? planRes : []);
      setCustomTemplates(Array.isArray(tplRes) ? tplRes : []);
    } catch {
      // ignore transient fetch errors
    }
  }, [selectedPatient]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (initialKcal && initialKcal >= 800) setTargetKcal(initialKcal);
  }, [initialKcal]);

  const filteredFoods = useMemo(() => {
    const q = foodQuery.trim().toLowerCase();
    if (!q) return foods.slice(0, 18);
    return foods
      .filter((f) => f.nameAr.toLowerCase().includes(q) || f.nameEn.toLowerCase().includes(q))
      .slice(0, 18);
  }, [foods, foodQuery]);

  const filteredRecFoods = useMemo(() => {
    const q = recFoodQuery.trim().toLowerCase();
    if (!q) return foods.slice(0, 15);
    return foods
      .filter((f) => f.nameAr.toLowerCase().includes(q) || f.nameEn.toLowerCase().includes(q))
      .slice(0, 15);
  }, [foods, recFoodQuery]);

  const addFoodToSlot = (food: FoodItemDto) => {
    const factor = Math.max(1, grams) / 100;
    const item: SlotItem = {
      uid: `it_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      nameAr: `${food.nameAr} (${grams} جم)`,
      nameEn: `${food.nameEn} (${grams}g)`,
      kcal: Math.round(food.calories * factor),
      protein: Math.round(food.protein * factor * 10) / 10,
      carbs: Math.round(food.carbs * factor * 10) / 10,
      fat: Math.round(food.fat * factor * 10) / 10,
      fiber: Math.round((food.fiber || 0) * factor * 10) / 10,
    };
    setDays((prev) =>
      prev.map((d, i) => (i === activeDay ? { ...d, [activeSlot]: [...d[activeSlot], item] } : d)),
    );
  };

  const addRecipeToSlot = (rec: ClinicalRecipe) => {
    const item: SlotItem = {
      uid: `rc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      nameAr: `${rec.nameAr} (حصة وصفة)`,
      nameEn: `${rec.nameEn} (1 serving)`,
      kcal: Math.round(rec.kcalPerServing),
      protein: Math.round(rec.proteinPerServing * 10) / 10,
      carbs: Math.round(rec.carbsPerServing * 10) / 10,
      fat: Math.round(rec.fatPerServing * 10) / 10,
      fiber: Math.round(rec.fiberPerServing * 10) / 10,
    };
    setDays((prev) =>
      prev.map((d, i) => (i === activeDay ? { ...d, [activeSlot]: [...d[activeSlot], item] } : d)),
    );
    flash(isAr ? 'تمت إضافة الوصفة لليوم' : 'Recipe added to day');
  };

  const removeSlotItem = (dayIdx: number, slot: 'breakfast' | 'lunch' | 'dinner' | 'snack', uid: string) => {
    setDays((prev) =>
      prev.map((d, i) => (i === dayIdx ? { ...d, [slot]: d[slot].filter((x) => x.uid !== uid) } : d)),
    );
  };

  const copyDayToAll = (srcIdx: number) => {
    const src = days[srcIdx];
    setDays(
      Array.from({ length: 7 }, (_, i) => ({
        dayIndex: i,
        breakfast: src.breakfast.map((x) => ({ ...x, uid: `cp_${i}_${Math.random().toString(36).slice(2, 7)}` })),
        lunch: src.lunch.map((x) => ({ ...x, uid: `cp_${i}_${Math.random().toString(36).slice(2, 7)}` })),
        dinner: src.dinner.map((x) => ({ ...x, uid: `cp_${i}_${Math.random().toString(36).slice(2, 7)}` })),
        snack: src.snack.map((x) => ({ ...x, uid: `cp_${i}_${Math.random().toString(36).slice(2, 7)}` })),
      })),
    );
    flash(isAr ? 'تم نسخ اليوم لباقي الأسبوع' : 'Day copied to all 7 days');
  };

  const handleSavePlan = async () => {
    if (!title.trim()) return;
    await apiFetch('/api/weekly-plans', {
      method: 'POST',
      body: JSON.stringify({
        patientId: selectedPatient?.id ?? null,
        title: title.trim(),
        targetKcal: Math.round(targetKcal),
        days,
        notes,
      }),
    });
    flash(isAr ? 'تم حفظ الجدول الأسبوعي بنجاح' : 'Weekly plan saved');
    loadAll();
  };

  const handleDeletePlan = async (id: string) => {
    await apiFetch(`/api/weekly-plans/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const addRecIngredient = (food: FoodItemDto) => {
    const factor = Math.max(1, recGrams) / 100;
    setRecIngredients((prev) => [
      ...prev,
      {
        foodCode: food.code,
        nameAr: food.nameAr,
        nameEn: food.nameEn,
        grams: recGrams,
        kcal: Math.round(food.calories * factor * 10) / 10,
        protein: Math.round(food.protein * factor * 10) / 10,
        carbs: Math.round(food.carbs * factor * 10) / 10,
        fat: Math.round(food.fat * factor * 10) / 10,
        fiber: Math.round((food.fiber || 0) * factor * 10) / 10,
      },
    ]);
  };

  const recTotals = useMemo(() => {
    const t = recIngredients.reduce(
      (a, b) => ({
        kcal: a.kcal + b.kcal,
        protein: a.protein + b.protein,
        carbs: a.carbs + b.carbs,
        fat: a.fat + b.fat,
        fiber: a.fiber + b.fiber,
      }),
      { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
    );
    const s = Math.max(1, recServings);
    return {
      kcal: Math.round(t.kcal / s),
      protein: Math.round((t.protein / s) * 10) / 10,
      carbs: Math.round((t.carbs / s) * 10) / 10,
      fat: Math.round((t.fat / s) * 10) / 10,
      fiber: Math.round((t.fiber / s) * 10) / 10,
    };
  }, [recIngredients, recServings]);

  const handleSaveRecipe = async () => {
    if (!recNameAr.trim() || recIngredients.length === 0) return;
    await apiFetch('/api/recipes', {
      method: 'POST',
      body: JSON.stringify({
        nameAr: recNameAr.trim(),
        nameEn: recNameEn.trim() || recNameAr.trim(),
        mealSlot: recSlot,
        servings: Math.max(1, Math.round(recServings)),
        ingredients: recIngredients,
        instructions: recInstructions,
      }),
    });
    setRecNameAr('');
    setRecNameEn('');
    setRecInstructions('');
    setRecIngredients([]);
    flash(isAr ? 'تم حفظ الوصفة المحسوبة' : 'Recipe saved');
    loadAll();
  };

  const handleDeleteRecipe = async (id: string) => {
    await apiFetch(`/api/recipes/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const handleAutoGenerate = (overrideKcal?: number, overrideTitle?: string, overrideNotes?: string) => {
    const kcal = overrideKcal || targetKcal || 1800;
    const generated = generateAutoWeeklyPlan({
      targetKcal: kcal,
      allergiesText: selectedPatient?.food_allergies || '',
      foods,
    });
    setDays(generated);
    setTargetKcal(kcal);
    if (overrideTitle) setTitle(overrideTitle);
    if (overrideNotes !== undefined) setNotes(overrideNotes);
    setTab('planner');
    flash(
      selectedPatient?.food_allergies
        ? (isAr ? `تم التوليد التلقائي مع مراعاة الحساسية (${selectedPatient.food_allergies})` : 'Auto-generated respecting allergies')
        : (isAr ? 'تم توليد خطة 7 أيام متوازنة تلقائياً' : '7-day balanced plan auto-generated'),
    );
  };

  const handleSaveAsTemplate = async () => {
    const name = tplNameAr.trim() || title.trim();
    if (!name) return;
    await apiFetch('/api/diet-templates', {
      method: 'POST',
      body: JSON.stringify({
        nameAr: name,
        nameEn: name,
        conditionTag: tplTag,
        targetKcal: Math.round(targetKcal),
        days,
        notes,
      }),
    });
    setTplNameAr('');
    flash(isAr ? 'تم حفظ القالب في المكتبة لإعادة الاستخدام' : 'Saved as reusable template');
    loadAll();
  };

  const handleDeleteTemplate = async (id: string) => {
    await apiFetch(`/api/diet-templates/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const groceryList = useMemo(() => extractGroceryFromWeeklyPlan(days, lang), [days, lang]);

  const dayTotals = (d: DayPlan) =>
    sumSlot([...d.breakfast, ...d.lunch, ...d.dinner, ...d.snack]);

  const weeklyAvgKcal = Math.round(
    days.reduce((acc, d) => acc + dayTotals(d).kcal, 0) / 7,
  );

  return (
    <div className="space-y-4">
      {/* Header & Tabs */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('planner')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'planner' ? 'skin-accent-bg' : 'border skin-border skin-text-muted hover:skin-text'
            }`}
          >
            <CalendarRange className="w-4 h-4" />
            <span>{isAr ? 'جدول 7 أيام متناوب' : '7-Day Weekly Planner'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('grocery')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'grocery' ? 'skin-accent-bg' : 'border skin-border skin-text-muted hover:skin-text'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>{isAr ? `المشتريات (${groceryList.length})` : `Grocery (${groceryList.length})`}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('templates')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'templates' ? 'skin-accent-bg' : 'border skin-border skin-text-muted hover:skin-text'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>{isAr ? `القوالب الجاهزة (${BUILTIN_DIET_TEMPLATES.length + customTemplates.length})` : `Templates (${BUILTIN_DIET_TEMPLATES.length + customTemplates.length})`}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('recipes')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'recipes' ? 'skin-accent-bg' : 'border skin-border skin-text-muted hover:skin-text'
            }`}
          >
            <ChefHat className="w-4 h-4" />
            <span>{isAr ? `مكتبة الوصفات (${recipes.length})` : `Recipe Library (${recipes.length})`}</span>
          </button>
        </div>
        <div className="flex items-center gap-2">
          {toast && (
            <span className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {toast}
            </span>
          )}
          <button
            type="button"
            onClick={() => handleAutoGenerate()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'توليد تلقائي 7 أيام' : 'Auto-Generate 7d'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border skin-border text-xs font-medium skin-text hover:skin-bg-surface-alt cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة الجدول A4' : 'Print A4'}</span>
          </button>
        </div>
      </div>

      {tab === 'planner' && (
        <div className="space-y-4">
          {/* Controls */}
          <div className="no-print grid grid-cols-1 md:grid-cols-12 gap-3 skin-bg-surface border skin-border rounded-lg p-3">
            <div className="md:col-span-4">
              <label className="text-[11px] skin-text-subtle">{isAr ? 'عنوان الخطة الأسبوعية' : 'Plan Title'}</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-[11px] skin-text-subtle">{isAr ? 'السعرات المستهدفة/يوم' : 'Target kcal/day'}</label>
              <input
                type="number"
                value={targetKcal}
                onChange={(e) => setTargetKcal(Number(e.target.value) || 1800)}
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
              />
            </div>
            <div className="md:col-span-3">
              <label className="text-[11px] skin-text-subtle">{isAr ? 'متوسط الأسبوع الفعلي' : 'Weekly Avg'}</label>
              <div className="mt-1 px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt font-mono-num skin-text">
                {weeklyAvgKcal} / {targetKcal} kcal
              </div>
            </div>
            <div className="md:col-span-3 flex items-end gap-2">
              <button
                type="button"
                onClick={handleSavePlan}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isAr ? 'حفظ الخطة' : 'Save Plan'}</span>
              </button>
              <button
                type="button"
                onClick={() => copyDayToAll(activeDay)}
                title={isAr ? 'نسخ اليوم لكل الأسبوع' : 'Copy day to all 7 days'}
                className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md border skin-border text-xs skin-text cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{isAr ? 'تعميم' : 'Copy 7d'}</span>
              </button>
            </div>
          </div>

          {/* Day selector & picker */}
          <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 skin-bg-surface border skin-border rounded-lg p-3 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {DAY_NAMES.map((dn, idx) => {
                  const dt = dayTotals(days[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveDay(idx)}
                      className={`px-2.5 py-1.5 rounded text-[11px] font-medium cursor-pointer border ${
                        activeDay === idx ? 'skin-accent-bg border-transparent' : 'skin-border skin-text-muted'
                      }`}
                    >
                      {isAr ? dn.ar : dn.en} ({Math.round(dt.kcal)})
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-1.5">
                {SLOTS.map((sl) => (
                  <button
                    key={sl.key}
                    type="button"
                    onClick={() => setActiveSlot(sl.key)}
                    className={`flex-1 py-1.5 rounded text-[11px] font-medium cursor-pointer border ${
                      activeSlot === sl.key ? 'skin-accent-bg border-transparent' : 'skin-border skin-text-muted'
                    }`}
                  >
                    {isAr ? sl.ar : sl.en}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute top-2 start-2.5 skin-text-subtle" />
                  <input
                    value={foodQuery}
                    onChange={(e) => setFoodQuery(e.target.value)}
                    placeholder={isAr ? 'ابحث في قاعدة الأغذية...' : 'Search food database...'}
                    className="w-full ps-8 pe-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
                  />
                </div>
                <input
                  type="number"
                  value={grams}
                  onChange={(e) => setGrams(Math.max(1, Number(e.target.value) || 100))}
                  className="w-20 px-2 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
                  title={isAr ? 'الكمية بالجرام' : 'Grams'}
                />
                <span className="text-[11px] skin-text-subtle">{isAr ? 'جم' : 'g'}</span>
              </div>

              <div className="max-h-52 overflow-y-auto divide-y skin-border border rounded">
                {filteredFoods.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => addFoodToSlot(f)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 text-start hover:skin-bg-surface-alt text-xs cursor-pointer"
                  >
                    <span className="skin-text truncate">{isAr ? f.nameAr : f.nameEn}</span>
                    <span className="text-[11px] font-mono-num skin-text-subtle shrink-0 ms-2">
                      {Math.round(f.calories * (grams / 100))} kcal
                    </span>
                  </button>
                ))}
              </div>

              {recipes.length > 0 && (
                <div className="pt-2 border-t skin-border">
                  <div className="text-[11px] font-semibold skin-text-muted mb-1.5">
                    {isAr ? 'إضافة سريعة من مكتبة الوصفات:' : 'Quick add from saved recipes:'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recipes.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => addRecipeToSlot(r)}
                        className="px-2 py-1 rounded border skin-border text-[11px] skin-text hover:skin-bg-surface-alt cursor-pointer"
                      >
                        + {isAr ? r.nameAr : r.nameEn} ({Math.round(r.kcalPerServing)} kcal)
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Active day preview */}
            <div className="lg:col-span-7 skin-bg-surface border skin-border rounded-lg p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold skin-text">
                  {isAr ? DAY_NAMES[activeDay].ar : DAY_NAMES[activeDay].en}
                </h3>
                {(() => {
                  const t = dayTotals(days[activeDay]);
                  return (
                    <span className="text-xs font-mono-num skin-accent-text font-semibold">
                      {Math.round(t.kcal)} kcal · P:{t.protein.toFixed(0)}g · C:{t.carbs.toFixed(0)}g · F:{t.fat.toFixed(0)}g
                    </span>
                  );
                })()}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SLOTS.map((sl) => {
                  const items = days[activeDay][sl.key];
                  const st = sumSlot(items);
                  return (
                    <div key={sl.key} className="border skin-border rounded p-2.5 skin-bg-surface-alt/40">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-semibold skin-text">{isAr ? sl.ar : sl.en}</span>
                        <span className="text-[11px] font-mono-num skin-text-subtle">{Math.round(st.kcal)} kcal</span>
                      </div>
                      {items.length === 0 ? (
                        <div className="text-[11px] skin-text-subtle py-2">{isAr ? 'فارغة' : 'Empty'}</div>
                      ) : (
                        <ul className="space-y-1">
                          {items.map((it) => (
                            <li key={it.uid} className="flex items-center justify-between gap-2 text-[11px] skin-text">
                              <span className="truncate">{isAr ? it.nameAr : it.nameEn}</span>
                              <span className="flex items-center gap-1 shrink-0 font-mono-num">
                                <span className="skin-text-subtle">{Math.round(it.kcal)}</span>
                                <button
                                  type="button"
                                  onClick={() => removeSlotItem(activeDay, sl.key, it.uid)}
                                  className="text-rose-500 hover:text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
              <div>
                <label className="text-[11px] skin-text-subtle">{isAr ? 'ملاحظات وإرشادات أسبوعية' : 'Weekly Notes'}</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full mt-1 px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
                />
              </div>
            </div>
          </div>

          {/* Printable full 7-day grid (White Paper A4) */}
          <div className="bg-white text-slate-900 border border-slate-300 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-300 pb-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">{title}</h2>
                <div className="text-xs text-slate-600">
                  {clinic.clinicName} {selectedPatient ? `· ${selectedPatient.full_name}` : ''}
                </div>
              </div>
              <div className="text-xs font-mono-num text-slate-700">
                {isAr ? `الهدف: ${targetKcal} سعرة/يوم · المتوسط: ${weeklyAvgKcal}` : `Target: ${targetKcal} kcal/d · Avg: ${weeklyAvgKcal}`}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800">
                    <th className="border border-slate-300 p-1.5 text-start w-20">{isAr ? 'اليوم' : 'Day'}</th>
                    {SLOTS.map((sl) => (
                      <th key={sl.key} className="border border-slate-300 p-1.5 text-start">{isAr ? sl.ar : sl.en}</th>
                    ))}
                    <th className="border border-slate-300 p-1.5 text-center w-24">{isAr ? 'الإجمالي' : 'Total'}</th>
                  </tr>
                </thead>
                <tbody>
                  {days.map((d, idx) => {
                    const t = dayTotals(d);
                    return (
                      <tr key={idx} className="break-inside-avoid">
                        <td className="border border-slate-300 p-1.5 font-semibold align-top bg-slate-50">
                          {isAr ? DAY_NAMES[idx].ar : DAY_NAMES[idx].en}
                        </td>
                        {SLOTS.map((sl) => (
                          <td key={sl.key} className="border border-slate-300 p-1.5 align-top">
                            {d[sl.key].map((it) => (
                              <div key={it.uid} className="leading-snug">• {isAr ? it.nameAr : it.nameEn}</div>
                            ))}
                          </td>
                        ))}
                        <td className="border border-slate-300 p-1.5 text-center align-top font-mono-num">
                          <div className="font-bold">{Math.round(t.kcal)}</div>
                          <div className="text-[10px] text-slate-600">
                            P:{t.protein.toFixed(0)} C:{t.carbs.toFixed(0)} F:{t.fat.toFixed(0)}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {notes && <div className="text-xs text-slate-700 pt-1">{notes}</div>}
          </div>

          {/* Saved plans list */}
          {savedPlans.length > 0 && (
            <div className="no-print skin-bg-surface border skin-border rounded-lg p-3 space-y-2">
              <div className="text-xs font-bold skin-text">{isAr ? 'الخطط الأسبوعية المحفوظة' : 'Saved Weekly Plans'}</div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {savedPlans.map((p) => (
                  <div key={p.id} className="border skin-border rounded p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold skin-text truncate">{p.title}</div>
                      <div className="text-[11px] skin-text-subtle">
                        {p.patientName || (isAr ? 'قالب عام' : 'Template')} · {p.targetKcal} kcal
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setTitle(p.title);
                          setTargetKcal(p.targetKcal);
                          setDays(Array.isArray(p.days) && p.days.length === 7 ? p.days : emptyDays());
                          setNotes(p.notes || '');
                          flash(isAr ? 'تم تحميل الخطة' : 'Plan loaded');
                        }}
                        className="px-2 py-1 text-[11px] rounded border skin-border skin-accent-text cursor-pointer"
                      >
                        {isAr ? 'فتح' : 'Load'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePlan(p.id)}
                        className="p-1 text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'grocery' && (
        <div className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
            <div className="text-xs font-semibold skin-text">
              {isAr
                ? `قائمة مشتريات مستخرجة تلقائياً من الجدول الأسبوعي الحالي (${groceryList.length} صنف)`
                : `Aggregated grocery list extracted from current 7-day plan (${groceryList.length} items)`}
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  [
                    `${isAr ? 'قائمة المشتريات الأسبوعية' : 'Weekly Grocery List'} — ${title}`,
                    ...groceryList.map((g) => `• ${g.name} — ${g.totalGrams >= 1000 ? `${(g.totalGrams / 1000).toFixed(1)} ${isAr ? 'كجم' : 'kg'}` : `${Math.round(g.totalGrams)} ${isAr ? 'جم' : 'g'}`} (${g.occurrences}x)`),
                  ].join('\n'),
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{isAr ? 'إرسال واتساب' : 'WhatsApp'}</span>
              </a>
            </div>
          </div>

          <div className="bg-white text-slate-900 border border-slate-300 rounded-lg p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-300 pb-2">
              {isAr ? `قائمة المشتريات الأسبوعية — ${title}` : `Weekly Grocery List — ${title}`}
            </h2>
            {groceryList.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                {isAr ? 'أضف وجبات للجدول أو اضغط «توليد تلقائي 7 أيام» لاستخراج قائمة المشتريات.' : 'Add meals or click Auto-Generate 7d to extract groceries.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {groceryList.map((g, i) => (
                  <div key={i} className="flex items-center justify-between border border-slate-200 rounded p-2 text-xs">
                    <span className="font-medium text-slate-900">☐ {g.name}</span>
                    <span className="font-mono-num text-slate-600 shrink-0 ms-2">
                      {g.totalGrams >= 1000
                        ? `${(g.totalGrams / 1000).toFixed(1)} ${isAr ? 'كجم' : 'kg'}`
                        : `${Math.round(g.totalGrams)} ${isAr ? 'جم' : 'g'}`}
                      {' · '}
                      {g.occurrences}x
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'templates' && (
        <div className="space-y-4">
          {/* Save current plan as reusable template */}
          <div className="skin-bg-surface border skin-border rounded-lg p-3 flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-[200px]">
              <label className="text-[11px] skin-text-subtle">{isAr ? 'حفظ الجدول الحالي كقالب عام جديد' : 'Save current plan as reusable template'}</label>
              <input
                value={tplNameAr}
                onChange={(e) => setTplNameAr(e.target.value)}
                placeholder={isAr ? 'مثال: خطة كلى 1700 سعرة...' : 'e.g. Renal 1700 kcal...'}
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
              />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'التصنيف' : 'Category'}</label>
              <select
                value={tplTag}
                onChange={(e) => setTplTag(e.target.value)}
                className="w-full mt-1 px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
              >
                <option value="general">{isAr ? 'عام' : 'General'}</option>
                <option value="diabetes">{isAr ? 'سكري' : 'Diabetes'}</option>
                <option value="weight_loss">{isAr ? 'إنقاص وزن' : 'Weight Loss'}</option>
                <option value="hypertension">{isAr ? 'ضغط / DASH' : 'DASH / BP'}</option>
                <option value="pcos_ir">{isAr ? 'مقاومة إنسولين' : 'PCOS / IR'}</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleSaveAsTemplate}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isAr ? 'حفظ كقالب' : 'Save Template'}</span>
            </button>
          </div>

          {/* Built-in clinical templates */}
          <div className="skin-bg-surface border skin-border rounded-lg p-3 space-y-2.5">
            <h3 className="text-sm font-bold skin-text">{isAr ? 'قوالب علاجية جاهزة (تطبيق بنقرة واحدة)' : 'Ready Clinical Templates'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {BUILTIN_DIET_TEMPLATES.map((t) => (
                <div key={t.id} className="border skin-border rounded-lg p-3 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold skin-text">{isAr ? t.nameAr : t.nameEn}</div>
                    <div className="text-[11px] skin-text-subtle mt-0.5">{isAr ? t.notesAr : t.notesEn}</div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono-num skin-accent-text font-semibold">{t.targetKcal} kcal/day</span>
                    <button
                      type="button"
                      onClick={() => handleAutoGenerate(t.targetKcal, isAr ? t.nameAr : t.nameEn, isAr ? t.notesAr : t.notesEn)}
                      className="px-2.5 py-1 rounded-md skin-accent-bg text-[11px] font-semibold cursor-pointer"
                    >
                      {isAr ? 'تطبيق القالب' : 'Apply Template'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Clinic's custom saved templates */}
          {customTemplates.length > 0 && (
            <div className="skin-bg-surface border skin-border rounded-lg p-3 space-y-2.5">
              <h3 className="text-sm font-bold skin-text">{isAr ? 'قوالب العيادة الخاصة' : 'Clinic Custom Templates'}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {customTemplates.map((t) => (
                  <div key={t.id} className="border skin-border rounded-lg p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold skin-text truncate">{isAr ? t.nameAr : t.nameEn}</div>
                      <div className="text-[11px] skin-text-subtle font-mono-num">{t.targetKcal} kcal · {t.conditionTag}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setTitle(isAr ? t.nameAr : t.nameEn);
                          setTargetKcal(t.targetKcal);
                          setDays(Array.isArray(t.days) && t.days.length === 7 ? t.days : emptyDays());
                          setNotes(t.notes || '');
                          setTab('planner');
                          flash(isAr ? 'تم تطبيق القالب' : 'Template applied');
                        }}
                        className="px-2.5 py-1 rounded skin-accent-bg text-[11px] font-semibold cursor-pointer"
                      >
                        {isAr ? 'تطبيق' : 'Apply'}
                      </button>
                      <button type="button" onClick={() => handleDeleteTemplate(t.id)} className="text-rose-500 cursor-pointer p-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'recipes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 skin-bg-surface border skin-border rounded-lg p-3 space-y-3">
            <h3 className="text-sm font-bold skin-text">{isAr ? 'إنشاء وصفة محسوبة السعرات' : 'Create Calculated Recipe'}</h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={recNameAr}
                onChange={(e) => setRecNameAr(e.target.value)}
                placeholder={isAr ? 'اسم الوصفة بالعربي' : 'Recipe name (AR)'}
                className="px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
              />
              <input
                value={recNameEn}
                onChange={(e) => setRecNameEn(e.target.value)}
                placeholder={isAr ? 'الاسم بالإنجليزي (اختياري)' : 'Recipe name (EN)'}
                className="px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={recSlot}
                onChange={(e) => setRecSlot(e.target.value as 'breakfast' | 'lunch' | 'dinner' | 'snack')}
                className="px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
              >
                {SLOTS.map((s) => (
                  <option key={s.key} value={s.key}>{isAr ? s.ar : s.en}</option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={recServings}
                onChange={(e) => setRecServings(Math.max(1, Number(e.target.value) || 1))}
                placeholder={isAr ? 'عدد الحصص' : 'Servings'}
                className="px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
              />
            </div>

            <div className="flex gap-2">
              <input
                value={recFoodQuery}
                onChange={(e) => setRecFoodQuery(e.target.value)}
                placeholder={isAr ? 'ابحث عن مكون...' : 'Search ingredient...'}
                className="flex-1 px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
              />
              <input
                type="number"
                value={recGrams}
                onChange={(e) => setRecGrams(Math.max(1, Number(e.target.value) || 100))}
                className="w-20 px-2 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
              />
            </div>

            <div className="max-h-36 overflow-y-auto border skin-border rounded divide-y">
              {filteredRecFoods.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => addRecIngredient(f)}
                  className="w-full flex items-center justify-between px-2.5 py-1 text-xs hover:skin-bg-surface-alt cursor-pointer"
                >
                  <span className="skin-text truncate flex items-center gap-1">
                    <Plus className="w-3 h-3 skin-accent-text" />
                    {isAr ? f.nameAr : f.nameEn}
                  </span>
                  <span className="text-[11px] font-mono-num skin-text-subtle">{Math.round(f.calories * (recGrams / 100))}</span>
                </button>
              ))}
            </div>

            {recIngredients.length > 0 && (
              <div className="border skin-border rounded p-2 space-y-1">
                {recIngredients.map((ing, i) => (
                  <div key={i} className="flex items-center justify-between text-[11px] skin-text">
                    <span>{isAr ? ing.nameAr : ing.nameEn} ({ing.grams}g)</span>
                    <button
                      type="button"
                      onClick={() => setRecIngredients((p) => p.filter((_, idx) => idx !== i))}
                      className="text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                <div className="pt-1.5 border-t skin-border text-[11px] font-mono-num skin-accent-text font-semibold">
                  {isAr ? 'للحصة الواحدة:' : 'Per serving:'} {recTotals.kcal} kcal · P:{recTotals.protein}g · C:{recTotals.carbs}g · F:{recTotals.fat}g
                </div>
              </div>
            )}

            <textarea
              value={recInstructions}
              onChange={(e) => setRecInstructions(e.target.value)}
              rows={2}
              placeholder={isAr ? 'طريقة التحضير...' : 'Preparation instructions...'}
              className="w-full px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
            />
            <button
              type="button"
              onClick={handleSaveRecipe}
              disabled={!recNameAr.trim() || recIngredients.length === 0}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isAr ? 'حفظ الوصفة في المكتبة' : 'Save Recipe'}</span>
            </button>
          </div>

          <div className="lg:col-span-7 skin-bg-surface border skin-border rounded-lg p-3 space-y-2.5">
            <h3 className="text-sm font-bold skin-text">
              {isAr ? `الوصفات المحفوظة (${recipes.length})` : `Saved Recipes (${recipes.length})`}
            </h3>
            {recipes.length === 0 ? (
              <div className="py-10 text-center text-xs skin-text-subtle">
                {isAr ? 'لا توجد وصفات بعد — أنشئ أول وصفة محسوبة من اللوحة الجانبية.' : 'No recipes saved yet.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {recipes.map((r) => (
                  <div key={r.id} className="border skin-border rounded-lg p-3 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold skin-text">{isAr ? r.nameAr : r.nameEn}</div>
                        <div className="text-[11px] skin-text-subtle">
                          {r.servings} {isAr ? 'حصص' : 'servings'} · {r.mealSlot}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteRecipe(r.id)}
                        className="text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-[11px] font-mono-num skin-accent-text font-semibold">
                      {Math.round(r.kcalPerServing)} kcal · P:{r.proteinPerServing}g · C:{r.carbsPerServing}g · F:{r.fatPerServing}g
                    </div>
                    {r.instructions && (
                      <div className="text-[11px] skin-text-muted leading-snug">{r.instructions}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
