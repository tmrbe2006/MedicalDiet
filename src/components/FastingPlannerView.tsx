import React, { useMemo, useState } from 'react';
import { MoonStar, Printer, AlertTriangle, Droplets } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { buildFastingSchedule, type FastingProtocol } from '../../shared/fastingPlanner.ts';

export const FastingPlannerView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [protocol, setProtocol] = useState<FastingProtocol>('16:8');
  const [dailyKcal, setDailyKcal] = useState(1800);
  const [eatingStartHour, setEatingStartHour] = useState(12);
  const [weightKg, setWeightKg] = useState(selectedPatient?.current_weight_kg ? Math.round(selectedPatient.current_weight_kg) : 70);
  const [hasDiabetes, setHasDiabetes] = useState(() =>
    Boolean(selectedPatient?.current_diseases?.toLowerCase().match(/diabet|سكر/)),
  );

  const plan = useMemo(
    () =>
      buildFastingSchedule({
        protocol,
        dailyKcal,
        eatingStartHour,
        weightKg,
        hasDiabetes,
        isPregnantOrLactating: Boolean(selectedPatient?.is_pregnant || selectedPatient?.is_lactating),
        hasEatingDisorder: Boolean(selectedPatient?.has_eating_disorder),
      }),
    [protocol, dailyKcal, eatingStartHour, weightKg, hasDiabetes, selectedPatient],
  );

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <MoonStar className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'مخطط الصيام المتقطع ورمضان بالساعات' : 'Hourly Intermittent Fasting & Ramadan Planner'}</span>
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

      {/* Controls */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-5 gap-3 skin-bg-surface border skin-border rounded-lg p-4 text-xs">
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'النظام' : 'Protocol'}</span>
          <select
            value={protocol}
            onChange={(e) => setProtocol(e.target.value as FastingProtocol)}
            className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          >
            <option value="16:8">16:8</option>
            <option value="18:6">18:6</option>
            <option value="20:4">20:4</option>
            <option value="ramadan">{isAr ? 'صيام رمضان' : 'Ramadan'}</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'السعرات اليومية' : 'Daily kcal'}</span>
          <input
            type="number"
            min={1000}
            max={4500}
            step={50}
            value={dailyKcal}
            onChange={(e) => setDailyKcal(Number(e.target.value) || 1600)}
            className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        {protocol !== 'ramadan' && (
          <label className="space-y-1">
            <span className="block skin-text-subtle">{isAr ? 'ساعة بداية الأكل (0-23)' : 'Start Hour (0-23)'}</span>
            <input
              type="number"
              min={0}
              max={23}
              value={eatingStartHour}
              onChange={(e) => setEatingStartHour(Number(e.target.value) || 12)}
              className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
            />
          </label>
        )}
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
        <label className="flex items-end pb-1.5 gap-2 skin-text cursor-pointer">
          <input type="checkbox" checked={hasDiabetes} onChange={(e) => setHasDiabetes(e.target.checked)} />
          <span>{isAr ? 'مريض سكري (تنبيه سلامة)' : 'Diabetes guardrail'}</span>
        </label>
      </div>

      {/* Printable A4 Card */}
      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {protocol === 'ramadan'
                ? isAr ? 'خطة توزيع وجبات وسوائل رمضان بالساعات' : 'Hourly Ramadan Meal & Hydration Plan'
                : isAr ? `جدول الصيام المتقطع (${protocol}) بالساعات` : `Hourly Intermittent Fasting (${protocol})`}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {isAr ? plan.eatingWindowLabelAr : plan.eatingWindowLabelEn}
              {selectedPatient ? ` · ${selectedPatient.full_name}` : ''}
            </p>
          </div>
          <div className="text-xs text-slate-700 font-mono-num text-end">
            <div className="font-bold">{dailyKcal} kcal</div>
            <div className="inline-flex items-center gap-1 text-teal-700">
              <Droplets className="w-3.5 h-3.5" />
              <span>{plan.totalWaterMl} mL</span>
            </div>
          </div>
        </div>

        {plan.safetyAlerts.length > 0 && (
          <div className="space-y-2">
            {plan.safetyAlerts.map((a, i) => (
              <div
                key={i}
                className={`flex items-start gap-2 rounded border p-2.5 text-xs ${
                  a.severity === 'high' ? 'bg-rose-50 border-rose-300 text-rose-900' : 'bg-amber-50 border-amber-300 text-amber-900'
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-semibold">{isAr ? a.messageAr : a.messageEn}</span>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-2.5">
          {plan.items.map((item, idx) => (
            <div
              key={idx}
              className={`flex flex-wrap items-start justify-between gap-2 border border-slate-200 rounded-md p-3 border-s-4 ${
                item.kind === 'meal'
                  ? 'border-s-emerald-600 bg-emerald-50/30'
                  : item.kind === 'hydration'
                    ? 'border-s-sky-500 bg-sky-50/30'
                    : 'border-s-slate-400 bg-slate-50/60'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="font-mono-num text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded px-2 py-1">
                  {item.hour}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">{isAr ? item.titleAr : item.titleEn}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">{isAr ? item.detailAr : item.detailEn}</div>
                </div>
              </div>
              <div className="text-xs font-mono-num text-end shrink-0">
                {item.kcal > 0 && <div className="font-bold text-slate-900">{item.kcal} kcal</div>}
                {item.waterMl > 0 && <div className="text-sky-700">{item.waterMl} mL</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
