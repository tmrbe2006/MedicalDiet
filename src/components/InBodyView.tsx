import React, { useEffect, useState, useCallback } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Activity, Plus, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface InBodyScan {
  id: string;
  scan_date: string;
  weight_kg: number;
  smm_kg: number | null;
  body_fat_kg: number | null;
  body_fat_pct: number | null;
  visceral_fat_level: number | null;
  tbw_l: number | null;
  ecw_l: number | null;
  icw_l: number | null;
  bmr_kcal: number | null;
  phase_angle: number | null;
  notes: string;
}

const tooltipStyle = {
  backgroundColor: 'var(--skin-surface)',
  borderColor: 'var(--skin-border)',
  color: 'var(--skin-text)',
  fontSize: '12px',
  borderRadius: '8px',
};

export const InBodyView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [scans, setScans] = useState<InBodyScan[]>([]);
  const [toast, setToast] = useState('');

  const [scanDate, setScanDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [weightKg, setWeightKg] = useState('');
  const [smmKg, setSmmKg] = useState('');
  const [bodyFatKg, setBodyFatKg] = useState('');
  const [bodyFatPct, setBodyFatPct] = useState('');
  const [visceralFat, setVisceralFat] = useState('');
  const [tbwL, setTbwL] = useState('');
  const [ecwL, setEcwL] = useState('');
  const [icwL, setIcwL] = useState('');
  const [bmrKcal, setBmrKcal] = useState('');
  const [phaseAngle, setPhaseAngle] = useState('');
  const [notes, setNotes] = useState('');

  const loadScans = useCallback(async () => {
    if (!selectedPatient) {
      setScans([]);
      return;
    }
    try {
      const list = await apiFetch<InBodyScan[]>(`/api/inbody/${selectedPatient.id}`);
      setScans(Array.isArray(list) ? list : []);
    } catch {
      setScans([]);
    }
  }, [selectedPatient]);

  useEffect(() => {
    loadScans();
    if (selectedPatient?.current_weight_kg) {
      setWeightKg(String(selectedPatient.current_weight_kg));
    }
  }, [loadScans, selectedPatient]);

  const toNum = (v: string) => (v.trim() === '' ? null : Number(v));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient || !Number(weightKg)) return;
    await apiFetch('/api/inbody', {
      method: 'POST',
      body: JSON.stringify({
        patientId: selectedPatient.id,
        scanDate,
        weightKg: Number(weightKg),
        smmKg: toNum(smmKg),
        bodyFatKg: toNum(bodyFatKg),
        bodyFatPct: toNum(bodyFatPct),
        visceralFatLevel: toNum(visceralFat),
        tbwL: toNum(tbwL),
        ecwL: toNum(ecwL),
        icwL: toNum(icwL),
        bmrKcal: toNum(bmrKcal),
        phaseAngle: toNum(phaseAngle),
        notes,
      }),
    });
    setNotes('');
    setToast(isAr ? 'تم حفظ قياس InBody بنجاح' : 'InBody scan saved');
    setTimeout(() => setToast(''), 2500);
    loadScans();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/inbody/${id}`, { method: 'DELETE' });
    loadScans();
  };

  if (!selectedPatient) {
    return (
      <div className="skin-bg-surface border skin-border rounded-lg p-8 text-center text-sm skin-text-subtle">
        {isAr ? 'اختر مريضاً أولاً من الشريط العلوي لتسجيل ومقارنة قياسات InBody.' : 'Select a patient first to track InBody body composition.'}
      </div>
    );
  }

  const first = scans.length > 0 ? scans[0] : null;
  const latest = scans.length > 0 ? scans[scans.length - 1] : null;
  const ecwRatio = latest?.ecw_l && latest?.tbw_l && latest.tbw_l > 0 ? +(latest.ecw_l / latest.tbw_l).toFixed(3) : null;
  const ecwAlert = ecwRatio != null && ecwRatio > 0.39;

  const delta = (a: number | null | undefined, b: number | null | undefined) => {
    if (a == null || b == null) return null;
    return +(b - a).toFixed(2);
  };

  return (
    <div className="space-y-4">
      {/* Header summary / First vs Latest */}
      {latest && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { label: isAr ? 'الوزن (كجم)' : 'Weight (kg)', val: latest.weight_kg, diff: first ? delta(first.weight_kg, latest.weight_kg) : null, goodDown: true },
            { label: isAr ? 'العضلات SMM (كجم)' : 'SMM (kg)', val: latest.smm_kg ?? '—', diff: first ? delta(first.smm_kg, latest.smm_kg) : null, goodDown: false },
            { label: isAr ? 'نسبة الدهون (%)' : 'Body Fat (%)', val: latest.body_fat_pct != null ? `${latest.body_fat_pct}%` : '—', diff: first ? delta(first.body_fat_pct, latest.body_fat_pct) : null, goodDown: true },
            { label: isAr ? 'الدهون الحشوية' : 'Visceral Fat', val: latest.visceral_fat_level ?? '—', diff: first ? delta(first.visceral_fat_level, latest.visceral_fat_level) : null, goodDown: true },
            { label: isAr ? 'نسبة ECW/TBW' : 'ECW/TBW Ratio', val: ecwRatio ?? '—', diff: null, alert: ecwAlert },
          ].map((c, idx) => (
            <div key={idx} className={`skin-bg-surface border rounded-lg p-3 ${c.alert ? 'border-amber-500 bg-amber-500/10' : 'skin-border'}`}>
              <div className="text-[11px] skin-text-subtle flex items-center justify-between">
                <span>{c.label}</span>
                {c.alert && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
              </div>
              <div className="text-xl font-bold font-mono-num skin-text mt-1">{c.val}</div>
              {scans.length >= 2 && c.diff != null && (
                <div className={`text-[11px] font-mono-num font-semibold mt-0.5 ${
                  c.diff === 0 ? 'skin-text-subtle' : (c.goodDown ? c.diff < 0 : c.diff > 0) ? 'text-emerald-600' : 'text-rose-600'
                }`}>
                  {c.diff > 0 ? `+${c.diff}` : c.diff} {isAr ? 'عن أول قياس' : 'vs 1st scan'}
                </div>
              )}
              {c.alert && (
                <div className="text-[10px] text-amber-700 dark:text-amber-400 mt-0.5">
                  {isAr ? 'احتمال احتباس سوائل (>0.39)' : 'Possible edema (>0.39)'}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Form + Trend chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form onSubmit={handleSave} className="no-print lg:col-span-5 skin-bg-surface border skin-border rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold skin-text flex items-center gap-1.5">
              <Activity className="w-4 h-4 skin-accent-text" />
              <span>{isAr ? 'تسجيل قياس InBody جديد' : 'Record InBody Scan'}</span>
            </h3>
            {toast && (
              <span className="text-[11px] text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {toast}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'تاريخ القياس' : 'Scan Date'}</label>
              <input type="date" value={scanDate} onChange={(e) => setScanDate(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'الوزن (كجم)*' : 'Weight (kg)*'}</label>
              <input type="number" step="0.1" required value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'كتلة العضلات SMM (كجم)' : 'SMM (kg)'}</label>
              <input type="number" step="0.1" value={smmKg} onChange={(e) => setSmmKg(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'كتلة الدهون BFM (كجم)' : 'Body Fat (kg)'}</label>
              <input type="number" step="0.1" value={bodyFatKg} onChange={(e) => setBodyFatKg(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'نسبة الدهون PBF (%)' : 'Body Fat (%)'}</label>
              <input type="number" step="0.1" value={bodyFatPct} onChange={(e) => setBodyFatPct(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'الدهون الحشوية (Level)' : 'Visceral Fat Level'}</label>
              <input type="number" step="1" value={visceralFat} onChange={(e) => setVisceralFat(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'الماء الكلي TBW (لتر)' : 'TBW (L)'}</label>
              <input type="number" step="0.1" value={tbwL} onChange={(e) => setTbwL(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'الماء خارج الخلايا ECW (لتر)' : 'ECW (L)'}</label>
              <input type="number" step="0.1" value={ecwL} onChange={(e) => setEcwL(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'الماء داخل الخلايا ICW (لتر)' : 'ICW (L)'}</label>
              <input type="number" step="0.1" value={icwL} onChange={(e) => setIcwL(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">{isAr ? 'معدل الأيض BMR (kcal)' : 'BMR (kcal)'}</label>
              <input type="number" step="1" value={bmrKcal} onChange={(e) => setBmrKcal(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            </div>
            <div className="col-span-2">
              <label className="text-[11px] skin-text-subtle">{isAr ? 'زاوية الطور Phase Angle (°)' : 'Phase Angle (°)'}</label>
              <input type="number" step="0.1" value={phaseAngle} onChange={(e) => setPhaseAngle(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            </div>
            <div className="col-span-2">
              <label className="text-[11px] skin-text-subtle">{isAr ? 'ملاحظات' : 'Notes'}</label>
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full mt-0.5 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
            </div>
          </div>

          <button type="submit" className="w-full flex items-center justify-center gap-1.5 py-2 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer">
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'حفظ القياس' : 'Save Scan'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 skin-bg-surface border skin-border rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-bold skin-text">
            {isAr ? 'منحنى تطور الوزن والعضلات ونسبة الدهون' : 'Longitudinal Body Composition Trend'}
          </h3>
          {scans.length < 2 ? (
            <div className="h-64 flex items-center justify-center text-xs skin-text-subtle">
              {isAr ? 'سجّل قياسين على الأقل لإظهار المنحنى والمقارنة التلقائية.' : 'Record at least 2 scans to display the longitudinal chart.'}
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scans}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="scan_date" tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="weight_kg" name={isAr ? 'الوزن (كجم)' : 'Weight'} stroke="#0284c7" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="smm_kg" name={isAr ? 'العضلات SMM' : 'SMM (kg)'} stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="body_fat_pct" name={isAr ? 'نسبة الدهون %' : 'Body Fat %'} stroke="#e11d48" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* History table */}
      {scans.length > 0 && (
        <div className="skin-bg-surface border skin-border rounded-lg p-4 overflow-x-auto">
          <h3 className="text-sm font-bold skin-text mb-2.5">{isAr ? 'سجل القياسات السابقة' : 'InBody Scan History'}</h3>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b skin-border skin-text-subtle">
                <th className="py-2 px-2 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'الوزن' : 'Weight'}</th>
                <th className="py-2 px-2 text-center">SMM</th>
                <th className="py-2 px-2 text-center">{isAr ? 'دهون (كجم)' : 'BF kg'}</th>
                <th className="py-2 px-2 text-center">PBF%</th>
                <th className="py-2 px-2 text-center">{isAr ? 'حشوية' : 'VF'}</th>
                <th className="py-2 px-2 text-center">ECW/TBW</th>
                <th className="py-2 px-2 text-center">BMR</th>
                <th className="py-2 px-2 text-center no-print">{isAr ? 'حذف' : 'Del'}</th>
              </tr>
            </thead>
            <tbody className="divide-y skin-border font-mono-num">
              {scans.map((s) => {
                const ratio = s.ecw_l && s.tbw_l && s.tbw_l > 0 ? (s.ecw_l / s.tbw_l).toFixed(3) : '—';
                return (
                  <tr key={s.id}>
                    <td className="py-2 px-2 skin-text">{s.scan_date}</td>
                    <td className="py-2 px-2 text-center font-bold skin-text">{s.weight_kg}</td>
                    <td className="py-2 px-2 text-center skin-text">{s.smm_kg ?? '—'}</td>
                    <td className="py-2 px-2 text-center skin-text">{s.body_fat_kg ?? '—'}</td>
                    <td className="py-2 px-2 text-center skin-text">{s.body_fat_pct != null ? `${s.body_fat_pct}%` : '—'}</td>
                    <td className="py-2 px-2 text-center skin-text">{s.visceral_fat_level ?? '—'}</td>
                    <td className="py-2 px-2 text-center skin-text">{ratio}</td>
                    <td className="py-2 px-2 text-center skin-text">{s.bmr_kcal ?? '—'}</td>
                    <td className="py-2 px-2 text-center no-print">
                      <button type="button" onClick={() => handleDelete(s.id)} className="text-rose-500 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
