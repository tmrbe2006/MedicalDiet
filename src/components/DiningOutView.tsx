import React, { useMemo, useState } from 'react';
import { UtensilsCrossed, Printer, ArrowRight } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { DINING_OUT_SWAPS } from '../../shared/diningOutGuide.ts';

export const DiningOutView: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = useMemo(
    () => Array.from(new Set(DINING_OUT_SWAPS.map((s) => (isAr ? s.categoryAr : s.categoryEn)))),
    [isAr],
  );

  const visible = useMemo(
    () =>
      selectedCategory === 'all'
        ? DINING_OUT_SWAPS
        : DINING_OUT_SWAPS.filter((s) => (isAr ? s.categoryAr : s.categoryEn) === selectedCategory),
    [selectedCategory, isAr],
  );

  const totalSavedKcal = visible.reduce((s, r) => s + (r.usualKcal - r.smartKcal), 0);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <UtensilsCrossed className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'دليل البدائل الذكية للمطاعم والأكل بالخارج' : 'Smart Dining-Out & Restaurant Swap Guide'}</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
          >
            <option value="all">{isAr ? 'كل التصنيفات' : 'All Categories'}</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة الدليل A4' : 'Print Guide A4'}</span>
          </button>
        </div>
      </div>

      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isAr ? 'بدائل المطاعم الأخف سعرات وصوديوم' : 'Lower-Calorie, Lower-Sodium Restaurant Swaps'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {isAr ? 'إرشاد عملي للمريض للحفاظ على التقدم خارج المنزل دون حرمان' : 'Practical dining-out playbook to protect progress without restriction'}
            </p>
          </div>
          <div className="text-xs font-mono-num text-emerald-700 font-bold">
            {isAr ? `إجمالي التوفير المحتمل: -${totalSavedKcal} سعرة` : `Potential savings: -${totalSavedKcal} kcal`}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {visible.map((item) => {
            const savedKcal = item.usualKcal - item.smartKcal;
            const savedSodium = item.usualSodium - item.smartSodium;
            return (
              <div key={item.id} className="border border-slate-200 rounded-md p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {isAr ? item.categoryAr : item.categoryEn}
                  </span>
                  <span className="text-xs font-bold font-mono-num text-emerald-700">
                    -{savedKcal} kcal · -{savedSodium} mg Na
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-11 gap-2 items-center text-xs">
                  <div className="md:col-span-5 border border-rose-200 bg-rose-50/60 rounded p-2.5">
                    <div className="text-[10px] font-bold text-rose-700 mb-0.5">{isAr ? 'الطلب المعتاد' : 'Usual Order'}</div>
                    <div className="font-semibold text-slate-900">{isAr ? item.usualAr : item.usualEn}</div>
                    <div className="font-mono-num text-[11px] text-slate-600 mt-1">
                      {item.usualKcal} kcal · P {item.usualProtein}g · Na {item.usualSodium}mg
                    </div>
                  </div>
                  <div className="hidden md:flex md:col-span-1 justify-center text-emerald-700">
                    <ArrowRight className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
                  </div>
                  <div className="md:col-span-5 border border-emerald-200 bg-emerald-50/60 rounded p-2.5">
                    <div className="text-[10px] font-bold text-emerald-700 mb-0.5">{isAr ? 'البديل الذكي' : 'Smart Swap'}</div>
                    <div className="font-semibold text-slate-900">{isAr ? item.smartAr : item.smartEn}</div>
                    <div className="font-mono-num text-[11px] text-slate-700 mt-1">
                      {item.smartKcal} kcal · P {item.smartProtein}g · Na {item.smartSodium}mg
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-600 pt-1">
                  <strong>{isAr ? 'نصيحة:' : 'Tip:'}</strong> {isAr ? item.tipAr : item.tipEn}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
