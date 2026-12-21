import React, { useMemo, useState } from 'react';
import { ChefHat, Plus, Trash2, Printer, Save } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { apiFetch } from '../api.ts';
import { scaleRecipe, type ScalableIngredient } from '../../shared/recipeScaler.ts';

export const RecipeScalerView: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [recipeName, setRecipeName] = useState(isAr ? 'طاجن دجاج بالخضار' : 'Chicken Vegetable Casserole');
  const [baseServings, setBaseServings] = useState(4);
  const [targetServings, setTargetServings] = useState(6);
  const [savedMsg, setSavedMsg] = useState('');

  const [ingredients, setIngredients] = useState<ScalableIngredient[]>([
    { id: '1', name: isAr ? 'صدور دجاج' : 'Chicken Breast', amount: 600, unit: 'g', kcal: 990, protein: 186, carbs: 0, fat: 22 },
    { id: '2', name: isAr ? 'بطاطس مقطعة' : 'Diced Potatoes', amount: 400, unit: 'g', kcal: 308, protein: 8, carbs: 70, fat: 0.4 },
    { id: '3', name: isAr ? 'زيت زيتون' : 'Olive Oil', amount: 2, unit: 'tbsp', kcal: 240, protein: 0, carbs: 0, fat: 27 },
    { id: '4', name: isAr ? 'خضار مشكلة' : 'Mixed Vegetables', amount: 350, unit: 'g', kcal: 120, protein: 6, carbs: 24, fat: 0.5 },
  ]);

  const [draft, setDraft] = useState({ name: '', amount: 100, unit: 'g', kcal: 100, protein: 0, carbs: 0, fat: 0 });

  const scaled = useMemo(
    () => scaleRecipe(ingredients, baseServings, targetServings),
    [ingredients, baseServings, targetServings],
  );

  const addIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    setIngredients((prev) => [...prev, { ...draft, id: `ing_${Date.now()}` }]);
    setDraft({ name: '', amount: 100, unit: 'g', kcal: 100, protein: 0, carbs: 0, fat: 0 });
  };

  const removeIngredient = (id: string) => {
    setIngredients((prev) => prev.filter((i) => i.id !== id));
  };

  const saveToLibrary = async () => {
    setSavedMsg('');
    try {
      await apiFetch('/api/recipes', {
        method: 'POST',
        body: JSON.stringify({
          nameAr: recipeName.trim() || 'وصفة مخصصة',
          nameEn: recipeName.trim() || 'Custom Recipe',
          mealSlot: 'lunch',
          servings: Math.max(1, targetServings),
          ingredients: scaled.scaledIngredients.map((i) => ({
            name: i.name,
            grams: i.scaledAmount,
            kcal: Math.round(i.kcal * scaled.factor),
            protein: Math.round(i.protein * scaled.factor * 10) / 10,
            carbs: Math.round(i.carbs * scaled.factor * 10) / 10,
            fat: Math.round(i.fat * scaled.factor * 10) / 10,
          })),
          instructions: '',
        }),
      });
      setSavedMsg(isAr ? 'تم حفظ الوصفة في مكتبة العيادة.' : 'Saved to clinic recipe library.');
    } catch {
      setSavedMsg(isAr ? 'تعذر الحفظ — تأكد من إدخال مكون واحد على الأقل.' : 'Could not save recipe.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <ChefHat className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'محجّم ومحلّل الوصفات المنزلية' : 'Home Recipe Scaler & Macro Analyzer'}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={saveToLibrary}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border skin-border skin-bg-surface-alt skin-text text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isAr ? 'حفظ بمكتبة الوصفات' : 'Save to Library'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة البطاقة A4' : 'Print Card A4'}</span>
          </button>
        </div>
      </div>

      {savedMsg && <div className="no-print text-xs font-semibold text-emerald-700 px-1">{savedMsg}</div>}

      {/* Recipe Header Controls */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-4 gap-3 skin-bg-surface border skin-border rounded-lg p-4 text-xs">
        <label className="sm:col-span-2 space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'اسم الوصفة' : 'Recipe Name'}</span>
          <input
            type="text"
            value={recipeName}
            onChange={(e) => setRecipeName(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          />
        </label>
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'عدد الحصص الأصلي' : 'Original Servings'}</span>
          <input
            type="number"
            min={1}
            max={50}
            value={baseServings}
            onChange={(e) => setBaseServings(Math.max(1, Number(e.target.value) || 1))}
            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'عدد الحصص المطلوب' : 'Target Servings'}</span>
          <input
            type="number"
            min={1}
            max={50}
            value={targetServings}
            onChange={(e) => setTargetServings(Math.max(1, Number(e.target.value) || 1))}
            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num font-bold"
          />
        </label>
      </div>

      {/* Add Ingredient */}
      <form onSubmit={addIngredient} className="no-print grid grid-cols-2 sm:grid-cols-8 gap-2 skin-bg-surface border skin-border rounded-lg p-3 text-xs">
        <input
          type="text"
          placeholder={isAr ? 'اسم المكون' : 'Ingredient'}
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          className="col-span-2 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
        />
        <input type="number" placeholder="Qty" value={draft.amount} onChange={(e) => setDraft((d) => ({ ...d, amount: Number(e.target.value) || 0 }))} className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
        <input type="text" placeholder="Unit" value={draft.unit} onChange={(e) => setDraft((d) => ({ ...d, unit: e.target.value }))} className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
        <input type="number" placeholder="kcal" value={draft.kcal} onChange={(e) => setDraft((d) => ({ ...d, kcal: Number(e.target.value) || 0 }))} className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
        <input type="number" placeholder="P (g)" value={draft.protein} onChange={(e) => setDraft((d) => ({ ...d, protein: Number(e.target.value) || 0 }))} className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
        <input type="number" placeholder="C (g)" value={draft.carbs} onChange={(e) => setDraft((d) => ({ ...d, carbs: Number(e.target.value) || 0 }))} className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
        <button type="submit" className="flex items-center justify-center gap-1 px-2 py-1.5 rounded-md skin-accent-bg font-semibold cursor-pointer">
          <Plus className="w-3.5 h-3.5" />
          <span>{isAr ? 'إضافة' : 'Add'}</span>
        </button>
      </form>

      {/* Printable White-Paper Card */}
      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{recipeName}</h2>
            <p className="text-xs text-slate-600 mt-0.5 font-mono-num">
              {isAr ? `معامل التحجيم: ×${scaled.factor} (${baseServings} ← ${targetServings} حصة)` : `Scale factor: ×${scaled.factor} (${baseServings} → ${targetServings} servings)`}
            </p>
          </div>
          <div className="text-xs font-mono-num text-end">
            <div className="text-base font-bold text-teal-800">{scaled.kcalPerServing} kcal / {isAr ? 'حصة' : 'serv'}</div>
            <div className="text-slate-600">P {scaled.proteinPerServing}g · C {scaled.carbsPerServing}g · F {scaled.fatPerServing}g</div>
          </div>
        </div>

        <table className="w-full text-xs border-collapse border border-slate-300">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 py-1.5 px-2 text-start">{isAr ? 'المكون' : 'Ingredient'}</th>
              <th className="border border-slate-300 py-1.5 px-2 text-center">{isAr ? 'الأصلي' : 'Base'}</th>
              <th className="border border-slate-300 py-1.5 px-2 text-center bg-teal-50 font-bold">{isAr ? 'المعدّل' : 'Scaled'}</th>
              <th className="border border-slate-300 py-1.5 px-2 text-end">{isAr ? 'السعرات' : 'kcal'}</th>
              <th className="no-print border border-slate-300 py-1.5 px-2 text-center">{isAr ? 'حذف' : 'Del'}</th>
            </tr>
          </thead>
          <tbody>
            {scaled.scaledIngredients.map((it) => (
              <tr key={it.id}>
                <td className="border border-slate-300 py-1.5 px-2 font-semibold">{it.name}</td>
                <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num text-slate-500">{it.amount} {it.unit}</td>
                <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num font-bold bg-teal-50 text-teal-900">{it.scaledAmount} {it.unit}</td>
                <td className="border border-slate-300 py-1.5 px-2 text-end font-mono-num">{Math.round(it.kcal * scaled.factor)}</td>
                <td className="no-print border border-slate-300 py-1.5 px-2 text-center">
                  <button type="button" onClick={() => removeIngredient(it.id)} className="text-rose-600 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
