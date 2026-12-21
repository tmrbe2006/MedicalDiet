import React, { useEffect, useState, useCallback } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Wallet, Plus, Trash2, Printer, TrendingUp, TrendingDown } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { apiFetch } from '../api.ts';

interface ExpenseRow {
  id: string;
  expense_date: string;
  category: string;
  title: string;
  amount: number;
  currency: string;
  notes: string;
}

interface FinanceSummary {
  month: string;
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  revenueByCurrency: Array<{ currency: string; total: number }>;
  expensesByCurrency: Array<{ currency: string; total: number }>;
  expensesByCategory: Array<{ category: string; total: number }>;
  monthlyTrend: Array<{ month: string; revenue: number; expenses: number; profit: number }>;
}

const CATEGORIES = [
  { id: 'rent', ar: 'إيجار العيادة', en: 'Clinic Rent' },
  { id: 'salaries', ar: 'رواتب وأجور', en: 'Salaries' },
  { id: 'supplies', ar: 'مستلزمات ومستهلكات', en: 'Supplies' },
  { id: 'utilities', ar: 'كهرباء / إنترنت / مياه', en: 'Utilities' },
  { id: 'marketing', ar: 'تسويق وإعلانات', en: 'Marketing' },
  { id: 'equipment', ar: 'أجهزة وصيانة', en: 'Equipment' },
  { id: 'other', ar: 'مصروفات أخرى', en: 'Other' },
];

const tooltipStyle = {
  backgroundColor: 'var(--skin-surface)',
  borderColor: 'var(--skin-border)',
  color: 'var(--skin-text)',
  fontSize: '12px',
  borderRadius: '8px',
};

export const ClinicFinanceView: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);

  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState('supplies');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('EGP');
  const [notes, setNotes] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [sumRes, expRes] = await Promise.all([
        apiFetch<FinanceSummary>(`/api/finance/summary?month=${encodeURIComponent(month)}`),
        apiFetch<ExpenseRow[]>('/api/expenses'),
      ]);
      setSummary(sumRes);
      setExpenses(Array.isArray(expRes) ? expRes : []);
    } catch {
      // ignore
    }
  }, [month]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim() || !Number.isFinite(num) || num <= 0) return;
    await apiFetch('/api/expenses', {
      method: 'POST',
      body: JSON.stringify({
        expenseDate: expDate,
        category,
        title: title.trim(),
        amount: num,
        currency,
        notes,
      }),
    });
    setTitle('');
    setAmount('');
    setNotes('');
    loadData();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/expenses/${id}`, { method: 'DELETE' });
    loadData();
  };

  const catLabel = (id: string) => {
    const f = CATEGORIES.find((c) => c.id === id);
    return f ? (isAr ? f.ar : f.en) : id;
  };

  const monthExpenses = expenses.filter((e) => e.expense_date.startsWith(month));

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <Wallet className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'دفتر مصروفات العيادة وصافي الربح الشهري' : 'Clinic Expenses & Monthly Net Profit'}</span>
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
            <span>{isAr ? 'طباعة التقرير' : 'Print'}</span>
          </button>
        </div>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="skin-bg-surface border skin-border rounded-lg p-4">
            <div className="flex items-center justify-between text-xs skin-text-subtle">
              <span>{isAr ? 'إجمالي الإيرادات (الإيصالات)' : 'Total Revenue'}</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold font-mono-num text-emerald-600 mt-1">{summary.totalRevenue}</div>
            <div className="text-[11px] skin-text-subtle mt-0.5">
              {summary.revenueByCurrency.map((r) => `${r.total} ${r.currency}`).join(' · ') || '—'}
            </div>
          </div>

          <div className="skin-bg-surface border skin-border rounded-lg p-4">
            <div className="flex items-center justify-between text-xs skin-text-subtle">
              <span>{isAr ? 'إجمالي المصروفات' : 'Total Expenses'}</span>
              <TrendingDown className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-2xl font-bold font-mono-num text-rose-600 mt-1">{summary.totalExpenses}</div>
            <div className="text-[11px] skin-text-subtle mt-0.5">
              {monthExpenses.length} {isAr ? 'بند مصروف' : 'entries'}
            </div>
          </div>

          <div className={`skin-bg-surface border rounded-lg p-4 ${summary.netProfit >= 0 ? 'border-emerald-500/60' : 'border-rose-500/60'}`}>
            <div className="text-xs skin-text-subtle">{isAr ? 'صافي الربح الشهري' : 'Net Monthly Profit'}</div>
            <div className={`text-2xl font-bold font-mono-num mt-1 ${summary.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {summary.netProfit > 0 ? `+${summary.netProfit}` : summary.netProfit}
            </div>
            <div className="text-[11px] skin-text-subtle mt-0.5">{summary.month}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Add expense form */}
        <form onSubmit={handleAdd} className="no-print lg:col-span-4 skin-bg-surface border skin-border rounded-lg p-4 space-y-3 text-xs">
          <h3 className="text-sm font-bold skin-text">{isAr ? 'تسجيل مصروف جديد' : 'Add Expense'}</h3>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'التاريخ' : 'Date'}</label>
            <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'التصنيف' : 'Category'}</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{isAr ? c.ar : c.en}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'البيان / الوصف*' : 'Description*'}</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={isAr ? 'مثال: فاتورة كهرباء، ورق طباعة...' : 'e.g. Electricity, print paper...'} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'المبلغ*' : 'Amount*'}</label>
              <input required type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'العملة' : 'Currency'}</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
                <option value="EGP">EGP</option>
                <option value="SAR">SAR</option>
                <option value="AED">AED</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>
          <button type="submit" className="w-full flex items-center justify-center gap-1.5 py-2 rounded-md skin-accent-bg font-semibold cursor-pointer">
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة المصروف' : 'Add Expense'}</span>
          </button>
        </form>

        {/* 6-month chart */}
        <div className="lg:col-span-8 skin-bg-surface border skin-border rounded-lg p-4">
          <h3 className="text-sm font-bold skin-text mb-3">
            {isAr ? 'الإيرادات مقابل المصروفات وصافي الربح (آخر 6 أشهر)' : 'Revenue vs Expenses vs Profit (Last 6 Months)'}
          </h3>
          {summary && (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="revenue" name={isAr ? 'الإيرادات' : 'Revenue'} fill="#059669" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name={isAr ? 'المصروفات' : 'Expenses'} fill="#e11d48" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="profit" name={isAr ? 'صافي الربح' : 'Net Profit'} fill="#0284c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Expense ledger table */}
      <div className="skin-bg-surface border skin-border rounded-lg p-4 overflow-x-auto">
        <h3 className="text-sm font-bold skin-text mb-2.5">{isAr ? `سجل مصروفات شهر ${month}` : `Expenses Ledger (${month})`}</h3>
        {monthExpenses.length === 0 ? (
          <div className="py-6 text-center text-xs skin-text-subtle">{isAr ? 'لا توجد مصروفات مسجلة لهذا الشهر.' : 'No expenses recorded for this month.'}</div>
        ) : (
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b skin-border skin-text-subtle">
                <th className="py-2 px-2 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="py-2 px-2 text-start">{isAr ? 'التصنيف' : 'Category'}</th>
                <th className="py-2 px-2 text-start">{isAr ? 'البيان' : 'Title'}</th>
                <th className="py-2 px-2 text-end">{isAr ? 'المبلغ' : 'Amount'}</th>
                <th className="py-2 px-2 text-center no-print">{isAr ? 'حذف' : 'Del'}</th>
              </tr>
            </thead>
            <tbody className="divide-y skin-border">
              {monthExpenses.map((e) => (
                <tr key={e.id}>
                  <td className="py-2 px-2 font-mono-num skin-text">{e.expense_date}</td>
                  <td className="py-2 px-2 skin-text-muted">{catLabel(e.category)}</td>
                  <td className="py-2 px-2 font-medium skin-text">{e.title}</td>
                  <td className="py-2 px-2 text-end font-mono-num font-bold text-rose-600">{e.amount} {e.currency}</td>
                  <td className="py-2 px-2 text-center no-print">
                    <button type="button" onClick={() => handleDelete(e.id)} className="text-rose-500 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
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
