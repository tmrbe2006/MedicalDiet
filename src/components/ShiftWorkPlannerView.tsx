import React, { useMemo, useState } from 'react';
import { BriefcaseBusiness, Printer, Coffee, Droplets } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { buildShiftNutritionPlan, type ShiftPattern } from '../../shared/shiftWorkPlanner.ts';

export const ShiftWorkPlannerView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [pattern, setPattern] = useState<ShiftPattern>('night');
  const [dailyKcal, setDailyKcal] = useState(1900);
  const [weightKg, setWeightKg] = useState(selectedPatient?.current_weight_kg ? Math.round(selectedPatient.current_weight_kg) : 70);

  const plan = useMemo(
    () => buildShiftNutritionPlan({ pattern, dailyKcal, weightKg }),
    [pattern, dailyKcal, weightKg],
  );

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <BriefcaseBusiness className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'مخطط تغذية نظام الشفتات والعمل الليلي' : 'Shift-Work & Night-Shift Nutrition Planner'}</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isAr ? 'طباعة الجدول A4' : 'Print Schedule A4'}</span>
        </button>
      </div>

      <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-3 skin-bg-surface border skin-border rounded-lg p-4 text-xs">
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'نظام النوبة' : 'Shift Pattern'}</span>
          <select
            value={pattern}
            onChange={(e) => setPattern(e.target.value as ShiftPattern)}
            className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          >
            <option value="night">{isAr ? 'شفت ليلي (11 م – 7 ص)' : 'Night Shift (11 PM – 7 AM)'}</option>
            <option value="evening">{isAr ? 'شفت مسائي (3 م – 11 م)' : 'Evening Shift (3 PM – 11 PM)'}</option>
            <option value="early_morning">{isAr ? 'شفت صباحي مبكر (6 ص – 2 م)' : 'Early Morning (6 AM – 2 PM)'}</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'السعرات اليومية' : 'Daily kcal'}</span>
          <input
            type="number"
            min={1100}
            max={4500}
            step={50}
            value={dailyKcal}
            onChange={(e) => setDailyKcal(Number(e.target.value) || 1900)}
            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'الوزن (كجم)' : 'Weight (kg)'}</span>
          <input
            type="number"
            min={35}
            max={250}
            value={weightKg}
            onChange={(e) => setWeightKg(Number(e.target.value) || 70)}
            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
      </div>

      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{isAr ? plan.headlineAr : plan.headlineEn}</h2>
            {selectedPatient && <p className="text-xs text-slate-600 mt-0.5">{selectedPatient.full_name}</p>}
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-mono-num">
            <span className="inline-flex items-center gap-1 text-amber-800 font-bold">
              <Coffee className="w-3.5 h-3.5" />
              {isAr ? `إيقاف الكافيين: ${plan.caffeineCutoff}` : `Caffeine cutoff: ${plan.caffeineCutoff}`}
            </span>
            <span className="inline-flex items-center gap-1 text-sky-700 font-bold">
              <Droplets className="w-3.5 h-3.5" />
              {plan.waterMl} mL
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          {plan.entries.map((entry, idx) => (
            <div
              key={idx}
              className={`flex flex-wrap items-start justify-between gap-2 border border-slate-200 rounded-md p-3 border-s-4 ${
                entry.kind === 'meal'
                  ? 'border-s-teal-600'
                  : entry.kind === 'snack'
                    ? 'border-s-emerald-500'
                    : entry.kind === 'caffeine_cutoff'
                      ? 'border-s-amber-500 bg-amber-50/40'
                      : 'border-s-indigo-500 bg-indigo-50/30'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="font-mono-num text-xs font-bold bg-slate-100 rounded px-2 py-1 text-slate-800">
                  {entry.time}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">{isAr ? entry.labelAr : entry.labelEn}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{isAr ? entry.tipAr : entry.tipEn}</div>
                </div>
              </div>
              {entry.kcal > 0 && <div className="font-mono-num text-xs font-bold text-slate-900">{entry.kcal} kcal</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
