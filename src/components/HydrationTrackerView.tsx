import React, { useMemo, useState } from 'react';
import { Droplets, Printer, AlertTriangle } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { calculateHydrationNeeds, type ClimateLevel } from '../../shared/hydrationEngine.ts';

const DAYS_AR = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const DAYS_EN = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export const HydrationTrackerView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [weightKg, setWeightKg] = useState(selectedPatient?.current_weight_kg ? Math.round(selectedPatient.current_weight_kg) : 70);
  const [exerciseMinutes, setExerciseMinutes] = useState(45);
  const [climate, setClimate] = useState<ClimateLevel>('warm');
  const [hasFever, setHasFever] = useState(false);
  const [hasCkd, setHasCkd] = useState(() => Boolean(selectedPatient?.current_diseases?.toLowerCase().match(/ckd|kidney|كل/)));

  const res = useMemo(
    () =>
      calculateHydrationNeeds({
        weightKg,
        exerciseMinutes,
        climate,
        isPregnant: Boolean(selectedPatient?.is_pregnant),
        isLactating: Boolean(selectedPatient?.is_lactating),
        hasFever,
        hasCkd,
      }),
    [weightKg, exerciseMinutes, climate, hasFever, hasCkd, selectedPatient],
  );

  const cupSlots = Math.min(16, res.cups250Ml);
  const days = isAr ? DAYS_AR : DAYS_EN;

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <Droplets className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'حاسبة وبطاقة متابعة الماء والإلكتروليت' : 'Hydration & Electrolyte Calculator'}</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isAr ? 'طباعة البطاقة الأسبوعية A4' : 'Print Tracker A4'}</span>
        </button>
      </div>

      {/* Controls */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-5 gap-3 skin-bg-surface border skin-border rounded-lg p-4 text-xs">
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'الوزن (كجم)' : 'Weight (kg)'}</span>
          <input
            type="number"
            min={25}
            max={250}
            value={weightKg}
            onChange={(e) => setWeightKg(Number(e.target.value) || 60)}
            className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'مدة التمرين اليومي (دقيقة)' : 'Exercise (min/day)'}</span>
          <input
            type="number"
            min={0}
            max={300}
            step={15}
            value={exerciseMinutes}
            onChange={(e) => setExerciseMinutes(Number(e.target.value) || 0)}
            className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'حرارة الجو' : 'Climate'}</span>
          <select
            value={climate}
            onChange={(e) => setClimate(e.target.value as ClimateLevel)}
            className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          >
            <option value="temperate">{isAr ? 'معتدل' : 'Temperate'}</option>
            <option value="warm">{isAr ? 'دافئ' : 'Warm'}</option>
            <option value="hot">{isAr ? 'حار جداً' : 'Hot'}</option>
          </select>
        </label>
        <label className="flex items-end pb-1.5 gap-2 skin-text cursor-pointer">
          <input type="checkbox" checked={hasFever} onChange={(e) => setHasFever(e.target.checked)} />
          <span>{isAr ? 'ارتفاع حرارة / حمى' : 'Fever (+500 mL)'}</span>
        </label>
        <label className="flex items-end pb-1.5 gap-2 skin-text cursor-pointer">
          <input type="checkbox" checked={hasCkd} onChange={(e) => setHasCkd(e.target.checked)} />
          <span>{isAr ? 'تقييد سوائل (كلى)' : 'CKD fluid cap'}</span>
        </label>
      </div>

      {/* Printable A4 Sheet */}
      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isAr ? 'خطة الترطيب والإلكتروليت اليومية والأسبوعية' : 'Daily & Weekly Hydration Plan'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {selectedPatient ? `${isAr ? 'الحالة:' : 'Patient:'} ${selectedPatient.full_name} — ` : ''}
              {weightKg} kg
            </p>
          </div>
          <div className="text-xs font-mono-num text-end">
            <div className="text-lg font-bold text-sky-700">{res.totalLiters} L / {isAr ? 'يوم' : 'day'}</div>
            <div className="text-slate-600">{res.totalMl} mL · {res.cups250Ml} {isAr ? 'كوب (250 مل)' : 'cups (250mL)'}</div>
          </div>
        </div>

        {(res.warningsAr.length > 0) && (
          <div className="space-y-2">
            {(isAr ? res.warningsAr : res.warningsEn).map((w, i) => (
              <div key={i} className="flex items-start gap-2 rounded border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-semibold">{w}</span>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="border border-slate-200 rounded p-3 bg-slate-50">
            <div className="text-slate-500">{isAr ? 'الاحتياج الأساسي' : 'Base Fluid'}</div>
            <div className="text-base font-bold font-mono-num text-slate-900 mt-0.5">{res.baseMl} mL</div>
          </div>
          <div className="border border-slate-200 rounded p-3 bg-slate-50">
            <div className="text-slate-500">{isAr ? 'تعويض الرياضة والجو' : 'Exercise + Climate'}</div>
            <div className="text-base font-bold font-mono-num text-slate-900 mt-0.5">+{res.exerciseMl + res.climateMl + res.specialMl} mL</div>
          </div>
          <div className="border border-slate-200 rounded p-3 bg-slate-50">
            <div className="text-slate-500">{isAr ? 'الصوديوم اليومي' : 'Sodium Target'}</div>
            <div className="text-base font-bold font-mono-num text-slate-900 mt-0.5">{res.sodiumMgRange}</div>
          </div>
          <div className="border border-slate-200 rounded p-3 bg-slate-50">
            <div className="text-slate-500">{isAr ? 'البوتاسيوم اليومي' : 'Potassium Target'}</div>
            <div className="text-base font-bold font-mono-num text-slate-900 mt-0.5">{res.potassiumMgTarget} mg</div>
          </div>
        </div>

        {/* Printable Checkbox Grid */}
        <div className="overflow-x-auto">
          <div className="text-xs font-bold text-slate-800 mb-2">
            {isAr ? 'بطاقة متابعة الأكواب الأسبوعية (ضع علامة ✓ لكل كوب 250 مل)' : 'Weekly Cup Checklist (check ✓ per 250 mL cup)'}
          </div>
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 py-1.5 px-2 text-start">{isAr ? 'اليوم' : 'Day'}</th>
                {Array.from({ length: cupSlots }).map((_, idx) => (
                  <th key={idx} className="border border-slate-300 py-1 px-1 text-center font-mono-num text-[10px]">{idx + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d}>
                  <td className="border border-slate-300 py-2 px-2 font-semibold">{d}</td>
                  {Array.from({ length: cupSlots }).map((_, idx) => (
                    <td key={idx} className="border border-slate-300 py-2 px-1 text-center">
                      <span className="inline-block w-3.5 h-3.5 rounded-sm border border-slate-400" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
