import React, { useMemo, useState, useEffect } from 'react';
import {
  Stethoscope,
  Syringe,
  Activity,
  Droplet,
  Info,
  RefreshCw,
} from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import type { SeverityTone } from '../../shared/clinicalCare.ts';
import { fetchPatientLabSnapshot } from '../utils/labLookup.ts';
import { SaveAssessmentBar, type SaveAssessmentDraft } from './SaveAssessmentBar.tsx';
import {
  calculateInsulinPlan,
  calculateGlycemicLoad,
  calculateGdmCarbDistribution,
  analyzeBloodGlucoseReadings,
  calculateFib4,
  calculateChildPugh,
  calculateMeld,
  calculateSampsonLdl,
  calculateGanzoniIronDeficit,
  calculateDialysisTargets,
} from '../../shared/clinicalPhase2.ts';

interface Props {
  lang: Lang;
  selectedPatient: PatientRecord | null;
}

type MainTab = 'diabetes' | 'organs';

const TONE_BADGE: Record<SeverityTone, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  sky: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
};

export const SpecialtyCalcsView: React.FC<Props> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<MainTab>('diabetes');

  // Shared patient baseline
  const [ageYears, setAgeYears] = useState<number>(selectedPatient?.age_years ?? 50);
  const [weightKg, setWeightKg] = useState<number>(selectedPatient?.current_weight_kg ?? 75);

  useEffect(() => {
    if (!selectedPatient) return;
    setAgeYears(selectedPatient.age_years ?? 50);
    setWeightKg(selectedPatient.current_weight_kg ?? 75);
  }, [selectedPatient?.id]);

  const [labSyncNote, setLabSyncNote] = useState<string>('');
  const [syncingLabs, setSyncingLabs] = useState(false);

  const syncLabsFromPatient = async (silent = false) => {
    if (!selectedPatient) return;
    setSyncingLabs(true);
    try {
      const snap = await fetchPatientLabSnapshot(selectedPatient.id);
      const l = snap.latest;
      if (l.ast !== undefined) setAst(l.ast);
      if (l.alt !== undefined) setAlt(l.alt);
      if (l.platelets !== undefined) setPlatelets(l.platelets);
      if (l.bilirubin !== undefined) setBili(l.bilirubin);
      if (l.albumin !== undefined) setAlb(l.albumin);
      if (l.inr !== undefined) setInr(l.inr);
      if (l.creatinine !== undefined) setCreatinine(l.creatinine);
      if (l.sodium !== undefined) setSerumNa(l.sodium);
      if (l.tc !== undefined) setTc(l.tc);
      if (l.hdl !== undefined) setHdl(l.hdl);
      if (l.tg !== undefined) setTg(l.tg);
      if (l.hb !== undefined) setCurrHb(l.hb);
      if (l.fbg !== undefined) setCurrentBg(l.fbg);
      if (snap.matchedCount > 0) {
        setLabSyncNote(
          isAr
            ? `تم سحب ${snap.matchedCount} تحاليل تلقائياً (${snap.lastDate ?? ''})`
            : `Synced ${snap.matchedCount} lab values (${snap.lastDate ?? ''})`
        );
      } else if (!silent) {
        setLabSyncNote(isAr ? 'لا توجد تحاليل مطابقة مسجلة للمريض' : 'No matching labs found for this patient');
      }
    } catch {
      if (!silent) setLabSyncNote(isAr ? 'تعذّر سحب التحاليل' : 'Could not fetch labs');
    } finally {
      setSyncingLabs(false);
    }
  };

  useEffect(() => {
    if (!selectedPatient) {
      setLabSyncNote('');
      return;
    }
    syncLabsFromPatient(true);
  }, [selectedPatient?.id]);

  // Insulin
  const [tddOverride, setTddOverride] = useState<string>('');
  const [factorPerKg, setFactorPerKg] = useState<number>(0.55);
  const [insulinType, setInsulinType] = useState<'rapid' | 'regular'>('rapid');
  const [mealCarbsG, setMealCarbsG] = useState<number>(60);
  const [currentBg, setCurrentBg] = useState<number>(210);
  const [targetBg, setTargetBg] = useState<number>(120);

  // GL & GDM
  const [giVal, setGiVal] = useState<number>(65);
  const [glCarbsG, setGlCarbsG] = useState<number>(40);
  const [gdmTotalCarbs, setGdmTotalCarbs] = useState<number>(180);

  // TIR
  const [bgReadings, setBgReadings] = useState<string>(
    '98, 124, 156, 178, 205, 142, 118, 89, 134, 165, 192, 110, 68, 145, 158'
  );

  // Liver: FIB-4, Child-Pugh, MELD
  const [ast, setAst] = useState<number>(42);
  const [alt, setAlt] = useState<number>(38);
  const [platelets, setPlatelets] = useState<number>(180);
  const [bili, setBili] = useState<number>(1.8);
  const [alb, setAlb] = useState<number>(3.4);
  const [inr, setInr] = useState<number>(1.4);
  const [ascites, setAscites] = useState<'none' | 'mild' | 'moderate_severe'>('none');
  const [enceph, setEnceph] = useState<'none' | 'grade_1_2' | 'grade_3_4'>('none');
  const [creatinine, setCreatinine] = useState<number>(1.1);
  const [serumNa, setSerumNa] = useState<number>(136);
  const [onDialysis, setOnDialysis] = useState<boolean>(false);

  // Lipids: Sampson-NIH
  const [tc, setTc] = useState<number>(220);
  const [hdl, setHdl] = useState<number>(45);
  const [tg, setTg] = useState<number>(310);

  // Ganzoni Iron
  const [currHb, setCurrHb] = useState<number>(9.5);
  const [targetHb, setTargetHb] = useState<number>(13.0);

  // Dialysis
  const [dialModality, setDialModality] = useState<'hd' | 'pd'>('hd');
  const [urineMl, setUrineMl] = useState<number>(500);
  const [uunG, setUunG] = useState<string>('8');

  const insRes = useMemo(
    () =>
      calculateInsulinPlan({
        weightKg,
        tddOverride: tddOverride.trim() ? Number(tddOverride) : null,
        factorUnitsPerKg: factorPerKg,
        insulinType,
        mealCarbsG,
        currentBgMgDl: currentBg,
        targetBgMgDl: targetBg,
      }),
    [weightKg, tddOverride, factorPerKg, insulinType, mealCarbsG, currentBg, targetBg]
  );

  const glRes = useMemo(() => calculateGlycemicLoad(giVal, glCarbsG), [giVal, glCarbsG]);
  const gdmRes = useMemo(() => calculateGdmCarbDistribution(gdmTotalCarbs), [gdmTotalCarbs]);
  const tirRes = useMemo(() => analyzeBloodGlucoseReadings(bgReadings), [bgReadings]);

  const fib4Res = useMemo(() => calculateFib4(ageYears, ast, alt, platelets), [ageYears, ast, alt, platelets]);
  const cpRes = useMemo(
    () => calculateChildPugh({ bilirubinMgDl: bili, albuminGDl: alb, inr, ascites, encephalopathy: enceph }),
    [bili, alb, inr, ascites, enceph]
  );
  const meldRes = useMemo(
    () => calculateMeld(bili, inr, creatinine, serumNa, onDialysis),
    [bili, inr, creatinine, serumNa, onDialysis]
  );
  const lipidRes = useMemo(() => calculateSampsonLdl(tc, hdl, tg), [tc, hdl, tg]);
  const ironRes = useMemo(() => calculateGanzoniIronDeficit(weightKg, currHb, targetHb), [weightKg, currHb, targetHb]);
  const dialRes = useMemo(
    () =>
      calculateDialysisTargets({
        modality: dialModality,
        weightKg,
        urineOutputMl: urineMl,
        urineUreaNitrogenG24h: uunG.trim() ? Number(uunG) : null,
      }),
    [dialModality, weightKg, urineMl, uunG]
  );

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
            <Stethoscope className="w-6 h-6 skin-text" />
            {isAr ? 'حاسبات السكري والكبد والكلى والحديد' : 'Diabetes, Liver, Renal & Iron Calculators'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {isAr
              ? 'المرحلة 2: TDD · ICR · ISF · GL · GDM · TIR/GMI · FIB-4 · Child-Pugh · MELD-Na · Sampson LDL · Ganzoni · الغسيل الكلوي'
              : 'Phase 2: TDD · ICR · ISF · GL · GDM · TIR/GMI · FIB-4 · Child-Pugh · MELD-Na · Sampson LDL · Ganzoni · Dialysis'}
          </p>
        </div>

        <div className="no-print inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-100 dark:bg-slate-900 gap-1">
          <button
            type="button"
            onClick={() => setTab('diabetes')}
            className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 ${
              tab === 'diabetes' ? 'skin-bg text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Syringe className="w-4 h-4" />
            {isAr ? 'السكري والأنسولين' : 'Diabetes & Insulin'}
          </button>
          <button
            type="button"
            onClick={() => setTab('organs')}
            className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 ${
              tab === 'organs' ? 'skin-bg text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Activity className="w-4 h-4" />
            {isAr ? 'الكبد والكلى والدهون والحديد' : 'Liver, Renal, Lipids & Iron'}
          </button>
        </div>
      </div>

      {/* Shared Age & Weight */}
      <div className={cardCls}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {isAr ? 'العمر (سنة)' : 'Age (years)'}
            </label>
            <input type="number" min={1} max={120} value={ageYears} onChange={(e) => setAgeYears(Math.max(1, Number(e.target.value) || 0))} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {isAr ? 'الوزن الحالي (كجم)' : 'Current Weight (kg)'}
            </label>
            <input type="number" step="0.1" min={1} value={weightKg} onChange={(e) => setWeightKg(Math.max(1, Number(e.target.value) || 0))} className={inputCls} />
          </div>
        </div>
      </div>

      {/* ======================== TAB 1: DIABETES & INSULIN ======================== */}
      {tab === 'diabetes' && (
        <div className="space-y-4">
          {/* Insulin TDD / ICR / ISF / Bolus */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className={`${cardCls} lg:col-span-2 space-y-4`}>
              <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Syringe className="w-4 h-4 skin-text" />
                {isAr ? 'حاسبة الأنسولين (TDD / ICR / ISF / جرعة الوجبة والتصحيح)' : 'Insulin Calculator (TDD / ICR / ISF / Bolus)'}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'نوع الأنسولين السريع' : 'Bolus Insulin'}
                  </label>
                  <select value={insulinType} onChange={(e) => setInsulinType(e.target.value as 'rapid' | 'regular')} className={inputCls}>
                    <option value="rapid">{isAr ? 'سريع المفعول (500/1800)' : 'Rapid-acting (500/1800)'}</option>
                    <option value="regular">{isAr ? 'منتظم Regular (450/1500)' : 'Regular (450/1500)'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'معامل الوزن (U/kg/d)' : 'Weight Factor (U/kg/d)'}
                  </label>
                  <input type="number" step="0.05" min={0.2} max={1.5} value={factorPerKg} onChange={(e) => setFactorPerKg(Math.max(0.2, Number(e.target.value) || 0.55))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'TDD فعلي (اختياري)' : 'Actual TDD (optional)'}
                  </label>
                  <input type="number" step="1" placeholder={isAr ? 'تلقائي من الوزن' : 'Auto'} value={tddOverride} onChange={(e) => setTddOverride(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'كربوهيدرات الوجبة (g)' : 'Meal Carbs (g)'}
                  </label>
                  <input type="number" step="5" min={0} value={mealCarbsG} onChange={(e) => setMealCarbsG(Math.max(0, Number(e.target.value) || 0))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'سكر الدم الحالي (mg/dL)' : 'Current BG (mg/dL)'}
                  </label>
                  <input type="number" min={20} max={700} value={currentBg} onChange={(e) => setCurrentBg(Number(e.target.value) || 0)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'الهدف (mg/dL)' : 'Target BG (mg/dL)'}
                  </label>
                  <input type="number" min={70} max={200} value={targetBg} onChange={(e) => setTargetBg(Number(e.target.value) || 120)} className={inputCls} />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] text-slate-500">TDD</div>
                  <div className="text-lg font-bold tabular-nums">{insRes.tddUnits} U</div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] text-slate-500">{isAr ? 'قاعدي / وجبات' : 'Basal / Bolus'}</div>
                  <div className="text-sm font-bold tabular-nums mt-0.5">{insRes.basalUnits} / {insRes.bolusDailyUnits} U</div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] text-slate-500">ICR</div>
                  <div className="text-lg font-bold tabular-nums">1 : {insRes.icr} g</div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] text-slate-500">ISF</div>
                  <div className="text-lg font-bold tabular-nums">1 : {insRes.isf}</div>
                </div>
              </div>
            </div>

            <div className={`${cardCls} flex flex-col justify-between gap-3`}>
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-500 uppercase">{isAr ? 'جرعة الوجبة المقترحة' : 'Suggested Bolus'}</div>
                <div className="text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {insRes.totalSuggestedBolus} <span className="text-base font-medium text-slate-400">U</span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 border-t border-slate-200 dark:border-slate-700 pt-2">
                  <div className="flex justify-between"><span>{isAr ? 'تغطية الكارب:' : 'Carb bolus:'}</span><strong className="tabular-nums">{insRes.mealBolusUnits} U</strong></div>
                  <div className="flex justify-between"><span>{isAr ? 'جرعة التصحيح:' : 'Correction:'}</span><strong className="tabular-nums">{insRes.correctionBolusUnits} U</strong></div>
                </div>
                <p className="text-[11px] text-amber-700 dark:text-amber-300">
                  {isAr ? 'تنبيه طبي: التعديل النهائي لجرعات الأنسولين يتم بإشراف الطبيب المعالج.' : 'Clinical note: Final insulin dosing requires physician supervision.'}
                </p>
              </div>
              <div className="text-[11px] text-slate-500">{insRes.reference}</div>
            </div>
          </div>

          {/* Glycemic Load & GDM */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={`${cardCls} space-y-3`}>
              <h3 className="font-bold text-slate-900 dark:text-white">{isAr ? 'الحمل الجلايسيمي للوجبة (GL)' : 'Meal Glycemic Load (GL)'}</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isAr ? 'المؤشر الجلايسيمي (GI)' : 'Glycemic Index (GI)'}</label>
                  <input type="number" min={0} max={100} value={giVal} onChange={(e) => setGiVal(Number(e.target.value) || 0)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isAr ? 'الكارب المتاح (g)' : 'Available Carbs (g)'}</label>
                  <input type="number" min={0} value={glCarbsG} onChange={(e) => setGlCarbsG(Number(e.target.value) || 0)} className={inputCls} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-2xl font-extrabold tabular-nums">GL = {glRes.gl}</span>
                <span className={`px-3 py-1 rounded-lg border text-xs font-bold ${TONE_BADGE[glRes.tone]}`}>
                  {isAr ? glRes.labelAr : glRes.labelEn}
                </span>
              </div>
            </div>

            <div className={`${cardCls} space-y-3`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-slate-900 dark:text-white">{isAr ? 'توزيع كربوهيدرات سكري الحمل (GDM)' : 'GDM Carb Distribution'}</h3>
                <input type="number" min={150} max={350} step="10" value={gdmTotalCarbs} onChange={(e) => setGdmTotalCarbs(Number(e.target.value) || 175)} className="w-24 px-2 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-xs">
                {[
                  { ar: 'فطور', en: 'Breakfast', v: gdmRes.breakfastG },
                  { ar: 'سناك 1', en: 'AM Snack', v: gdmRes.morningSnackG },
                  { ar: 'غداء', en: 'Lunch', v: gdmRes.lunchG },
                  { ar: 'سناك 2', en: 'PM Snack', v: gdmRes.afternoonSnackG },
                  { ar: 'عشاء', en: 'Dinner', v: gdmRes.dinnerG },
                  { ar: 'قبل النوم', en: 'Bedtime', v: gdmRes.bedtimeSnackG },
                ].map((m) => (
                  <div key={m.en} className="p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                    <div className="text-[10px] text-slate-500">{isAr ? m.ar : m.en}</div>
                    <div className="font-bold tabular-nums">{m.v} g</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* TIR / GMI / CV% */}
          <div className={`${cardCls} space-y-3`}>
            <h3 className="font-bold text-slate-900 dark:text-white">
              {isAr ? 'الزمن في النطاق المستهدف (TIR) ومؤشر السكر التقديري (GMI)' : 'Time in Range (TIR), GMI & Glycemic Variability (CV%)'}
            </h3>
            <textarea
              rows={2}
              value={bgReadings}
              onChange={(e) => setBgReadings(e.target.value)}
              placeholder={isAr ? 'أدخل قراءات السكر mg/dL مفصولة بفاصلة أو مسافة...' : 'Enter BG readings (mg/dL) separated by comma or space...'}
              className={inputCls}
            />
            {tirRes && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                  <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'القراءات / المتوسط' : 'Readings / Mean'}</div><div className="font-bold tabular-nums mt-0.5">{tirRes.count} / {tirRes.meanBg}</div></div>
                  <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">GMI (est. HbA1c)</div><div className="font-bold tabular-nums mt-0.5">{tirRes.gmiPct}%</div></div>
                  <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">CV% (هدف ≤36%)</div><div className="font-bold tabular-nums mt-0.5">{tirRes.cvPct}%</div></div>
                  <div className={`p-2.5 rounded-lg border ${TONE_BADGE[tirRes.tone]}`}><div className="opacity-80">TIR (70–180)</div><div className="font-extrabold tabular-nums mt-0.5">{tirRes.tirPct}%</div></div>
                  <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">TBR &lt;70 / TAR &gt;180</div><div className="font-bold tabular-nums mt-0.5">{tirRes.tbrTotalPct}% / {tirRes.tarTotalPct}%</div></div>
                </div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1"><Info className="w-3.5 h-3.5 shrink-0" />{tirRes.reference}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================== TAB 2: LIVER, RENAL, LIPIDS & IRON ======================== */}
      {tab === 'organs' && (
        <div className="space-y-4">
          {/* Liver row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* FIB-4 */}
            <div className={`${cardCls} space-y-3`}>
              <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'مؤشر تليف الكبد (FIB-4)' : 'FIB-4 Liver Fibrosis Index'}</h2>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="block text-[11px] text-slate-500 mb-0.5">AST (U/L)</label><input type="number" min={1} value={ast} onChange={(e) => setAst(Number(e.target.value) || 1)} className={inputCls} /></div>
                <div><label className="block text-[11px] text-slate-500 mb-0.5">ALT (U/L)</label><input type="number" min={1} value={alt} onChange={(e) => setAlt(Number(e.target.value) || 1)} className={inputCls} /></div>
                <div><label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'الصفائح (×10⁹/L)' : 'Platelets (10⁹/L)'}</label><input type="number" min={10} value={platelets} onChange={(e) => setPlatelets(Number(e.target.value) || 10)} className={inputCls} /></div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="text-3xl font-extrabold tabular-nums">{fib4Res.score}</div>
                <span className={`px-3 py-1.5 rounded-lg border text-xs font-bold ${TONE_BADGE[fib4Res.tone]}`}>{isAr ? fib4Res.labelAr : fib4Res.labelEn}</span>
              </div>
              <div className="text-[11px] text-slate-500">{fib4Res.reference}</div>
            </div>

            {/* Child-Pugh & MELD */}
            <div className={`${cardCls} space-y-3`}>
              <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'تقييم تليف الكبد (Child-Pugh & MELD-Na)' : 'Cirrhosis (Child-Pugh & MELD-Na)'}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div><label className="block text-[11px] text-slate-500 mb-0.5">Bilirubin</label><input type="number" step="0.1" value={bili} onChange={(e) => setBili(Number(e.target.value) || 0.5)} className={inputCls} /></div>
                <div><label className="block text-[11px] text-slate-500 mb-0.5">Albumin</label><input type="number" step="0.1" value={alb} onChange={(e) => setAlb(Number(e.target.value) || 3)} className={inputCls} /></div>
                <div><label className="block text-[11px] text-slate-500 mb-0.5">INR</label><input type="number" step="0.1" value={inr} onChange={(e) => setInr(Number(e.target.value) || 1)} className={inputCls} /></div>
                <div><label className="block text-[11px] text-slate-500 mb-0.5">Creatinine</label><input type="number" step="0.1" value={creatinine} onChange={(e) => setCreatinine(Number(e.target.value) || 0.8)} className={inputCls} /></div>
              </div>
              <div className="grid grid-cols-3 gap-2 items-end">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'الاستسقاء' : 'Ascites'}</label>
                  <select value={ascites} onChange={(e) => setAscites(e.target.value as 'none' | 'mild' | 'moderate_severe')} className={inputCls}>
                    <option value="none">{isAr ? 'لا يوجد' : 'None'}</option>
                    <option value="mild">{isAr ? 'خفيف' : 'Mild'}</option>
                    <option value="moderate_severe">{isAr ? 'متوسط/شديد' : 'Mod–Severe'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'الاعتلال الدماغي' : 'Encephalopathy'}</label>
                  <select value={enceph} onChange={(e) => setEnceph(e.target.value as 'none' | 'grade_1_2' | 'grade_3_4')} className={inputCls}>
                    <option value="none">{isAr ? 'لا يوجد' : 'None'}</option>
                    <option value="grade_1_2">{isAr ? 'درجة 1–2' : 'Grade 1–2'}</option>
                    <option value="grade_3_4">{isAr ? 'درجة 3–4' : 'Grade 3–4'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Na (mEq/L)</label>
                  <input type="number" value={serumNa} onChange={(e) => setSerumNa(Number(e.target.value) || 136)} className={inputCls} />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={onDialysis} onChange={(e) => setOnDialysis(e.target.checked)} />
                {isAr ? 'على غسيل كلوي (يُحسب Creatinine = 4.0)' : 'On dialysis (Cr capped at 4.0)'}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${TONE_BADGE[cpRes.tone]}`}>Child-Pugh: {isAr ? cpRes.labelAr : cpRes.labelEn}</span>
                <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${TONE_BADGE[meldRes.tone]}`}>MELD: {meldRes.meld} · MELD-Na: {meldRes.meldNa}</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">{isAr ? cpRes.nutritionAdviceAr : cpRes.nutritionAdviceEn}</p>
            </div>
          </div>

          {/* Lipids + Ganzoni Iron */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Sampson-NIH LDL */}
            <div className={`${cardCls} space-y-3`}>
              <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'LDL الدقيق (Sampson-NIH 2020 vs Friedewald)' : 'Sampson-NIH (2020) LDL vs Friedewald'}</h2>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="block text-[11px] text-slate-500 mb-0.5">TC (mg/dL)</label><input type="number" value={tc} onChange={(e) => setTc(Number(e.target.value) || 0)} className={inputCls} /></div>
                <div><label className="block text-[11px] text-slate-500 mb-0.5">HDL (mg/dL)</label><input type="number" value={hdl} onChange={(e) => setHdl(Number(e.target.value) || 0)} className={inputCls} /></div>
                <div><label className="block text-[11px] text-slate-500 mb-0.5">TG (mg/dL)</label><input type="number" value={tg} onChange={(e) => setTg(Number(e.target.value) || 0)} className={inputCls} /></div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/60 dark:bg-sky-950/30"><div className="text-slate-500">Sampson LDL</div><div className="text-lg font-extrabold tabular-nums">{lipidRes.sampsonLdl}</div></div>
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">Friedewald LDL</div><div className="text-lg font-bold tabular-nums">{lipidRes.friedewaldLdl ?? 'N/A (TG≥400)'}</div></div>
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">Non-HDL</div><div className="text-lg font-bold tabular-nums">{lipidRes.nonHdl}</div></div>
              </div>
              <div className="text-[11px] text-slate-500">{lipidRes.reference}</div>
            </div>

            {/* Ganzoni Iron Deficit */}
            <div className={`${cardCls} space-y-3`}>
              <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Droplet className="w-4 h-4 text-rose-600" />
                {isAr ? 'حساب نقص الحديد التعويضي (معادلة Ganzoni)' : 'Ganzoni Iron Deficit Formula'}
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'الهيموجلوبين الحالي (g/dL)' : 'Current Hb (g/dL)'}</label><input type="number" step="0.1" value={currHb} onChange={(e) => setCurrHb(Number(e.target.value) || 0)} className={inputCls} /></div>
                <div><label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'الهيموجلوبين المستهدف (g/dL)' : 'Target Hb (g/dL)'}</label><input type="number" step="0.1" value={targetHb} onChange={(e) => setTargetHb(Number(e.target.value) || 13)} className={inputCls} /></div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="text-3xl font-extrabold tabular-nums">{ironRes.ironDeficitMg} <span className="text-sm font-medium text-slate-400">mg</span></div>
                <div className="text-xs text-slate-600 dark:text-slate-300 text-end">
                  <div>{isAr ? `نقص Hb: ${ironRes.hbDeficitGDl} g/dL` : `Hb deficit: ${ironRes.hbDeficitGDl} g/dL`}</div>
                  <div>{isAr ? `مخزون الحديد: ${ironRes.storesMg} mg` : `Iron stores: ${ironRes.storesMg} mg`}</div>
                </div>
              </div>
              <div className="text-[11px] text-slate-500">{ironRes.reference}</div>
            </div>
          </div>

          {/* Dialysis Load & nPNA/PCR */}
          <div className={`${cardCls} space-y-3`}>
            <h2 className="font-bold text-slate-900 dark:text-white">
              {isAr ? 'حمولة الكهرليات والسوائل للغسيل الكلوي ومؤشر nPNA / PCR (KDOQI 2020)' : 'Dialysis Electrolyte/Fluid Caps & nPNA / PCR (KDOQI 2020)'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'نوع الغسيل' : 'Modality'}</label>
                <select value={dialModality} onChange={(e) => setDialModality(e.target.value as 'hd' | 'pd')} className={inputCls}>
                  <option value="hd">{isAr ? 'غسيل دموي (Hemodialysis)' : 'Hemodialysis (HD)'}</option>
                  <option value="pd">{isAr ? 'غسيل بريتوني (Peritoneal)' : 'Peritoneal Dialysis (PD)'}</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'حجم البول اليومي (mL)' : 'Urine Output (mL/24h)'}</label>
                <input type="number" min={0} step="50" value={urineMl} onChange={(e) => setUrineMl(Math.max(0, Number(e.target.value) || 0))} className={inputCls} />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'نيتروجين يوريا البول 24س (g — لـ nPNA)' : '24h Urine Urea Nitrogen (g)'}</label>
                <input type="number" min={0} step="0.5" value={uunG} onChange={(e) => setUunG(e.target.value)} className={inputCls} />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center text-xs">
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'البروتين' : 'Protein'}</div><div className="font-bold tabular-nums mt-0.5">{dialRes.proteinTargetG[0]}–{dialRes.proteinTargetG[1]} g</div></div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'السعرات' : 'Energy'}</div><div className="font-bold tabular-nums mt-0.5">{dialRes.kcalTarget[0]}–{dialRes.kcalTarget[1]}</div></div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">K+ (max)</div><div className="font-bold tabular-nums mt-0.5">{dialRes.potassiumCapMg} mg</div></div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">PO4 (max)</div><div className="font-bold tabular-nums mt-0.5">{dialRes.phosphorusCapMg} mg</div></div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'السوائل (max)' : 'Fluid Cap'}</div><div className="font-bold tabular-nums mt-0.5">{dialRes.fluidCapMl} mL</div></div>
              <div className="p-2.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/30"><div className="text-slate-500">nPNA / PCR</div><div className="font-extrabold tabular-nums mt-0.5">{dialRes.nPnaGPerKg ? `${dialRes.nPnaGPerKg} g/kg` : '—'}</div></div>
            </div>
            <div className="text-[11px] text-slate-500">{dialRes.reference}</div>
          </div>
        </div>
      )}

      {/* Lab Auto-Pull Bar */}
      {selectedPatient && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/60 dark:bg-sky-950/25 px-3 py-2 text-xs">
          <span className="text-sky-800 dark:text-sky-300 font-medium">
            {labSyncNote || (isAr ? 'يمكنك سحب آخر قيم التحاليل المعملية للمريض مباشرةً.' : 'Auto-fill calculators with latest patient lab results.')}
          </span>
          <button
            type="button"
            disabled={syncingLabs}
            onClick={() => syncLabsFromPatient(false)}
            className="px-2.5 py-1 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 font-semibold flex items-center gap-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingLabs ? 'animate-spin' : ''}`} />
            {isAr ? 'سحب آخر تحاليل المريض' : 'Sync Latest Labs'}
          </button>
        </div>
      )}

      <SaveAssessmentBar
        lang={lang}
        selectedPatient={selectedPatient}
        filterTypes={['insulin', 'liver', 'lipids', 'iron', 'dialysis']}
        onBuildDraft={(): SaveAssessmentDraft => {
          if (tab === 'diabetes') {
            return {
              assessmentType: 'insulin',
              titleAr: 'تقييم السكري والأنسولين وTIR',
              titleEn: 'Diabetes, Insulin & TIR',
              scoreLabel: `TDD ${insRes.tddUnits}U`,
              severity: tirRes?.tone ?? 'sky',
              summaryAr: `TDD: ${insRes.tddUnits} U | ICR: 1:${insRes.icr}g | ISF: 1:${insRes.isf} | GL: ${glRes.gl}${tirRes ? ` | TIR: ${tirRes.tirPct}% · GMI: ${tirRes.gmiPct}%` : ''}`,
              summaryEn: `TDD: ${insRes.tddUnits} U | ICR: 1:${insRes.icr}g | ISF: 1:${insRes.isf} | GL: ${glRes.gl}${tirRes ? ` | TIR: ${tirRes.tirPct}% · GMI: ${tirRes.gmiPct}%` : ''}`,
            };
          }
          return {
            assessmentType: 'liver',
            titleAr: 'تقييم الكبد والدهون والحديد والغسيل',
            titleEn: 'Liver, Lipids, Iron & Dialysis',
            scoreLabel: `FIB-4 ${fib4Res.score}`,
            severity: cpRes.tone === 'rose' || fib4Res.tone === 'rose' ? 'rose' : fib4Res.tone === 'amber' ? 'amber' : 'emerald',
            summaryAr: `FIB-4: ${fib4Res.score} | Child-Pugh: ${cpRes.childClass} (${cpRes.score}) | MELD-Na: ${meldRes.meldNa} | Sampson LDL: ${lipidRes.sampsonLdl} | نقص الحديد Ganzoni: ${ironRes.ironDeficitMg} mg`,
            summaryEn: `FIB-4: ${fib4Res.score} | Child-Pugh: ${cpRes.childClass} (${cpRes.score}) | MELD-Na: ${meldRes.meldNa} | Sampson LDL: ${lipidRes.sampsonLdl} | Ganzoni Iron Deficit: ${ironRes.ironDeficitMg} mg`,
          };
        }}
      />
    </div>
  );
};
