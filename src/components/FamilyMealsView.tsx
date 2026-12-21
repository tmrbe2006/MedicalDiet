import React, { useEffect, useMemo, useState } from 'react';
import { UsersRound, Plus, Trash2, Printer } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { apiFetch } from '../api.ts';

interface FamilyMember {
  id: string;
  name: string;
  targetKcal: number;
}

interface RecipeItem {
  id: string;
  nameAr: string;
  nameEn: string;
  servings: number;
  kcalPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
}

export const FamilyMealsView: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [members, setMembers] = useState<FamilyMember[]>([
    { id: 'm1', name: isAr ? 'الأب' : 'Father', targetKcal: 2400 },
    { id: 'm2', name: isAr ? 'الأم' : 'Mother', targetKcal: 1700 },
    { id: 'm3', name: isAr ? 'الطفل' : 'Child', targetKcal: 1400 },
  ]);
  const [recipes, setRecipes] = useState<RecipeItem[]>([]);
  const [selectedRecipeId, setSelectedRecipeId] = useState('');

  const [mealName, setMealName] = useState(isAr ? 'صينية دجاج بالخضار والأرز البسمتي' : 'Roasted Chicken & Basmati Rice Tray');
  const [totalWeightG, setTotalWeightG] = useState(1200);
  const [totalKcal, setTotalKcal] = useState(1850);
  const [totalProteinG, setTotalProteinG] = useState(145);
  const [totalCarbsG, setTotalCarbsG] = useState(190);
  const [totalFatG, setTotalFatG] = useState(52);

  useEffect(() => {
    apiFetch<RecipeItem[]>('/api/recipes')
      .then((res) => setRecipes(Array.isArray(res) ? res : []))
      .catch(() => setRecipes([]));
  }, []);

  const applyRecipe = (id: string) => {
    setSelectedRecipeId(id);
    const r = recipes.find((x) => x.id === id);
    if (!r) return;
    const s = Math.max(1, Number(r.servings || 1));
    setMealName(isAr ? r.nameAr : r.nameEn || r.nameAr);
    setTotalKcal(Math.round(r.kcalPerServing * s));
    setTotalProteinG(Math.round(r.proteinPerServing * s));
    setTotalCarbsG(Math.round(r.carbsPerServing * s));
    setTotalFatG(Math.round(r.fatPerServing * s));
    setTotalWeightG(Math.round(s * 350));
  };

  const addMember = () => {
    if (members.length >= 8) return;
    setMembers((prev) => [
      ...prev,
      { id: `m_${Date.now()}`, name: `${isAr ? 'فرد' : 'Member'} ${prev.length + 1}`, targetKcal: 1800 },
    ]);
  };

  const removeMember = (id: string) => {
    if (members.length <= 2) return;
    setMembers((prev) => prev.filter((m) => m.id !== id));
  };

  const updateMember = (id: string, patch: Partial<FamilyMember>) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const totalTargetKcal = useMemo(
    () => Math.max(1, members.reduce((s, m) => s + Math.max(100, Number(m.targetKcal) || 0), 0)),
    [members],
  );

  const shares = useMemo(
    () =>
      members.map((m) => {
        const kcal = Math.max(100, Number(m.targetKcal) || 0);
        const ratio = kcal / totalTargetKcal;
        return {
          ...m,
          pct: Math.round(ratio * 1000) / 10,
          grams: Math.round(totalWeightG * ratio),
          kcal: Math.round(totalKcal * ratio),
          protein: Math.round(totalProteinG * ratio * 10) / 10,
          carbs: Math.round(totalCarbsG * ratio * 10) / 10,
          fat: Math.round(totalFatG * ratio * 10) / 10,
        };
      }),
    [members, totalTargetKcal, totalWeightG, totalKcal, totalProteinG, totalCarbsG, totalFatG],
  );

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <UsersRound className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'حاسبة تقسيم الوجبة العائلية حسب السعرات' : 'Family / Household Meal Portion Calculator'}</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isAr ? 'طباعة بطاقة المطبخ A4' : 'Print Kitchen Card A4'}</span>
        </button>
      </div>

      {/* Shared Meal Inputs */}
      <div className="no-print skin-bg-surface border skin-border rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold skin-text">{isAr ? 'بيانات الوجبة المشتركة (إجمالي الصينية/القدر)' : 'Shared Meal Totals'}</span>
          {recipes.length > 0 && (
            <select
              value={selectedRecipeId}
              onChange={(e) => applyRecipe(e.target.value)}
              className="px-2.5 py-1 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
            >
              <option value="">{isAr ? 'تحميل من وصفات العيادة...' : 'Load saved recipe...'}</option>
              {recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {isAr ? r.nameAr : r.nameEn || r.nameAr}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-xs">
          <label className="col-span-2 space-y-1">
            <span className="block skin-text-subtle">{isAr ? 'اسم الوجبة' : 'Meal Name'}</span>
            <input
              type="text"
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
            />
          </label>
          <label className="space-y-1">
            <span className="block skin-text-subtle">{isAr ? 'الوزن الكلي (جم)' : 'Total g'}</span>
            <input
              type="number"
              min={50}
              value={totalWeightG}
              onChange={(e) => setTotalWeightG(Math.max(50, Number(e.target.value) || 0))}
              className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
            />
          </label>
          <label className="space-y-1">
            <span className="block skin-text-subtle">{isAr ? 'السعرات الكلية' : 'Total kcal'}</span>
            <input
              type="number"
              min={50}
              value={totalKcal}
              onChange={(e) => setTotalKcal(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
            />
          </label>
          <label className="space-y-1">
            <span className="block skin-text-subtle">{isAr ? 'بروتين (جم)' : 'Protein (g)'}</span>
            <input
              type="number"
              min={0}
              value={totalProteinG}
              onChange={(e) => setTotalProteinG(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
            />
          </label>
          <label className="space-y-1">
            <span className="block skin-text-subtle">{isAr ? 'كرب / دهون (جم)' : 'Carbs / Fat (g)'}</span>
            <div className="flex gap-1">
              <input
                type="number"
                min={0}
                value={totalCarbsG}
                onChange={(e) => setTotalCarbsG(Math.max(0, Number(e.target.value) || 0))}
                className="w-1/2 px-1.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
                title={isAr ? 'كربوهيدرات' : 'Carbs'}
              />
              <input
                type="number"
                min={0}
                value={totalFatG}
                onChange={(e) => setTotalFatG(Math.max(0, Number(e.target.value) || 0))}
                className="w-1/2 px-1.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
                title={isAr ? 'دهون' : 'Fat'}
              />
            </div>
          </label>
        </div>
      </div>

      {/* Household Members Editor */}
      <div className="no-print skin-bg-surface border skin-border rounded-lg p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold skin-text">
            {isAr ? `أفراد الأسرة (${members.length} / 8)` : `Household Members (${members.length} / 8)`}
          </span>
          <button
            type="button"
            onClick={addMember}
            disabled={members.length >= 8}
            className="flex items-center gap-1 px-2.5 py-1 rounded border skin-border skin-bg-surface-alt text-xs font-semibold skin-text cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'إضافة فرد' : 'Add Member'}</span>
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {members.map((m) => (
            <div key={m.id} className="flex items-center gap-1.5 p-2 rounded border skin-border skin-bg-surface-alt">
              <input
                type="text"
                value={m.name}
                onChange={(e) => updateMember(m.id, { name: e.target.value })}
                className="flex-1 min-w-0 px-2 py-1 text-xs rounded border skin-border skin-bg-surface skin-text"
              />
              <input
                type="number"
                min={500}
                max={5000}
                step={50}
                value={m.targetKcal}
                onChange={(e) => updateMember(m.id, { targetKcal: Number(e.target.value) || 500 })}
                className="w-20 px-1.5 py-1 text-xs rounded border skin-border skin-bg-surface skin-text font-mono-num text-center"
                title={isAr ? 'السعرات اليومية المستهدفة' : 'Daily Target kcal'}
              />
              <button
                type="button"
                onClick={() => removeMember(m.id)}
                disabled={members.length <= 2}
                className="text-rose-500 hover:text-rose-700 disabled:opacity-30 cursor-pointer"
                aria-label={isAr ? 'حذف' : 'Remove'}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Crisp White Paper A4 Kitchen Card */}
      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isAr ? 'بطاقة تقسيم الوجبة العائلية للمطبخ' : 'Household Meal Portion Kitchen Card'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 font-semibold">{mealName}</p>
          </div>
          <div className="text-xs text-slate-600 font-mono-num text-end">
            <div>{totalWeightG} g · {totalKcal} kcal</div>
            <div>P {totalProteinG}g · C {totalCarbsG}g · F {totalFatG}g</div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100 text-slate-800">
                <th className="border border-slate-300 py-2 px-2 text-start">{isAr ? 'الفرد' : 'Member'}</th>
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'هدفه اليومي' : 'Daily Target'}</th>
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'النسبة %' : 'Share %'}</th>
                <th className="border border-slate-300 py-2 px-2 text-end bg-teal-50 font-bold">{isAr ? 'الحصة بالجرام' : 'Portion (g)'}</th>
                <th className="border border-slate-300 py-2 px-2 text-end">{isAr ? 'السعرات' : 'kcal'}</th>
                <th className="border border-slate-300 py-2 px-2 text-end">{isAr ? 'بروتين (جم)' : 'Protein'}</th>
                <th className="border border-slate-300 py-2 px-2 text-end">{isAr ? 'كربوهيدرات' : 'Carbs'}</th>
                <th className="border border-slate-300 py-2 px-2 text-end">{isAr ? 'دهون' : 'Fat'}</th>
              </tr>
            </thead>
            <tbody>
              {shares.map((s) => (
                <tr key={s.id}>
                  <td className="border border-slate-300 py-2 px-2 font-bold">{s.name}</td>
                  <td className="border border-slate-300 py-2 px-2 text-center font-mono-num">{s.targetKcal}</td>
                  <td className="border border-slate-300 py-2 px-2 text-center font-mono-num">{s.pct}%</td>
                  <td className="border border-slate-300 py-2 px-2 text-end font-bold font-mono-num bg-teal-50 text-teal-900">{s.grams} g</td>
                  <td className="border border-slate-300 py-2 px-2 text-end font-mono-num">{s.kcal}</td>
                  <td className="border border-slate-300 py-2 px-2 text-end font-mono-num">{s.protein} g</td>
                  <td className="border border-slate-300 py-2 px-2 text-end font-mono-num">{s.carbs} g</td>
                  <td className="border border-slate-300 py-2 px-2 text-end font-mono-num">{s.fat} g</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600">
          {isAr
            ? 'نصيحة عملية: زِن القدر فارغاً قبل الطبخ أو احسب الوزن الكلي بعد الطهي، ثم وزّع الحصص بالجرام مباشرة حسب العمود المظلّل.'
            : 'Practical tip: Weigh the finished dish in total, then plate each family member directly using the highlighted gram column.'}
        </div>
      </div>
    </div>
  );
};
