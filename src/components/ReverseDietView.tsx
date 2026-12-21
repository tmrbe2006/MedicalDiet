import React, { useMemo, useState } from 'react';
import { TrendingUp, Printer, RotateCcw } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { buildReverseDietPlan } from '../../shared/reverseDieting.ts';

interface ReverseDietViewProps {
  lang: Lang;
  selectedPatient: PatientRecord | null;
}

export const ReverseDietView: React.FC<ReverseDietViewProps> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const defaultWeight = selectedPatient?.current_weight_kg ? Math.round(selectedPatient.current_weight_kg) : 70;

  const [startKcal, setStartKcal] = useState(1400);
  const [maintenanceKcal, setMaintenanceKcal] = useState(2000);
  const [weeklyStepKcal, setWeeklyStepKcal] = useState(100);
  const [weightKg, setWeightKg] = useState(defaultWeight);
  const [maxWeeks, setMaxWeeks] = useState(12);

  const plan = useMemo(
    () =>
      buildReverseDietPlan({
        startKcal,
        maintenanceKcal,
        weeklyStepKcal,
        weightKg,
        maxWeeks,
      }),
    [startKcal, maintenanceKcal, weeklyStepKcal, weightKg, maxWeeks],
  );

  const chartData = useMemo(
    () =>
      plan.map((w) => ({
        label: isAr ? `أ${w.week}` : `W${w.week}`,
        kcal: w.targetKcal,
        protein: w.proteinG,
        carbs: w.carbsG,
        fat: w.fatG,
      })),
    [plan, isAr],
  );

  const finalWeek = plan[plan.length - 1];
  const totalAdded = finalWeek ? finalWeek.addedKcal : 0;
  const reachedAt = plan.find((w) => w.targetKcal >= Math.max(startKcal, maintenanceKcal))?.week ?? plan.length;

  const handleReset = () => {
    setStartKcal(1400);
    setMaintenanceKcal(2000);
    setWeeklyStepKcal(100);
    setWeightKg(selectedPatient?.current_weight_kg ? Math.round(selectedPatient.current_weight_kg) : 70);
    setMaxWeeks(12);
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <TrendingUp className="w-4 h-4 skin-accent-text" />
          <span>
            {isAr
              ? 'مخطط التثبيت ورفع السعرات التدريجي (Reverse Dieting)'
              : 'Progressive Reverse Dieting & Maintenance Planner'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border skin-border skin-bg-surface-alt skin-text text-xs font-medium cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة ضبط' : 'Reset'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة الخطة A4' : 'Print Plan A4'}</span>
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="no-print grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 skin-bg-surface border skin-border rounded-lg p-4">
        <label className="space-y-1 text-xs">
          <span className="block skin-text-subtle">{isAr ? 'سعرات البداية (العجز)' : 'Start kcal (Deficit)'}</span>
          <input
            type="number"
            min={1000}
            max={4000}
            step={50}
            value={startKcal}
            onChange={(e) => setStartKcal(Number(e.target.value) || 1000)}
            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="block skin-text-subtle">{isAr ? 'سعرات الثبات المستهدفة (TDEE)' : 'Target Maintenance kcal'}</span>
          <input
            type="number"
            min={1200}
            max={5000}
            step={50}
            value={maintenanceKcal}
            onChange={(e) => setMaintenanceKcal(Number(e.target.value) || 1200)}
            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="block skin-text-subtle">{isAr ? 'الزيادة الأسبوعية (سعرة)' : 'Weekly Step (kcal)'}</span>
          <input
            type="number"
            min={50}
            max={200}
            step={25}
            value={weeklyStepKcal}
            onChange={(e) => setWeeklyStepKcal(Number(e.target.value) || 50)}
            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="block skin-text-subtle">{isAr ? 'الوزن الحالي (كجم)' : 'Weight (kg)'}</span>
          <input
            type="number"
            min={30}
            max={250}
            step={0.5}
            value={weightKg}
            onChange={(e) => setWeightKg(Number(e.target.value) || 30)}
            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="block skin-text-subtle">{isAr ? 'عدد الأسابيع (8–16)' : 'Weeks (8–16)'}</span>
          <input
            type="number"
            min={8}
            max={16}
            value={maxWeeks}
            onChange={(e) => setMaxWeeks(Number(e.target.value) || 8)}
            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
      </div>

      {/* KPI Strip */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="skin-bg-surface border skin-border rounded-lg p-3.5">
          <div className="text-xs skin-text-subtle">{isAr ? 'إجمالي السعرات المضافة' : 'Total Calories Added'}</div>
          <div className="text-xl font-bold font-mono-num text-emerald-600 mt-1">+{totalAdded} kcal</div>
        </div>
        <div className="skin-bg-surface border skin-border rounded-lg p-3.5">
          <div className="text-xs skin-text-subtle">{isAr ? 'الوصول لمرحلة التثبيت' : 'Maintenance Reached'}</div>
          <div className="text-xl font-bold font-mono-num skin-text mt-1">
            {isAr ? `الأسبوع ${reachedAt}` : `Week ${reachedAt}`}
          </div>
        </div>
        <div className="skin-bg-surface border skin-border rounded-lg p-3.5">
          <div className="text-xs skin-text-subtle">{isAr ? 'معدل البروتين اليومي لحفظ العضل' : 'Protein Target (Lean Mass)'}</div>
          <div className="text-xl font-bold font-mono-num skin-text mt-1">
            {finalWeek ? `${finalWeek.proteinG} g` : '-'}
          </div>
        </div>
      </div>

      {/* Calorie Ramp Chart */}
      <div className="no-print skin-bg-surface border skin-border rounded-lg p-4">
        <div className="text-xs font-semibold skin-text mb-3">
          {isAr ? 'منحنى رفع السعرات الأسبوعي حتى الثبات' : 'Weekly Calorie Ramp to Maintenance'}
        </div>
        <div className="h-64 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} domain={['dataMin - 100', 'dataMax + 100']} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="kcal"
                name={isAr ? 'السعرات' : 'kcal'}
                stroke="#0f766e"
                fill="#14b8a6"
                fillOpacity={0.22}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Crisp White Paper A4 Printable Table */}
      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isAr ? 'خطة التثبيت ورفع السعرات التدريجي' : 'Progressive Reverse Dieting & Maintenance Plan'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {selectedPatient
                ? `${isAr ? 'الحالة:' : 'Patient:'} ${selectedPatient.full_name} — ${weightKg} kg`
                : `${isAr ? 'الوزن المرجعي:' : 'Reference Weight:'} ${weightKg} kg`}
            </p>
          </div>
          <div className="text-xs text-slate-600 font-mono-num text-end">
            <div>{startKcal} → {Math.max(startKcal, maintenanceKcal)} kcal</div>
            <div>+{weeklyStepKcal} kcal / {isAr ? 'أسبوع' : 'week'}</div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100 text-slate-800">
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'الأسبوع' : 'Week'}</th>
                <th className="border border-slate-300 py-2 px-2 text-end">{isAr ? 'السعرات المستهدفة' : 'Target kcal'}</th>
                <th className="border border-slate-300 py-2 px-2 text-end">{isAr ? 'الزيادة' : 'Added'}</th>
                <th className="border border-slate-300 py-2 px-2 text-end">{isAr ? 'بروتين (جم)' : 'Protein (g)'}</th>
                <th className="border border-slate-300 py-2 px-2 text-end">{isAr ? 'كربوهيدرات (جم)' : 'Carbs (g)'}</th>
                <th className="border border-slate-300 py-2 px-2 text-end">{isAr ? 'دهون (جم)' : 'Fat (g)'}</th>
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'المرحلة' : 'Phase'}</th>
              </tr>
            </thead>
            <tbody>
              {plan.map((w) => (
                <tr key={w.week} className={w.targetKcal >= Math.max(startKcal, maintenanceKcal) ? 'bg-emerald-50/70' : ''}>
                  <td className="border border-slate-300 py-2 px-2 text-center font-bold font-mono-num">{w.week}</td>
                  <td className="border border-slate-300 py-2 px-2 text-end font-semibold font-mono-num">{w.targetKcal}</td>
                  <td className="border border-slate-300 py-2 px-2 text-end font-mono-num text-emerald-700">+{w.addedKcal}</td>
                  <td className="border border-slate-300 py-2 px-2 text-end font-mono-num">{w.proteinG}</td>
                  <td className="border border-slate-300 py-2 px-2 text-end font-mono-num">{w.carbsG}</td>
                  <td className="border border-slate-300 py-2 px-2 text-end font-mono-num">{w.fatG}</td>
                  <td className="border border-slate-300 py-2 px-2 text-center font-medium">
                    {isAr ? w.phaseAr : w.phaseEn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200 text-[11px] text-slate-600 leading-relaxed">
          {isAr
            ? 'إرشاد سريري: ثبّت السعرات لأسبوع إضافي إذا ارتفع متوسط الوزن الأسبوعي بأكثر من 0.5–0.7 كجم (بعد استقرار سوائل الجسم)، وحافظ على النشاط اليومي وتدريب المقاومة لتعزيز الحرق الأيضي.'
            : 'Clinical note: Hold calories an extra week if 7-day average weight increases by more than 0.5–0.7 kg after fluid stabilization; maintain daily steps and resistance training.'}
        </div>
      </div>
    </div>
  );
};
