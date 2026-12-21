import React, { useEffect, useState, useCallback } from 'react';
import { Syringe, Plus, Trash2, ShieldCheck, CheckCircle2 } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface Glp1Row {
  id: string;
  log_date: string;
  medication: string;
  dose_mg: number;
  weight_kg: number | null;
  nausea: number;
  constipation: number;
  reflux: number;
  low_appetite: number;
  fatigue: number;
  protein_g_target: number | null;
  water_l: number | null;
  notes: string;
}

const MED_OPTIONS = [
  'Semaglutide (Ozempic)',
  'Semaglutide (Wegovy)',
  'Tirzepatide (Mounjaro)',
  'Liraglutide (Saxenda)',
  'Oral Semaglutide (Rybelsus)',
];

const SEVERITY_LABELS = [
  { val: 0, ar: 'لا يوجد', en: 'None' },
  { val: 1, ar: 'خفيف', en: 'Mild' },
  { val: 2, ar: 'متوسط', en: 'Moderate' },
  { val: 3, ar: 'شديد', en: 'Severe' },
];

export const Glp1TrackerView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [logs, setLogs] = useState<Glp1Row[]>([]);
  const [toast, setToast] = useState('');

  const [logDate, setLogDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [medication, setMedication] = useState(MED_OPTIONS[0]);
  const [doseMg, setDoseMg] = useState('0.25');
  const [weightKg, setWeightKg] = useState('');
  const [nausea, setNausea] = useState(0);
  const [constipation, setConstipation] = useState(0);
  const [reflux, setReflux] = useState(0);
  const [lowAppetite, setLowAppetite] = useState(1);
  const [fatigue, setFatigue] = useState(0);
  const [waterL, setWaterL] = useState('2.5');
  const [notes, setNotes] = useState('');

  const loadLogs = useCallback(async () => {
    if (!selectedPatient) {
      setLogs([]);
      return;
    }
    try {
      const list = await apiFetch<Glp1Row[]>(`/api/glp1/${selectedPatient.id}`);
      setLogs(Array.isArray(list) ? list : []);
    } catch {
      setLogs([]);
    }
  }, [selectedPatient]);

  useEffect(() => {
    loadLogs();
    if (selectedPatient?.current_weight_kg) {
      setWeightKg(String(selectedPatient.current_weight_kg));
    }
  }, [loadLogs, selectedPatient]);

  if (!selectedPatient) {
    return (
      <div className="skin-bg-surface border skin-border rounded-lg p-8 text-center text-sm skin-text-subtle">
        {isAr
          ? 'اختر مريضاً أولاً من الشريط العلوي لتسجيل جرعات أدوية التخسيس (GLP-1) والأعراض الجانبية.'
          : 'Select a patient first to track GLP-1 therapy nutrition & side effects.'}
      </div>
    );
  }

  // Lean-mass protection protein target (1.2–1.5 g/kg ideal body weight)
  const hM = Math.max(1.2, (selectedPatient.height_cm || 170) / 100);
  const ibwRef = Math.round(22.5 * hM * hM);
  const refWeight = selectedPatient.target_weight_kg || ibwRef;
  const minProtein = Math.round(refWeight * 1.2);
  const maxProtein = Math.round(refWeight * 1.5);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/glp1', {
      method: 'POST',
      body: JSON.stringify({
        patientId: selectedPatient.id,
        logDate,
        medication,
        doseMg: Number(doseMg) || 0,
        weightKg: weightKg ? Number(weightKg) : null,
        nausea,
        constipation,
        reflux,
        lowAppetite,
        fatigue,
        proteinGTarget: minProtein,
        waterL: waterL ? Number(waterL) : null,
        notes,
      }),
    });
    setNotes('');
    setToast(isAr ? 'تم حفظ متابعة GLP-1 بنجاح' : 'GLP-1 log saved');
    setTimeout(() => setToast(''), 2500);
    loadLogs();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/glp1/${id}`, { method: 'DELETE' });
    loadLogs();
  };

  return (
    <div className="space-y-4">
      {/* Lean-mass protection recommendation banner */}
      <div className="skin-bg-surface border skin-border rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold skin-text">
              {isAr ? 'هدف البروتين لحماية العضلات' : 'Lean-Mass Protein Target'}
            </div>
            <div className="text-lg font-bold font-mono-num text-emerald-600">
              {minProtein}–{maxProtein} {isAr ? 'جم/يوم' : 'g/day'}
            </div>
            <div className="text-[11px] skin-text-subtle">
              {isAr ? `محسوب على وزن مرجعي ${refWeight} كجم (1.2–1.5 جم/كجم)` : `Based on ${refWeight} kg ref weight`}
            </div>
          </div>
        </div>
        <div className="text-xs skin-text-muted leading-relaxed md:col-span-2">
          <div className="font-bold skin-text mb-1">{isAr ? 'إرشادات غذائية سريعة مع GLP-1:' : 'Quick GLP-1 Nutrition Guidance:'}</div>
          <ul className="space-y-0.5 text-[11px]">
            <li>• {isAr ? 'ابدأ الوجبة بالبروتين أولاً عند ضعف الشهية مع وجبات صغيرة متكررة.' : 'Prioritize protein first with smaller, frequent meals.'}</li>
            <li>• {isAr ? 'للغثيان والارتجاع: تجنب المقليات والأكل قبل النوم بـ 3 ساعات.' : 'For nausea/reflux: avoid fried foods and late-night eating.'}</li>
            <li>• {isAr ? 'للإمساك: 2.5 لتر ماء يومياً + ألياف ذائبة (شوفان/بذور شيا/كيوي).' : 'For constipation: 2.5L water + gentle soluble fiber.'}</li>
          </ul>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSave} className="no-print skin-bg-surface border skin-border rounded-lg p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold skin-text flex items-center gap-1.5">
            <Syringe className="w-4 h-4 skin-accent-text" />
            <span>{isAr ? 'تسجيل جرعة ومتابعة أسبوعية' : 'Record Weekly Dose & Symptoms'}</span>
          </h3>
          {toast && (
            <span className="text-emerald-600 flex items-center gap-1 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> {toast}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'التاريخ' : 'Date'}</label>
            <input type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'الدواء' : 'Medication'}</label>
            <select value={medication} onChange={(e) => setMedication(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
              {MED_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'الجرعة (mg)' : 'Dose (mg)'}</label>
            <input type="number" step="0.05" value={doseMg} onChange={(e) => setDoseMg(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'الوزن (كجم)' : 'Weight (kg)'}</label>
            <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'الماء (لتر/يوم)' : 'Water (L/d)'}</label>
            <input type="number" step="0.25" value={waterL} onChange={(e) => setWaterL(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            { label: isAr ? 'غثيان' : 'Nausea', val: nausea, set: setNausea },
            { label: isAr ? 'إمساك' : 'Constipation', val: constipation, set: setConstipation },
            { label: isAr ? 'ارتجاع / حموضة' : 'Reflux', val: reflux, set: setReflux },
            { label: isAr ? 'ضعف شهية شديد' : 'Low Appetite', val: lowAppetite, set: setLowAppetite },
            { label: isAr ? 'إرهاق' : 'Fatigue', val: fatigue, set: setFatigue },
          ].map((s, idx) => (
            <div key={idx}>
              <label className="text-[11px] skin-text-subtle">{s.label}</label>
              <select
                value={s.val}
                onChange={(e) => s.set(Number(e.target.value))}
                className="w-full mt-1 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
              >
                {SEVERITY_LABELS.map((opt) => (
                  <option key={opt.val} value={opt.val}>{isAr ? opt.ar : opt.en}</option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 items-end">
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={isAr ? 'ملاحظات (مثال: تناول مخفوق البروتين، توصيات الطبيب)...' : 'Notes...'}
            className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          />
          <button type="submit" className="flex items-center gap-1.5 px-4 py-1.5 rounded-md skin-accent-bg font-semibold cursor-pointer">
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'حفظ المتابعة' : 'Save Log'}</span>
          </button>
        </div>
      </form>

      {/* Logs table */}
      {logs.length > 0 && (
        <div className="skin-bg-surface border skin-border rounded-lg p-4 overflow-x-auto">
          <h3 className="text-sm font-bold skin-text mb-2.5">{isAr ? 'سجل جرعات وأعراض GLP-1' : 'GLP-1 Follow-Up History'}</h3>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b skin-border skin-text-subtle">
                <th className="py-2 px-2 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="py-2 px-2 text-start">{isAr ? 'الدواء' : 'Medication'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'الجرعة' : 'Dose'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'الوزن' : 'Weight'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'غثيان/إمساك/ارتجاع' : 'GI Score'}</th>
                <th className="py-2 px-2 text-center no-print">{isAr ? 'حذف' : 'Del'}</th>
              </tr>
            </thead>
            <tbody className="divide-y skin-border">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2 px-2 font-mono-num skin-text">{l.log_date}</td>
                  <td className="py-2 px-2 skin-text">{l.medication}</td>
                  <td className="py-2 px-2 text-center font-mono-num font-bold skin-accent-text">{l.dose_mg} mg</td>
                  <td className="py-2 px-2 text-center font-mono-num skin-text">{l.weight_kg ? `${l.weight_kg} kg` : '—'}</td>
                  <td className="py-2 px-2 text-center font-mono-num skin-text">
                    {l.nausea} / {l.constipation} / {l.reflux}
                  </td>
                  <td className="py-2 px-2 text-center no-print">
                    <button type="button" onClick={() => handleDelete(l.id)} className="text-rose-500 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
