import React, { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { EXCHANGE_GROUPS, calculateExchangeTotals } from '../../shared/exchangeSystem.ts';

interface ExchangeSystemViewProps {
  lang: Lang;
}

export const ExchangeSystemView: React.FC<ExchangeSystemViewProps> = ({ lang }) => {
  const [counts, setCounts] = useState<Record<string, number>>({
    milk_skim: 2,
    vegetable: 3,
    fruit: 2,
    starch: 6,
    meat_lean: 6,
    meat_medium: 1,
    fat: 3,
  });

  const [swapGroupId, setSwapGroupId] = useState('starch');
  const [swapExchanges, setSwapExchanges] = useState(2);

  const totals = calculateExchangeTotals(counts);
  const swapGroup = EXCHANGE_GROUPS.find((g) => g.id === swapGroupId) ?? EXCHANGE_GROUPS[0];

  return (
    <div className="space-y-5">
      <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold skin-text">
              {lang === 'ar' ? 'نظام البدائل الغذائية (Food Exchange Planner)' : 'Clinical Food Exchange System'}
            </h2>
            <p className="text-xs skin-text-subtle">
              AND / ADA "Choose Your Foods: Food Lists for Diabetes" (2019/2023 Revision)
            </p>
          </div>
          <div className="flex items-center gap-4 font-mono-num text-xs">
            <span className="font-bold skin-accent-text">{totals.calories} kcal</span>
            <span>P: {totals.proteinG}g</span>
            <span>C: {totals.carbsG}g</span>
            <span>F: {totals.fatG}g</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                <th className="py-2.5 px-3 text-start font-medium">{lang === 'ar' ? 'مجموعة البديل' : 'Exchange Group'}</th>
                <th className="py-2.5 px-3 text-center font-medium">{lang === 'ar' ? 'عدد الحصص' : 'Exchanges'}</th>
                <th className="py-2.5 px-3 text-end font-medium">{lang === 'ar' ? 'كارب (جم)' : 'Carbs (g)'}</th>
                <th className="py-2.5 px-3 text-end font-medium">{lang === 'ar' ? 'بروتين (جم)' : 'Protein (g)'}</th>
                <th className="py-2.5 px-3 text-end font-medium">{lang === 'ar' ? 'دهون (جم)' : 'Fat (g)'}</th>
                <th className="py-2.5 px-3 text-end font-medium">{lang === 'ar' ? 'السعرات' : 'kcal'}</th>
              </tr>
            </thead>
            <tbody>
              {EXCHANGE_GROUPS.map((g) => {
                const qty = counts[g.id] ?? 0;
                return (
                  <tr key={g.id} className="border-b skin-border last:border-b-0">
                    <td className="py-2.5 px-3 font-medium skin-text">{lang === 'ar' ? g.nameAr : g.nameEn}</td>
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="number"
                        min={0}
                        max={30}
                        step="0.5"
                        value={qty}
                        onChange={(e) => setCounts({ ...counts, [g.id]: Math.max(0, Number(e.target.value)) })}
                        className="w-16 text-center px-2 py-1 rounded border skin-border skin-bg-surface skin-text font-mono-num"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-end font-mono-num">{g.carbsG * qty}</td>
                    <td className="py-2.5 px-3 text-end font-mono-num">{g.proteinG * qty}</td>
                    <td className="py-2.5 px-3 text-end font-mono-num">{g.fatG * qty}</td>
                    <td className="py-2.5 px-3 text-end font-mono-num font-semibold skin-text">{g.calories * qty}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Exchange Equivalence & Gram Converter */}
      <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 skin-accent-text" />
            <h3 className="text-sm font-semibold skin-text">
              {lang === 'ar' ? 'تحويل البدائل إلى جرامات واستبدال الأصناف' : 'Exchange-to-Grams Converter & Substitutions'}
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <select value={swapGroupId} onChange={(e) => setSwapGroupId(e.target.value)} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              {EXCHANGE_GROUPS.map((g) => (
                <option key={g.id} value={g.id}>{lang === 'ar' ? g.nameAr : g.nameEn}</option>
              ))}
            </select>
            <input
              type="number"
              min={0.5}
              step="0.5"
              max={15}
              value={swapExchanges}
              onChange={(e) => setSwapExchanges(Math.max(0.5, Number(e.target.value)))}
              className="w-20 px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num"
            />
            <span className="skin-text-subtle">{lang === 'ar' ? 'بديل/حصص' : 'exchanges'}</span>
          </div>
        </div>

        <div className="text-xs skin-text-muted">
          {lang === 'ar'
            ? `القيمة المكافئة لـ ${swapExchanges} حصة: ${swapGroup.calories * swapExchanges} سعرة · كارب ${swapGroup.carbsG * swapExchanges} جم · بروتين ${swapGroup.proteinG * swapExchanges} جم · دهون ${swapGroup.fatG * swapExchanges} جم`
            : `Equivalent for ${swapExchanges} exchanges: ${swapGroup.calories * swapExchanges} kcal · ${swapGroup.carbsG * swapExchanges}g C · ${swapGroup.proteinG * swapExchanges}g P · ${swapGroup.fatG * swapExchanges}g F`}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {swapGroup.examples.map((ex, i) => (
            <div key={i} className="p-3 rounded-lg skin-bg-surface-alt border skin-border">
              <div className="font-semibold skin-text">{lang === 'ar' ? ex.nameAr : ex.nameEn}</div>
              <div className="font-mono-num text-base font-bold skin-accent-text mt-1">
                {Math.round(ex.gramsPerExchange * swapExchanges)} g
              </div>
              <div className="skin-text-subtle mt-0.5">
                {lang === 'ar' ? `الحصة الواحدة: ${ex.measureAr}` : `1 exchange = ${ex.measureEn}`}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
