import React, { useState, useMemo } from 'react';
import { ArrowLeftRight, Search } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { EXCHANGE_GROUPS, calculateExchangeTotals } from '../../shared/exchangeSystem.ts';

interface ExchangeSystemViewProps {
  lang: Lang;
}

export const ExchangeSystemView: React.FC<ExchangeSystemViewProps> = ({ lang }) => {
  const isAr = lang === 'ar';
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
  const [searchItem, setSearchItem] = useState('');

  const totals = calculateExchangeTotals(counts);
  const swapGroup = EXCHANGE_GROUPS.find((g) => g.id === swapGroupId) ?? EXCHANGE_GROUPS[0];
  const totalItems = useMemo(() => EXCHANGE_GROUPS.reduce((sum, g) => sum + g.examples.length, 0), []);

  const searchMatches = useMemo(() => {
    const q = searchItem.trim().toLowerCase();
    if (!q) return [];
    const out: Array<{ groupAr: string; groupEn: string; nameAr: string; nameEn: string; grams: number; measureAr: string; measureEn: string; kcal: number }> = [];
    for (const g of EXCHANGE_GROUPS) {
      for (const ex of g.examples) {
        if (ex.nameAr.toLowerCase().includes(q) || ex.nameEn.toLowerCase().includes(q) || g.nameAr.toLowerCase().includes(q) || g.nameEn.toLowerCase().includes(q)) {
          out.push({
            groupAr: g.nameAr,
            groupEn: g.nameEn,
            nameAr: ex.nameAr,
            nameEn: ex.nameEn,
            grams: ex.gramsPerExchange,
            measureAr: ex.measureAr,
            measureEn: ex.measureEn,
            kcal: g.calories,
          });
        }
      }
    }
    return out;
  }, [searchItem]);

  return (
    <div className="space-y-5">
      <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold skin-text">
              {isAr
                ? `نظام البدائل الغذائية الموسّع (${EXCHANGE_GROUPS.length} مجموعة · ${totalItems} صنفاً)`
                : `Expanded Food Exchange System (${EXCHANGE_GROUPS.length} groups · ${totalItems} items)`}
            </h2>
            <p className="text-xs skin-text-subtle">
              AND / ADA "Choose Your Foods: Food Lists for Diabetes" (2019/2023 Revision)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono-num text-xs">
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
                <th className="py-2.5 px-3 text-start font-medium">{isAr ? 'مجموعة البديل' : 'Exchange Group'}</th>
                <th className="py-2.5 px-2 text-center font-medium">{isAr ? 'الأصناف' : 'Items'}</th>
                <th className="py-2.5 px-3 text-center font-medium">{isAr ? 'عدد الحصص' : 'Exchanges'}</th>
                <th className="py-2.5 px-3 text-end font-medium">{isAr ? 'كارب (جم)' : 'Carbs (g)'}</th>
                <th className="py-2.5 px-3 text-end font-medium">{isAr ? 'بروتين (جم)' : 'Protein (g)'}</th>
                <th className="py-2.5 px-3 text-end font-medium">{isAr ? 'دهون (جم)' : 'Fat (g)'}</th>
                <th className="py-2.5 px-3 text-end font-medium">{isAr ? 'السعرات' : 'kcal'}</th>
              </tr>
            </thead>
            <tbody>
              {EXCHANGE_GROUPS.map((g) => {
                const qty = counts[g.id] ?? 0;
                return (
                  <tr
                    key={g.id}
                    onClick={() => setSwapGroupId(g.id)}
                    className={`border-b skin-border last:border-b-0 cursor-pointer ${swapGroupId === g.id ? 'skin-accent-soft' : 'hover:skin-bg-surface-alt'}`}
                  >
                    <td className="py-2 px-3 font-medium skin-text">{isAr ? g.nameAr : g.nameEn}</td>
                    <td className="py-2 px-2 text-center font-mono-num skin-text-subtle">{g.examples.length}</td>
                    <td className="py-2 px-3 text-center" onClick={(e) => e.stopPropagation()}>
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
                    <td className="py-2 px-3 text-end font-mono-num">{+(g.carbsG * qty).toFixed(1)}</td>
                    <td className="py-2 px-3 text-end font-mono-num">{+(g.proteinG * qty).toFixed(1)}</td>
                    <td className="py-2 px-3 text-end font-mono-num">{+(g.fatG * qty).toFixed(1)}</td>
                    <td className="py-2 px-3 text-end font-mono-num font-semibold skin-text">{Math.round(g.calories * qty)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Global Search across all 90+ exchange items */}
      <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-3 no-print">
        <div className="relative max-w-md">
          <Search className="w-3.5 h-3.5 skin-text-subtle absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            value={searchItem}
            onChange={(e) => setSearchItem(e.target.value)}
            placeholder={isAr ? 'ابحث عن أي صنف في نظام البدائل (أرز، تمر، فول، زيت...)': 'Search any food across all exchange groups...'}
            className="w-full ps-8 pe-3 py-1.5 text-xs rounded-md border skin-border skin-bg-surface skin-text"
          />
        </div>
        {searchItem.trim() && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
            {searchMatches.length === 0 ? (
              <div className="skin-text-subtle col-span-full py-2">{isAr ? 'لا توجد نتائج مطابقة.' : 'No matching items.'}</div>
            ) : (
              searchMatches.map((m, idx) => (
                <div key={idx} className="p-2.5 rounded border skin-border skin-bg-surface-alt">
                  <div className="text-[10px] skin-accent-text font-medium">{isAr ? m.groupAr : m.groupEn} · {m.kcal} kcal</div>
                  <div className="font-semibold skin-text">{isAr ? m.nameAr : m.nameEn}</div>
                  <div className="skin-text-subtle">{m.grams} g — {isAr ? m.measureAr : m.measureEn}</div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Exchange Equivalence & Gram Converter */}
      <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 skin-accent-text" />
            <h3 className="text-sm font-semibold skin-text">
              {isAr ? 'تحويل البدائل إلى جرامات واستبدال الأصناف' : 'Exchange-to-Grams Converter & Substitutions'}
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <select value={swapGroupId} onChange={(e) => setSwapGroupId(e.target.value)} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              {EXCHANGE_GROUPS.map((g) => (
                <option key={g.id} value={g.id}>{isAr ? g.nameAr : g.nameEn}</option>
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
            <span className="skin-text-subtle">{isAr ? 'بديل/حصص' : 'exchanges'}</span>
          </div>
        </div>

        <div className="text-xs skin-text-muted">
          {isAr
            ? `القيمة المكافئة لـ ${swapExchanges} حصة: ${Math.round(swapGroup.calories * swapExchanges)} سعرة · كارب ${+(swapGroup.carbsG * swapExchanges).toFixed(1)} جم · بروتين ${+(swapGroup.proteinG * swapExchanges).toFixed(1)} جم · دهون ${+(swapGroup.fatG * swapExchanges).toFixed(1)} جم`
            : `Equivalent for ${swapExchanges} exchanges: ${Math.round(swapGroup.calories * swapExchanges)} kcal · ${+(swapGroup.carbsG * swapExchanges).toFixed(1)}g C · ${+(swapGroup.proteinG * swapExchanges).toFixed(1)}g P · ${+(swapGroup.fatG * swapExchanges).toFixed(1)}g F`}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {swapGroup.examples.map((ex, i) => (
            <div key={i} className="p-3 rounded-lg skin-bg-surface-alt border skin-border break-inside-avoid">
              <div className="font-semibold skin-text">{isAr ? ex.nameAr : ex.nameEn}</div>
              <div className="font-mono-num text-base font-bold skin-accent-text mt-1">
                {Math.round(ex.gramsPerExchange * swapExchanges)} g
              </div>
              <div className="skin-text-subtle mt-0.5">
                {isAr ? `الحصة الواحدة: ${ex.measureAr}` : `1 exchange = ${ex.measureEn}`}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
