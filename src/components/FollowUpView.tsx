import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { Plus } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface VisitRow {
  id: string;
  visit_date: string;
  weight_kg: number;
  bmi: number | null;
  waist_cm: number | null;
  body_fat_pct: number | null;
  target_kcal: number | null;
  compliance_pct: number;
  feedback: string;
  clinical_notes: string;
}

interface FollowUpViewProps {
  lang: Lang;
  selectedPatient: PatientRecord | null;
  onPatientUpdated: () => void;
}

export const FollowUpView: React.FC<FollowUpViewProps> = ({ lang, selectedPatient, onPatientUpdated }) => {
  const [visits, setVisits] = useState<VisitRow[]>([]);
  const [visitDate, setVisitDate] = useState(new Date().toISOString().slice(0, 10));
  const [weightKg, setWeightKg] = useState<string>('');
  const [waistCm, setWaistCm] = useState<string>('');
  const [bodyFatPct, setBodyFatPct] = useState<string>('');
  const [targetKcal, setTargetKcal] = useState<string>('1800');
  const [compliancePct, setCompliancePct] = useState(85);
  const [feedback, setFeedback] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');

  const loadVisits = () => {
    if (!selectedPatient) return;
    apiFetch<VisitRow[]>(`/api/visits/${selectedPatient.id}`).then(setVisits);
  };

  useEffect(() => {
    if (selectedPatient) {
      setWeightKg(String(selectedPatient.current_weight_kg));
      setWaistCm(selectedPatient.waist_cm ? String(selectedPatient.waist_cm) : '');
      loadVisits();
    } else {
      setVisits([]);
    }
  }, [selectedPatient]);

  const recordVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    await apiFetch('/api/visits', {
      method: 'POST',
      body: JSON.stringify({
        patientId: selectedPatient.id,
        visitDate,
        weightKg: Number(weightKg),
        waistCm: waistCm ? Number(waistCm) : null,
        bodyFatPct: bodyFatPct ? Number(bodyFatPct) : null,
        targetKcal: targetKcal ? Number(targetKcal) : null,
        compliancePct: Number(compliancePct),
        feedback,
        clinicalNotes,
      }),
    });
    setFeedback('');
    setClinicalNotes('');
    loadVisits();
    onPatientUpdated();
  };

  if (!selectedPatient) {
    return (
      <div className="skin-bg-surface border skin-border rounded-lg p-12 text-center text-sm skin-text-subtle">
        {lang === 'ar' ? 'اختر مريضاً من الشريط العلوي لعرض وسجل المتابعة والزيارات.' : 'Select a patient from the top bar to manage follow-up visits and progress charts.'}
      </div>
    );
  }

  const latest = visits[visits.length - 1];
  const prev = visits.length >= 2 ? visits[visits.length - 2] : null;
  const weightDelta = latest && prev ? +(latest.weight_kg - prev.weight_kg).toFixed(2) : null;
  const waistDelta = latest && prev && latest.waist_cm && prev.waist_cm ? +(latest.waist_cm - prev.waist_cm).toFixed(1) : null;

  return (
    <div className="space-y-5">
      {/* Progress Summary vs Previous Visit */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="skin-bg-surface border skin-border rounded-lg p-4">
          <div className="text-xs skin-text-subtle">{lang === 'ar' ? 'الوزن الحالي' : 'Current Weight'}</div>
          <div className="text-2xl font-bold font-mono-num skin-text mt-1">{selectedPatient.current_weight_kg} kg</div>
          <div className="text-xs skin-text-subtle mt-1">
            {weightDelta !== null ? `${lang === 'ar' ? 'عن الزيارة السابقة:' : 'vs prev:'} ${weightDelta > 0 ? '+' : ''}${weightDelta} kg` : '—'}
          </div>
        </div>
        <div className="skin-bg-surface border skin-border rounded-lg p-4">
          <div className="text-xs skin-text-subtle">{lang === 'ar' ? 'الوزن المستهدف' : 'Target Weight'}</div>
          <div className="text-2xl font-bold font-mono-num skin-accent-text mt-1">{selectedPatient.target_weight_kg ?? '—'} kg</div>
          <div className="text-xs skin-text-subtle mt-1">
            {selectedPatient.target_weight_kg
              ? `${lang === 'ar' ? 'المتبقي:' : 'Remaining:'} ${(selectedPatient.current_weight_kg - selectedPatient.target_weight_kg).toFixed(1)} kg`
              : '—'}
          </div>
        </div>
        <div className="skin-bg-surface border skin-border rounded-lg p-4">
          <div className="text-xs skin-text-subtle">{lang === 'ar' ? 'محيط الخصر' : 'Waist Circumference'}</div>
          <div className="text-2xl font-bold font-mono-num skin-text mt-1">{latest?.waist_cm ?? selectedPatient.waist_cm ?? '—'} cm</div>
          <div className="text-xs skin-text-subtle mt-1">
            {waistDelta !== null ? `${waistDelta > 0 ? '+' : ''}${waistDelta} cm` : '—'}
          </div>
        </div>
        <div className="skin-bg-surface border skin-border rounded-lg p-4">
          <div className="text-xs skin-text-subtle">{lang === 'ar' ? 'الالتزام الأخير' : 'Latest Compliance'}</div>
          <div className="text-2xl font-bold font-mono-num skin-text mt-1">{latest?.compliance_pct ?? '—'}%</div>
          <div className="text-xs skin-text-subtle mt-1">{visits.length} {lang === 'ar' ? 'زيارات مسجلة' : 'recorded visits'}</div>
        </div>
      </div>

      {/* Add Visit Form */}
      <form onSubmit={recordVisit} className="skin-bg-surface border skin-border rounded-lg p-5 space-y-3 text-xs">
        <div className="font-semibold text-sm skin-text">{lang === 'ar' ? 'تسجيل زيارة متابعة جديدة' : 'Record New Follow-up Visit'}</div>
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'تاريخ الزيارة' : 'Date'}</label>
            <input type="date" required value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'}</label>
            <input type="number" step="0.1" required value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الخصر (سم)' : 'Waist (cm)'}</label>
            <input type="number" step="0.1" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الدهون %' : 'Body Fat %'}</label>
            <input type="number" step="0.1" value={bodyFatPct} onChange={(e) => setBodyFatPct(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'السعرات المستهدفة' : 'Target kcal'}</label>
            <input type="number" value={targetKcal} onChange={(e) => setTargetKcal(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الالتزام %' : 'Compliance %'}</label>
            <input type="number" min={0} max={100} value={compliancePct} onChange={(e) => setCompliancePct(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div className="sm:col-span-3">
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'رأي المريض' : 'Patient Feedback'}</label>
            <input value={feedback} onChange={(e) => setFeedback(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
          </div>
          <div className="sm:col-span-3 flex gap-2 items-end">
            <div className="flex-1">
              <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'ملاحظات سريرية' : 'Clinical Notes'}</label>
              <input value={clinicalNotes} onChange={(e) => setClinicalNotes(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded skin-accent-bg font-medium cursor-pointer whitespace-nowrap">
              <Plus className="w-3.5 h-3.5" /> {lang === 'ar' ? 'حفظ الزيارة' : 'Save Visit'}
            </button>
          </div>
        </div>
      </form>

      {/* Progress Charts */}
      {visits.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="skin-bg-surface border skin-border rounded-lg p-5">
            <h3 className="text-sm font-semibold skin-text mb-3">{lang === 'ar' ? 'منحنى الوزن نحو الهدف' : 'Weight Trajectory vs Target'}</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={visits}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="visit_date" tick={{ fontSize: 11 }} />
                  <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--skin-surface)', borderColor: 'var(--skin-border)', fontSize: '12px' }} />
                  <Line type="monotone" dataKey="weight_kg" name="Weight (kg)" stroke="var(--skin-accent)" strokeWidth={2} />
                  {selectedPatient.target_weight_kg && (
                    <ReferenceLine y={selectedPatient.target_weight_kg} stroke="#16a34a" strokeDasharray="4 4" label={{ value: 'Target', fontSize: 10 }} />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="skin-bg-surface border skin-border rounded-lg p-5">
            <h3 className="text-sm font-semibold skin-text mb-3">{lang === 'ar' ? 'منحنى BMI ومحيط الخصر' : 'BMI & Waist Circumference Trend'}</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={visits}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="visit_date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--skin-surface)', borderColor: 'var(--skin-border)', fontSize: '12px' }} />
                  <Line type="monotone" dataKey="bmi" name="BMI" stroke="#0284c7" strokeWidth={2} />
                  <Line type="monotone" dataKey="waist_cm" name="Waist (cm)" stroke="#d97706" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* History Table */}
      <div className="skin-bg-surface border skin-border rounded-lg overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
              <th className="py-2.5 px-3 text-start">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
              <th className="py-2.5 px-3 text-end">{lang === 'ar' ? 'الوزن' : 'Weight'}</th>
              <th className="py-2.5 px-3 text-end">BMI</th>
              <th className="py-2.5 px-3 text-end">{lang === 'ar' ? 'الخصر' : 'Waist'}</th>
              <th className="py-2.5 px-3 text-end">{lang === 'ar' ? 'السعرات' : 'Target kcal'}</th>
              <th className="py-2.5 px-3 text-end">{lang === 'ar' ? 'الالتزام' : 'Compliance'}</th>
              <th className="py-2.5 px-3 text-start">{lang === 'ar' ? 'ملاحظات' : 'Clinical Notes'}</th>
            </tr>
          </thead>
          <tbody>
            {visits.length === 0 ? (
              <tr><td colSpan={7} className="py-8 text-center skin-text-subtle">{lang === 'ar' ? 'لا توجد زيارات مسجلة.' : 'No visits logged yet.'}</td></tr>
            ) : (
              [...visits].reverse().map((v) => (
                <tr key={v.id} className="border-b skin-border last:border-b-0">
                  <td className="py-2 px-3 font-mono-num">{v.visit_date}</td>
                  <td className="py-2 px-3 text-end font-mono-num font-semibold">{v.weight_kg} kg</td>
                  <td className="py-2 px-3 text-end font-mono-num">{v.bmi ?? '—'}</td>
                  <td className="py-2 px-3 text-end font-mono-num">{v.waist_cm ?? '—'}</td>
                  <td className="py-2 px-3 text-end font-mono-num">{v.target_kcal ?? '—'}</td>
                  <td className="py-2 px-3 text-end font-mono-num">{v.compliance_pct}%</td>
                  <td className="py-2 px-3 skin-text-muted">{v.clinical_notes || v.feedback || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
