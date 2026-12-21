import React, { useMemo, useState } from 'react';
import { Dumbbell, Printer } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { buildWorkoutFuelingPlan, type WorkoutIntensity } from '../../shared/workoutFueling.ts';

export const WorkoutFuelingView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [weightKg, setWeightKg] = useState(selectedPatient?.current_weight_kg ? Math.round(selectedPatient.current_weight_kg) : 72);
  const [durationMinutes, setDurationMinutes] = useState(75);
  const [intensity, setIntensity] = useState<WorkoutIntensity>('moderate');

  const plan = useMemo(
    () => buildWorkoutFuelingPlan({ weightKg, durationMinutes, intensity }),
    [weightKg, durationMinutes, intensity],
  );

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <Dumbbell className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'مخطط تغذية ما قبل وأثناء وبعد التمرين' : 'Pre / Intra / Post Workout Fueling Planner'}</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isAr ? 'طباعة البطاقة A4' : 'Print Card A4'}</span>
        </button>
      </div>

      <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-3 skin-bg-surface border skin-border rounded-lg p-4 text-xs">
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'الوزن (كجم)' : 'Weight (kg)'}</span>
          <input
            type="number"
            min={35}
            max={200}
            value={weightKg}
            onChange={(e) => setWeightKg(Number(e.target.value) || 70)}
            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'مدة التمرين (دقيقة)' : 'Duration (min)'}</span>
          <input
            type="number"
            min={15}
            max={300}
            step={15}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value) || 60)}
            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </label>
        <label className="space-y-1">
          <span className="block skin-text-subtle">{isAr ? 'شدة التمرين' : 'Intensity'}</span>
          <select
            value={intensity}
            onChange={(e) => setIntensity(e.target.value as WorkoutIntensity)}
            className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          >
            <option value="light">{isAr ? 'خفيفة (مشي/يوجا)' : 'Light'}</option>
            <option value="moderate">{isAr ? 'متوسطة (حديد/لياقة)' : 'Moderate'}</option>
            <option value="high">{isAr ? 'عالية (جري/منافسات)' : 'High / Endurance'}</option>
          </select>
        </label>
      </div>

      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isAr ? 'بطاقة وقود التمرين للرياضي' : 'Athlete Workout Fueling Card'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {selectedPatient ? `${selectedPatient.full_name} · ` : ''}
              {weightKg} kg · {durationMinutes} min
            </p>
          </div>
          <div className="text-xs font-semibold text-teal-800">{isAr ? plan.summaryAr : plan.summaryEn}</div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {plan.windows.map((w) => (
            <div key={w.phase} className="border border-slate-200 rounded-lg p-4 space-y-2.5 bg-slate-50/60">
              <div className="text-xs font-bold text-teal-800">{isAr ? w.timingAr : w.timingEn}</div>
              <div className="grid grid-cols-3 gap-1.5 text-center text-xs font-mono-num">
                <div className="bg-white border border-slate-200 rounded p-2">
                  <div className="text-[10px] text-slate-500">{isAr ? 'كرب' : 'Carbs'}</div>
                  <div className="font-bold text-slate-900">{w.carbsG}g</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-2">
                  <div className="text-[10px] text-slate-500">{isAr ? 'بروتين' : 'Prot'}</div>
                  <div className="font-bold text-slate-900">{w.proteinG}g</div>
                </div>
                <div className="bg-white border border-slate-200 rounded p-2">
                  <div className="text-[10px] text-slate-500">{isAr ? 'سوائل' : 'Fluid'}</div>
                  <div className="font-bold text-sky-700">{w.fluidMl}</div>
                </div>
              </div>
              <div className="text-[11px] text-slate-700 leading-relaxed">{isAr ? w.exampleAr : w.exampleEn}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
