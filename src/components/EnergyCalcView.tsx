import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord, NavSection } from '../types.ts';
import {
  ACTIVITY_FACTORS,
  compareAllEnergyEquations,
  type ActivityKey,
  type WeightGoal,
  type EnergyEquationId,
} from '../../shared/clinicalEngine.ts';

interface EnergyCalcViewProps {
  lang: Lang;
  selectedPatient: PatientRecord | null;
  onApplyTargetKcal: (kcal: number, nextNav: NavSection) => void;
}

export const EnergyCalcView: React.FC<EnergyCalcViewProps> = ({
  lang,
  selectedPatient,
  onApplyTargetKcal,
}) => {
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [ageYears, setAgeYears] = useState(35);
  const [weightKg, setWeightKg] = useState(94.5);
  const [heightCm, setHeightCm] = useState(176);
  const [activityKey, setActivityKey] = useState<ActivityKey>('light');
  const [goal, setGoal] = useState<WeightGoal>('loss');
  const [deltaKcal, setDeltaKcal] = useState(500);
  const [lbmKg, setLbmKg] = useState<string>('');
  const [isPregnant, setIsPregnant] = useState(false);
  const [trimester, setTrimester] = useState<1 | 2 | 3>(2);
  const [isLactating, setIsLactating] = useState(false);
  const [isCriticallyIll, setIsCriticallyIll] = useState(false);
  const [selectedEq, setSelectedEq] = useState<EnergyEquationId>('mifflin_st_jeor');

  useEffect(() => {
    if (selectedPatient) {
      setGender(selectedPatient.gender);
      setAgeYears(selectedPatient.age_years);
      setWeightKg(selectedPatient.current_weight_kg);
      setHeightCm(selectedPatient.height_cm);
      setActivityKey(selectedPatient.activity_level);
      setIsPregnant(selectedPatient.is_pregnant === 1);
      setIsLactating(selectedPatient.is_lactating === 1);
      setIsCriticallyIll(selectedPatient.is_critically_ill === 1);
      if (selectedPatient.target_weight_kg) {
        setGoal(
          selectedPatient.target_weight_kg < selectedPatient.current_weight_kg
            ? 'loss'
            : selectedPatient.target_weight_kg > selectedPatient.current_weight_kg
              ? 'gain'
              : 'maintain',
        );
      }
      if (selectedPatient.age_years < 18) setSelectedEq('schofield');
    }
  }, [selectedPatient]);

  const results = compareAllEnergyEquations({
    gender,
    ageYears: Number(ageYears),
    weightKg: Number(weightKg),
    heightCm: Number(heightCm),
    activityKey,
    goal,
    dailyDeltaKcal: Number(deltaKcal),
    leanBodyMassKg: lbmKg ? Number(lbmKg) : undefined,
    isPregnant,
    pregnancyTrimester: trimester,
    isLactating,
    isCriticallyIll,
  });

  const active = results.find((r) => r.id === selectedEq) ?? results[0];
  const chartData = results.filter((r) => r.bmr !== null).map((r) => ({
    id: r.id,
    name: r.name.replace(' (Roza & Shizgal)', '').replace(' (Original)', ' Orig.').replace(' (Weight-based)', ''),
    bmr: r.bmr,
    tdee: r.tdee,
  }));

  return (
    <div className="space-y-5">
      {/* Parameters Panel */}
      <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold skin-text">
              {lang === 'ar' ? 'حاسبة الطاقة ومقارنة المعادلات الثمانية (BMR / REE / TDEE)' : 'Energy Requirements & 8-Equation Comparator'}
            </h2>
            <p className="text-xs skin-text-subtle">
              {selectedPatient ? `${selectedPatient.full_name} · ${selectedPatient.patient_code}` : lang === 'ar' ? 'إدخال يدوي أو اختر مريضاً' : 'Manual input or select patient'}
            </p>
          </div>
          {active.targetKcal !== null && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onApplyTargetKcal(active.targetKcal!, 'macros')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border skin-border skin-bg-surface skin-text hover:opacity-80 cursor-pointer"
              >
                {lang === 'ar' ? 'إرسال إلى المغذيات' : 'Send to Macros'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onApplyTargetKcal(active.targetKcal!, 'mealPlans')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md skin-accent-bg cursor-pointer"
              >
                {lang === 'ar' ? 'إنشاء خطة غذائية' : 'Build Meal Plan'}
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-xs">
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'النوع' : 'Sex'}</label>
            <select value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female')} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              <option value="male">{lang === 'ar' ? 'ذكر' : 'Male'}</option>
              <option value="female">{lang === 'ar' ? 'أنثى' : 'Female'}</option>
            </select>
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'العمر' : 'Age'}</label>
            <input type="number" min={1} max={120} value={ageYears} onChange={(e) => setAgeYears(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'}</label>
            <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الطول (سم)' : 'Height (cm)'}</label>
            <input type="number" step="0.1" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'LBM (اختياري)' : 'LBM (kg opt.)'}</label>
            <input type="number" step="0.1" value={lbmKg} onChange={(e) => setLbmKg(e.target.value)} placeholder="e.g. 56" className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'معامل النشاط' : 'Activity'}</label>
            <select value={activityKey} onChange={(e) => setActivityKey(e.target.value as ActivityKey)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              {ACTIVITY_FACTORS.map((a) => (
                <option key={a.key} value={a.key}>{a.label[lang]} ({a.factor})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الهدف' : 'Goal'}</label>
            <select value={goal} onChange={(e) => setGoal(e.target.value as WeightGoal)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              <option value="loss">{lang === 'ar' ? 'إنقاص الوزن' : 'Weight Loss'}</option>
              <option value="maintain">{lang === 'ar' ? 'تثبيت الوزن' : 'Maintenance'}</option>
              <option value="gain">{lang === 'ar' ? 'زيادة الوزن' : 'Weight Gain'}</option>
            </select>
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'عجز/فائض (سعرة)' : 'Deficit/Surplus'}</label>
            <input type="number" step="50" min={0} max={1500} value={goal === 'maintain' ? 0 : deltaKcal} disabled={goal === 'maintain'} onChange={(e) => setDeltaKcal(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num disabled:opacity-50" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t skin-border text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={isPregnant} onChange={(e) => setIsPregnant(e.target.checked)} />
            <span>{lang === 'ar' ? 'حمل' : 'Pregnant'}</span>
          </label>
          {isPregnant && (
            <select value={trimester} onChange={(e) => setTrimester(Number(e.target.value) as 1 | 2 | 3)} className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text text-xs">
              <option value={1}>{lang === 'ar' ? 'الثلث الأول (+0)' : '1st Trimester (+0)'}</option>
              <option value={2}>{lang === 'ar' ? 'الثلث الثاني (+340)' : '2nd Trimester (+340)'}</option>
              <option value={3}>{lang === 'ar' ? 'الثلث الثالث (+452)' : '3rd Trimester (+452)'}</option>
            </select>
          )}
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={isLactating} onChange={(e) => setIsLactating(e.target.checked)} />
            <span>{lang === 'ar' ? 'رضاعة طبيعية (+330 kcal)' : 'Lactation (+330 kcal)'}</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer text-red-700 dark:text-red-400 font-medium">
            <input type="checkbox" checked={isCriticallyIll} onChange={(e) => setIsCriticallyIll(e.target.checked)} />
            <span>{lang === 'ar' ? 'حالة حرجة (ICU)' : 'Critically Ill (ICU)'}</span>
          </label>
        </div>
      </div>

      {/* Side-by-Side Comparison + Selected Step-by-Step Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-semibold skin-text">
            {lang === 'ar' ? 'مقارنة BMR / REE بين المعادلات' : 'BMR / REE Equation Comparison'}
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={135} tick={{ fontSize: 10.5 }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--skin-surface)', borderColor: 'var(--skin-border)', fontSize: '12px' }} />
                <Bar dataKey="bmr" name="BMR / REE (kcal)" radius={[0, 4, 4, 0]}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={entry.id === selectedEq ? 'var(--skin-accent)' : '#94a3b8'}
                      className="cursor-pointer"
                      onClick={() => setSelectedEq(entry.id as EnergyEquationId)}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b skin-border skin-text-subtle">
                  <th className="py-2 text-start font-medium">{lang === 'ar' ? 'المعادلة' : 'Equation'}</th>
                  <th className="py-2 text-end font-medium">BMR/REE</th>
                  <th className="py-2 text-end font-medium">TDEE</th>
                  <th className="py-2 text-end font-medium">{lang === 'ar' ? 'الهدف' : 'Target'}</th>
                  <th className="py-2 text-center font-medium">{lang === 'ar' ? 'الملاءمة' : 'Suitability'}</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedEq(r.id)}
                    className={`border-b skin-border last:border-b-0 cursor-pointer transition ${
                      r.id === selectedEq ? 'skin-accent-soft' : 'hover:skin-bg-surface-alt'
                    }`}
                  >
                    <td className="py-2 font-medium skin-text">
                      {r.name} <span className="skin-text-subtle font-normal">({r.metricType})</span>
                    </td>
                    <td className="py-2 text-end font-mono-num">{r.bmr ?? '—'}</td>
                    <td className="py-2 text-end font-mono-num">{r.tdee ?? '—'}</td>
                    <td className="py-2 text-end font-mono-num font-semibold skin-accent-text">{r.targetKcal ?? '—'}</td>
                    <td className="py-2 text-center">
                      {r.suitable ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 inline" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Equation Derivation */}
        <div className="lg:col-span-5 skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
          <div className="border-b skin-border pb-3">
            <div className="text-xs skin-text-subtle">{active.citation} ({active.year})</div>
            <h3 className="text-base font-bold skin-text mt-0.5">{active.name}</h3>
            <div className="font-mono text-xs skin-accent-text mt-1" dir="ltr">{active.formulaText}</div>
          </div>

          {!active.suitable && active.unsuitableReason && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{active.unsuitableReason[lang]}</span>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg skin-bg-surface-alt border skin-border">
              <div className="text-[11px] skin-text-subtle">{active.metricType}</div>
              <div className="text-lg font-bold font-mono-num skin-text">{active.bmr ?? '—'}</div>
              <div className="text-[10px] skin-text-subtle">kcal</div>
            </div>
            <div className="p-3 rounded-lg skin-bg-surface-alt border skin-border">
              <div className="text-[11px] skin-text-subtle">TDEE</div>
              <div className="text-lg font-bold font-mono-num skin-text">{active.tdee ?? '—'}</div>
              <div className="text-[10px] skin-text-subtle">kcal</div>
            </div>
            <div className="p-3 rounded-lg skin-bg-surface-alt border skin-accent-border">
              <div className="text-[11px] skin-accent-text font-medium">{lang === 'ar' ? 'الاحتياج اليومي' : 'Daily Target'}</div>
              <div className="text-lg font-bold font-mono-num skin-accent-text">{active.targetKcal ?? '—'}</div>
              <div className="text-[10px] skin-text-subtle">{active.targetKj ?? '—'} kJ</div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold skin-text mb-2">
              {lang === 'ar' ? 'خطوات الحساب التفصيلية' : 'Step-by-Step Calculation'}
            </div>
            <ol className="space-y-1.5 text-xs font-mono skin-text-muted bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg border skin-border" dir="ltr">
              {active.steps.map((s, idx) => (
                <li key={idx}>{idx + 1}. {s}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};
