import React, { useEffect, useState } from 'react';
import { Search, Plus, X } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { FoodItemDto } from '../types.ts';
import { apiFetch } from '../api.ts';

interface FoodDatabaseViewProps {
  lang: Lang;
}

export const FoodDatabaseView: React.FC<FoodDatabaseViewProps> = ({ lang }) => {
  const [categories, setCategories] = useState<Array<{ id: string; name_en: string; name_ar: string }>>([]);
  const [foods, setFoods] = useState<FoodItemDto[]>([]);
  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItemDto | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    nameAr: '', nameEn: '', categoryId: 'egyptian', calories: 100, protein: 5, carbs: 15, fat: 2,
    saturatedFat: 0.5, fiber: 2, sugar: 1, sodium: 100, potassium: 150, calcium: 20, iron: 1,
    servingSizeG: 100, source: 'Clinic Verified Entry', sourceRef: '',
  });

  const loadFoods = () => {
    apiFetch<FoodItemDto[]>(`/api/foods?category=${encodeURIComponent(catFilter)}&q=${encodeURIComponent(search)}`).then(setFoods);
  };

  useEffect(() => {
    apiFetch<Array<{ id: string; name_en: string; name_ar: string }>>('/api/foods/categories').then(setCategories);
  }, []);

  useEffect(() => {
    loadFoods();
  }, [catFilter, search]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/foods', { method: 'POST', body: JSON.stringify(form) });
    setAddOpen(false);
    loadFoods();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 skin-text-subtle absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'ar' ? 'ابحث باسم الطعام بالعربية أو الإنجليزية...' : 'Search Arabic, English, or code...'}
              className="ps-8 pe-3 py-1.5 text-xs rounded-md border skin-border skin-bg-surface skin-text w-64"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-md border skin-border skin-bg-surface skin-text"
          >
            <option value="all">{lang === 'ar' ? 'جميع التصنيفات (18 فئة)' : 'All 18 Categories'}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{lang === 'ar' ? c.name_ar : c.name_en}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md skin-accent-bg cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {lang === 'ar' ? 'إضافة صنف غذائي' : 'Add Custom Food'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 skin-bg-surface border skin-border rounded-lg overflow-hidden">
          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-xs">
              <thead className="sticky top-0 skin-bg-surface-alt border-b skin-border skin-text-subtle">
                <tr>
                  <th className="py-2.5 px-3 text-start font-medium">{lang === 'ar' ? 'الطعام (لكل 100 جم)' : 'Food (per 100g)'}</th>
                  <th className="py-2.5 px-3 text-start font-medium">{lang === 'ar' ? 'الفئة' : 'Category'}</th>
                  <th className="py-2.5 px-2 text-end font-medium">kcal</th>
                  <th className="py-2.5 px-2 text-end font-medium">P</th>
                  <th className="py-2.5 px-2 text-end font-medium">C</th>
                  <th className="py-2.5 px-2 text-end font-medium">F</th>
                  <th className="py-2.5 px-2 text-end font-medium">Na</th>
                </tr>
              </thead>
              <tbody>
                {foods.map((f) => (
                  <tr
                    key={f.id}
                    onClick={() => setSelectedFood(f)}
                    className={`border-b skin-border last:border-b-0 cursor-pointer transition ${selectedFood?.id === f.id ? 'skin-accent-soft' : 'hover:skin-bg-surface-alt'}`}
                  >
                    <td className="py-2 px-3">
                      <div className="font-medium skin-text">{lang === 'ar' ? f.nameAr : f.nameEn}</div>
                      <div className="text-[11px] skin-text-subtle">{lang === 'ar' ? f.nameEn : f.nameAr} · <span className="font-mono">{f.code}</span></div>
                    </td>
                    <td className="py-2 px-3 skin-text-muted">{lang === 'ar' ? f.categoryNameAr : f.categoryNameEn}</td>
                    <td className="py-2 px-2 text-end font-mono-num font-semibold skin-text">{f.calories}</td>
                    <td className="py-2 px-2 text-end font-mono-num">{f.protein}</td>
                    <td className="py-2 px-2 text-end font-mono-num">{f.carbs}</td>
                    <td className="py-2 px-2 text-end font-mono-num">{f.fat}</td>
                    <td className="py-2 px-2 text-end font-mono-num skin-text-muted">{f.sodium}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Nutrient & Citation Inspector */}
        <div className="lg:col-span-4 skin-bg-surface border skin-border rounded-lg p-5 space-y-4 h-fit">
          {!selectedFood ? (
            <div className="text-xs skin-text-subtle py-12 text-center">
              {lang === 'ar' ? 'اختر أي صنف غذائي لعرض كافة العناصر الغذائية والمصدر العلمي.' : 'Select any food item to inspect full nutrient breakdown and scientific citation.'}
            </div>
          ) : (
            <>
              <div className="border-b skin-border pb-3">
                <div className="text-xs skin-text-subtle font-mono">{selectedFood.code} · {selectedFood.exchangeGroup}</div>
                <h3 className="text-base font-bold skin-text">{selectedFood.nameAr}</h3>
                <div className="text-xs skin-text-muted">{selectedFood.nameEn}</div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ['Calories', `${selectedFood.calories} kcal`],
                  ['Protein', `${selectedFood.protein} g`],
                  ['Carbs', `${selectedFood.carbs} g`],
                  ['Total Fat', `${selectedFood.fat} g`],
                  ['Saturated Fat', `${selectedFood.saturatedFat} g`],
                  ['Fiber', `${selectedFood.fiber} g`],
                  ['Sugar', `${selectedFood.sugar} g`],
                  ['Sodium', `${selectedFood.sodium} mg`],
                  ['Potassium', `${selectedFood.potassium} mg`],
                  ['Calcium', `${selectedFood.calcium} mg`],
                  ['Iron', `${selectedFood.iron} mg`],
                  ['Edible Portion', `${selectedFood.ediblePortionPct}%`],
                ].map(([label, val]) => (
                  <div key={label} className="p-2 rounded skin-bg-surface-alt border skin-border flex justify-between">
                    <span className="skin-text-subtle">{label}</span>
                    <span className="font-mono-num font-semibold skin-text" dir="ltr">{val}</span>
                  </div>
                ))}
              </div>
              <div className="text-xs pt-3 border-t skin-border space-y-1">
                <div><span className="skin-text-subtle">{lang === 'ar' ? 'حجم الحصة:' : 'Serving:'}</span> {lang === 'ar' ? selectedFood.servingLabelAr : selectedFood.servingLabelEn}</div>
                <div><span className="skin-text-subtle">{lang === 'ar' ? 'الحساسية:' : 'Allergens:'}</span> {selectedFood.allergens.length > 0 ? selectedFood.allergens.join(', ') : (lang === 'ar' ? 'لا يوجد' : 'None listed')}</div>
                <div><span className="skin-text-subtle">{lang === 'ar' ? 'المصدر العلمي:' : 'Source:'}</span> {selectedFood.source}</div>
                <div className="font-mono text-[11px] skin-accent-text">{selectedFood.sourceRef} · {lang === 'ar' ? 'تحديث:' : 'Updated:'} {selectedFood.updatedAt}</div>
              </div>
            </>
          )}
        </div>
      </div>

      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="skin-bg-surface border skin-border rounded-xl w-full max-w-xl p-6">
            <div className="flex justify-between items-center pb-3 mb-4 border-b skin-border">
              <h3 className="text-sm font-semibold skin-text">{lang === 'ar' ? 'إضافة صنف غذائي موثق' : 'Add Verified Custom Food (per 100g)'}</h3>
              <button type="button" onClick={() => setAddOpen(false)} className="p-1 skin-text-muted cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleAdd} className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الاسم بالعربية *' : 'Arabic Name *'}</label>
                <input required value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الاسم بالإنجليزية *' : 'English Name *'}</label>
                <input required value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الفئة' : 'Category'}</label>
                <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  {categories.map((c) => <option key={c.id} value={c.id}>{lang === 'ar' ? c.name_ar : c.name_en}</option>)}
                </select>
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">Calories (kcal)</label>
                <input type="number" step="0.1" value={form.calories} onChange={(e) => setForm({ ...form, calories: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              {(['protein', 'carbs', 'fat', 'fiber', 'sodium', 'potassium', 'calcium', 'iron'] as const).map((k) => (
                <div key={k}>
                  <label className="block skin-text-subtle mb-1 capitalize">{k}</label>
                  <input type="number" step="0.1" value={form[k]} onChange={(e) => setForm({ ...form, [k]: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
                </div>
              ))}
              <div className="col-span-2">
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'المصدر / المرجع' : 'Data Source / Citation'}</label>
                <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div className="col-span-2 flex justify-end gap-2 pt-3 border-t skin-border">
                <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-1.5 rounded border skin-border cursor-pointer">{lang === 'ar' ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="px-4 py-1.5 rounded skin-accent-bg font-medium cursor-pointer">{lang === 'ar' ? 'حفظ الصنف' : 'Save Food'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
