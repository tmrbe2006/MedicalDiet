import React, { useEffect, useState } from 'react';
import { Plus, Trash2, AlertTriangle } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import type { DrugNutrientInteraction } from '../../shared/medications.ts';
import { apiFetch } from '../api.ts';

interface MedRow {
  id: string;
  product_name: string;
  dose: string;
  frequency: string;
  start_date: string | null;
  end_date: string | null;
  prescriber: string;
  notes: string;
}

interface MedicationsViewProps {
  lang: Lang;
  selectedPatient: PatientRecord | null;
}

export const MedicationsView: React.FC<MedicationsViewProps> = ({ lang, selectedPatient }) => {
  const [meds, setMeds] = useState<MedRow[]>([]);
  const [supps, setSupps] = useState<MedRow[]>([]);
  const [interactions, setInteractions] = useState<DrugNutrientInteraction[]>([]);
  const [kind, setKind] = useState<'medication' | 'supplement'>('medication');
  const [form, setForm] = useState({ productName: '', dose: '', frequency: '', startDate: '', prescriber: '', notes: '' });

  const loadAll = () => {
    if (!selectedPatient) return;
    apiFetch<{ medications: MedRow[]; supplements: MedRow[]; interactions: DrugNutrientInteraction[] }>(
      `/api/medications/${selectedPatient.id}`,
    ).then((d) => {
      setMeds(d.medications);
      setSupps(d.supplements);
      setInteractions(d.interactions);
    });
  };

  useEffect(() => { loadAll(); }, [selectedPatient]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    await apiFetch('/api/medications', {
      method: 'POST',
      body: JSON.stringify({ kind, patientId: selectedPatient.id, ...form }),
    });
    setForm({ productName: '', dose: '', frequency: '', startDate: '', prescriber: '', notes: '' });
    loadAll();
  };

  const handleDelete = async (k: 'medication' | 'supplement', id: string) => {
    await apiFetch(`/api/medications/${k}/${id}`, { method: 'DELETE' });
    loadAll();
  };

  if (!selectedPatient) {
    return (
      <div className="skin-bg-surface border skin-border rounded-lg p-12 text-center text-sm skin-text-subtle">
        {lang === 'ar' ? 'اختر مريضاً لعرض سجل الأدوية والمكملات والتداخلات الغذائية.' : 'Select a patient to view medications, supplements, and drug-nutrient interaction alerts.'}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Live Drug-Nutrient Interactions */}
      {interactions.length > 0 && (
        <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-900 space-y-2.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4" />
            {lang === 'ar' ? 'تنبيهات التداخلات الدوائية الغذائية المكتشفة' : 'Detected Drug-Nutrient Interaction Alerts'}
          </div>
          {interactions.map((it, i) => (
            <div key={i} className="pt-2 border-t border-amber-200/70 dark:border-amber-800/60">
              <div className="font-semibold text-amber-900 dark:text-amber-200">
                {lang === 'ar' ? it.drugClassAr : it.drugClassEn} · {it.severity.toUpperCase()}
              </div>
              <div className="text-amber-800 dark:text-amber-300 mt-0.5">{lang === 'ar' ? it.interactionAr : it.interactionEn}</div>
              <div className="font-medium text-amber-900 dark:text-amber-100 mt-0.5">{lang === 'ar' ? it.recommendationAr : it.recommendationEn}</div>
              <div className="text-[11px] text-amber-700/80 dark:text-amber-400/80 mt-0.5">{it.reference}</div>
            </div>
          ))}
        </div>
      )}

      {/* Add Form */}
      <form onSubmit={handleAdd} className="skin-bg-surface border skin-border rounded-lg p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs items-end">
        <div>
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'النوع' : 'Type'}</label>
          <select value={kind} onChange={(e) => setKind(e.target.value as 'medication' | 'supplement')} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
            <option value="medication">{lang === 'ar' ? 'دواء' : 'Medication'}</option>
            <option value="supplement">{lang === 'ar' ? 'مكمل غذائي' : 'Supplement'}</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'اسم المنتج *' : 'Product Name *'}</label>
          <input required value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} placeholder="e.g., Metformin, Warfarin, Vitamin D3" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
        </div>
        <div>
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الجرعة' : 'Dose'}</label>
          <input value={form.dose} onChange={(e) => setForm({ ...form, dose: e.target.value })} placeholder="1000 mg" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
        </div>
        <div>
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'التكرار' : 'Frequency'}</label>
          <input value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} placeholder="Twice daily" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded skin-accent-bg font-medium cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> {lang === 'ar' ? 'إضافة' : 'Add'}
        </button>
        <div className="sm:col-span-2">
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'تاريخ البدء' : 'Start Date'}</label>
          <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
        </div>
        <div className="sm:col-span-2">
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الطبيب الواصف' : 'Prescriber'}</label>
          <input value={form.prescriber} onChange={(e) => setForm({ ...form, prescriber: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
        </div>
        <div className="sm:col-span-2">
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'ملاحظات' : 'Notes'}</label>
          <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[
          { title: lang === 'ar' ? 'الأدوية الحالية' : 'Current Medications', rows: meds, k: 'medication' as const },
          { title: lang === 'ar' ? 'المكملات الغذائية' : 'Dietary Supplements', rows: supps, k: 'supplement' as const },
        ].map(({ title, rows, k }) => (
          <div key={k} className="skin-bg-surface border skin-border rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b skin-border font-semibold text-sm skin-text">{title}</div>
            <table className="w-full text-xs">
              <thead>
                <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                  <th className="py-2 px-3 text-start">{lang === 'ar' ? 'المنتج' : 'Product'}</th>
                  <th className="py-2 px-3 text-start">{lang === 'ar' ? 'الجرعة والتكرار' : 'Dose / Freq'}</th>
                  <th className="py-2 px-3 text-start">{lang === 'ar' ? 'الواصف' : 'Prescriber'}</th>
                  <th className="py-2 px-3 text-end"></th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr><td colSpan={4} className="py-6 text-center skin-text-subtle">{lang === 'ar' ? 'لا توجد سجلات.' : 'No entries recorded.'}</td></tr>
                ) : (
                  rows.map((r) => (
                    <tr key={r.id} className="border-b skin-border last:border-b-0">
                      <td className="py-2 px-3 font-medium skin-text">
                        {r.product_name}
                        {r.notes && <div className="text-[11px] skin-text-subtle font-normal">{r.notes}</div>}
                      </td>
                      <td className="py-2 px-3 skin-text-muted">{r.dose} · {r.frequency}</td>
                      <td className="py-2 px-3 skin-text-subtle">{r.prescriber || '—'}</td>
                      <td className="py-2 px-3 text-end">
                        <button type="button" onClick={() => handleDelete(k, r.id)} className="p-1 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      <div className="text-xs skin-text-subtle">
        {lang === 'ar'
          ? 'تنبيه أمان: لا يقوم النظام باقتراح أدوية أو تعديل جرعات علاجية تلقائياً؛ جميع القرارات الدوائية اختصاص الطبيب المعالج.'
          : 'Safety Policy: This system never prescribes drugs or recommends therapeutic dosages automatically.'}
      </div>
    </div>
  );
};
