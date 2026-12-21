import React, { useEffect, useState, useCallback } from 'react';
import { Percent, Printer, Save } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { apiFetch } from '../api.ts';

interface CommissionRow {
  staffName: string;
  currency: string;
  receiptsCount: number;
  totalRevenue: number;
  commissionPct: number;
  commissionAmount: number;
}

export const CommissionsView: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [rows, setRows] = useState<CommissionRow[]>([]);
  const [draftRates, setDraftRates] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    try {
      const res = await apiFetch<{ month: string; rows: CommissionRow[] }>(
        `/api/commissions?month=${encodeURIComponent(month)}`,
      );
      const list = Array.isArray(res?.rows) ? res.rows : [];
      setRows(list);
      const map: Record<string, string> = {};
      for (const r of list) map[r.staffName] = String(r.commissionPct);
      setDraftRates(map);
    } catch {
      setRows([]);
    }
  }, [month]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const saveRate = async (staffName: string) => {
    const pct = Math.max(0, Math.min(100, Number(draftRates[staffName] ?? 20)));
    await apiFetch('/api/commissions/rate', {
      method: 'PUT',
      body: JSON.stringify({ staffName, commissionPct: pct }),
    });
    loadData();
  };

  const totalRev = rows.reduce((s, r) => s + r.totalRevenue, 0);
  const totalComm = rows.reduce((s, r) => s + r.commissionAmount, 0);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <Percent className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'حاسبة عمولات الأطباء والأخصائيين الشهرية' : 'Monthly Staff Commission Calculator'}</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة الكشف A4' : 'Print A4'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="skin-bg-surface border skin-border rounded-lg p-4">
          <div className="text-xs skin-text-subtle">{isAr ? 'إجمالي الإيرادات المسجلة' : 'Total Revenue'}</div>
          <div className="text-2xl font-bold font-mono-num skin-text mt-1">{Math.round(totalRev * 100) / 100}</div>
        </div>
        <div className="skin-bg-surface border skin-border rounded-lg p-4">
          <div className="text-xs skin-text-subtle">{isAr ? 'إجمالي العمولات المستحقة' : 'Total Commissions Due'}</div>
          <div className="text-2xl font-bold font-mono-num text-emerald-600 mt-1">{Math.round(totalComm * 100) / 100}</div>
        </div>
      </div>

      <div className="skin-bg-surface border skin-border rounded-lg p-4 overflow-x-auto">
        {rows.length === 0 ? (
          <div className="py-10 text-center text-xs skin-text-subtle">
            {isAr ? 'لا توجد إيصالات مُصدرة خلال هذا الشهر لحساب العمولات.' : 'No receipts issued in this month.'}
          </div>
        ) : (
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b skin-border skin-text-subtle">
                <th className="py-2 px-2 text-start">{isAr ? 'الأخصائي / المُحصِّل' : 'Specialist'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'عدد الإيصالات' : 'Receipts'}</th>
                <th className="py-2 px-2 text-end">{isAr ? 'إجمالي الإيراد' : 'Revenue'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'نسبة العمولة %' : 'Rate %'}</th>
                <th className="py-2 px-2 text-end">{isAr ? 'العمولة المستحقة' : 'Payout'}</th>
              </tr>
            </thead>
            <tbody className="divide-y skin-border">
              {rows.map((r) => (
                <tr key={`${r.staffName}_${r.currency}`}>
                  <td className="py-2.5 px-2 font-semibold skin-text">{r.staffName}</td>
                  <td className="py-2.5 px-2 text-center font-mono-num skin-text">{r.receiptsCount}</td>
                  <td className="py-2.5 px-2 text-end font-mono-num skin-text">{r.totalRevenue} {r.currency}</td>
                  <td className="py-2.5 px-2 text-center">
                    <div className="inline-flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draftRates[r.staffName] ?? String(r.commissionPct)}
                        onChange={(e) => setDraftRates((p) => ({ ...p, [r.staffName]: e.target.value }))}
                        className="w-16 px-2 py-1 text-center rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
                      />
                      <button
                        type="button"
                        onClick={() => saveRate(r.staffName)}
                        className="no-print p-1 rounded border skin-border skin-accent-text cursor-pointer"
                        title={isAr ? 'حفظ النسبة' : 'Save rate'}
                      >
                        <Save className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-end font-mono-num font-bold text-emerald-600">
                    {r.commissionAmount} {r.currency}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
