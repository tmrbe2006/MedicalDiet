import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { calculateMacronutrients, type MacroInput } from '../../shared/clinicalEngine.ts';

interface MacrosViewProps {
  lang: Lang;
  selectedPatient: PatientRecord | null;
  initialKcal: number;
}

export const MacrosView: React.FC<MacrosViewProps> = ({ lang, selectedPatient, initialKcal }) => {
  const [targetKcal, setTargetKcal] = useState(initialKcal || 1850);
  const [weightKg, setWeightKg] = useState(80);
  const [ageYears, setAgeYears] = useState(35);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [proteinMode, setProteinMode] = useState<'percent' | 'g_per_kg'>('g_per_kg');
  const [proteinPct, setProteinPct] = useState(25);
  const [proteinPerKg, setProteinPerKg] = useState(1.2);
  const [carbsPct, setCarbsPct] = useState(45);
  const [fatPct, setFatPct] = useState(30);
  const [clinicalProfile, setClinicalProfile] = useState<MacroInput['clinicalProfile']>('general');

  useEffect(() => {
    if (initialKcal > 0) setTargetKcal(initialKcal);
  }, [initialKcal]);

  useEffect(() => {
    if (selectedPatient) {
      setWeightKg(selectedPatient.current_weight_kg);
      setAgeYears(selectedPatient.age_years);
      setGender(selectedPatient.gender);
      const d = (selectedPatient.current_diseases || '').toLowerCase();
      if (d.includes('dialysis') || d.includes('غسيل')) setClinicalProfile('dialysis');
      else if (d.includes('ckd') || d.includes('kidney') || d.includes('كلى')) {
        setClinicalProfile('ckd_non_dialysis');
        setProteinMode('g_per_kg');
        setProteinPerKg(0.8);
      } else if (d.includes('diabetes') || d.includes('سكري')) setClinicalProfile('diabetes');
      else if (d.includes('hypertension') || d.includes('ضغط')) setClinicalProfile('hypertension');
      else if (d.includes('dyslipid') || d.includes('دهون')) setClinicalProfile('dyslipidemia');
      else if (selectedPatient.is_pregnant === 1) setClinicalProfile('pregnancy');
    }
  }, [selectedPatient]);

  const res = calculateMacronutrients({
    targetKcal: Number(targetKcal),
    weightKg: Number(weightKg),
    ageYears: Number(ageYears),
    gender,
    proteinMode,
    proteinPct: Number(proteinPct),
    proteinPerKg: Number(proteinPerKg),
    carbsPct: Number(carbsPct),
    fatPct: Number(fatPct),
    clinicalProfile,
  });

  const rows = [
    { name: lang === 'ar' ? 'البروتين (Protein)' : 'Protein', g: res.protein.grams, gkg: res.protein.gPerKg, kcal: res.protein.kcal, pct: res.protein.percent },
    { name: lang === 'ar' ? 'الكربوهيدرات (Carbohydrates)' : 'Carbohydrates', g: res.carbs.grams, gkg: res.carbs.gPerKg, kcal: res.carbs.kcal, pct: res.carbs.percent },
    { name: lang === 'ar' ? 'الدهون الكلية (Total Fat)' : 'Total Fat', g: res.fat.grams, gkg: res.fat.gPerKg, kcal: res.fat.kcal, pct: res.fat.percent },
    { name: lang === 'ar' ? 'الدهون المشبعة (الحد الأقصى)' : 'Saturated Fat (max cap)', g: res.saturatedFatMax.grams, gkg: null, kcal: res.saturatedFatMax.kcal, pct: res.saturatedFatMax.percent },
  ];

  const micros = [
    { label: lang === 'ar' ? 'الألياف الغذائية (Fiber)' : 'Dietary Fiber', val: `${res.fiberGrams} g`, ref: '14 g / 1000 kcal (NASEM)' },
    { label: lang === 'ar' ? 'الماء والسوائل (Water)' : 'Fluids / Water', val: `${res.waterMl} mL`, ref: clinicalProfile === 'dialysis' ? 'Individualized fluid limit' : '30 mL/kg baseline' },
    { label: lang === 'ar' ? 'الصوديوم (الحد الأقصى)' : 'Sodium (max)', val: `${res.sodiumMaxMg} mg`, ref: clinicalProfile === 'hypertension' ? 'DASH Hypertension' : 'AHA / WHO / KDIGO' },
    { label: lang === 'ar' ? 'البوتاسيوم المستهدف' : 'Potassium Target', val: `${res.potassiumTargetMg} mg`, ref: 'DRI / KDIGO' },
    { label: lang === 'ar' ? 'الكالسيوم (Calcium)' : 'Calcium', val: `${res.calciumMg} mg`, ref: 'DRI Age & Sex' },
    { label: lang === 'ar' ? 'الحديد (Iron)' : 'Iron', val: `${res.ironMg} mg`, ref: 'DRI Age & Sex' },
  ];

  return (
    <div className="space-y-5">
      <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'السعرات المستهدفة' : 'Target kcal'}</label>
            <input type="number" step="50" value={targetKcal} onChange={(e) => setTargetKcal(Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'}</label>
            <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الحالة الطبية' : 'Clinical Profile'}</label>
            <select value={clinicalProfile} onChange={(e) => setClinicalProfile(e.target.value as MacroInput['clinicalProfile'])} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              <option value="general">{lang === 'ar' ? 'عام / متوازن' : 'General Balanced'}</option>
              <option value="diabetes">{lang === 'ar' ? 'السكري (ADA)' : 'Diabetes (ADA)'}</option>
              <option value="hypertension">{lang === 'ar' ? 'ضغط الدم (DASH)' : 'Hypertension (DASH)'}</option>
              <option value="dyslipidemia">{lang === 'ar' ? 'الدهون (ACC/AHA)' : 'Dyslipidemia'}</option>
              <option value="ckd_non_dialysis">{lang === 'ar' ? 'كلى قبل الغسيل (KDIGO)' : 'CKD Non-Dialysis'}</option>
              <option value="dialysis">{lang === 'ar' ? 'الغسيل الكلوي' : 'Dialysis'}</option>
              <option value="cirrhosis">{lang === 'ar' ? 'تليف الكبد (ESPEN)' : 'Liver Cirrhosis'}</option>
              <option value="pregnancy">{lang === 'ar' ? 'الحمل (DRI)' : 'Pregnancy'}</option>
              <option value="athlete">{lang === 'ar' ? 'رياضي' : 'Athlete'}</option>
            </select>
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'طريقة البروتين' : 'Protein Mode'}</label>
            <select value={proteinMode} onChange={(e) => setProteinMode(e.target.value as 'percent' | 'g_per_kg')} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              <option value="g_per_kg">{lang === 'ar' ? 'جم / كجم' : 'g / kg'}</option>
              <option value="percent">{lang === 'ar' ? 'نسبة مئوية %' : '% of kcal'}</option>
            </select>
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">
              {proteinMode === 'g_per_kg' ? (lang === 'ar' ? 'البروتين (جم/كجم)' : 'Protein (g/kg)') : (lang === 'ar' ? 'البروتين (%)' : 'Protein (%)')}
            </label>
            {proteinMode === 'g_per_kg' ? (
              <input type="number" step="0.1" min={0.4} max={3.0} value={proteinPerKg} onChange={(e) => setProteinPerKg(Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
            ) : (
              <input type="number" step="1" min={5} max={50} value={proteinPct} onChange={(e) => setProteinPct(Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'كارب %' : 'Carb %'}</label>
              <input type="number" value={carbsPct} onChange={(e) => setCarbsPct(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'دهون %' : 'Fat %'}</label>
              <input type="number" value={fatPct} onChange={(e) => setFatPct(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
            </div>
          </div>
        </div>

        {/* Reconciliation Bar */}
        <div className={`p-3 rounded-lg border text-xs flex items-center justify-between gap-3 ${res.isReconciled ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300' : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300'}`}>
          <div className="flex items-center gap-2">
            {res.isReconciled ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>
              {res.isReconciled
                ? lang === 'ar' ? 'مجموع السعرات الناتجة عن المغذيات متوافق مع إجمالي السعرات المستهدفة.' : 'Macronutrient calories reconcile cleanly with target energy.'
                : lang === 'ar' ? `فرق في التوافق: ${res.deltaKcal > 0 ? '+' : ''}${res.deltaKcal} سعرة — اضبط نسب الكربوهيدرات أو الدهون.` : `Calorie discrepancy: ${res.deltaKcal > 0 ? '+' : ''}${res.deltaKcal} kcal — adjust carb/fat %.`}
            </span>
          </div>
          <span className="font-mono-num font-bold whitespace-nowrap" dir="ltr">
            {res.reconciledKcal} / {res.totalTargetKcal} kcal
          </span>
        </div>

        {res.clinicalNotes.map((note, idx) => (
          <div key={idx} className="text-xs skin-text-muted p-3 rounded-lg skin-bg-surface-alt border skin-border">
            {note[lang]}
          </div>
        ))}
      </div>

      {/* Macros Table */}
      <div className="skin-bg-surface border skin-border rounded-lg overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
              <th className="py-2.5 px-4 text-start font-medium">{lang === 'ar' ? 'العنصر الغذائي' : 'Macronutrient'}</th>
              <th className="py-2.5 px-4 text-end font-medium">{lang === 'ar' ? 'الجرامات / يوم' : 'Grams / day'}</th>
              <th className="py-2.5 px-4 text-end font-medium">{lang === 'ar' ? 'جم / كجم' : 'g / kg'}</th>
              <th className="py-2.5 px-4 text-end font-medium">{lang === 'ar' ? 'السعرات' : 'kcal'}</th>
              <th className="py-2.5 px-4 text-end font-medium">{lang === 'ar' ? 'النسبة %' : '% Energy'}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b skin-border last:border-b-0">
                <td className="py-2.5 px-4 font-medium skin-text">{r.name}</td>
                <td className="py-2.5 px-4 text-end font-mono-num font-semibold skin-text">{r.g} g</td>
                <td className="py-2.5 px-4 text-end font-mono-num skin-text-muted">{r.gkg !== null ? r.gkg : '—'}</td>
                <td className="py-2.5 px-4 text-end font-mono-num skin-text-muted">{r.kcal}</td>
                <td className="py-2.5 px-4 text-end font-mono-num skin-accent-text font-semibold">{r.pct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Micronutrients & Hydration */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {micros.map((m, i) => (
          <div key={i} className="skin-bg-surface border skin-border rounded-lg p-4">
            <div className="text-xs skin-text-subtle">{m.label}</div>
            <div className="text-xl font-bold font-mono-num skin-text mt-1" dir="ltr">{m.val}</div>
            <div className="text-[11px] skin-text-subtle mt-1">{m.ref}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
