import React, { useEffect, useState, useCallback } from 'react';
import { NotebookPen, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface DiaryRow {
  id: string;
  entry_date: string;
  water_l: number;
  sleep_hours: number;
  energy_level: number;
  bloating: number;
  headache: number;
  bowel_status: 'normal' | 'constipated' | 'loose' | 'irregular';
  suspected_foods: string;
  notes: string;
}

export const SymptomDiaryView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [entries, setEntries] = useState<DiaryRow[]>([]);
  const [toast, setToast] = useState('');

  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [waterL, setWaterL] = useState('2');
  const [sleepHours, setSleepHours] = useState('7');
  const [energyLevel, setEnergyLevel] = useState(3);
  const [bloating, setBloating] = useState(0);
  const [headache, setHeadache] = useState(0);
  const [bowelStatus, setBowelStatus] = useState<'normal' | 'constipated' | 'loose' | 'irregular'>('normal');
  const [suspectedFoods, setSuspectedFoods] = useState('');
  const [notes, setNotes] = useState('');

  const loadEntries = useCallback(async () => {
    if (!selectedPatient) {
      setEntries([]);
      return;
    }
    try {
      const list = await apiFetch<DiaryRow[]>(`/api/symptom-diary/${selectedPatient.id}`);
      setEntries(Array.isArray(list) ? list : []);
    } catch {
      setEntries([]);
    }
  }, [selectedPatient]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  if (!selectedPatient) {
    return (
      <div className="skin-bg-surface border skin-border rounded-lg p-8 text-center text-sm skin-text-subtle">
        {isAr ? 'اختر مريضاً أولاً من الشريط العلوي لتسجيل مفكرة الأعراض والماء والنوم.' : 'Select a patient first to record the symptom & habit diary.'}
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/symptom-diary', {
      method: 'POST',
      body: JSON.stringify({
        patientId: selectedPatient.id,
        entryDate,
        waterL: Number(waterL) || 0,
        sleepHours: Number(sleepHours) || 0,
        energyLevel,
        bloating,
        headache,
        bowelStatus,
        suspectedFoods,
        notes,
      }),
    });
    setSuspectedFoods('');
    setNotes('');
    setToast(isAr ? 'تم حفظ اليومية' : 'Entry saved');
    setTimeout(() => setToast(''), 2000);
    loadEntries();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/symptom-diary/${id}`, { method: 'DELETE' });
    loadEntries();
  };

  const bowelLabel = (s: string) =>
    ({
      normal: isAr ? 'طبيعي' : 'Normal',
      constipated: isAr ? 'إمساك' : 'Constipated',
      loose: isAr ? 'إسهال' : 'Loose',
      irregular: isAr ? 'متقلب' : 'Irregular',
    }[s] || s);

  const avgWater = entries.length > 0 ? (entries.reduce((s, x) => s + Number(x.water_l || 0), 0) / entries.length).toFixed(1) : '—';
  const avgSleep = entries.length > 0 ? (entries.reduce((s, x) => s + Number(x.sleep_hours || 0), 0) / entries.length).toFixed(1) : '—';
  const avgEnergy = entries.length > 0 ? (entries.reduce((s, x) => s + Number(x.energy_level || 0), 0) / entries.length).toFixed(1) : '—';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="skin-bg-surface border skin-border rounded-lg p-3">
          <div className="text-[11px] skin-text-subtle">{isAr ? 'متوسط الماء اليومي' : 'Avg Water'}</div>
          <div className="text-xl font-bold font-mono-num skin-accent-text mt-0.5">{avgWater} L</div>
        </div>
        <div className="skin-bg-surface border skin-border rounded-lg p-3">
          <div className="text-[11px] skin-text-subtle">{isAr ? 'متوسط ساعات النوم' : 'Avg Sleep'}</div>
          <div className="text-xl font-bold font-mono-num skin-text mt-0.5">{avgSleep} h</div>
        </div>
        <div className="skin-bg-surface border skin-border rounded-lg p-3">
          <div className="text-[11px] skin-text-subtle">{isAr ? 'متوسط الطاقة (1–5)' : 'Avg Energy'}</div>
          <div className="text-xl font-bold font-mono-num text-emerald-600 mt-0.5">{avgEnergy}</div>
        </div>
      </div>

      <form onSubmit={handleSave} className="no-print skin-bg-surface border skin-border rounded-lg p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold skin-text flex items-center gap-1.5">
            <NotebookPen className="w-4 h-4 skin-accent-text" />
            <span>{isAr ? 'إضافة يومية أعراض وعادات' : 'Log Daily Symptoms & Habits'}</span>
          </h3>
          {toast && (
            <span className="text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> {toast}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'التاريخ' : 'Date'}</label>
            <input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} className="w-full mt-1 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'الماء (لتر)' : 'Water (L)'}</label>
            <input type="number" step="0.25" value={waterL} onChange={(e) => setWaterL(e.target.value)} className="w-full mt-1 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'النوم (ساعة)' : 'Sleep (h)'}</label>
            <input type="number" step="0.5" value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} className="w-full mt-1 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'الطاقة (1–5)' : 'Energy (1–5)'}</label>
            <select value={energyLevel} onChange={(e) => setEnergyLevel(Number(e.target.value))} className="w-full mt-1 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'الانتفاخ (0–3)' : 'Bloating (0–3)'}</label>
            <select value={bloating} onChange={(e) => setBloating(Number(e.target.value))} className="w-full mt-1 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
              {[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'الهضم / الإخراج' : 'Bowel'}</label>
            <select value={bowelStatus} onChange={(e) => setBowelStatus(e.target.value as 'normal' | 'constipated' | 'loose' | 'irregular')} className="w-full mt-1 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
              <option value="normal">{isAr ? 'طبيعي' : 'Normal'}</option>
              <option value="constipated">{isAr ? 'إمساك' : 'Constipated'}</option>
              <option value="loose">{isAr ? 'إسهال' : 'Loose'}</option>
              <option value="irregular">{isAr ? 'متقلب' : 'Irregular'}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'الصداع (0–3)' : 'Headache (0–3)'}</label>
            <select value={headache} onChange={(e) => setHeadache(Number(e.target.value))} className="w-full mt-1 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
              {[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'أطعمة يُشتبه بتسبّبها بالأعراض' : 'Suspected Trigger Foods'}</label>
            <input value={suspectedFoods} onChange={(e) => setSuspectedFoods(e.target.value)} placeholder={isAr ? 'مثال: بصل، حليب، بقوليات...' : 'e.g. onion, milk...'} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
          </div>
          <button type="submit" className="flex items-center justify-center gap-1.5 py-2 rounded-md skin-accent-bg font-semibold cursor-pointer">
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'حفظ اليومية' : 'Save Entry'}</span>
          </button>
        </div>
      </form>

      {entries.length > 0 && (
        <div className="skin-bg-surface border skin-border rounded-lg p-4 overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b skin-border skin-text-subtle">
                <th className="py-2 px-2 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'ماء' : 'Water'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'نوم' : 'Sleep'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'طاقة' : 'Energy'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'انتفاخ/صداع' : 'Bloat/Head'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'الإخراج' : 'Bowel'}</th>
                <th className="py-2 px-2 text-start">{isAr ? 'محفّزات محتملة' : 'Triggers'}</th>
                <th className="py-2 px-2 text-center no-print">{isAr ? 'حذف' : 'Del'}</th>
              </tr>
            </thead>
            <tbody className="divide-y skin-border">
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="py-2 px-2 font-mono-num skin-text">{e.entry_date}</td>
                  <td className="py-2 px-2 text-center font-mono-num skin-text">{e.water_l} L</td>
                  <td className="py-2 px-2 text-center font-mono-num skin-text">{e.sleep_hours} h</td>
                  <td className="py-2 px-2 text-center font-mono-num skin-text">{e.energy_level}/5</td>
                  <td className="py-2 px-2 text-center font-mono-num skin-text">{e.bloating} / {e.headache}</td>
                  <td className="py-2 px-2 text-center skin-text-muted">{bowelLabel(e.bowel_status)}</td>
                  <td className="py-2 px-2 skin-text">{e.suspected_foods || '—'}</td>
                  <td className="py-2 px-2 text-center no-print">
                    <button type="button" onClick={() => handleDelete(e.id)} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5 inline" /></button>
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
