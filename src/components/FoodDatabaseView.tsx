import React, { useEffect, useState } from 'react';
import { Search, Plus, X, Globe2, Upload, Download } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { FOOD_COUNTRIES } from '../../shared/foodData.ts';
import { parseCsvRows, buildCsvDocument } from '../../shared/csvHelper.ts';
import type { FoodItemDto } from '../types.ts';
import { apiFetch } from '../api.ts';

interface FoodDatabaseViewProps {
  lang: Lang;
}

export const FoodDatabaseView: React.FC<FoodDatabaseViewProps> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [categories, setCategories] = useState<Array<{ id: string; name_en: string; name_ar: string }>>([]);
  const [foods, setFoods] = useState<FoodItemDto[]>([]);
  const [catFilter, setCatFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItemDto | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importMsg, setImportMsg] = useState('');
  const [form, setForm] = useState({
    nameAr: '', nameEn: '', categoryId: 'egyptian', calories: 100, protein: 5, carbs: 15, fat: 2,
    saturatedFat: 0.5, fiber: 2, sugar: 1, sodium: 100, potassium: 150, calcium: 20, iron: 1,
    servingSizeG: 100, source: 'Clinic Verified Entry', sourceRef: '',
    countries: ['EG', 'SA', 'INTL'] as string[],
  });

  const loadFoods = () => {
    apiFetch<FoodItemDto[]>(
      `/api/foods?category=${encodeURIComponent(catFilter)}&country=${encodeURIComponent(countryFilter)}&q=${encodeURIComponent(search)}`
    ).then(setFoods);
  };

  useEffect(() => {
    apiFetch<Array<{ id: string; name_en: string; name_ar: string }>>('/api/foods/categories').then(setCategories);
  }, []);

  useEffect(() => {
    loadFoods();
  }, [catFilter, countryFilter, search]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/foods', { method: 'POST', body: JSON.stringify(form) });
    setAddOpen(false);
    loadFoods();
  };

  const toggleFormCountry = (code: string) => {
    setForm((prev) => ({
      ...prev,
      countries: prev.countries.includes(code)
        ? prev.countries.filter((c) => c !== code)
        : [...prev.countries, code],
    }));
  };

  const countryLabel = (code: string) => {
    const found = FOOD_COUNTRIES.find((c) => c.code === code);
    return found ? (isAr ? found.ar : found.en) : code;
  };

  return (
    <div className="space-y-4">
      <div className="skin-bg-surface border skin-border rounded-lg p-3 space-y-2.5 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 skin-text-subtle absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isAr ? 'ابحث باسم الطعام بالعربية أو الإنجليزية...' : 'Search Arabic, English, or code...'}
                className="ps-8 pe-3 py-1.5 text-xs rounded-md border skin-border skin-bg-surface skin-text w-64"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-md border skin-border skin-bg-surface skin-text"
            >
              <option value="all">{isAr ? `جميع التصنيفات (${categories.length} فئة)` : `All Categories (${categories.length})`}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{isAr ? c.name_ar : c.name_en}</option>
              ))}
            </select>
            <span className="text-xs font-medium skin-accent-text px-2">
              {foods.length} {isAr ? 'صنف' : 'foods'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const doc = buildCsvDocument(
                  ['code', 'name_ar', 'name_en', 'calories', 'protein', 'carbs', 'fat', 'fiber', 'sodium', 'potassium', 'calcium', 'iron'],
                  foods.map((f) => [f.code, f.nameAr, f.nameEn, f.calories, f.protein, f.carbs, f.fat, f.fiber, f.sodium, f.potassium, f.calcium, f.iron]),
                );
                const blob = new Blob([doc], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'foods-export.csv';
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border skin-border skin-bg-surface skin-text cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => { setImportMsg(''); setImportOpen(true); }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border skin-border skin-bg-surface skin-text cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> {isAr ? 'استيراد CSV' : 'Import CSV'}
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md skin-accent-bg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isAr ? 'إضافة صنف غذائي' : 'Add Custom Food'}
            </button>
          </div>
        </div>

        {/* Country Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t skin-border text-[11px]">
          <Globe2 className="w-3.5 h-3.5 skin-accent-text me-1" />
          <span className="skin-text-subtle me-1">{isAr ? 'التصنيف حسب البلد:' : 'Filter by Country:'}</span>
          <button
            type="button"
            onClick={() => setCountryFilter('all')}
            className={`px-2.5 py-1 rounded border cursor-pointer ${countryFilter === 'all' ? 'skin-accent-bg skin-accent-border' : 'skin-border skin-bg-surface skin-text-muted hover:skin-text'}`}
          >
            {isAr ? 'الكل' : 'All'}
          </button>
          {FOOD_COUNTRIES.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => setCountryFilter(c.code)}
              className={`px-2.5 py-1 rounded border cursor-pointer ${countryFilter === c.code ? 'skin-accent-bg skin-accent-border' : 'skin-border skin-bg-surface skin-text-muted hover:skin-text'}`}
            >
              {isAr ? c.ar : c.en}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 skin-bg-surface border skin-border rounded-lg overflow-hidden">
          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-xs">
              <thead className="sticky top-0 skin-bg-surface-alt border-b skin-border skin-text-subtle">
                <tr>
                  <th className="py-2.5 px-3 text-start font-medium">{isAr ? 'الطعام (لكل 100 جم)' : 'Food (per 100g)'}</th>
                  <th className="py-2.5 px-2 text-start font-medium">{isAr ? 'الفئة / الدول' : 'Category / Countries'}</th>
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
                      <div className="font-medium skin-text">{isAr ? f.nameAr : f.nameEn}</div>
                      <div className="text-[11px] skin-text-subtle">{isAr ? f.nameEn : f.nameAr} · <span className="font-mono">{f.code}</span></div>
                    </td>
                    <td className="py-2 px-2">
                      <div className="skin-text-muted">{isAr ? f.categoryNameAr : f.categoryNameEn}</div>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {f.countries.map((cc) => (
                          <span key={cc} className="text-[10px] px-1 rounded skin-bg-surface-alt border skin-border skin-text-subtle font-mono">
                            {cc}
                          </span>
                        ))}
                      </div>
                    </td>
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
              {isAr ? 'اختر أي صنف غذائي لعرض كافة العناصر الغذائية والدول والمصدر العلمي.' : 'Select any food item to inspect full nutrient breakdown, countries, and scientific citation.'}
            </div>
          ) : (
            <>
              <div className="border-b skin-border pb-3">
                <div className="text-xs skin-text-subtle font-mono">{selectedFood.code} · {selectedFood.exchangeGroup}</div>
                <h3 className="text-base font-bold skin-text">{selectedFood.nameAr}</h3>
                <div className="text-xs skin-text-muted">{selectedFood.nameEn}</div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {selectedFood.countries.map((cc) => (
                    <span key={cc} className="text-[10px] px-1.5 py-0.5 rounded skin-accent-soft skin-accent-text font-medium">
                      {countryLabel(cc)}
                    </span>
                  ))}
                </div>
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
                <div><span className="skin-text-subtle">{isAr ? 'حجم الحصة:' : 'Serving:'}</span> {isAr ? selectedFood.servingLabelAr : selectedFood.servingLabelEn}</div>
                <div><span className="skin-text-subtle">{isAr ? 'الحساسية:' : 'Allergens:'}</span> {selectedFood.allergens.length > 0 ? selectedFood.allergens.join(', ') : (isAr ? 'لا يوجد' : 'None listed')}</div>
                <div><span className="skin-text-subtle">{isAr ? 'المصدر العلمي:' : 'Source:'}</span> {selectedFood.source}</div>
                <div className="font-mono text-[11px] skin-accent-text">{selectedFood.sourceRef} · {isAr ? 'تحديث:' : 'Updated:'} {selectedFood.updatedAt}</div>
              </div>
            </>
          )}
        </div>
      </div>

      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 no-print">
          <div className="skin-bg-surface border skin-border rounded-xl w-full max-w-xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 mb-4 border-b skin-border">
              <h3 className="text-sm font-semibold skin-text">{isAr ? 'إضافة صنف غذائي موثق' : 'Add Verified Custom Food (per 100g)'}</h3>
              <button type="button" onClick={() => setAddOpen(false)} className="p-1 skin-text-muted cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleAdd} className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block skin-text-subtle mb-1">{isAr ? 'الاسم بالعربية *' : 'Arabic Name *'}</label>
                <input required value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{isAr ? 'الاسم بالإنجليزية *' : 'English Name *'}</label>
                <input required value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{isAr ? 'الفئة' : 'Category'}</label>
                <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  {categories.map((c) => <option key={c.id} value={c.id}>{isAr ? c.name_ar : c.name_en}</option>)}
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
                <label className="block skin-text-subtle mb-1">{isAr ? 'الدول المتاح فيها الصنف' : 'Countries'}</label>
                <div className="flex flex-wrap gap-1.5">
                  {FOOD_COUNTRIES.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => toggleFormCountry(c.code)}
                      className={`px-2 py-1 rounded border text-[11px] cursor-pointer ${form.countries.includes(c.code) ? 'skin-accent-bg skin-accent-border' : 'skin-border skin-bg-surface skin-text-muted'}`}
                    >
                      {isAr ? c.ar : c.en}
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-span-2">
                <label className="block skin-text-subtle mb-1">{isAr ? 'المصدر / المرجع' : 'Data Source / Citation'}</label>
                <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div className="col-span-2 flex justify-end gap-2 pt-3 border-t skin-border">
                <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-1.5 rounded border skin-border cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="px-4 py-1.5 rounded skin-accent-bg font-medium cursor-pointer">{isAr ? 'حفظ الصنف' : 'Save Food'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {importOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 no-print">
          <div className="skin-bg-surface border skin-border rounded-xl w-full max-w-xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b skin-border pb-2">
              <h3 className="text-sm font-bold skin-text">{isAr ? 'استيراد أطعمة مخصصة من CSV / Excel' : 'Bulk Import Custom Foods (CSV)'}</h3>
              <button type="button" onClick={() => setImportOpen(false)} className="skin-text-muted cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="skin-text-muted">
              {isAr
                ? 'الأعمدة: name_ar, name_en, calories, protein, carbs, fat, fiber, sodium, potassium, calcium, iron'
                : 'Columns: name_ar, name_en, calories, protein, carbs, fat, fiber, sodium, potassium, calcium, iron'}
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                file.text().then(setCsvText).catch(() => {});
              }}
              className="block w-full text-xs"
            />
            <textarea
              rows={6}
              dir="ltr"
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={`name_ar,name_en,calories,protein,carbs,fat,fiber,sodium,potassium,calcium,iron\nخبز شوفان عيادي,Clinic Oat Bread,240,9,42,4,6,320,180,35,2.1`}
              className="w-full p-2.5 rounded border skin-border skin-bg-surface font-mono text-[11px]"
            />
            {importMsg && <div className="text-xs font-medium skin-accent-text">{importMsg}</div>}
            <div className="flex justify-end gap-2 pt-2 border-t skin-border">
              <button type="button" onClick={() => setImportOpen(false)} className="px-3 py-1.5 rounded border skin-border cursor-pointer">{isAr ? 'إغلاق' : 'Close'}</button>
              <button
                type="button"
                onClick={async () => {
                  const { rows } = parseCsvRows(csvText);
                  const mapped = rows
                    .map((r) => ({
                      nameAr: r.name_ar || r.name_en || '',
                      nameEn: r.name_en || r.name_ar || '',
                      calories: Number(r.calories),
                      protein: Number(r.protein || 0),
                      carbs: Number(r.carbs || 0),
                      fat: Number(r.fat || 0),
                      fiber: Number(r.fiber || 0),
                      sodium: Number(r.sodium || 0),
                      potassium: Number(r.potassium || 0),
                      calcium: Number(r.calcium || 0),
                      iron: Number(r.iron || 0),
                    }))
                    .filter((f) => f.nameAr && Number.isFinite(f.calories));
                  if (mapped.length === 0) {
                    setImportMsg(isAr ? 'لم يتم العثور على أصناف صالحة.' : 'No valid food rows found.');
                    return;
                  }
                  try {
                    const res = await apiFetch<{ inserted: number }>('/api/foods/import', {
                      method: 'POST',
                      body: JSON.stringify({ rows: mapped }),
                    });
                    setImportMsg(isAr ? `تم استيراد ${res.inserted} صنف غذائي بنجاح ✓` : `Imported ${res.inserted} foods ✓`);
                    loadFoods();
                    setTimeout(() => setImportOpen(false), 1200);
                  } catch (err) {
                    setImportMsg((err as Error).message);
                  }
                }}
                className="px-4 py-1.5 rounded skin-accent-bg font-semibold cursor-pointer"
              >
                {isAr ? 'استيراد الآن' : 'Import Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
