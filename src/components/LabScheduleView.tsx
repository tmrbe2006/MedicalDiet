import React, { useCallback, useEffect, useState } from 'react';
import { CalendarCheck2, Plus, CheckCircle2, Trash2, Printer } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface LabReminderRow {
  id: string;
  patientId: string;
  patientName: string;
  testName: string;
  intervalMonths: number;
  lastDoneDate: string | null;
  nextDueDate: string;
  status: string;
  notes: string;
}

const PRESETS = [
  { nameAr: 'السكر التراكمي HbA1c', nameEn: 'HbA1c', months: 3 },
  { nameAr: 'فيتامين D', nameEn: 'Vitamin D (25-OH)', months: 6 },
  { nameAr: 'دهون الدم الكاملة', nameEn: 'Lipid Profile', months: 6 },
  { nameAr: 'وظائف الغدة الدرقية TSH', nameEn: 'TSH / Thyroid', months: 6 },
  { nameAr: 'وظائف الكلى والشوارد', nameEn: 'Renal & Electrolytes', months: 3 },
  { nameAr: 'مخزون الحديد Ferritin', nameEn: 'Ferritin / Iron', months: 3 },
];

export const LabScheduleView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
  patients: PatientRecord[];
}> = ({ lang, selectedPatient, patients }) => {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<LabReminderRow[]>([]);
  const [patientId, setPatientId] = useState(selectedPatient?.id || '');
  const [testName, setTestName] = useState(isAr ? 'السكر التراكمي HbA1c' : 'HbA1c');
  const [intervalMonths, setIntervalMonths] = useState(3);
  const [notes, setNotes] = useState('');
  const [onlyCurrent, setOnlyCurrent] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const calcNext = (months: number) => {
    const dt = new Date(`${today}T00:00:00Z`);
    dt.setUTCMonth(dt.getUTCMonth() + months);
    return dt.toISOString().slice(0, 10);
  };
  const [nextDueDate, setNextDueDate] = useState(() => calcNext(3));

  useEffect(() => {
    if (selectedPatient?.id && !patientId) setPatientId(selectedPatient.id);
  }, [selectedPatient?.id, patientId]);

  const loadData = useCallback(async () => {
    try {
      const qs = onlyCurrent && selectedPatient?.id ? `?patientId=${encodeURIComponent(selectedPatient.id)}` : '';
      const res = await apiFetch<LabReminderRow[]>(`/api/lab-reminders${qs}`);
      setRows(Array.isArray(res) ? res : []);
    } catch {
      setRows([]);
    }
  }, [onlyCurrent, selectedPatient?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetPt = patientId || selectedPatient?.id || patients[0]?.id;
    if (!targetPt || !testName.trim()) return;
    await apiFetch('/api/lab-reminders', {
      method: 'POST',
      body: JSON.stringify({
        patientId: targetPt,
        testName: testName.trim(),
        intervalMonths,
        nextDueDate,
        notes,
      }),
    });
    setNotes('');
    loadData();
  };

  const markDone = async (id: string) => {
    await apiFetch(`/api/lab-reminders/${encodeURIComponent(id)}/complete`, { method: 'POST' });
    loadData();
  };

  const removeRow = async (id: string) => {
    await apiFetch(`/api/lab-reminders/${encodeURIComponent(id)}`, { method: 'DELETE' });
    loadData();
  };

  const overdueCount = rows.filter((r) => r.nextDueDate <= today).length;

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <CalendarCheck2 className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'جدولة وتذكير التحاليل الدورية للمرضى' : 'Recurring Lab Schedule & Reminders'}</span>
        </div>
        <div className="flex items-center gap-3">
          {selectedPatient && (
            <label className="flex items-center gap-1.5 text-xs skin-text cursor-pointer">
              <input type="checkbox" checked={onlyCurrent} onChange={(e) => setOnlyCurrent(e.target.checked)} />
              <span>{isAr ? 'المريض الحالي فقط' : 'Current patient'}</span>
            </label>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة الجدول A4' : 'Print A4'}</span>
          </button>
        </div>
      </div>

      {/* Presets */}
      <div className="no-print flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.nameEn}
            type="button"
            onClick={() => {
              setTestName(isAr ? p.nameAr : p.nameEn);
              setIntervalMonths(p.months);
              setNextDueDate(calcNext(p.months));
            }}
            className="px-2.5 py-1 rounded border skin-border skin-bg-surface skin-text text-[11px] font-medium cursor-pointer"
          >
            {isAr ? `${p.nameAr} (كل ${p.months} شهور)` : `${p.nameEn} (every ${p.months}m)`}
          </button>
        ))}
      </div>

      {/* Add Form */}
      <form onSubmit={addReminder} className="no-print grid grid-cols-2 sm:grid-cols-12 gap-2 skin-bg-surface border skin-border rounded-lg p-3 text-xs">
        <select
          value={patientId}
          onChange={(e) => setPatientId(e.target.value)}
          className="col-span-2 sm:col-span-3 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
        >
          <option value="">{isAr ? 'اختر المريض...' : 'Select patient...'}</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>{p.full_name}</option>
          ))}
        </select>
        <input
          type="text"
          value={testName}
          onChange={(e) => setTestName(e.target.value)}
          placeholder={isAr ? 'اسم التحليل' : 'Lab test'}
          className="col-span-2 sm:col-span-3 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          required
        />
        <input
          type="number"
          min={1}
          max={24}
          value={intervalMonths}
          onChange={(e) => {
            const m = Math.max(1, Number(e.target.value) || 3);
            setIntervalMonths(m);
            setNextDueDate(calcNext(m));
          }}
          title={isAr ? 'الفاصل بالأشهر' : 'Interval (months)'}
          className="sm:col-span-1 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num text-center"
        />
        <input
          type="date"
          value={nextDueDate}
          onChange={(e) => setNextDueDate(e.target.value)}
          className="sm:col-span-3 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
        />
        <button
          type="submit"
          className="col-span-2 sm:col-span-2 flex items-center justify-center gap-1 px-3 py-1.5 rounded-md skin-accent-bg font-semibold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isAr ? 'جدولة' : 'Schedule'}</span>
        </button>
      </form>

      {/* Summary & Table */}
      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-5 shadow-sm space-y-3 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-bold text-slate-900">
            {isAr ? `قائمة مواعيد التحاليل (${rows.length})` : `Scheduled Lab Tests (${rows.length})`}
          </div>
          <div className="font-mono-num font-bold text-rose-700">
            {isAr ? `مستحق الآن / متأخر: ${overdueCount}` : `Due now / overdue: ${overdueCount}`}
          </div>
        </div>
        {rows.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            {isAr ? 'لا توجد تحاليل مجدولة بعد.' : 'No recurring labs scheduled yet.'}
          </div>
        ) : (
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 py-2 px-2 text-start">{isAr ? 'المريض' : 'Patient'}</th>
                <th className="border border-slate-300 py-2 px-2 text-start">{isAr ? 'التحليل' : 'Test'}</th>
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'كل (شهر)' : 'Every (mo)'}</th>
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'آخر إجراء' : 'Last Done'}</th>
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'الموعد القادم' : 'Next Due'}</th>
                <th className="no-print border border-slate-300 py-2 px-2 text-center">{isAr ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const isDue = r.nextDueDate <= today;
                return (
                  <tr key={r.id} className={isDue ? 'bg-rose-50/70' : ''}>
                    <td className="border border-slate-300 py-2 px-2 font-semibold">{r.patientName}</td>
                    <td className="border border-slate-300 py-2 px-2">{r.testName}</td>
                    <td className="border border-slate-300 py-2 px-2 text-center font-mono-num">{r.intervalMonths}</td>
                    <td className="border border-slate-300 py-2 px-2 text-center font-mono-num text-slate-500">{r.lastDoneDate || '—'}</td>
                    <td className={`border border-slate-300 py-2 px-2 text-center font-mono-num font-bold ${isDue ? 'text-rose-700' : 'text-slate-800'}`}>
                      {r.nextDueDate}
                    </td>
                    <td className="no-print border border-slate-300 py-2 px-2 text-center">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => markDone(r.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                          title={isAr ? 'تم التحليل — جدولة القادم تلقائياً' : 'Mark done & advance date'}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{isAr ? 'تم' : 'Done'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeRow(r.id)}
                          className="text-rose-600 hover:text-rose-800 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
