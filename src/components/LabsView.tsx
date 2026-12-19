import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Info } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface LabRow {
  id: string;
  test_date: string;
  panel_name: string;
  test_name: string;
  value: number;
  unit: string;
  ref_low: number | null;
  ref_high: number | null;
  flag: 'low' | 'normal' | 'high';
  notes: string;
}

const LAB_TEMPLATES = [
  { panel: 'Glycemic', name: 'Fasting Blood Glucose', unit: 'mg/dL', low: 70, high: 99 },
  { panel: 'Glycemic', name: 'HbA1c', unit: '%', low: 4.0, high: 5.6 },
  { panel: 'Lipid Profile', name: 'LDL Cholesterol', unit: 'mg/dL', low: 0, high: 100 },
  { panel: 'Lipid Profile', name: 'Triglycerides', unit: 'mg/dL', low: 0, high: 150 },
  { panel: 'Lipid Profile', name: 'HDL Cholesterol', unit: 'mg/dL', low: 40, high: 90 },
  { panel: 'Renal', name: 'Creatinine', unit: 'mg/dL', low: 0.6, high: 1.2 },
  { panel: 'Renal', name: 'eGFR', unit: 'mL/min/1.73m²', low: 60, high: 120 },
  { panel: 'Renal', name: 'Urea / BUN', unit: 'mg/dL', low: 7, high: 20 },
  { panel: 'Hepatic', name: 'ALT (SGPT)', unit: 'U/L', low: 7, high: 55 },
  { panel: 'Hepatic', name: 'AST (SGOT)', unit: 'U/L', low: 8, high: 48 },
  { panel: 'Anemia', name: 'Hemoglobin', unit: 'g/dL', low: 12.0, high: 17.0 },
  { panel: 'Anemia', name: 'Ferritin', unit: 'ng/mL', low: 15, high: 200 },
  { panel: 'Vitamins', name: 'Vitamin D (25-OH)', unit: 'ng/mL', low: 30, high: 100 },
  { panel: 'Vitamins', name: 'Vitamin B12', unit: 'pg/mL', low: 200, high: 900 },
  { panel: 'Electrolytes', name: 'Sodium (Na+)', unit: 'mEq/L', low: 135, high: 145 },
  { panel: 'Electrolytes', name: 'Potassium (K+)', unit: 'mEq/L', low: 3.5, high: 5.0 },
];

interface LabsViewProps {
  lang: Lang;
  selectedPatient: PatientRecord | null;
}

export const LabsView: React.FC<LabsViewProps> = ({ lang, selectedPatient }) => {
  const [labs, setLabs] = useState<LabRow[]>([]);
  const [templateIdx, setTemplateIdx] = useState(0);
  const [testDate, setTestDate] = useState(new Date().toISOString().slice(0, 10));
  const [value, setValue] = useState('');
  const [notes, setNotes] = useState('');

  const loadLabs = () => {
    if (!selectedPatient) return;
    apiFetch<LabRow[]>(`/api/labs/${selectedPatient.id}`).then(setLabs);
  };

  useEffect(() => {
    loadLabs();
  }, [selectedPatient]);

  const addLab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    const t = LAB_TEMPLATES[templateIdx];
    await apiFetch('/api/labs', {
      method: 'POST',
      body: JSON.stringify({
        patientId: selectedPatient.id,
        testDate,
        panelName: t.panel,
        testName: t.name,
        value: Number(value),
        unit: t.unit,
        refLow: t.low,
        refHigh: t.high,
        notes,
      }),
    });
    setValue('');
    setNotes('');
    loadLabs();
  };

  const delLab = async (id: string) => {
    await apiFetch(`/api/labs/${id}`, { method: 'DELETE' });
    loadLabs();
  };

  if (!selectedPatient) {
    return (
      <div className="skin-bg-surface border skin-border rounded-lg p-12 text-center text-sm skin-text-subtle">
        {lang === 'ar' ? 'اختر مريضاً لعرض وإضافة التحاليل المعملية.' : 'Select a patient from the top bar to manage laboratory results.'}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="p-3 rounded-lg skin-bg-surface border skin-border flex items-start gap-2 text-xs skin-text-muted">
        <Info className="w-4 h-4 shrink-0 skin-accent-text mt-0.5" />
        <span>
          {lang === 'ar'
            ? 'ملاحظة طبية: وجود نتيجة خارج النطاق المرجعي لا يُعد تشخيصاً طبياً بحد ذاته، بل يُستخدم لدعم التقييم الغذائي بالتنسيق مع الطبيب المعالج.'
            : 'Clinical Notice: Out-of-range lab values are reference flags for nutrition assessment only and do not constitute a medical diagnosis.'}
        </span>
      </div>

      <form onSubmit={addLab} className="skin-bg-surface border skin-border rounded-lg p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs items-end">
        <div className="sm:col-span-2">
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'التحليل المخبري' : 'Lab Test'}</label>
          <select value={templateIdx} onChange={(e) => setTemplateIdx(Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
            {LAB_TEMPLATES.map((t, i) => (
              <option key={i} value={i}>{t.panel} — {t.name} ({t.unit})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'القيمة' : 'Value'}</label>
          <input required type="number" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
        </div>
        <div>
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'التاريخ' : 'Date'}</label>
          <input required type="date" value={testDate} onChange={(e) => setTestDate(e.target.value)} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
        </div>
        <div>
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'ملاحظة' : 'Notes'}</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded skin-accent-bg font-medium cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> {lang === 'ar' ? 'إضافة نتيجة' : 'Add Result'}
        </button>
      </form>

      <div className="skin-bg-surface border skin-border rounded-lg overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
              <th className="py-2.5 px-3 text-start">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
              <th className="py-2.5 px-3 text-start">{lang === 'ar' ? 'المجموعة' : 'Panel'}</th>
              <th className="py-2.5 px-3 text-start">{lang === 'ar' ? 'التحليل' : 'Test'}</th>
              <th className="py-2.5 px-3 text-end">{lang === 'ar' ? 'القيمة' : 'Result'}</th>
              <th className="py-2.5 px-3 text-start">{lang === 'ar' ? 'المدى المرجعي' : 'Reference Range'}</th>
              <th className="py-2.5 px-3 text-start">{lang === 'ar' ? 'الحالة' : 'Flag'}</th>
              <th className="py-2.5 px-3 text-start">{lang === 'ar' ? 'ملاحظات' : 'Notes'}</th>
              <th className="py-2.5 px-3 text-end"></th>
            </tr>
          </thead>
          <tbody>
            {labs.length === 0 ? (
              <tr><td colSpan={8} className="py-8 text-center skin-text-subtle">{lang === 'ar' ? 'لا توجد تحاليل مسجلة.' : 'No lab results recorded.'}</td></tr>
            ) : (
              labs.map((l) => (
                <tr key={l.id} className="border-b skin-border last:border-b-0">
                  <td className="py-2 px-3 font-mono-num">{l.test_date}</td>
                  <td className="py-2 px-3 skin-text-muted">{l.panel_name}</td>
                  <td className="py-2 px-3 font-medium skin-text">{l.test_name}</td>
                  <td className="py-2 px-3 text-end font-mono-num font-bold skin-text" dir="ltr">{l.value} {l.unit}</td>
                  <td className="py-2 px-3 font-mono-num skin-text-subtle" dir="ltr">{l.ref_low ?? '—'} – {l.ref_high ?? '—'}</td>
                  <td className={`py-2 px-3 font-semibold ${l.flag === 'high' ? 'text-red-700 dark:text-red-400' : l.flag === 'low' ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                    {l.flag === 'high' ? (lang === 'ar' ? 'مرتفع عن المرجع' : 'Above ref') : l.flag === 'low' ? (lang === 'ar' ? 'منخفض عن المرجع' : 'Below ref') : (lang === 'ar' ? 'ضمن المرجع' : 'Within ref')}
                  </td>
                  <td className="py-2 px-3 skin-text-muted">{l.notes || '—'}</td>
                  <td className="py-2 px-3 text-end">
                    <button type="button" onClick={() => delLab(l.id)} className="p-1 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
