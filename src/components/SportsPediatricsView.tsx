import React, { useMemo, useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Dumbbell, Baby, Droplets, Info, TrendingUp } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import type { SeverityTone } from '../../shared/clinicalCare.ts';
import {
  calculateEnergyAvailability,
  calculateSweatRate,
  calculateSportsFueling,
  calculateJacksonPollock3Site,
  calculateCatchUpGrowth,
  evaluatePediatricMuac,
  calculatePediatricFluid,
  calculateInfantFormula,
} from '../../shared/clinicalPhase4.ts';
import { buildWhoOverlaySeries, evaluateWhoPoint } from '../../shared/whoGrowth.ts';
import { SaveAssessmentBar } from './SaveAssessmentBar.tsx';
import { apiFetch } from '../api.ts';

interface Props {
  lang: Lang;
  selectedPatient: PatientRecord | null;
}

type MainTab = 'sports' | 'pediatrics';

const TONE_BADGE: Record<SeverityTone, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  sky: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
};

export const SportsPediatricsView: React.FC<Props> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<MainTab>('sports');

  // Sports baseline
  const [gender, setGender] = useState<'male' | 'female'>(selectedPatient?.gender ?? 'male');
  const [ageYears, setAgeYears] = useState<number>(selectedPatient?.age_years ?? 26);
  const [weightKg, setWeightKg] = useState<number>(selectedPatient?.current_weight_kg ?? 72);

  useEffect(() => {
    if (!selectedPatient) return;
    setGender(selectedPatient.gender);
    setAgeYears(selectedPatient.age_years ?? 26);
    setWeightKg(selectedPatient.current_weight_kg ?? 72);
  }, [selectedPatient?.id]);

  // EA / RED-S
  const [eaIntake, setEaIntake] = useState(2400);
  const [eaExercise, setEaExercise] = useState(650);
  const [eaFfm, setEaFfm] = useState(58);

  // Sweat rate
  const [swPre, setSwPre] = useState(72.0);
  const [swPost, setSwPost] = useState(70.7);
  const [swFluid, setSwFluid] = useState(0.5);
  const [swUrine, setSwUrine] = useState(0);
  const [swDur, setSwDur] = useState(1.5);
  const [swNaConc, setSwNaConc] = useState(920);

  // Fueling
  const [sport, setSport] = useState<'endurance' | 'strength' | 'team'>('endurance');

  // Skinfolds JP 3-site
  const [sf1, setSf1] = useState(12);
  const [sf2, setSf2] = useState(18);
  const [sf3, setSf3] = useState(15);

  // Pediatrics
  const [pedWt, setPedWt] = useState(10.5);
  const [pedIdealWt, setPedIdealWt] = useState(13.0);
  const [pedDriKcal, setPedDriKcal] = useState(90);
  const [pedDriProt, setPedDriProt] = useState(1.2);
  const [pedMuac, setPedMuac] = useState(12.2);
  const [pedDehyd, setPedDehyd] = useState<0 | 5 | 10>(5);

  // Infant formula
  const [infWt, setInfWt] = useState(4.5);
  const [infKcalKg, setInfKcalKg] = useState(110);
  const [infConc, setInfConc] = useState<20 | 24 | 27 | 30>(20);
  const [infFeeds, setInfFeeds] = useState(8);

  // WHO Growth Curves
  const [whoMetric, setWhoMetric] = useState<'bmi' | 'weight'>('bmi');
  const [whoAgeY, setWhoAgeY] = useState<number>(selectedPatient && selectedPatient.age_years <= 19 ? selectedPatient.age_years : 5);
  const [whoGender, setWhoGender] = useState<'male' | 'female'>(selectedPatient?.gender ?? 'male');
  const [whoVisits, setWhoVisits] = useState<Array<{ visit_date: string; weight_kg: number; bmi: number | null }>>([]);

  useEffect(() => {
    if (!selectedPatient) {
      setWhoVisits([]);
      return;
    }
    setWhoGender(selectedPatient.gender);
    if (selectedPatient.age_years <= 19) setWhoAgeY(selectedPatient.age_years);
    apiFetch<Array<{ visit_date: string; weight_kg: number; bmi: number | null }>>(`/api/visits/${selectedPatient.id}`)
      .then(setWhoVisits)
      .catch(() => setWhoVisits([]));
  }, [selectedPatient?.id]);

  const eaRes = useMemo(() => calculateEnergyAvailability(eaIntake, eaExercise, eaFfm), [eaIntake, eaExercise, eaFfm]);
  const swRes = useMemo(
    () =>
      calculateSweatRate({
        preWeightKg: swPre,
        postWeightKg: swPost,
        fluidConsumedL: swFluid,
        urineOutputL: swUrine,
        durationHr: swDur,
        sodiumConcMgPerL: swNaConc,
      }),
    [swPre, swPost, swFluid, swUrine, swDur, swNaConc]
  );
  const fuelRes = useMemo(() => calculateSportsFueling(weightKg, sport), [weightKg, sport]);
  const sfRes = useMemo(
    () => calculateJacksonPollock3Site({ gender, ageYears, weightKg, site1Mm: sf1, site2Mm: sf2, site3Mm: sf3 }),
    [gender, ageYears, weightKg, sf1, sf2, sf3]
  );

  const cuRes = useMemo(
    () =>
      calculateCatchUpGrowth({
        actualWeightKg: pedWt,
        idealWeightForHeightAgeKg: pedIdealWt,
        driKcalForHeightAge: pedDriKcal,
        driProteinForHeightAgeGKg: pedDriProt,
      }),
    [pedWt, pedIdealWt, pedDriKcal, pedDriProt]
  );
  const muacRes = useMemo(() => evaluatePediatricMuac(pedMuac), [pedMuac]);
  const fluidRes = useMemo(() => calculatePediatricFluid(pedWt, pedDehyd), [pedWt, pedDehyd]);
  const infRes = useMemo(
    () =>
      calculateInfantFormula({
        weightKg: infWt,
        targetKcalPerKg: infKcalKg,
        concentrationKcalPerOz: infConc,
        feedsPerDay: infFeeds,
      }),
    [infWt, infKcalKg, infConc, infFeeds]
  );

  const whoPatientPoints = useMemo(() => {
    const pts: Array<{ ageYears: number; value: number; date?: string }> = [];
    if (selectedPatient && selectedPatient.age_years <= 19) {
      const dobMs = selectedPatient.dob ? Date.parse(selectedPatient.dob) : NaN;
      whoVisits.forEach((v) => {
        const val = whoMetric === 'bmi' ? v.bmi : v.weight_kg;
        if (!val || val <= 0) return;
        const visitMs = Date.parse(v.visit_date);
        const ageAtVisit = Number.isFinite(dobMs) && Number.isFinite(visitMs)
          ? Math.max(0, Math.min(19, (visitMs - dobMs) / (365.25 * 86400000)))
          : selectedPatient.age_years;
        pts.push({ ageYears: ageAtVisit, value: val, date: v.visit_date });
      });
      const currentVal = whoMetric === 'bmi' ? selectedPatient.bmi : selectedPatient.current_weight_kg;
      if (pts.length === 0 && currentVal && currentVal > 0) {
        pts.push({ ageYears: selectedPatient.age_years, value: currentVal, date: new Date().toISOString().slice(0, 10) });
      }
    } else {
      const fallbackVal = whoMetric === 'bmi' ? 15.8 : pedWt;
      pts.push({ ageYears: Math.min(whoMetric === 'weight' ? 10 : 19, Math.max(0, whoAgeY)), value: fallbackVal });
    }
    return pts;
  }, [selectedPatient, whoVisits, whoMetric, whoAgeY, pedWt]);

  const whoOverlay = useMemo(
    () => buildWhoOverlaySeries(whoMetric, whoGender, whoPatientPoints),
    [whoMetric, whoGender, whoPatientPoints]
  );
  const latestWhoPt = whoPatientPoints[whoPatientPoints.length - 1];
  const whoEval = latestWhoPt ? evaluateWhoPoint(whoMetric, whoGender, latestWhoPt.ageYears, latestWhoPt.value) : null;

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40';
  const cardCls =
    'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Dumbbell className="w-6 h-6 skin-text" />
            {isAr ? 'التغذية الرياضية والأطفال والرضّع' : 'Sports Nutrition & Pediatrics'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {isAr
              ? 'المرحلة 4: الطاقة المتاحة RED-S · معدل التعرّق · ثنيات الجلد Jackson-Pollock · Catch-Up Growth · MUAC · الجفاف والرضاعة الصناعية'
              : 'Phase 4: RED-S / EA · Sweat Rate · Jackson-Pollock Skinfolds · Catch-Up Growth · MUAC · Dehydration & Infant Formula'}
          </p>
        </div>

        <div className="no-print inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-100 dark:bg-slate-900 gap-1">
          <button
            type="button"
            onClick={() => setTab('sports')}
            className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 ${
              tab === 'sports' ? 'skin-bg text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Dumbbell className="w-4 h-4" />
            {isAr ? 'الرياضيون وثنيات الجلد' : 'Sports & Skinfolds'}
          </button>
          <button
            type="button"
            onClick={() => setTab('pediatrics')}
            className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 ${
              tab === 'pediatrics' ? 'skin-bg text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Baby className="w-4 h-4" />
            {isAr ? 'الأطفال والرضّع' : 'Pediatrics & Infants'}
          </button>
        </div>
      </div>

      {/* ======================== TAB 1: SPORTS ======================== */}
      {tab === 'sports' && (
        <div className="space-y-4">
          <div className={cardCls}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isAr ? 'النوع' : 'Sex'}</label>
                <select value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female')} className={inputCls}>
                  <option value="male">{isAr ? 'ذكر' : 'Male'}</option>
                  <option value="female">{isAr ? 'أنثى' : 'Female'}</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isAr ? 'العمر (سنة)' : 'Age (y)'}</label>
                <input type="number" min={10} max={100} value={ageYears} onChange={(e) => setAgeYears(Number(e.target.value) || 25)} className={inputCls} />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isAr ? 'الوزن (كجم)' : 'Weight (kg)'}</label>
                <input type="number" step="0.1" min={20} value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value) || 70)} className={inputCls} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Energy Availability / RED-S */}
            <div className={`${cardCls} space-y-3`}>
              <h2 className="font-bold text-slate-900 dark:text-white">
                {isAr ? 'الطاقة المتاحة وفحص RED-S (Energy Availability)' : 'Energy Availability & RED-S Screening'}
              </h2>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'المأخوذ (kcal)' : 'Intake (kcal)'}</label><input type="number" step="50" value={eaIntake} onChange={(e) => setEaIntake(Number(e.target.value) || 0)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'حرق التمرين (kcal)' : 'Exercise (kcal)'}</label><input type="number" step="50" value={eaExercise} onChange={(e) => setEaExercise(Number(e.target.value) || 0)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'الكتلة الخالية FFM (kg)' : 'FFM (kg)'}</label><input type="number" step="0.5" value={eaFfm} onChange={(e) => setEaFfm(Number(e.target.value) || 40)} className={inputCls} /></div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="text-3xl font-extrabold tabular-nums">{eaRes.eaKcalPerKgFfm} <span className="text-xs font-medium text-slate-400">kcal/kg FFM</span></div>
                <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${TONE_BADGE[eaRes.tone]}`}>{isAr ? eaRes.labelAr : eaRes.labelEn}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{isAr ? eaRes.actionAr : eaRes.actionEn}</p>
            </div>

            {/* Jackson-Pollock 3-site Skinfold */}
            <div className={`${cardCls} space-y-3`}>
              <h2 className="font-bold text-slate-900 dark:text-white">
                {isAr ? 'نسبة الدهون بثنيات الجلد (Jackson-Pollock 3-Site)' : 'Jackson-Pollock 3-Site Skinfold %BF'}
              </h2>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{gender === 'male' ? (isAr ? 'الصدر (mm)' : 'Chest (mm)') : (isAr ? 'العضلة الخلفية (mm)' : 'Triceps (mm)')}</label><input type="number" step="0.5" value={sf1} onChange={(e) => setSf1(Number(e.target.value) || 1)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{gender === 'male' ? (isAr ? 'البطن (mm)' : 'Abdomen (mm)') : (isAr ? 'فوق الحرقفة (mm)' : 'Suprailiac (mm)')}</label><input type="number" step="0.5" value={sf2} onChange={(e) => setSf2(Number(e.target.value) || 1)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'الفخذ (mm)' : 'Thigh (mm)'}</label><input type="number" step="0.5" value={sf3} onChange={(e) => setSf3(Number(e.target.value) || 1)} className={inputCls} /></div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/30"><div className="text-slate-500">{isAr ? 'نسبة الدهون' : 'Body Fat'}</div><div className="text-lg font-extrabold tabular-nums">{sfRes.bodyFatPct}%</div></div>
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'كتلة الدهون' : 'Fat Mass'}</div><div className="text-lg font-bold tabular-nums">{sfRes.fatMassKg} kg</div></div>
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'الكتلة العضلية' : 'Lean Mass'}</div><div className="text-lg font-bold tabular-nums">{sfRes.leanMassKg} kg</div></div>
              </div>
              <div className="text-[11px] text-slate-500">{isAr ? `التصنيف: ${sfRes.categoryAr}` : `Category: ${sfRes.categoryEn}`} · {sfRes.reference}</div>
            </div>

            {/* Sweat Rate */}
            <div className={`${cardCls} space-y-3`}>
              <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-sky-600" />
                {isAr ? 'معدل التعرّق وتعويض السوائل والصوديوم' : 'Sweat Rate & Sodium Loss'}
              </h2>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'الوزن قبل (kg)' : 'Pre Wt (kg)'}</label><input type="number" step="0.1" value={swPre} onChange={(e) => setSwPre(Number(e.target.value) || 0)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'الوزن بعد (kg)' : 'Post Wt (kg)'}</label><input type="number" step="0.1" value={swPost} onChange={(e) => setSwPost(Number(e.target.value) || 0)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'سوائل شُربت (L)' : 'Fluid in (L)'}</label><input type="number" step="0.1" value={swFluid} onChange={(e) => setSwFluid(Number(e.target.value) || 0)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'بول (L)' : 'Urine (L)'}</label><input type="number" step="0.1" value={swUrine} onChange={(e) => setSwUrine(Number(e.target.value) || 0)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'المدة (ساعة)' : 'Duration (hr)'}</label><input type="number" step="0.25" value={swDur} onChange={(e) => setSwDur(Number(e.target.value) || 1)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'صوديوم العرق mg/L' : 'Sweat Na mg/L'}</label><input type="number" step="50" value={swNaConc} onChange={(e) => setSwNaConc(Number(e.target.value) || 920)} className={inputCls} /></div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'معدل العرق' : 'Sweat Rate'}</div><div className="font-extrabold tabular-nums">{swRes.sweatRateLPerHr} L/hr</div></div>
                <div className={`p-2 rounded-lg border ${TONE_BADGE[swRes.tone]}`}><div className="opacity-80">{isAr ? 'تعويض 150%' : 'Rehydrate 150%'}</div><div className="font-extrabold tabular-nums">{swRes.rehydration150L} L</div></div>
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'صوديوم مفقود' : 'Na Loss'}</div><div className="font-extrabold tabular-nums">{swRes.sodiumLossMg} mg</div></div>
              </div>
            </div>

            {/* Fueling */}
            <div className={`${cardCls} space-y-3`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'التغذية حول التمرين (ACSM/ISSN)' : 'Peri-Workout Fueling Targets'}</h2>
                <select value={sport} onChange={(e) => setSport(e.target.value as 'endurance' | 'strength' | 'team')} className="px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <option value="endurance">{isAr ? 'تحمّل' : 'Endurance'}</option>
                  <option value="strength">{isAr ? 'قوة وعضلات' : 'Strength'}</option>
                  <option value="team">{isAr ? 'رياضات جماعية' : 'Team Sports'}</option>
                </select>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50"><span>{isAr ? 'الكربوهيدرات اليومية:' : 'Daily Carbs:'}</span><strong className="tabular-nums">{fuelRes.dailyCarbG[0]}–{fuelRes.dailyCarbG[1]} g/d</strong></div>
                <div className="flex justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50"><span>{isAr ? 'البروتين اليومي:' : 'Daily Protein:'}</span><strong className="tabular-nums">{fuelRes.dailyProteinG[0]}–{fuelRes.dailyProteinG[1]} g/d</strong></div>
                <div className="flex justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50"><span>{isAr ? 'قبل التمرين (1–3 ساعات):' : 'Pre-workout (1–3h):'}</span><strong className="tabular-nums">{fuelRes.preWorkoutCarbG} g CHO</strong></div>
                <div className="flex justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50"><span>{isAr ? 'بعد التمرين (التعافي):' : 'Post-workout recovery:'}</span><strong className="tabular-nums">{fuelRes.postWorkoutProteinG} g P + {fuelRes.postWorkoutCarbG} g CHO</strong></div>
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1"><Info className="w-3.5 h-3.5 shrink-0" />{fuelRes.reference}</div>
            </div>
          </div>

          <SaveAssessmentBar
            lang={lang}
            selectedPatient={selectedPatient}
            filterTypes={['sports_eval']}
            buttonLabelAr="حفظ تقييم التغذية الرياضية في ملف المريض"
            buttonLabelEn="Save Sports Evaluation to Chart"
            onBuildDraft={() => ({
              assessmentType: 'sports_eval',
              titleAr: 'تقييم التغذية الرياضية (RED-S / دهون / تعرّق)',
              titleEn: 'Sports Nutrition Evaluation (RED-S / %BF / Sweat)',
              scoreLabel: `EA ${eaRes.eaKcalPerKgFfm} · BF ${sfRes.bodyFatPct}%`,
              severity: eaRes.tone,
              summaryAr: `الطاقة المتاحة: ${eaRes.eaKcalPerKgFfm} kcal/kg FFM (${eaRes.labelAr}) · نسبة الدهون: ${sfRes.bodyFatPct}% · معدل التعرق: ${swRes.sweatRateLPerHr} L/hr (تعويض 150%: ${swRes.rehydration150L} L) · الكارب اليومي: ${fuelRes.dailyCarbG[0]}–${fuelRes.dailyCarbG[1]}g.`,
              summaryEn: `EA: ${eaRes.eaKcalPerKgFfm} kcal/kg FFM (${eaRes.labelEn}) · %BF: ${sfRes.bodyFatPct}% · Sweat Rate: ${swRes.sweatRateLPerHr} L/hr (150% rehyd: ${swRes.rehydration150L} L) · Daily Carbs: ${fuelRes.dailyCarbG[0]}–${fuelRes.dailyCarbG[1]}g.`,
              payload: { ea: eaRes.eaKcalPerKgFfm, bodyFatPct: sfRes.bodyFatPct, sweatRate: swRes.sweatRateLPerHr, sport },
            })}
          />
        </div>
      )}

      {/* ======================== TAB 2: PEDIATRICS & INFANTS ======================== */}
      {tab === 'pediatrics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Catch-Up Growth */}
          <div className={`${cardCls} space-y-3`}>
            <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'سعرات وبروتين تعويض النمو (Catch-Up Growth)' : 'Pediatric Catch-Up Growth'}</h2>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'الوزن الفعلي (kg)' : 'Actual Wt (kg)'}</label><input type="number" step="0.1" value={pedWt} onChange={(e) => setPedWt(Math.max(1, Number(e.target.value) || 1))} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'الوزن المثالي لعمر الطول (kg)' : 'IBW for Height-Age (kg)'}</label><input type="number" step="0.1" value={pedIdealWt} onChange={(e) => setPedIdealWt(Math.max(1, Number(e.target.value) || 1))} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'DRI السعرات (kcal/kg)' : 'DRI kcal/kg'}</label><input type="number" value={pedDriKcal} onChange={(e) => setPedDriKcal(Number(e.target.value) || 80)} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'DRI البروتين (g/kg)' : 'DRI protein g/kg'}</label><input type="number" step="0.1" value={pedDriProt} onChange={(e) => setPedDriProt(Number(e.target.value) || 1.2)} className={inputCls} /></div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              <div className="p-2.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/30"><div className="text-slate-500">{isAr ? 'السعرات المطلوبة' : 'Catch-up kcal'}</div><div className="text-lg font-extrabold tabular-nums">{cuRes.kcalPerKg} /kg ({cuRes.totalKcal})</div></div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'البروتين المطلوب' : 'Catch-up Protein'}</div><div className="text-lg font-bold tabular-nums">{cuRes.proteinPerKg} g/kg ({cuRes.totalProteinG} g)</div></div>
            </div>
          </div>

          {/* MUAC Screening */}
          <div className={`${cardCls} space-y-3`}>
            <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'فحص سوء التغذية بمحيط الذراع MUAC (6–59 شهراً)' : 'MUAC Screening (6–59 mo, WHO/UNICEF)'}</h2>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">{isAr ? 'محيط منتصف العضد MUAC (سم)' : 'MUAC (cm)'}</label>
              <input type="number" step="0.1" min={6} max={30} value={pedMuac} onChange={(e) => setPedMuac(Number(e.target.value) || 12)} className={inputCls} />
            </div>
            <div className={`px-3 py-2.5 rounded-lg border text-sm font-bold ${TONE_BADGE[muacRes.tone]}`}>
              {isAr ? muacRes.labelAr : muacRes.labelEn}
            </div>
            <div className="text-[11px] text-slate-500">{muacRes.reference}</div>
          </div>

          {/* Fluid Maintenance + Dehydration */}
          <div className={`${cardCls} space-y-3`}>
            <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'سوائل الصيانة وتصحيح الجفاف (Holliday-Segar)' : 'Pediatric Fluids & Dehydration'}</h2>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">{isAr ? 'درجة الجفاف' : 'Dehydration %'}</label>
              <select value={pedDehyd} onChange={(e) => setPedDehyd(Number(e.target.value) as 0 | 5 | 10)} className={inputCls}>
                <option value={0}>{isAr ? 'لا يوجد جفاف (0%)' : 'None (0%)'}</option>
                <option value={5}>{isAr ? 'خفيف (5%)' : 'Mild (5%)'}</option>
                <option value={10}>{isAr ? 'متوسط إلى شديد (10%)' : 'Moderate–Severe (10%)'}</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'صيانة 24س' : 'Maintenance'}</div><div className="font-bold tabular-nums">{fluidRes.maintenanceMl} mL</div></div>
              <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'العجز' : 'Deficit'}</div><div className="font-bold tabular-nums">{fluidRes.deficitMl} mL</div></div>
              <div className="p-2 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/30"><div className="text-slate-500">{isAr ? 'الإجمالي / الساعة' : 'Total / Rate'}</div><div className="font-extrabold tabular-nums">{fluidRes.total24hMl} mL ({fluidRes.totalMlHr}/hr)</div></div>
            </div>
          </div>

          {/* Infant Formula Calculator */}
          <div className={`${cardCls} space-y-3`}>
            <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'حاسبة الرضاعة الصناعية وتركيز الحليب (AAP)' : 'Infant Formula & Fortification'}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'الوزن (kg)' : 'Weight (kg)'}</label><input type="number" step="0.1" value={infWt} onChange={(e) => setInfWt(Math.max(0.5, Number(e.target.value) || 4))} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'الهدف kcal/kg' : 'Target kcal/kg'}</label><input type="number" value={infKcalKg} onChange={(e) => setInfKcalKg(Number(e.target.value) || 110)} className={inputCls} /></div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'التركيز kcal/oz' : 'kcal/oz'}</label>
                <select value={infConc} onChange={(e) => setInfConc(Number(e.target.value) as 20 | 24 | 27 | 30)} className={inputCls}>
                  <option value={20}>20 (Standard)</option>
                  <option value={24}>24 kcal/oz</option>
                  <option value={27}>27 kcal/oz</option>
                  <option value={30}>30 kcal/oz</option>
                </select>
              </div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'رضعات/يوم' : 'Feeds/day'}</label><input type="number" min={4} max={12} value={infFeeds} onChange={(e) => setInfFeeds(Number(e.target.value) || 8)} className={inputCls} /></div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'الحجم اليومي' : 'Daily Vol'}</div><div className="font-bold tabular-nums">{infRes.totalVolumeMl} mL</div></div>
              <div className={`p-2 rounded-lg border ${infRes.fluidAdequate ? TONE_BADGE.emerald : TONE_BADGE.amber}`}><div className="opacity-80">mL/kg/day</div><div className="font-extrabold tabular-nums">{infRes.mlPerKgDay}</div></div>
              <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'لكل رضعة' : 'Per Feed'}</div><div className="font-extrabold tabular-nums">{infRes.volumePerFeedMl} mL</div></div>
            </div>
          </div>

          {/* WHO Growth Curves Interactive Chart */}
          <div className={`${cardCls} lg:col-span-2 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 skin-accent-text" />
                  {isAr ? 'منحنيات نمو الأطفال حسب منظمة الصحة العالمية (WHO 2006/2007)' : 'WHO Child Growth Curves (2006/2007)'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  {isAr ? 'تتبع قياسات الطفل مقارنة بالمئينيات P3 / P15 / P50 / P85 / P97' : 'Overlay patient visits against P3 / P15 / P50 / P85 / P97 percentile bands'}
                </p>
              </div>
              <div className="no-print flex flex-wrap items-center gap-2 text-xs">
                <select value={whoMetric} onChange={(e) => setWhoMetric(e.target.value as 'bmi' | 'weight')} className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <option value="bmi">{isAr ? 'BMI بالنسبة للعمر (0–19 سنة)' : 'BMI-for-Age (0–19y)'}</option>
                  <option value="weight">{isAr ? 'الوزن بالنسبة للعمر (0–10 سنوات)' : 'Weight-for-Age (0–10y)'}</option>
                </select>
                <select value={whoGender} onChange={(e) => setWhoGender(e.target.value as 'male' | 'female')} className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <option value="male">{isAr ? 'ذكور (Boys)' : 'Boys'}</option>
                  <option value="female">{isAr ? 'إناث (Girls)' : 'Girls'}</option>
                </select>
                {(!selectedPatient || selectedPatient.age_years > 19) && (
                  <input
                    type="number"
                    min={0}
                    max={whoMetric === 'weight' ? 10 : 19}
                    step="0.5"
                    value={whoAgeY}
                    onChange={(e) => setWhoAgeY(Math.max(0, Number(e.target.value) || 0))}
                    className="w-20 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    title={isAr ? 'عمر الطفل بالسنوات' : 'Child age in years'}
                  />
                )}
              </div>
            </div>

            {whoEval && (
              <div className={`px-3 py-2 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-2 ${TONE_BADGE[whoEval.tone]}`}>
                <span className="font-bold">{isAr ? whoEval.labelAr : whoEval.labelEn}</span>
                <span className="font-mono-num">
                  {whoEval.percentileBand} · Z ≈ {whoEval.approxZ > 0 ? `+${whoEval.approxZ}` : whoEval.approxZ} SD
                </span>
              </div>
            )}

            <div className="h-72 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={whoOverlay} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                  <XAxis dataKey="ageYears" tick={{ fontSize: 11 }} label={{ value: isAr ? 'العمر (سنة)' : 'Age (y)', position: 'insideBottom', offset: -2, fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--skin-surface)', borderColor: 'var(--skin-border)', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="p97" name="P97 (+2SD)" stroke="#dc2626" strokeDasharray="4 3" dot={false} strokeWidth={1.5} />
                  <Line type="monotone" dataKey="p85" name="P85 (+1SD)" stroke="#d97706" strokeDasharray="4 3" dot={false} strokeWidth={1.5} />
                  <Line type="monotone" dataKey="p50" name="P50 (Median)" stroke="#059669" dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="p15" name="P15 (-1SD)" stroke="#0284c7" strokeDasharray="4 3" dot={false} strokeWidth={1.5} />
                  <Line type="monotone" dataKey="p3" name="P3 (-2SD)" stroke="#7c3aed" strokeDasharray="4 3" dot={false} strokeWidth={1.5} />
                  <Line type="monotone" dataKey="patientValue" name={selectedPatient?.full_name || (isAr ? 'الطفل' : 'Child')} stroke="#0f172a" strokeWidth={2.5} connectNulls dot={{ r: 5, fill: '#0284c7', stroke: '#ffffff', strokeWidth: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-2">
            <SaveAssessmentBar
              lang={lang}
              selectedPatient={selectedPatient}
              filterTypes={['pediatrics_eval']}
              buttonLabelAr="حفظ تقييم الأطفال وWHO في ملف المريض"
              buttonLabelEn="Save Pediatrics & WHO Evaluation to Chart"
              onBuildDraft={() => ({
                assessmentType: 'pediatrics_eval',
                titleAr: 'تقييم تغذية الأطفال والرضّع وWHO',
                titleEn: 'Pediatrics, Infant Formula & WHO Growth Evaluation',
                scoreLabel: `MUAC ${pedMuac}cm${whoEval ? ` · Z≈${whoEval.approxZ}` : ''}`,
                severity: muacRes.tone,
                summaryAr: `MUAC: ${pedMuac} سم (${muacRes.labelAr}) · سعرات تعويض النمو: ${cuRes.totalKcal} kcal/d (${cuRes.kcalPerKg}/kg) · سوائل 24س: ${fluidRes.total24hMl} mL · حليب الرضع: ${infRes.totalVolumeMl} mL/d (${infRes.volumePerFeedMl} mL/رضعة)${whoEval ? ` · WHO: ${whoEval.percentileBand} (${whoEval.labelAr})` : ''}.`,
                summaryEn: `MUAC: ${pedMuac} cm (${muacRes.labelEn}) · Catch-up: ${cuRes.totalKcal} kcal/d (${cuRes.kcalPerKg}/kg) · Fluids 24h: ${fluidRes.total24hMl} mL · Formula: ${infRes.totalVolumeMl} mL/d (${infRes.volumePerFeedMl} mL/feed)${whoEval ? ` · WHO: ${whoEval.percentileBand} (${whoEval.labelEn})` : ''}.`,
                payload: { muac: pedMuac, catchUpKcal: cuRes.totalKcal, fluidsMl: fluidRes.total24hMl, formulaMl: infRes.totalVolumeMl, whoZ: whoEval?.approxZ ?? null },
              })}
            />
          </div>
        </div>
      )}
    </div>
  );
};
