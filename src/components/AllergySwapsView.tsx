import React, { useMemo, useState } from 'react';
import { ShieldAlert, Printer, ArrowRight } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { ALLERGEN_LABELS, ALLERGY_SWAPS, type AllergenGroup } from '../../shared/allergySwaps.ts';

export const AllergySwapsView: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [filter, setFilter] = useState<AllergenGroup | 'all'>('all');

  const visible = useMemo(
    () => (filter === 'all' ? ALLERGY_SWAPS : ALLERGY_SWAPS.filter((i) => i.allergen === filter)),
    [filter],
  );

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <ShieldAlert className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'مصفوفة بدائل الحساسية وعدم التحمل الغذائي' : 'Allergy & Intolerance Nutrient-Matched Swaps'}</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isAr ? 'طباعة المصفوفة A4' : 'Print Card A4'}</span>
        </button>
      </div>

      <div className="no-print flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3 py-1 rounded text-xs font-semibold border cursor-pointer ${
            filter === 'all' ? 'skin-accent-bg border-transparent' : 'skin-bg-surface skin-border skin-text'
          }`}
        >
          {isAr ? 'الكل' : 'All'}
        </button>
        {(Object.keys(ALLERGEN_LABELS) as AllergenGroup[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={`px-3 py-1 rounded text-xs font-semibold border cursor-pointer ${
              filter === k ? 'skin-accent-bg border-transparent' : 'skin-bg-surface skin-border skin-text'
            }`}
          >
            {ALLERGEN_LABELS[k][lang]}
          </button>
        ))}
      </div>

      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
        <div className="border-b border-slate-300 pb-3">
          <h2 className="text-lg font-bold text-slate-900">
            {isAr ? 'دليل الاستبدال الغذائي المتوازن للحساسية' : 'Balanced Allergy Substitution Guide'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {isAr ? 'بدائل عملية تحفظ البروتين والكالسيوم والألياف عند تجنب المسبب' : 'Practical swaps preserving protein, calcium, and fiber safely'}
          </p>
        </div>

        <div className="space-y-2.5">
          {visible.map((item) => (
            <div key={item.id} className="border border-slate-200 rounded-md p-3.5 space-y-2">
              <div className="text-[10px] font-bold px-2 py-0.5 inline-block rounded bg-slate-100 text-slate-700">
                {ALLERGEN_LABELS[item.allergen][lang]}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-11 gap-2 items-center text-xs">
                <div className="md:col-span-5 rounded border border-rose-200 bg-rose-50/60 p-2.5 font-semibold text-rose-900">
                  {isAr ? item.avoidAr : item.avoidEn}
                </div>
                <div className="hidden md:flex md:col-span-1 justify-center text-emerald-700">
                  <ArrowRight className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
                </div>
                <div className="md:col-span-5 rounded border border-emerald-200 bg-emerald-50/60 p-2.5 font-semibold text-emerald-900">
                  {isAr ? item.swapAr : item.swapEn}
                </div>
              </div>
              <div className="text-[11px] text-slate-600">{isAr ? item.nutrientNoteAr : item.nutrientNoteEn}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
