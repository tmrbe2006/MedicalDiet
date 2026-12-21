import React, { useCallback, useEffect, useState } from 'react';
import { FileSpreadsheet, Printer, Download, CheckCircle2 } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { apiFetch } from '../api.ts';
import { buildCsvDocument } from '../../shared/csvHelper.ts';

interface ClosingData {
  month: string;
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  revenueByCurrency: Array<{ currency: string; count: number; total: number }>;
  expensesByCurrency: Array<{ currency: string; count: number; total: number }>;
  newPatients: number;
  visitsCount: number;
  labsCount: number;
  avgCompliancePct: number | null;
  commissions: Array<{
    staffName: string;
    currency: string;
    receiptsCount: number;
    totalRevenue: number;
    commissionPct: number;
    commissionAmount: number;
  }>;
  topConditions: Array<{ condition: string; count: number }>;
}

export const MonthlyClosingView: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [data, setData] = useState<ClosingData | null>(null);
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<ClosingData>(`/api/monthly-closing?month=${encodeURIComponent(month)}`);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const exportCsv = () => {
    if (!data) return;
    const headers = [
      isAr ? 'القسم' : 'Section',
      isAr ? 'البند' : 'Item',
      isAr ? 'القيمة' : 'Value',
      isAr ? 'ملاحظات / عملة' : 'Notes / Currency',
    ];
    const rows: Array<Array<unknown>> = [
      [isAr ? 'ملخص مالي' : 'Finance', isAr ? 'إجمالي الإيرادات' : 'Total Revenue', data.totalRevenue, month],
      [isAr ? 'ملخص مالي' : 'Finance', isAr ? 'إجمالي المصروفات' : 'Total Expenses', data.totalExpenses, month],
      [isAr ? 'ملخص مالي' : 'Finance', isAr ? 'صافي الربح' : 'Net Profit', data.netProfit, month],
      [isAr ? 'النشاط السريري' : 'Clinical', isAr ? 'حالات جديدة' : 'New Patients', data.newPatients, month],
      [isAr ? 'النشاط السريري' : 'Clinical', isAr ? 'إجمالي الزيارات' : 'Visits', data.visitsCount, month],
      [isAr ? 'النشاط السريري' : 'Clinical', isAr ? 'تحاليل مسجلة' : 'Lab Results', data.labsCount, month],
      [isAr ? 'النشاط السريري' : 'Clinical', isAr ? 'متوسط الالتزام %' : 'Avg Compliance %', data.avgCompliancePct ?? '-', month],
      ...data.commissions.map((c) => [
        isAr ? 'العمولات' : 'Commissions',
        c.staffName,
        c.commissionAmount,
        `${c.commissionPct}% of ${c.totalRevenue} ${c.currency}`,
      ]),
      ...data.topConditions.map((t) => [
        isAr ? 'أكثر الحالات شيوعاً' : 'Top Conditions',
        t.condition,
        t.count,
        '',
      ]),
    ];

    const csv = buildCsvDocument(headers, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clinic-closing-${month}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const readinessItems = isAr
    ? [
        '46 شاشة سريرية وإدارية مترابطة ثنائية اللغة (AR/EN)',
        '50 جدول قاعدة بيانات SQLite معزول حسب العيادة',
        'تصدير CSV محمي من ثغرات الصيغ (Formula Injection Safe)',
        'تقارير A4 جاهزة للطباعة بخلفية ورقية بيضاء نظيفة',
      ]
    : [
        '46 integrated bilingual (AR/EN) clinical & clinic-ops screens',
        '50 tenant-isolated SQLite database tables',
        'Formula-injection-safe CSV/Excel export',
        'Clean white-paper A4 printable clinical reports',
      ];

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <FileSpreadsheet className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'تقرير الإقفال الشهري للعيادة' : 'Monthly Clinic Closing Report'}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
          <button
            type="button"
            onClick={exportCsv}
            disabled={!data}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border skin-border skin-bg-surface-alt skin-text text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isAr ? 'تصدير CSV/Excel' : 'Export CSV/Excel'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة الإقفال A4' : 'Print A4'}</span>
          </button>
        </div>
      </div>

      {loading && (
        <div className="py-8 text-center text-xs skin-text-subtle">
          {isAr ? 'جاري تجميع بيانات الإقفال الشهري...' : 'Loading monthly closing summary...'}
        </div>
      )}

      {data && (
        <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {isAr ? 'تقرير الإقفال المالي والسريري الشهري' : 'Monthly Financial & Clinical Closing Sheet'}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 font-mono-num">
                {isAr ? 'الشهر المحاسبي:' : 'Closing Month:'} {data.month}
              </p>
            </div>
            <div className="text-xs text-slate-500 font-mono-num">
              {new Date().toISOString().slice(0, 10)}
            </div>
          </div>

          {/* Financial KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50">
              <div className="text-xs text-slate-600">{isAr ? 'إجمالي الإيرادات' : 'Total Revenue'}</div>
              <div className="text-2xl font-bold font-mono-num text-emerald-700 mt-1">{data.totalRevenue}</div>
              <div className="text-[11px] text-slate-500 font-mono-num mt-1">
                {data.revenueByCurrency.map((r) => `${r.total} ${r.currency}`).join(' · ') || '—'}
              </div>
            </div>
            <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50">
              <div className="text-xs text-slate-600">{isAr ? 'إجمالي المصروفات' : 'Total Expenses'}</div>
              <div className="text-2xl font-bold font-mono-num text-rose-700 mt-1">{data.totalExpenses}</div>
              <div className="text-[11px] text-slate-500 font-mono-num mt-1">
                {data.expensesByCurrency.map((e) => `${e.total} ${e.currency}`).join(' · ') || '—'}
              </div>
            </div>
            <div className="border border-slate-200 rounded-md p-3.5 bg-slate-50">
              <div className="text-xs text-slate-600">{isAr ? 'صافي الربح' : 'Net Profit'}</div>
              <div className={`text-2xl font-bold font-mono-num mt-1 ${data.netProfit >= 0 ? 'text-slate-900' : 'text-rose-700'}`}>
                {data.netProfit}
              </div>
            </div>
          </div>

          {/* Clinical Activity KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="border border-slate-200 rounded-md p-3">
              <div className="text-[11px] text-slate-500">{isAr ? 'مرضى جدد' : 'New Patients'}</div>
              <div className="text-xl font-bold font-mono-num text-slate-900">{data.newPatients}</div>
            </div>
            <div className="border border-slate-200 rounded-md p-3">
              <div className="text-[11px] text-slate-500">{isAr ? 'زيارات المتابعة' : 'Visits'}</div>
              <div className="text-xl font-bold font-mono-num text-slate-900">{data.visitsCount}</div>
            </div>
            <div className="border border-slate-200 rounded-md p-3">
              <div className="text-[11px] text-slate-500">{isAr ? 'تحاليل مسجلة' : 'Lab Results'}</div>
              <div className="text-xl font-bold font-mono-num text-slate-900">{data.labsCount}</div>
            </div>
            <div className="border border-slate-200 rounded-md p-3">
              <div className="text-[11px] text-slate-500">{isAr ? 'متوسط الالتزام' : 'Avg Compliance'}</div>
              <div className="text-xl font-bold font-mono-num text-slate-900">
                {data.avgCompliancePct != null ? `${data.avgCompliancePct}%` : '—'}
              </div>
            </div>
          </div>

          {/* Commissions Breakdown */}
          <div>
            <h3 className="text-xs font-bold text-slate-800 mb-2">
              {isAr ? 'تفصيل عمولات الأطباء والأخصائيين' : 'Specialist Commission Breakdown'}
            </h3>
            {data.commissions.length === 0 ? (
              <div className="text-xs text-slate-500 border border-dashed border-slate-300 rounded p-3">
                {isAr ? 'لا توجد إيصالات مُصدرة في هذا الشهر.' : 'No receipts recorded for this month.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-300 py-1.5 px-2 text-start">{isAr ? 'الأخصائي' : 'Specialist'}</th>
                      <th className="border border-slate-300 py-1.5 px-2 text-center">{isAr ? 'الإيصالات' : 'Receipts'}</th>
                      <th className="border border-slate-300 py-1.5 px-2 text-end">{isAr ? 'الإيراد' : 'Revenue'}</th>
                      <th className="border border-slate-300 py-1.5 px-2 text-center">{isAr ? 'النسبة %' : 'Rate %'}</th>
                      <th className="border border-slate-300 py-1.5 px-2 text-end">{isAr ? 'العمولة' : 'Commission'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.commissions.map((c, idx) => (
                      <tr key={idx}>
                        <td className="border border-slate-300 py-1.5 px-2 font-semibold">{c.staffName}</td>
                        <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num">{c.receiptsCount}</td>
                        <td className="border border-slate-300 py-1.5 px-2 text-end font-mono-num">{c.totalRevenue} {c.currency}</td>
                        <td className="border border-slate-300 py-1.5 px-2 text-center font-mono-num">{c.commissionPct}%</td>
                        <td className="border border-slate-300 py-1.5 px-2 text-end font-bold font-mono-num text-emerald-700">{c.commissionAmount} {c.currency}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Top Conditions */}
          {data.topConditions.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-slate-800 mb-2">
                {isAr ? 'أكثر التشخيصات والحالات شيوعاً' : 'Top Clinical Conditions'}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {data.topConditions.map((t) => (
                  <div key={t.condition} className="flex items-center justify-between border border-slate-200 rounded px-2.5 py-1.5">
                    <span className="truncate font-medium">{t.condition}</span>
                    <span className="font-mono-num font-bold text-slate-700 ms-2">{t.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Signatures */}
          <div className="pt-6 grid grid-cols-2 gap-8 text-xs text-slate-600">
            <div className="border-t border-slate-400 pt-1.5">{isAr ? 'توقيع مدير العيادة' : 'Clinic Director Signature'}</div>
            <div className="border-t border-slate-400 pt-1.5">{isAr ? 'توقيع المحاسب / الإدارة المالية' : 'Accountant / Finance Signature'}</div>
          </div>
        </div>
      )}

      {/* Launch Readiness Card (screen only) */}
      <div className="no-print skin-bg-surface border skin-border rounded-lg p-4">
        <div className="text-xs font-bold skin-text mb-2.5">
          {isAr ? 'قائمة جاهزية الإطلاق والتشغيل' : 'Launch Readiness Checklist'}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {readinessItems.map((label, i) => (
            <div key={i} className="flex items-center gap-2 text-xs skin-text">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
