import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Utensils, Plus, Trash2, Save, ClipboardList, CheckCircle2, AlertTriangle, Search } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord, FoodItemDto } from '../types.ts';
import {
  sumRecallItems,
  calculateRecallGaps,
  evaluateFfq,
  FFQ_ITEMS,
  type RecallItem,
  type RecallTargets,
  type FfqFrequency,
} from '../../shared/dietaryRecall.ts';
import { apiFetch } from '../api.ts';

interface SavedRecallDto {
  id: string;
  patientId: string;
  recallDate: string;
  items: RecallItem[];
  totals: RecallTargets;
  targets: RecallTargets;
  ffq: Record<string, FfqFrequency>;
  ffqScore: number;
  notes: string;
  createdBy: string;
}

interface Props {
  lang: Lang;
  selectedPatient: PatientRecord | null;
  initialKcal: number;
}

export const DietaryRecallView: React.FC<Props> = ({ lang, selectedPatient, initialKcal }) => {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<'recall' | 'ffq'>('recall');
  const [foods, setFoods] = useState<FoodItemDto[]>([]);
  const [search, setSearch] = useState('');
  const [activeSlot, setActiveSlot] = useState<RecallItem['mealSlot']>('breakfast');
  const [recallDate, setRecallDate] = useState(new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState<RecallItem[]>([]);
  const [notes, setNotes] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [history, setHistory] = useState<SavedRecallDto[]>([]);

  const [targets, setTargets] = useState<RecallTargets>({
    calories: initialKcal || 1850,
    proteinG: 95,
    carbsG: 210,
    fatG: 62,
    fiberG: 28,
    sodiumMg: 2300,
    potassiumMg: 3400,
    calciumMg: 1000,
    ironMg: 14,
  });

  const [ffq, setFfq] = useState<Record<string, FfqFrequency>>({
    vegetables: 'daily',
    fruits: 'weekly_3_5',
    legumes: 'weekly_1_2',
    whole_grains: 'weekly_3_5',
    fish: 'weekly_1_2',
    olive_nuts: 'weekly_3_5',
    dairy: 'daily',
    red_processed_meat: 'weekly_1_2',
    sugary_drinks: 'weekly_1_2',
    ultra_processed: 'weekly_1_2',
  });

  useEffect(() => {
    apiFetch<FoodItemDto[]>('/api/foods').then(setFoods).catch(() => setFoods([]));
  }, []);

  useEffect(() => {
    if (initialKcal > 0) {
      setTargets((prev) => ({
        ...prev,
        calories: initialKcal,
        proteinG: Math.round((initialKcal * 0.2) / 4),
        carbsG: Math.round((initialKcal * 0.5) / 4),
        fatG: Math.round((initialKcal * 0.3) / 9),
      }));
    }
  }, [initialKcal]);

  const loadHistory = useCallback(() => {
    if (!selectedPatient) {
      setHistory([]);
      return;
    }
    apiFetch<SavedRecallDto[]>(`/api/recalls/${selectedPatient.id}`).then(setHistory).catch(() => setHistory([]));
  }, [selectedPatient]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return foods.slice(0, 40);
    return foods.filter((f) => f.nameAr.toLowerCase().includes(q) || f.nameEn.toLowerCase().includes(q)).slice(0, 40);
  }, [foods, search]);

  const addFood = (f: FoodItemDto) => {
    const q = f.servingSizeG || 100;
    const m = q / 100;
    setItems((prev) => [
      ...prev,
      {
        uid: `rc_${Math.random().toString(36).slice(2, 9)}`,
        mealSlot: activeSlot,
        foodCode: f.code,
        nameAr: f.nameAr,
        nameEn: f.nameEn,
        quantityG: q,
        calories: Math.round(f.calories * m),
        protein: +(f.protein * m).toFixed(1),
        carbs: +(f.carbs * m).toFixed(1),
        fat: +(f.fat * m).toFixed(1),
        fiber: +(f.fiber * m).toFixed(1),
        sodium: Math.round(f.sodium * m),
        potassium: Math.round(f.potassium * m),
        calcium: Math.round(f.calcium * m),
        iron: +(f.iron * m).toFixed(1),
      },
    ]);
  };

  const updateQty = (uid: string, grams: number) => {
    const g = Math.max(0, grams);
    setItems((prev) =>
      prev.map((it) => {
        if (it.uid !== uid) return it;
        const ref = foods.find((f) => f.code === it.foodCode);
        if (!ref) return { ...it, quantityG: g };
        const m = g / 100;
        return {
          ...it,
          quantityG: g,
          calories: Math.round(ref.calories * m),
          protein: +(ref.protein * m).toFixed(1),
          carbs: +(ref.carbs * m).toFixed(1),
          fat: +(ref.fat * m).toFixed(1),
          fiber: +(ref.fiber * m).toFixed(1),
          sodium: Math.round(ref.sodium * m),
          potassium: Math.round(ref.potassium * m),
          calcium: Math.round(ref.calcium * m),
          iron: +(ref.iron * m).toFixed(1),
        };
      }),
    );
  };

  const removeItem = (uid: string) => setItems((prev) => prev.filter((i) => i.uid !== uid));

  const totals = useMemo(() => sumRecallItems(items), [items]);
  const gaps = useMemo(() => calculateRecallGaps(totals, targets), [totals, targets]);
  const ffqResult = useMemo(() => evaluateFfq(ffq), [ffq]);

  const handleSave = async () => {
    if (!selectedPatient) {
      setSavedMsg(isAr ? 'اختر مريضاً أولاً من الشريط العلوي.' : 'Select a patient first.');
      return;
    }
    await apiFetch('/api/recalls', {
      method: 'POST',
      body: JSON.stringify({
        patientId: selectedPatient.id,
        recallDate,
        items,
        totals,
        targets,
        ffq,
        ffqScore: ffqResult.score,
        notes,
      }),
    });
    setSavedMsg(isAr ? 'تم حفظ الاستدعاء الغذائي وFFQ في ملف المريض ✓' : 'Saved 24h recall & FFQ to patient chart ✓');
    loadHistory();
    setTimeout(() => setSavedMsg(''), 3500);
  };

  const loadSaved = (r: SavedRecallDto) => {
    setRecallDate(r.recallDate);
    setItems(Array.isArray(r.items) ? r.items : []);
    if (r.targets && r.targets.calories) setTargets(r.targets);
    if (r.ffq && Object.keys(r.ffq).length > 0) setFfq(r.ffq);
    setNotes(r.notes || '');
  };

  const delSaved = async (id: string) => {
    await apiFetch(`/api/recalls/${id}`, { method: 'DELETE' });
    loadHistory();
  };

  const slotLabel = (s: RecallItem['mealSlot']) => {
    const map = {
      breakfast: { ar: 'الإفطار', en: 'Breakfast' },
      lunch: { ar: 'الغداء', en: 'Lunch' },
      dinner: { ar: 'العشاء', en: 'Dinner' },
      snack: { ar: 'سناك', en: 'Snack' },
    };
    return map[s][lang];
  };

  const freqOptions: Array<{ value: FfqFrequency; ar: string; en: string }> = [
    { value: 'never', ar: 'نادراً / لا يتناول', en: 'Never / Rarely' },
    { value: 'weekly_1_2', ar: '1–2 مرة أسبوعياً', en: '1–2x / week' },
    { value: 'weekly_3_5', ar: '3–5 مرات أسبوعياً', en: '3–5x / week' },
    { value: 'daily', ar: 'مرة يومياً', en: 'Daily' },
    { value: 'multi_daily', ar: 'مرتين أو أكثر يومياً', en: '2+ / day' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold skin-text flex items-center gap-2">
            <Utensils className="w-5 h-5 skin-accent-text" />
            {isAr ? 'الاستدعاء الغذائي 24 ساعة وتحليل الفجوة التغذوية وFFQ' : '24-Hour Dietary Recall, Gap Analysis & FFQ'}
          </h1>
          <p className="text-xs skin-text-subtle mt-0.5">
            {isAr
              ? 'قارن ما تناوله المريض فعلياً مع احتياجه المستهدف واكتشف الفجوات في السعرات والبروتين والألياف والمعادن.'
              : 'Compare actual intake vs daily targets across energy, protein, fiber, and key minerals.'}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border skin-border p-0.5 skin-bg-surface text-xs">
            <button type="button" onClick={() => setTab('recall')} className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${tab === 'recall' ? 'skin-accent-bg' : 'skin-text-muted'}`}>
              {isAr ? 'استدعاء 24 ساعة' : '24h Recall'}
            </button>
            <button type="button" onClick={() => setTab('ffq')} className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${tab === 'ffq' ? 'skin-accent-bg' : 'skin-text-muted'}`}>
              {isAr ? `تكرار الطعام FFQ (${ffqResult.score}%)` : `FFQ (${ffqResult.score}%)`}
            </button>
          </div>
          <input type="date" value={recallDate} onChange={(e) => setRecallDate(e.target.value)} className="px-2.5 py-1.5 text-xs rounded-lg border skin-border skin-bg-surface skin-text" />
          <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg skin-accent-bg text-xs font-semibold cursor-pointer">
            <Save className="w-3.5 h-3.5" /> {isAr ? 'حفظ في ملف المريض' : 'Save to Chart'}
          </button>
        </div>
      </div>

      {savedMsg && (
        <div className="no-print p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {savedMsg}
        </div>
      )}

      {tab === 'recall' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Food picker */}
          <div className="no-print lg:col-span-4 skin-bg-surface border skin-border rounded-xl p-3 space-y-2.5 max-h-[540px] flex flex-col">
            <div className="flex gap-1 text-[11px]">
              {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((sl) => (
                <button
                  key={sl}
                  type="button"
                  onClick={() => setActiveSlot(sl)}
                  className={`flex-1 py-1 rounded border cursor-pointer ${activeSlot === sl ? 'skin-accent-bg skin-accent-border font-semibold' : 'skin-border skin-text-muted'}`}
                >
                  {slotLabel(sl)}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 skin-text-subtle absolute top-1/2 -translate-y-1/2 start-2.5" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={isAr ? 'ابحث لإضافة ما أكله المريض...' : 'Search consumed food...'} className="w-full ps-8 pe-2 py-1.5 text-xs rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div className="overflow-y-auto divide-y skin-border flex-1">
              {filteredFoods.map((f) => (
                <div key={f.code} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium skin-text truncate">{isAr ? f.nameAr : f.nameEn}</div>
                    <div className="text-[10.5px] skin-text-subtle font-mono-num">{f.calories} kcal / 100g</div>
                  </div>
                  <button type="button" onClick={() => addFood(f)} className="p-1.5 rounded border skin-border hover:skin-accent-bg cursor-pointer shrink-0">
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Consumed log + gap analysis */}
          <div className="lg:col-span-8 space-y-4">
            <div className="skin-bg-surface border skin-border rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold skin-text">{isAr ? 'الأصناف المتناولة خلال 24 ساعة' : 'Consumed Foods (Last 24h)'}</h2>
                <span className="text-xs font-mono-num skin-accent-text font-bold">{totals.calories} kcal</span>
              </div>
              {items.length === 0 ? (
                <div className="py-6 text-center text-xs skin-text-subtle border border-dashed skin-border rounded-lg">
                  {isAr ? 'أضف الأطعمة التي تناولها المريض من القائمة الجانبية لحساب الفجوة التغذوية تلقائياً.' : 'Add consumed foods from the left list to calculate nutrient gaps.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b skin-border skin-text-subtle">
                        <th className="py-1.5 text-start">{isAr ? 'الوجبة' : 'Meal'}</th>
                        <th className="py-1.5 text-start">{isAr ? 'الصنف' : 'Item'}</th>
                        <th className="py-1.5 text-end">{isAr ? 'الكمية (جم)' : 'g'}</th>
                        <th className="py-1.5 text-end">kcal</th>
                        <th className="py-1.5 text-end">P / C / F</th>
                        <th className="py-1.5 text-end no-print"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((it) => (
                        <tr key={it.uid} className="border-b skin-border last:border-b-0">
                          <td className="py-1.5 skin-text-muted">{slotLabel(it.mealSlot)}</td>
                          <td className="py-1.5 font-medium skin-text">{isAr ? it.nameAr : it.nameEn}</td>
                          <td className="py-1.5 text-end">
                            <input type="number" min={5} step="5" value={it.quantityG} onChange={(e) => updateQty(it.uid, Number(e.target.value))} className="w-16 text-end px-1.5 py-0.5 rounded border skin-border skin-bg-surface font-mono-num" />
                          </td>
                          <td className="py-1.5 text-end font-mono-num font-semibold">{it.calories}</td>
                          <td className="py-1.5 text-end font-mono-num skin-text-muted">{it.protein} / {it.carbs} / {it.fat}</td>
                          <td className="py-1.5 text-end no-print">
                            <button type="button" onClick={() => removeItem(it.uid)} className="p-1 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Gap Analysis Bars */}
            <div className="skin-bg-surface border skin-border rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold skin-text">{isAr ? 'تحليل الفجوة: المتناول الفعلي مقابل الاحتياج المستهدف' : 'Intake vs Target Gap Analysis'}</h2>
                <div className="no-print flex items-center gap-2 text-xs">
                  <span className="skin-text-subtle">{isAr ? 'الهدف (kcal):' : 'Target kcal:'}</span>
                  <input type="number" step="50" value={targets.calories} onChange={(e) => setTargets((t) => ({ ...t, calories: Math.max(800, Number(e.target.value) || 1800) }))} className="w-20 px-2 py-1 rounded border skin-border skin-bg-surface font-mono-num" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {gaps.map((g) => {
                  const barColor = g.status === 'low' ? '#d97706' : g.status === 'high' ? '#dc2626' : '#059669';
                  return (
                    <div key={g.key} className="p-2.5 rounded-lg border skin-border space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold skin-text">{isAr ? g.labelAr : g.labelEn}</span>
                        <span className="font-mono-num font-bold" style={{ color: barColor }}>{g.pctOfTarget}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full transition-all" style={{ width: `${Math.min(100, g.pctOfTarget)}%`, backgroundColor: barColor }} />
                      </div>
                      <div className="flex items-center justify-between text-[10.5px] font-mono-num skin-text-subtle">
                        <span>{g.actual} / {g.target} {g.unit}</span>
                        <span>{g.delta > 0 ? `+${g.delta}` : g.delta}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'ffq' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 skin-bg-surface border skin-border rounded-xl p-4 space-y-2.5">
            <h2 className="text-sm font-bold skin-text mb-2">{isAr ? 'استبيان تكرار الطعام (Food Frequency Questionnaire)' : 'Food Frequency Questionnaire (10 Groups)'}</h2>
            <div className="space-y-2">
              {FFQ_ITEMS.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border skin-border text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${item.direction === 'protective' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    <span className="font-medium skin-text">{isAr ? item.labelAr : item.labelEn}</span>
                  </div>
                  <select
                    value={ffq[item.id] ?? 'weekly_1_2'}
                    onChange={(e) => setFfq((prev) => ({ ...prev, [item.id]: e.target.value as FfqFrequency }))}
                    className="px-2.5 py-1 rounded border skin-border skin-bg-surface skin-text"
                  >
                    {freqOptions.map((o) => <option key={o.value} value={o.value}>{isAr ? o.ar : o.en}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <div className="skin-bg-surface border skin-border rounded-xl p-4 space-y-3">
              <div className="text-xs skin-text-subtle">{isAr ? 'مؤشر جودة النمط الغذائي' : 'Diet Quality Score'}</div>
              <div className="text-4xl font-extrabold font-mono-num skin-text">{ffqResult.score}%</div>
              <div className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border ${
                ffqResult.tone === 'emerald'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                  : ffqResult.tone === 'amber'
                    ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                    : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
              }`}>
                {isAr ? ffqResult.tierAr : ffqResult.tierEn}
              </div>
              {(isAr ? ffqResult.redFlagsAr : ffqResult.redFlagsEn).length > 0 && (
                <div className="space-y-1.5 pt-2 border-t skin-border">
                  <div className="text-[11px] font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> {isAr ? 'مؤشرات تستدعي الانتباه:' : 'Flags:'}
                  </div>
                  {(isAr ? ffqResult.redFlagsAr : ffqResult.redFlagsEn).map((rf, i) => (
                    <div key={i} className="text-xs skin-text-muted">• {rf}</div>
                  ))}
                </div>
              )}
            </div>
            <div className="skin-bg-surface border skin-border rounded-xl p-4 space-y-2 text-xs">
              <label className="font-semibold skin-text block">{isAr ? 'ملاحظات الأخصائي' : 'Clinician Notes'}</label>
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
          </div>
        </div>
      )}

      {/* Saved History */}
      {selectedPatient && history.length > 0 && (
        <div className="skin-bg-surface border skin-border rounded-xl p-4 space-y-2 text-xs">
          <div className="font-bold skin-text flex items-center gap-1.5">
            <ClipboardList className="w-4 h-4 skin-accent-text" />
            {isAr ? `السجلات المحفوظة لـ ${selectedPatient.full_name}` : `Saved Recalls for ${selectedPatient.full_name}`}
          </div>
          <div className="divide-y skin-border">
            {history.map((h) => (
              <div key={h.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono-num font-bold skin-text">{h.recallDate}</span>
                  <span className="ms-2 skin-text-muted">{h.totals?.calories ?? 0} kcal · FFQ {h.ffqScore}% · {Array.isArray(h.items) ? h.items.length : 0} {isAr ? 'أصناف' : 'items'}</span>
                </div>
                <div className="no-print flex items-center gap-2">
                  <button type="button" onClick={() => loadSaved(h)} className="px-2.5 py-1 rounded border skin-border skin-accent-text cursor-pointer">{isAr ? 'تحميل' : 'Load'}</button>
                  <button type="button" onClick={() => delSaved(h.id)} className="p-1 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
