import React, { useCallback, useEffect, useState } from 'react';
import { Ticket, Plus, MinusCircle, Trash2, Printer } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface PackageRow {
  id: string;
  patientId: string;
  patientName: string;
  packageName: string;
  totalSessions: number;
  usedSessions: number;
  remainingSessions: number;
  price: number;
  currency: string;
  startDate: string;
  expiryDate: string;
  status: string;
  notes: string;
}

export const PackagesView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
  patients: PatientRecord[];
}> = ({ lang, selectedPatient, patients }) => {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<PackageRow[]>([]);
  const [filterPatient, setFilterPatient] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const plus60 = new Date(Date.now() + 60 * 86400_000).toISOString().slice(0, 10);

  const [patientId, setPatientId] = useState(selectedPatient?.id || '');
  const [packageName, setPackageName] = useState(isAr ? 'باقة متابعة 8 جلسات' : '8-Session Follow-up Package');
  const [totalSessions, setTotalSessions] = useState(8);
  const [price, setPrice] = useState(2000);
  const [currency, setCurrency] = useState('EGP');
  const [startDate, setStartDate] = useState(today);
  const [expiryDate, setExpiryDate] = useState(plus60);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (selectedPatient?.id && !patientId) setPatientId(selectedPatient.id);
  }, [selectedPatient?.id, patientId]);

  const loadData = useCallback(async () => {
    try {
      const qs = filterPatient && selectedPatient?.id ? `?patientId=${encodeURIComponent(selectedPatient.id)}` : '';
      const res = await apiFetch<PackageRow[]>(`/api/packages${qs}`);
      setRows(Array.isArray(res) ? res : []);
    } catch {
      setRows([]);
    }
  }, [filterPatient, selectedPatient?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const createPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const targetPt = patientId || selectedPatient?.id || patients[0]?.id;
    if (!targetPt) {
      setError(isAr ? 'اختر مريضاً أولاً.' : 'Select a patient first.');
      return;
    }
    try {
      await apiFetch('/api/packages', {
        method: 'POST',
        body: JSON.stringify({
          patientId: targetPt,
          packageName: packageName.trim(),
          totalSessions,
          price,
          currency,
          startDate,
          expiryDate,
          notes,
        }),
      });
      setNotes('');
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create package');
    }
  };

  const deductSession = async (id: string) => {
    try {
      await apiFetch(`/api/packages/${encodeURIComponent(id)}/deduct`, { method: 'POST' });
      loadData();
    } catch {
      // handled silently
    }
  };

  const removePackage = async (id: string) => {
    await apiFetch(`/api/packages/${encodeURIComponent(id)}`, { method: 'DELETE' });
    loadData();
  };

  const activeCount = rows.filter((r) => r.status === 'active').length;
  const remainingTotal = rows.filter((r) => r.status === 'active').reduce((s, r) => s + r.remainingSessions, 0);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <Ticket className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'إدارة باقات واشتراكات المتابعة' : 'Follow-up Packages & Subscriptions'}</span>
        </div>
        <div className="flex items-center gap-2">
          {selectedPatient && (
            <label className="flex items-center gap-1.5 text-xs skin-text cursor-pointer">
              <input
                type="checkbox"
                checked={filterPatient}
                onChange={(e) => setFilterPatient(e.target.checked)}
              />
              <span>{isAr ? 'عرض المريض الحالي فقط' : 'Current patient only'}</span>
            </label>
          )}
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

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="skin-bg-surface border skin-border rounded-lg p-3.5">
          <div className="text-xs skin-text-subtle">{isAr ? 'إجمالي الباقات' : 'Total Packages'}</div>
          <div className="text-2xl font-bold font-mono-num skin-text mt-1">{rows.length}</div>
        </div>
        <div className="skin-bg-surface border skin-border rounded-lg p-3.5">
          <div className="text-xs skin-text-subtle">{isAr ? 'الباقات النشطة' : 'Active Subscriptions'}</div>
          <div className="text-2xl font-bold font-mono-num text-emerald-600 mt-1">{activeCount}</div>
        </div>
        <div className="skin-bg-surface border skin-border rounded-lg p-3.5">
          <div className="text-xs skin-text-subtle">{isAr ? 'إجمالي الجلسات المتبقية' : 'Sessions Remaining'}</div>
          <div className="text-2xl font-bold font-mono-num skin-text mt-1">{remainingTotal}</div>
        </div>
      </div>

      {/* Create Form */}
      <form
        onSubmit={createPackage}
        className="no-print skin-bg-surface border skin-border rounded-lg p-4 space-y-3"
      >
        <div className="text-xs font-bold skin-text">{isAr ? 'إنشاء باقة اشتراك جديدة' : 'Create New Package'}</div>
        {error && <div className="text-xs text-rose-600 font-medium">{error}</div>}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs">
          <select
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            className="col-span-2 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          >
            <option value="">{isAr ? 'اختر المريض...' : 'Select patient...'}</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{p.full_name}</option>
            ))}
          </select>
          <input
            type="text"
            value={packageName}
            onChange={(e) => setPackageName(e.target.value)}
            placeholder={isAr ? 'اسم الباقة' : 'Package name'}
            className="col-span-2 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
            required
          />
          <input
            type="number"
            min={1}
            max={200}
            value={totalSessions}
            onChange={(e) => setTotalSessions(Number(e.target.value) || 4)}
            title={isAr ? 'عدد الجلسات' : 'Sessions'}
            className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
          <input
            type="number"
            min={0}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value) || 0)}
            title={isAr ? 'السعر' : 'Price'}
            className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
          <input
            type="text"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="sm:col-span-3 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
          <input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="sm:col-span-3 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={isAr ? 'ملاحظات (اختياري)' : 'Notes (optional)'}
            className="sm:col-span-4 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          />
          <button
            type="submit"
            className="sm:col-span-2 flex items-center justify-center gap-1 px-3 py-1.5 rounded-md skin-accent-bg font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'حفظ الباقة' : 'Save Package'}</span>
          </button>
        </div>
      </form>

      {/* Packages Table */}
      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-5 shadow-sm overflow-x-auto">
        {rows.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            {isAr ? 'لا توجد باقات متابعة مسجلة بعد.' : 'No follow-up packages recorded yet.'}
          </div>
        ) : (
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100 text-slate-800">
                <th className="border border-slate-300 py-2 px-2 text-start">{isAr ? 'المريض' : 'Patient'}</th>
                <th className="border border-slate-300 py-2 px-2 text-start">{isAr ? 'الباقة' : 'Package'}</th>
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'المستخدم / الكلي' : 'Used / Total'}</th>
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'المتبقي' : 'Left'}</th>
                <th className="border border-slate-300 py-2 px-2 text-end">{isAr ? 'القيمة' : 'Price'}</th>
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'الانتهاء' : 'Expiry'}</th>
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'الحالة' : 'Status'}</th>
                <th className="no-print border border-slate-300 py-2 px-2 text-center">{isAr ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="border border-slate-300 py-2 px-2 font-semibold">{r.patientName || r.patientId}</td>
                  <td className="border border-slate-300 py-2 px-2">{r.packageName}</td>
                  <td className="border border-slate-300 py-2 px-2 text-center font-mono-num">{r.usedSessions} / {r.totalSessions}</td>
                  <td className="border border-slate-300 py-2 px-2 text-center font-bold font-mono-num text-emerald-700">{r.remainingSessions}</td>
                  <td className="border border-slate-300 py-2 px-2 text-end font-mono-num">{r.price} {r.currency}</td>
                  <td className="border border-slate-300 py-2 px-2 text-center font-mono-num">{r.expiryDate}</td>
                  <td className="border border-slate-300 py-2 px-2 text-center">
                    <span className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${r.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                      {r.status === 'active' ? (isAr ? 'نشطة' : 'Active') : r.status === 'completed' ? (isAr ? 'مكتملة' : 'Completed') : r.status}
                    </span>
                  </td>
                  <td className="no-print border border-slate-300 py-2 px-2 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      {r.remainingSessions > 0 && (
                        <button
                          type="button"
                          onClick={() => deductSession(r.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-teal-600 text-white text-[11px] font-semibold cursor-pointer"
                          title={isAr ? 'خصم جلسة' : 'Deduct 1 session'}
                        >
                          <MinusCircle className="w-3 h-3" />
                          <span>{isAr ? 'خصم جلسة' : '-1'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removePackage(r.id)}
                        className="text-rose-600 hover:text-rose-800 cursor-pointer"
                        aria-label={isAr ? 'حذف' : 'Delete'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
