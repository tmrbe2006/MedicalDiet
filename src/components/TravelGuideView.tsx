import React, { useMemo, useState } from 'react';
import { Plane, Printer, CheckSquare } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { buildTravelNutritionPlan, type TravelMode } from '../../shared/travelGuide.ts';

export const TravelGuideView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [days, setDays] = useState(5);
  const [mode, setMode] = useState<TravelMode>('flight');
  const [dailyKcal, setDailyKcal] = useState(1800);
  const [timezoneShiftHours, setTimezoneShiftHours] = useState(2);
  const [weightKg, setWeightKg] = useState(selectedPatient?.current_weight_kg ? Math.round(selectedPatient.current_weight_kg) : 70);

  const plan = useMemo(
    () => buildTravelNutritionPlan({ days, mode, dailyKcal, timezoneShiftHours, weightKg }),
    [days, mode, dailyKcal, timezoneShiftHours, weightKg],
  );

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <Plane className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'دليل التغذية للسفر والرحلات والطوارئ' : 'Travel & Emergency Nutrition Guide'}</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isAr ? 'طباعة بطاقة السفر A4' : 'Print Travel Card A4'}</span>
        </button>
      </div>

      {/* Controls */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-5 gap-3 skin-bg-surface border skin-border rounded-lg p-4 text-xs">
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'وسيلة السفر' : 'Travel Mode'}</span>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as TravelMode)}
            className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          >
            <option value="flight">{isAr ? 'طيران' : 'Flight'}</option>
            <option value="road">{isAr ? 'سفر بري / سيارة' : 'Road Trip'}</option>
            <option value="work_trip">{isAr ? 'رحلة عمل' : 'Work Trip'}</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'عدد الأيام' : 'Days'}</span>
          <input
            type="number"
            min={1}
            max={30}
            value={days}
            onChange={(e) => setDays(Number(e.target.value) || 3)}
            className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'فرق التوقيت (ساعة)' : 'Timezone Shift (h)'}</span>
          <input
            type="number"
            min={-12}
            max={14}
            value={timezoneShiftHours}
            onChange={(e) => setTimezoneShiftHours(Number(e.target.value) || 0)}
            className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'السعرات اليومية' : 'Daily kcal'}</span>
          <input
            type="number"
            min={1000}
            max={4500}
            step={50}
            value={dailyKcal}
            onChange={(e) => setDailyKcal(Number(e.target.value) || 1800)}
            className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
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
            className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
      </div>

      {/* Printable A4 Card */}
      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isAr ? 'بطاقة التغذية العملية للسفر' : 'Portable Travel Nutrition Card'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {selectedPatient ? `${selectedPatient.full_name} · ` : ''}
              {days} {isAr ? 'أيام' : 'days'} · {dailyKcal} kcal/{isAr ? 'يوم' : 'day'}
            </p>
          </div>
          <div className="text-xs font-mono-num text-end">
            <div className="font-bold text-sky-700">{plan.hydrationTargetMl} mL / {isAr ? 'يوم' : 'day'}</div>
            <div className="text-slate-500">{isAr ? 'هدف السوائل أثناء السفر' : 'Travel hydration target'}</div>
          </div>
        </div>

        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <strong>{isAr ? 'إرشاد فارق التوقيت والأدوية:' : 'Timezone & Medication Note:'}</strong>{' '}
          {isAr ? plan.timezoneAdviceAr : plan.timezoneAdviceEn}
        </div>

        <div>
          <h3 className="text-xs font-bold text-slate-800 mb-2">
            {isAr ? 'حقيبة الوجبات الخفيفة المحمولة (بدون ثلاجة)' : 'Portable Snack Kit (No Fridge Needed)'}
          </h3>
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 py-1.5 px-2 text-start">{isAr ? 'البند' : 'Item'}</th>
                <th className="border border-slate-300 py-1.5 px-2 text-end">{isAr ? 'السعرات / حصة' : 'kcal / serv'}</th>
                <th className="border border-slate-300 py-1.5 px-2 text-end">{isAr ? 'البروتين' : 'Protein'}</th>
              </tr>
            </thead>
            <tbody>
              {plan.portableSnacks.map((s, idx) => (
                <tr key={idx}>
                  <td className="border border-slate-300 py-1.5 px-2 font-medium">{isAr ? s.nameAr : s.nameEn}</td>
                  <td className="border border-slate-300 py-1.5 px-2 text-end font-mono-num">{s.kcal} kcal</td>
                  <td className="border border-slate-300 py-1.5 px-2 text-end font-mono-num">{s.proteinG} g</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <h3 className="text-xs font-bold text-slate-800 mb-2">
            {isAr ? 'قائمة مراجعة قبل السفر' : 'Pre-Travel Checklist'}
          </h3>
          <ul className="space-y-1.5 text-xs text-slate-800">
            {(isAr ? plan.checklistAr : plan.checklistEn).map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckSquare className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
