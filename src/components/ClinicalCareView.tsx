import React, { useMemo, useState, useEffect } from 'react';
import {
  ClipboardCheck,
  AlertTriangle,
  ShieldAlert,
  Droplets,
  Syringe,
  CheckCircle2,
  Activity,
  Info,
  HeartPulse,
} from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import {
  calculateNrs2002,
  calculateMust,
  calculateMnaSf,
  evaluateGlim,
  assessRefeedingRisk,
  ENTERAL_FORMULAS,
  calculateEnteralRegimen,
  calculateParenteralNutrition,
  type EnDeliveryMode,
  type SeverityTone,
} from '../../shared/clinicalCare.ts';
import { SaveAssessmentBar, type SaveAssessmentDraft } from './SaveAssessmentBar.tsx';

interface Props {
  lang: Lang;
  selectedPatient: PatientRecord | null;
  initialKcal?: number | null;
}

type MainTab = 'screening' | 'en_pn';
type ScreeningSubTab = 'nrs2002' | 'must' | 'mnasf' | 'glim' | 'refeeding';
type EnPnSubTab = 'enteral' | 'parenteral';

const TONE_BADGE: Record<SeverityTone, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  sky: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
};

export const ClinicalCareView: React.FC<Props> = ({ lang, selectedPatient, initialKcal }) => {
  const isAr = lang === 'ar';
  const [mainTab, setMainTab] = useState<MainTab>('screening');
  const [screenTab, setScreenTab] = useState<ScreeningSubTab>('nrs2002');
  const [enPnTab, setEnPnTab] = useState<EnPnSubTab>('enteral');

  // Shared patient baseline values
  const [ageYears, setAgeYears] = useState<number>(selectedPatient?.age_years ?? 55);
  const [weightKg, setWeightKg] = useState<number>(selectedPatient?.current_weight_kg ?? 65);
  const [bmi, setBmi] = useState<number>(() => {
    if (selectedPatient?.bmi && selectedPatient.bmi > 0) return Number(selectedPatient.bmi.toFixed(1));
    if (selectedPatient?.height_cm && selectedPatient.current_weight_kg) {
      const m = selectedPatient.height_cm / 100;
      return Number((selectedPatient.current_weight_kg / (m * m)).toFixed(1));
    }
    return 22.0;
  });

  useEffect(() => {
    if (!selectedPatient) return;
    setAgeYears(selectedPatient.age_years ?? 55);
    setWeightKg(selectedPatient.current_weight_kg ?? 65);
    if (selectedPatient.bmi && selectedPatient.bmi > 0) {
      setBmi(Number(selectedPatient.bmi.toFixed(1)));
    } else if (selectedPatient.height_cm > 0) {
      const m = selectedPatient.height_cm / 100;
      setBmi(Number((selectedPatient.current_weight_kg / (m * m)).toFixed(1)));
    }
  }, [selectedPatient?.id]);

  // NRS-2002 state
  const [nrsWeightLoss, setNrsWeightLoss] = useState(false);
  const [nrsReducedIntake, setNrsReducedIntake] = useState(false);
  const [nrsSeverelyIll, setNrsSeverelyIll] = useState(false);
  const [nrsNutScore, setNrsNutScore] = useState<0 | 1 | 2 | 3>(1);
  const [nrsDisScore, setNrsDisScore] = useState<0 | 1 | 2 | 3>(1);

  // MUST state
  const [mustWlPct, setMustWlPct] = useState(4);
  const [mustAcute, setMustAcute] = useState(false);

  // MNA-SF state
  const [mnaA, setMnaA] = useState<0 | 1 | 2>(1);
  const [mnaB, setMnaB] = useState<0 | 1 | 2 | 3>(2);
  const [mnaC, setMnaC] = useState<0 | 1 | 2>(2);
  const [mnaD, setMnaD] = useState<0 | 2>(2);
  const [mnaE, setMnaE] = useState<0 | 1 | 2>(2);
  const [mnaF, setMnaF] = useState<0 | 1 | 2 | 3>(2);

  // GLIM state
  const [glimAsian, setGlimAsian] = useState(false);
  const [glimWlPct, setGlimWlPct] = useState(6);
  const [glimWlWin, setGlimWlWin] = useState<'within_6m' | 'over_6m'>('within_6m');
  const [glimMuscle, setGlimMuscle] = useState<'none' | 'mild_moderate' | 'severe'>('none');
  const [glimReducedIntake, setGlimReducedIntake] = useState(true);
  const [glimInflam, setGlimInflam] = useState(false);

  // Refeeding state
  const [rfWlPct, setRfWlPct] = useState(12);
  const [rfMinDays, setRfMinDays] = useState(6);
  const [rfLowElectro, setRfLowElectro] = useState(false);
  const [rfAlcoholMed, setRfAlcoholMed] = useState(false);

  // Enteral Nutrition state
  const [enFormulaId, setEnFormulaId] = useState('hp_1_2');
  const [enTargetKcal, setEnTargetKcal] = useState(initialKcal ?? 1800);
  const [enTargetProtein, setEnTargetProtein] = useState(Math.round((selectedPatient?.current_weight_kg ?? 65) * 1.3));
  const [enTargetFluid, setEnTargetFluid] = useState(Math.round((selectedPatient?.current_weight_kg ?? 65) * 30));
  const [enMode, setEnMode] = useState<EnDeliveryMode>('continuous');
  const [enHours, setEnHours] = useState(20);
  const [enBolusFeeds, setEnBolusFeeds] = useState(5);

  // Parenteral Nutrition state
  const [pnVolumeL, setPnVolumeL] = useState(2.0);
  const [pnDexG, setPnDexG] = useState(220);
  const [pnAaG, setPnAaG] = useState(90);
  const [pnLipidG, setPnLipidG] = useState(60);
  const [pnHours, setPnHours] = useState(24);
  const [pnNa, setPnNa] = useState(100);
  const [pnK, setPnK] = useState(60);
  const [pnCa, setPnCa] = useState(15);
  const [pnMg, setPnMg] = useState(10);
  const [pnPo4, setPnPo4] = useState(20);

  useEffect(() => {
    if (initialKcal && initialKcal > 500) setEnTargetKcal(Math.round(initialKcal));
  }, [initialKcal]);

  const nrsRes = useMemo(
    () =>
      calculateNrs2002({
        ageYears,
        bmi,
        weightLossOver3Mo: nrsWeightLoss,
        reducedIntakeLastWeek: nrsReducedIntake,
        severelyIll: nrsSeverelyIll,
        nutritionScore: nrsNutScore,
        diseaseSeverityScore: nrsDisScore,
      }),
    [ageYears, bmi, nrsWeightLoss, nrsReducedIntake, nrsSeverelyIll, nrsNutScore, nrsDisScore]
  );

  const mustRes = useMemo(
    () =>
      calculateMust({
        bmi,
        unplannedWeightLossPct: mustWlPct,
        acuteDiseaseNoIntake5Days: mustAcute,
      }),
    [bmi, mustWlPct, mustAcute]
  );

  const mnaRes = useMemo(
    () =>
      calculateMnaSf({
        foodIntake: mnaA,
        weightLoss: mnaB,
        mobility: mnaC,
        stressOrDisease: mnaD,
        neuropsych: mnaE,
        bmiOrCc: mnaF,
      }),
    [mnaA, mnaB, mnaC, mnaD, mnaE, mnaF]
  );

  const glimRes = useMemo(
    () =>
      evaluateGlim({
        ageYears,
        asianPopulation: glimAsian,
        bmi,
        weightLossPct: glimWlPct,
        weightLossWindow: glimWlWin,
        reducedMuscleMass: glimMuscle,
        reducedIntakeOrAssimilation: glimReducedIntake,
        inflammationBurden: glimInflam,
      }),
    [ageYears, glimAsian, bmi, glimWlPct, glimWlWin, glimMuscle, glimReducedIntake, glimInflam]
  );

  const rfRes = useMemo(
    () =>
      assessRefeedingRisk({
        weightKg,
        bmi,
        weightLossPct3to6m: rfWlPct,
        minimalIntakeDays: rfMinDays,
        lowBaselineElectrolytes: rfLowElectro,
        alcoholOrMedRisk: rfAlcoholMed,
      }),
    [weightKg, bmi, rfWlPct, rfMinDays, rfLowElectro, rfAlcoholMed]
  );

  const enRes = useMemo(
    () =>
      calculateEnteralRegimen({
        formulaId: enFormulaId,
        targetKcal: enTargetKcal,
        targetProteinG: enTargetProtein,
        targetFluidMl: enTargetFluid,
        mode: enMode,
        hoursPerDay: enHours,
        bolusFeedsPerDay: enBolusFeeds,
      }),
    [enFormulaId, enTargetKcal, enTargetProtein, enTargetFluid, enMode, enHours, enBolusFeeds]
  );

  const pnRes = useMemo(
    () =>
      calculateParenteralNutrition({
        weightKg,
        totalVolumeL: pnVolumeL,
        dextroseG: pnDexG,
        aminoAcidG: pnAaG,
        lipidG: pnLipidG,
        infusionHours: pnHours,
        naMeq: pnNa,
        kMeq: pnK,
        caMeq: pnCa,
        mgMeq: pnMg,
        po4Mmol: pnPo4,
      }),
    [weightKg, pnVolumeL, pnDexG, pnAaG, pnLipidG, pnHours, pnNa, pnK, pnCa, pnMg, pnPo4]
  );

  const screeningTabs: Array<{ id: ScreeningSubTab; labelAr: string; labelEn: string }> = [
    { id: 'nrs2002', labelAr: 'NRS-2002 (المستشفى)', labelEn: 'NRS-2002 (ESPEN)' },
    { id: 'must', labelAr: 'MUST (العيادات)', labelEn: 'MUST (BAPEN)' },
    { id: 'mnasf', labelAr: 'MNA-SF (كبار السن)', labelEn: 'MNA-SF (Elderly)' },
    { id: 'glim', labelAr: 'تشخيص GLIM', labelEn: 'GLIM Criteria' },
    { id: 'refeeding', labelAr: 'إعادة التغذية', labelEn: 'Refeeding Risk' },
  ];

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
            <HeartPulse className="w-6 h-6 skin-text" />
            {isAr ? 'الرعاية السريرية والفحص والتغذية الأنبوبية/الوريدية' : 'Clinical Care, Screening & EN/PN'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {isAr
              ? 'المرحلة 1: NRS-2002 · MUST · MNA-SF · GLIM · خطر إعادة التغذية · التغذية الأنبوبية (EN) والوريدية (TPN)'
              : 'Phase 1: NRS-2002 · MUST · MNA-SF · GLIM · Refeeding Risk · Enteral (EN) & Parenteral (TPN) Nutrition'}
          </p>
        </div>

        {/* Main section tabs */}
        <div className="no-print inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-100 dark:bg-slate-900 gap-1">
          <button
            type="button"
            onClick={() => setMainTab('screening')}
            className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 ${
              mainTab === 'screening'
                ? 'skin-bg text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            {isAr ? 'فحص سوء التغذية' : 'Screening & GLIM'}
          </button>
          <button
            type="button"
            onClick={() => setMainTab('en_pn')}
            className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 ${
              mainTab === 'en_pn'
                ? 'skin-bg text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
            }`}
          >
            <Syringe className="w-4 h-4" />
            {isAr ? 'التغذية الأنبوبية والوريدية' : 'EN / PN Calculator'}
          </button>
        </div>
      </div>

      {/* Shared patient baseline inputs */}
      <div className={cardCls}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {isAr ? 'العمر (سنة)' : 'Age (years)'}
            </label>
            <input
              type="number"
              min={1}
              max={120}
              value={ageYears}
              onChange={(e) => setAgeYears(Math.max(1, Number(e.target.value) || 0))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {isAr ? 'الوزن الفعلي (كجم)' : 'Actual Weight (kg)'}
            </label>
            <input
              type="number"
              step="0.1"
              min={1}
              value={weightKg}
              onChange={(e) => setWeightKg(Math.max(1, Number(e.target.value) || 0))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {isAr ? 'مؤشر كتلة الجسم (BMI)' : 'BMI (kg/m²)'}
            </label>
            <input
              type="number"
              step="0.1"
              min={8}
              max={80}
              value={bmi}
              onChange={(e) => setBmi(Math.max(8, Number(e.target.value) || 0))}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* ======================= TAB 1: SCREENING & GLIM ======================= */}
      {mainTab === 'screening' && (
        <div className="space-y-4">
          {/* Sub-tabs */}
          <div className="no-print flex flex-wrap gap-2">
            {screeningTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setScreenTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  screenTab === t.id
                    ? 'skin-bg text-white border-transparent'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {isAr ? t.labelAr : t.labelEn}
              </button>
            ))}
          </div>

          {/* NRS-2002 */}
          {screenTab === 'nrs2002' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className={`${cardCls} lg:col-span-2 space-y-4`}>
                <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 skin-text" />
                  {isAr ? 'فحص NRS-2002 للمرضى المنوّمين (ESPEN)' : 'NRS-2002 Inpatient Screening (ESPEN)'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { checked: nrsWeightLoss, set: setNrsWeightLoss, ar: 'فقدان وزن آخر 3 أشهر؟', en: 'Weight loss in past 3 months?' },
                    { checked: nrsReducedIntake, set: setNrsReducedIntake, ar: 'نقص المآخوذ آخر أسبوع؟', en: 'Reduced intake last week?' },
                    { checked: nrsSeverelyIll, set: setNrsSeverelyIll, ar: 'حالة مرضية حادة/ICU؟', en: 'Severely ill / ICU?' },
                  ].map((item, idx) => (
                    <label
                      key={idx}
                      className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-200"
                    >
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => item.set(e.target.checked)}
                        className="rounded"
                      />
                      {isAr ? item.ar : item.en}
                    </label>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {isAr ? '1) ضعف الحالة التغذوية (0–3 نقاط)' : '1) Impaired Nutritional Status (0–3 pts)'}
                  </label>
                  <select
                    value={nrsNutScore}
                    onChange={(e) => setNrsNutScore(Number(e.target.value) as 0 | 1 | 2 | 3)}
                    className={inputCls}
                  >
                    <option value={0}>{isAr ? '0 — حالة تغذوية طبيعية' : '0 — Normal nutritional status'}</option>
                    <option value={1}>{isAr ? '1 — بسيط: فقدان >5% في 3 أشهر أو أكل 50–75% من الاحتياج' : '1 — Mild: >5% WL in 3mo OR intake 50–75%'}</option>
                    <option value={2}>{isAr ? '2 — متوسط: فقدان >5% في شهرين أو BMI 18.5–20.5 أو أكل 25–50%' : '2 — Moderate: >5% WL in 2mo OR BMI 18.5–20.5 OR intake 25–50%'}</option>
                    <option value={3}>{isAr ? '3 — شديد: فقدان >5% في شهر (>15%/3أشهر) أو BMI <18.5 أو أكل 0–25%' : '3 — Severe: >5% WL in 1mo (>15%/3mo) OR BMI <18.5 OR intake 0–25%'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {isAr ? '2) شدة المرض (0–3 نقاط)' : '2) Severity of Disease (0–3 pts)'}
                  </label>
                  <select
                    value={nrsDisScore}
                    onChange={(e) => setNrsDisScore(Number(e.target.value) as 0 | 1 | 2 | 3)}
                    className={inputCls}
                  >
                    <option value={0}>{isAr ? '0 — احتياج تغذوي طبيعي' : '0 — Normal nutritional requirements'}</option>
                    <option value={1}>{isAr ? '1 — خفيف: كسر حوض أو أمراض مزمنة مع مضاعفات' : '1 — Mild: hip fracture, chronic illness with complications'}</option>
                    <option value={2}>{isAr ? '2 — متوسط: جراحة بطن كبرى، جلطة دماغية، التهاب رئوي شديد' : '2 — Moderate: major abdominal surgery, stroke, severe pneumonia'}</option>
                    <option value={3}>{isAr ? '3 — شديد: إصابة رأس، زراعة نخاع، مريض ICU (APACHE >10)' : '3 — Severe: head injury, BMT, ICU patient (APACHE >10)'}</option>
                  </select>
                </div>
              </div>

              <div className={`${cardCls} flex flex-col justify-between gap-3`}>
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-500 uppercase">{isAr ? 'النتيجة الكلية' : 'Total Score'}</div>
                  <div className="text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {nrsRes.totalScore} <span className="text-base font-medium text-slate-400">/ 7</span>
                  </div>
                  <div className={`px-3 py-2 rounded-lg border text-xs font-bold ${TONE_BADGE[nrsRes.tone]}`}>
                    {isAr ? nrsRes.labelAr : nrsRes.labelEn}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <div>{isAr ? `نقطة العمر (≥70 سنة): +${nrsRes.ageBonus}` : `Age adjustment (≥70y): +${nrsRes.ageBonus}`}</div>
                    <div>
                      {isAr
                        ? `الفحص المبدئي: ${nrsRes.initialScreenPositive ? 'إيجابي (يلزم التقييم الكامل)' : 'سلبي'}`
                        : `Initial screen: ${nrsRes.initialScreenPositive ? 'Positive (proceed to full screen)' : 'Negative'}`}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 border-t border-slate-200 dark:border-slate-700 pt-2">
                    {isAr ? nrsRes.actionAr : nrsRes.actionEn}
                  </p>
                </div>
                <div className="text-[11px] text-slate-500 flex items-start gap-1">
                  <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{nrsRes.reference}</span>
                </div>
              </div>
            </div>
          )}

          {/* MUST */}
          {screenTab === 'must' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className={`${cardCls} lg:col-span-2 space-y-4`}>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  {isAr ? 'أداة MUST العالمية لفحص سوء التغذية (BAPEN)' : 'MUST Malnutrition Universal Screening Tool (BAPEN)'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'نسبة فقدان الوزن غير المقصود (3–6 أشهر) %' : 'Unplanned weight loss (3–6 mo) %'}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={60}
                      value={mustWlPct}
                      onChange={(e) => setMustWlPct(Math.max(0, Number(e.target.value) || 0))}
                      className={inputCls}
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="flex items-center gap-2 p-2.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={mustAcute}
                        onChange={(e) => setMustAcute(e.target.checked)}
                        className="rounded"
                      />
                      {isAr ? 'مرض حاد مع انقطاع الأكل ≥5 أيام (+2)' : 'Acute illness & no intake ≥5 days (+2)'}
                    </label>
                  </div>
                </div>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                      <th className="py-2 text-start">{isAr ? 'المعيار' : 'Criterion'}</th>
                      <th className="py-2 text-start">{isAr ? 'القيمة' : 'Input'}</th>
                      <th className="py-2 text-end">{isAr ? 'النقاط' : 'Score'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr>
                      <td className="py-2">BMI</td>
                      <td className="py-2 tabular-nums">{bmi} kg/m²</td>
                      <td className="py-2 text-end font-bold tabular-nums">{mustRes.bmiScore}</td>
                    </tr>
                    <tr>
                      <td className="py-2">{isAr ? 'فقدان الوزن غير المقصود' : 'Weight Loss %'}</td>
                      <td className="py-2 tabular-nums">{mustWlPct}%</td>
                      <td className="py-2 text-end font-bold tabular-nums">{mustRes.weightLossScore}</td>
                    </tr>
                    <tr>
                      <td className="py-2">{isAr ? 'أثر المرض الحاد' : 'Acute Disease Effect'}</td>
                      <td className="py-2">{mustAcute ? (isAr ? 'نعم' : 'Yes') : (isAr ? 'لا' : 'No')}</td>
                      <td className="py-2 text-end font-bold tabular-nums">{mustRes.acuteDiseaseScore}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className={`${cardCls} flex flex-col justify-between gap-3`}>
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-500 uppercase">{isAr ? 'مجموع MUST' : 'MUST Score'}</div>
                  <div className="text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {mustRes.totalScore} <span className="text-base font-medium text-slate-400">/ 6</span>
                  </div>
                  <div className={`px-3 py-2 rounded-lg border text-xs font-bold ${TONE_BADGE[mustRes.tone]}`}>
                    {isAr ? mustRes.labelAr : mustRes.labelEn}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 border-t border-slate-200 dark:border-slate-700 pt-2">
                    {isAr ? mustRes.actionAr : mustRes.actionEn}
                  </p>
                </div>
                <div className="text-[11px] text-slate-500">{mustRes.reference}</div>
              </div>
            </div>
          )}

          {/* MNA-SF */}
          {screenTab === 'mnasf' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className={`${cardCls} lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3`}>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'أ) تراجع كمية الطعام (آخر 3 أشهر)' : 'A) Food intake decline (3 mo)'}
                  </label>
                  <select value={mnaA} onChange={(e) => setMnaA(Number(e.target.value) as 0 | 1 | 2)} className={inputCls}>
                    <option value={0}>{isAr ? '0 — انخفاض شديد' : '0 — Severe decrease'}</option>
                    <option value={1}>{isAr ? '1 — انخفاض متوسط' : '1 — Moderate decrease'}</option>
                    <option value={2}>{isAr ? '2 — لا يوجد انخفاض' : '2 — No decrease'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'ب) فقدان الوزن (آخر 3 أشهر)' : 'B) Weight loss (last 3 mo)'}
                  </label>
                  <select value={mnaB} onChange={(e) => setMnaB(Number(e.target.value) as 0 | 1 | 2 | 3)} className={inputCls}>
                    <option value={0}>{isAr ? '0 — أكثر من 3 كجم' : '0 — >3 kg loss'}</option>
                    <option value={1}>{isAr ? '1 — غير معروف' : '1 — Does not know'}</option>
                    <option value={2}>{isAr ? '2 — بين 1 و3 كجم' : '2 — 1–3 kg loss'}</option>
                    <option value={3}>{isAr ? '3 — لا يوجد فقدان' : '3 — No weight loss'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'ج) القدرة على الحركة' : 'C) Mobility'}
                  </label>
                  <select value={mnaC} onChange={(e) => setMnaC(Number(e.target.value) as 0 | 1 | 2)} className={inputCls}>
                    <option value={0}>{isAr ? '0 — طريح الفراش/كرسي' : '0 — Bed or chair bound'}</option>
                    <option value={1}>{isAr ? '1 — ينهض لكن لا يخرج' : '1 — Gets out of bed, stays inside'}</option>
                    <option value={2}>{isAr ? '2 — يخرج من المنزل' : '2 — Goes out'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'د) ضغط نفسي أو مرض حاد (3 أشهر)' : 'D) Psychological stress / acute disease'}
                  </label>
                  <select value={mnaD} onChange={(e) => setMnaD(Number(e.target.value) as 0 | 2)} className={inputCls}>
                    <option value={0}>{isAr ? '0 — نعم' : '0 — Yes'}</option>
                    <option value={2}>{isAr ? '2 — لا' : '2 — No'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'هـ) مشاكل نفسية عصبية' : 'E) Neuropsychological problems'}
                  </label>
                  <select value={mnaE} onChange={(e) => setMnaE(Number(e.target.value) as 0 | 1 | 2)} className={inputCls}>
                    <option value={0}>{isAr ? '0 — خرف شديد أو اكتئاب' : '0 — Severe dementia/depression'}</option>
                    <option value={1}>{isAr ? '1 — خرف بسيط' : '1 — Mild dementia'}</option>
                    <option value={2}>{isAr ? '2 — لا توجد مشاكل' : '2 — None'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'و) BMI أو محيط الساق (CC)' : 'F) BMI or Calf Circumference'}
                  </label>
                  <select value={mnaF} onChange={(e) => setMnaF(Number(e.target.value) as 0 | 1 | 2 | 3)} className={inputCls}>
                    <option value={0}>{isAr ? '0 — BMI <19 (أو CC <31 سم)' : '0 — BMI <19 (or CC <31 cm)'}</option>
                    <option value={1}>{isAr ? '1 — BMI من 19 إلى <21' : '1 — BMI 19 to <21'}</option>
                    <option value={2}>{isAr ? '2 — BMI من 21 إلى <23' : '2 — BMI 21 to <23'}</option>
                    <option value={3}>{isAr ? '3 — BMI ≥23 (أو CC ≥31 سم)' : '3 — BMI ≥23 (or CC ≥31 cm)'}</option>
                  </select>
                </div>
              </div>

              <div className={`${cardCls} flex flex-col justify-between gap-3`}>
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-500 uppercase">{isAr ? 'مجموع MNA-SF' : 'MNA-SF Score'}</div>
                  <div className="text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {mnaRes.totalScore} <span className="text-base font-medium text-slate-400">/ 14</span>
                  </div>
                  <div className={`px-3 py-2 rounded-lg border text-xs font-bold ${TONE_BADGE[mnaRes.tone]}`}>
                    {isAr ? mnaRes.labelAr : mnaRes.labelEn}
                  </div>
                </div>
                <div className="text-[11px] text-slate-500">{mnaRes.reference}</div>
              </div>
            </div>
          )}

          {/* GLIM */}
          {screenTab === 'glim' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className={`${cardCls} lg:col-span-2 space-y-4`}>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  {isAr ? 'معايير GLIM العالمية لتشخيص وتصنيف سوء التغذية' : 'GLIM Malnutrition Diagnosis & Staging'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'فقدان الوزن غير المقصود %' : 'Unintentional WL %'}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={glimWlPct}
                      onChange={(e) => setGlimWlPct(Math.max(0, Number(e.target.value) || 0))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'الفترة الزمنية' : 'Timeframe'}
                    </label>
                    <select value={glimWlWin} onChange={(e) => setGlimWlWin(e.target.value as 'within_6m' | 'over_6m')} className={inputCls}>
                      <option value="within_6m">{isAr ? 'خلال 6 أشهر' : 'Within 6 months'}</option>
                      <option value="over_6m">{isAr ? 'أكثر من 6 أشهر' : 'Over 6 months'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'نقص الكتلة العضلية' : 'Reduced Muscle Mass'}
                    </label>
                    <select value={glimMuscle} onChange={(e) => setGlimMuscle(e.target.value as 'none' | 'mild_moderate' | 'severe')} className={inputCls}>
                      <option value="none">{isAr ? 'لا يوجد' : 'None'}</option>
                      <option value="mild_moderate">{isAr ? 'بسيط إلى متوسط' : 'Mild–Moderate'}</option>
                      <option value="severe">{isAr ? 'شديد' : 'Severe'}</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer">
                    <input type="checkbox" checked={glimReducedIntake} onChange={(e) => setGlimReducedIntake(e.target.checked)} />
                    {isAr ? 'انخفاض الأكل/سوء الامتصاص (معيار سببي)' : 'Reduced intake/assimilation (Etiologic)'}
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer">
                    <input type="checkbox" checked={glimInflam} onChange={(e) => setGlimInflam(e.target.checked)} />
                    {isAr ? 'التهاب/مرض مزمن أو حاد (معيار سببي)' : 'Inflammation / disease burden (Etiologic)'}
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer">
                    <input type="checkbox" checked={glimAsian} onChange={(e) => setGlimAsian(e.target.checked)} />
                    {isAr ? 'حدود BMI الآسيوية' : 'Use Asian BMI cutoffs'}
                  </label>
                </div>
              </div>

              <div className={`${cardCls} flex flex-col justify-between gap-3`}>
                <div className="space-y-3">
                  <div className={`px-3 py-2.5 rounded-lg border text-xs font-bold ${TONE_BADGE[glimRes.tone]}`}>
                    {isAr ? glimRes.labelAr : glimRes.labelEn}
                  </div>
                  <div className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                    <div>
                      <strong>{isAr ? 'المعيار الظاهري (Phenotypic):' : 'Phenotypic:'}</strong>{' '}
                      {glimRes.phenotypicPositive ? (isAr ? 'متحقق' : 'Met') : (isAr ? 'غير متحقق' : 'Not met')}
                    </div>
                    <div>
                      <strong>{isAr ? 'المعيار السببي (Etiologic):' : 'Etiologic:'}</strong>{' '}
                      {glimRes.etiologicPositive ? (isAr ? 'متحقق' : 'Met') : (isAr ? 'غير متحقق' : 'Not met')}
                    </div>
                    {(isAr ? glimRes.phenotypicReasonsAr : glimRes.phenotypicReasonsEn).map((r, i) => (
                      <div key={i} className="text-amber-700 dark:text-amber-300">• {r}</div>
                    ))}
                  </div>
                </div>
                <div className="text-[11px] text-slate-500">{glimRes.reference}</div>
              </div>
            </div>
          )}

          {/* Refeeding Syndrome Risk */}
          {screenTab === 'refeeding' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className={`${cardCls} lg:col-span-2 space-y-4`}>
                <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  {isAr ? 'تقييم خطر متلازمة إعادة التغذية (NICE / ASPEN)' : 'Refeeding Syndrome Risk (NICE / ASPEN)'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'فقدان الوزن خلال 3–6 أشهر (%)' : 'Weight loss in 3–6 mo (%)'}
                    </label>
                    <input type="number" step="0.5" min={0} value={rfWlPct} onChange={(e) => setRfWlPct(Math.max(0, Number(e.target.value) || 0))} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'أيام الصيام أو الأكل القليل جداً' : 'Days with minimal/no intake'}
                    </label>
                    <input type="number" min={0} max={90} value={rfMinDays} onChange={(e) => setRfMinDays(Math.max(0, Number(e.target.value) || 0))} className={inputCls} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer">
                    <input type="checkbox" checked={rfLowElectro} onChange={(e) => setRfLowElectro(e.target.checked)} />
                    {isAr ? 'انخفاض K أو PO4 أو Mg قبل بدء التغذية' : 'Low baseline K, PO4, or Mg before feeding'}
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer">
                    <input type="checkbox" checked={rfAlcoholMed} onChange={(e) => setRfAlcoholMed(e.target.checked)} />
                    {isAr ? 'إدمان كحول / أنسولين / مدرات / كيماوي' : 'Alcohol use / insulin / diuretics / chemo'}
                  </label>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-1.5 text-xs">
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    {isAr ? 'خطة الثيامين (فيتامين B1):' : 'Thiamin (B1) Protocol:'}
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">{isAr ? rfRes.thiaminPlanAr : rfRes.thiaminPlanEn}</p>
                  <div className="font-bold text-slate-800 dark:text-slate-200 pt-1">
                    {isAr ? 'المتابعة والتدرّج الآمن:' : 'Monitoring & Safe Ramp:'}
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-700 dark:text-slate-300">
                    {(isAr ? rfRes.monitoringAr : rfRes.monitoringEn).map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className={`${cardCls} flex flex-col justify-between gap-3`}>
                <div className="space-y-3">
                  <div className={`px-3 py-2.5 rounded-lg border text-xs font-bold ${TONE_BADGE[rfRes.tone]}`}>
                    {isAr ? rfRes.labelAr : rfRes.labelEn}
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div className="text-[11px] text-slate-500">{isAr ? 'السعرات الآمنة (اليوم 1–2)' : 'Safe Start (Days 1–2)'}</div>
                    <div className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {rfRes.day1to2KcalPerKg}
                    </div>
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                      ≈ {rfRes.day1to2KcalRange[0] === rfRes.day1to2KcalRange[1]
                        ? `${rfRes.day1to2KcalRange[0]} kcal/day`
                        : `${rfRes.day1to2KcalRange[0]} – ${rfRes.day1to2KcalRange[1]} kcal/day`}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500">{rfRes.reference}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================= TAB 2: EN / PN ======================= */}
      {mainTab === 'en_pn' && (
        <div className="space-y-4">
          <div className="no-print flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setEnPnTab('enteral')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 ${
                enPnTab === 'enteral'
                  ? 'skin-bg text-white border-transparent'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Droplets className="w-3.5 h-3.5" />
              {isAr ? 'التغذية الأنبوبية (EN)' : 'Enteral Nutrition (EN)'}
            </button>
            <button
              type="button"
              onClick={() => setEnPnTab('parenteral')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 ${
                enPnTab === 'parenteral'
                  ? 'skin-bg text-white border-transparent'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Syringe className="w-3.5 h-3.5" />
              {isAr ? 'التغذية الوريدية الكلية (TPN / PPN)' : 'Parenteral Nutrition (TPN / PPN)'}
            </button>
          </div>

          {/* ENTERAL NUTRITION */}
          {enPnTab === 'enteral' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className={`${cardCls} lg:col-span-2 space-y-4`}>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    {isAr ? 'التركيبة الغذائية الأنبوبية' : 'Enteral Formula'}
                  </label>
                  <select value={enFormulaId} onChange={(e) => setEnFormulaId(e.target.value)} className={inputCls}>
                    {ENTERAL_FORMULAS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {isAr ? f.nameAr : f.nameEn}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {isAr ? enRes.formula.indicationAr : enRes.formula.indicationEn} · Osmolality: {enRes.formula.osmolalityMOsmKg} mOsm/kg · Free water: {enRes.formula.freeWaterPct}%
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'هدف السعرات (kcal/d)' : 'Target Energy (kcal/d)'}
                    </label>
                    <input type="number" step="50" value={enTargetKcal} onChange={(e) => setEnTargetKcal(Math.max(100, Number(e.target.value) || 0))} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'هدف البروتين (g/d)' : 'Target Protein (g/d)'}
                    </label>
                    <input type="number" step="5" value={enTargetProtein} onChange={(e) => setEnTargetProtein(Math.max(0, Number(e.target.value) || 0))} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'هدف السوائل (mL/d)' : 'Target Fluid (mL/d)'}
                    </label>
                    <input type="number" step="100" value={enTargetFluid} onChange={(e) => setEnTargetFluid(Math.max(0, Number(e.target.value) || 0))} className={inputCls} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      {isAr ? 'نظام الإعطاء' : 'Delivery Mode'}
                    </label>
                    <select value={enMode} onChange={(e) => setEnMode(e.target.value as EnDeliveryMode)} className={inputCls}>
                      <option value="continuous">{isAr ? 'مستمر (24 ساعة)' : 'Continuous (24 hr)'}</option>
                      <option value="cyclic">{isAr ? 'دوري (Cyclic ساعات محددة)' : 'Cyclic (custom hours)'}</option>
                      <option value="bolus">{isAr ? 'جرعات متقطعة (Bolus)' : 'Bolus feeds'}</option>
                    </select>
                  </div>
                  {enMode === 'cyclic' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'ساعات الضخ يومياً' : 'Infusion Hours / Day'}
                      </label>
                      <input type="number" min={6} max={23} value={enHours} onChange={(e) => setEnHours(Number(e.target.value) || 16)} className={inputCls} />
                    </div>
                  )}
                  {enMode === 'bolus' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        {isAr ? 'عدد الوجبات/يوم' : 'Feeds per Day'}
                      </label>
                      <input type="number" min={2} max={10} value={enBolusFeeds} onChange={(e) => setEnBolusFeeds(Number(e.target.value) || 5)} className={inputCls} />
                    </div>
                  )}
                </div>

                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                      <th className="py-2 text-start">{isAr ? 'المغذّي / السائل' : 'Delivered Parameter'}</th>
                      <th className="py-2 text-end">{isAr ? 'المقدّم يومياً' : 'Delivered / day'}</th>
                      <th className="py-2 text-end">{isAr ? 'نسبة التغطية' : 'Adequacy'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr><td className="py-2">{isAr ? 'السعرات الحرارية' : 'Energy'}</td><td className="py-2 text-end tabular-nums font-semibold">{enRes.deliveredKcal} kcal</td><td className="py-2 text-end tabular-nums">{enRes.kcalAdequacyPct}%</td></tr>
                    <tr><td className="py-2">{isAr ? 'البروتين' : 'Protein'}</td><td className="py-2 text-end tabular-nums font-semibold">{enRes.deliveredProteinG} g</td><td className="py-2 text-end tabular-nums">{enRes.proteinAdequacyPct}%</td></tr>
                    <tr><td className="py-2">{isAr ? 'الكربوهيدرات / الدهون / الألياف' : 'CHO / Fat / Fiber'}</td><td className="py-2 text-end tabular-nums">{enRes.deliveredCarbG} / {enRes.deliveredFatG} / {enRes.deliveredFiberG} g</td><td className="py-2 text-end">—</td></tr>
                    <tr><td className="py-2">{isAr ? 'الماء الحر من التركيبة' : 'Free water from formula'}</td><td className="py-2 text-end tabular-nums">{enRes.freeWaterFromFormulaMl} mL</td><td className="py-2 text-end">—</td></tr>
                    <tr><td className="py-2 font-semibold">{isAr ? 'ماء الشطف الموصى به (Free Water Flush)' : 'Recommended Water Flushes'}</td><td className="py-2 text-end tabular-nums font-bold text-sky-700 dark:text-sky-400">{enRes.recommendedWaterFlushMl} mL/d</td><td className="py-2 text-end tabular-nums">≈ {enRes.waterFlushPer6hMl} mL / 6h</td></tr>
                  </tbody>
                </table>
              </div>

              <div className={`${cardCls} space-y-3`}>
                <div className="text-xs font-semibold text-slate-500 uppercase">{isAr ? 'وصفة المضخة اليومية' : 'EN Order Summary'}</div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">{enRes.rateLabel}</div>
                <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                  {isAr ? `إجمالي حجم التركيبة: ${enRes.totalVolumeMl} mL/يوم` : `Total volume: ${enRes.totalVolumeMl} mL/day`}
                </div>
                {enRes.proteinGapG > 8 ? (
                  <div className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${TONE_BADGE.amber}`}>
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {isAr
                        ? `عجز بروتين بمقدار ${enRes.proteinGapG} جم/يوم: فكّر في تركيبة أعلى بروتيناً أو إضافة وحدة بروتين (Modular Protein).`
                        : `Protein gap of ${enRes.proteinGapG} g/day: consider a higher-protein formula or modular protein packet.`}
                    </span>
                  </div>
                ) : (
                  <div className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${TONE_BADGE.emerald}`}>
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{isAr ? 'تغطية السعرات والبروتين متوازنة ومناسبة.' : 'Energy and protein targets are well matched.'}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PARENTERAL NUTRITION */}
          {enPnTab === 'parenteral' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className={`${cardCls} lg:col-span-2 space-y-4`}>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  {isAr ? 'حاسبة التغذية الوريدية الكلية والطرفية (TPN / PPN)' : 'Parenteral Nutrition (TPN / PPN) Calculator'}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'الحجم الكلي (L)' : 'Volume (L)'}</label>
                    <input type="number" step="0.1" min={0.5} value={pnVolumeL} onChange={(e) => setPnVolumeL(Math.max(0.5, Number(e.target.value) || 1))} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'ديكستروز (g)' : 'Dextrose (g)'}</label>
                    <input type="number" step="10" min={0} value={pnDexG} onChange={(e) => setPnDexG(Math.max(0, Number(e.target.value) || 0))} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'أحماض أمينية (g)' : 'Amino Acids (g)'}</label>
                    <input type="number" step="5" min={0} value={pnAaG} onChange={(e) => setPnAaG(Math.max(0, Number(e.target.value) || 0))} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'دهون وريدية (g)' : 'Lipids (g)'}</label>
                    <input type="number" step="5" min={0} value={pnLipidG} onChange={(e) => setPnLipidG(Math.max(0, Number(e.target.value) || 0))} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">{isAr ? 'ساعات التسريب' : 'Hours'}</label>
                    <input type="number" min={8} max={24} value={pnHours} onChange={(e) => setPnHours(Math.max(1, Number(e.target.value) || 24))} className={inputCls} />
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                    {isAr ? 'الإلكتروليتات اليومية (تدخل في حساب الأسمولية)' : 'Daily Electrolytes (included in osmolarity)'}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {[
                      { label: 'Na (mEq)', val: pnNa, set: setPnNa },
                      { label: 'K (mEq)', val: pnK, set: setPnK },
                      { label: 'Ca (mEq)', val: pnCa, set: setPnCa },
                      { label: 'Mg (mEq)', val: pnMg, set: setPnMg },
                      { label: 'PO4 (mmol)', val: pnPo4, set: setPnPo4 },
                    ].map((el) => (
                      <div key={el.label}>
                        <label className="block text-[11px] text-slate-500 mb-0.5">{el.label}</label>
                        <input type="number" min={0} value={el.val} onChange={(e) => el.set(Math.max(0, Number(e.target.value) || 0))} className={inputCls} />
                      </div>
                    ))}
                  </div>
                </div>

                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                      <th className="py-2 text-start">{isAr ? 'المكوّن' : 'Component'}</th>
                      <th className="py-2 text-end">{isAr ? 'السعرات' : 'kcal'}</th>
                      <th className="py-2 text-end">{isAr ? 'النسبة / الجرعة' : '% / Dose'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr><td className="py-2">{isAr ? 'ديكستروز (3.4 kcal/g)' : 'Dextrose (3.4 kcal/g)'}</td><td className="py-2 text-end tabular-nums">{pnRes.dextroseKcal}</td><td className="py-2 text-end tabular-nums">{pnRes.dextrosePct}% (GIR: {pnRes.girMgKgMin} mg/kg/min)</td></tr>
                    <tr><td className="py-2">{isAr ? 'أحماض أمينية (4.0 kcal/g)' : 'Amino Acids (4.0 kcal/g)'}</td><td className="py-2 text-end tabular-nums">{pnRes.aminoAcidKcal}</td><td className="py-2 text-end tabular-nums">{pnRes.proteinPct}% ({pnRes.proteinGPerKg} g/kg, N={pnRes.nitrogenG} g)</td></tr>
                    <tr><td className="py-2">{isAr ? 'دهون وريدية (10.0 kcal/g)' : 'Lipids (10.0 kcal/g)'}</td><td className="py-2 text-end tabular-nums">{pnRes.lipidKcal}</td><td className="py-2 text-end tabular-nums">{pnRes.lipidPct}% ({pnRes.lipidGPerKg} g/kg)</td></tr>
                    <tr className="font-bold"><td className="py-2">{isAr ? 'الإجمالي' : 'Total'}</td><td className="py-2 text-end tabular-nums">{pnRes.totalKcal} kcal</td><td className="py-2 text-end tabular-nums">{pnRes.kcalPerKg} kcal/kg · {pnRes.rateMlPerHr} mL/hr</td></tr>
                    <tr><td className="py-2">{isAr ? 'نسبة NPC : N' : 'NPC : N Ratio'}</td><td className="py-2 text-end tabular-nums">{pnRes.npcToNRatio} : 1</td><td className="py-2 text-end text-slate-500">{isAr ? 'المعتاد 100–150:1' : 'Typical 100–150:1'}</td></tr>
                  </tbody>
                </table>
              </div>

              <div className={`${cardCls} flex flex-col justify-between gap-3`}>
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-500 uppercase">{isAr ? 'الأسمولية ومسار القسطرة' : 'Osmolarity & Line Access'}</div>
                  <div className="text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {pnRes.estimatedOsmolarity} <span className="text-sm font-medium text-slate-400">mOsm/L</span>
                  </div>
                  <div className={`px-3 py-2 rounded-lg border text-xs font-bold ${pnRes.accessRoute === 'central' ? TONE_BADGE.rose : TONE_BADGE.emerald}`}>
                    {pnRes.accessRoute === 'central'
                      ? isAr ? 'مسار مركزي إلزامي (Central CVC / PICC > 900)' : 'Central Venous Line Required (> 900 mOsm/L)'
                      : isAr ? 'آمن للمسار الطرفي (Peripheral PPN ≤ 900)' : 'Suitable for Peripheral Access (≤ 900 mOsm/L)'}
                  </div>
                  {(isAr ? pnRes.alertsAr : pnRes.alertsEn).length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {(isAr ? pnRes.alertsAr : pnRes.alertsEn).map((a, i) => (
                        <div key={i} className={`p-2 rounded-lg border text-[11px] flex items-start gap-1.5 ${TONE_BADGE.amber}`}>
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{a}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-[11px] text-slate-500">{pnRes.reference}</div>
              </div>
            </div>
          )}
        </div>
      )}

      <SaveAssessmentBar
        lang={lang}
        selectedPatient={selectedPatient}
        filterTypes={['nrs2002', 'must', 'mnasf', 'glim', 'refeeding', 'en', 'pn']}
        onBuildDraft={(): SaveAssessmentDraft => {
          if (mainTab === 'screening') {
            if (screenTab === 'nrs2002') {
              return {
                assessmentType: 'nrs2002',
                titleAr: 'فحص NRS-2002',
                titleEn: 'NRS-2002 Screening',
                scoreLabel: `${nrsRes.totalScore}/7`,
                severity: nrsRes.tone,
                summaryAr: `${nrsRes.labelAr} — ${nrsRes.actionAr}`,
                summaryEn: `${nrsRes.labelEn} — ${nrsRes.actionEn}`,
              };
            }
            if (screenTab === 'must') {
              return {
                assessmentType: 'must',
                titleAr: 'فحص MUST',
                titleEn: 'MUST Screening',
                scoreLabel: `${mustRes.totalScore}/6`,
                severity: mustRes.tone,
                summaryAr: `${mustRes.labelAr} — ${mustRes.actionAr}`,
                summaryEn: `${mustRes.labelEn} — ${mustRes.actionEn}`,
              };
            }
            if (screenTab === 'mnasf') {
              return {
                assessmentType: 'mnasf',
                titleAr: 'فحص MNA-SF',
                titleEn: 'MNA-SF Screening',
                scoreLabel: `${mnaRes.totalScore}/14`,
                severity: mnaRes.tone,
                summaryAr: mnaRes.labelAr,
                summaryEn: mnaRes.labelEn,
              };
            }
            if (screenTab === 'glim') {
              return {
                assessmentType: 'glim',
                titleAr: 'تشخيص GLIM',
                titleEn: 'GLIM Diagnosis',
                scoreLabel: glimRes.stage,
                severity: glimRes.tone,
                summaryAr: glimRes.labelAr,
                summaryEn: glimRes.labelEn,
              };
            }
            return {
              assessmentType: 'refeeding',
              titleAr: 'خطر إعادة التغذية (NICE/ASPEN)',
              titleEn: 'Refeeding Risk',
              scoreLabel: rfRes.riskLevel,
              severity: rfRes.tone,
              summaryAr: `${rfRes.labelAr} | بدء آمن: ${rfRes.day1to2KcalPerKg} (${rfRes.day1to2KcalRange[0]}–${rfRes.day1to2KcalRange[1]} kcal/d)`,
              summaryEn: `${rfRes.labelEn} | Start: ${rfRes.day1to2KcalPerKg} (${rfRes.day1to2KcalRange[0]}–${rfRes.day1to2KcalRange[1]} kcal/d)`,
            };
          }
          if (enPnTab === 'enteral') {
            return {
              assessmentType: 'en',
              titleAr: 'خطة التغذية الأنبوبية (EN)',
              titleEn: 'Enteral Regimen (EN)',
              scoreLabel: enRes.rateLabel,
              severity: enRes.proteinGapG > 8 ? 'amber' : 'emerald',
              summaryAr: `${enRes.formula.nameAr}: ${enRes.deliveredKcal} kcal، ${enRes.deliveredProteinG} g بروتين، ماء شطف ${enRes.recommendedWaterFlushMl} mL/يوم`,
              summaryEn: `${enRes.formula.nameEn}: ${enRes.deliveredKcal} kcal, ${enRes.deliveredProteinG} g protein, flushes ${enRes.recommendedWaterFlushMl} mL/d`,
            };
          }
          return {
            assessmentType: 'pn',
            titleAr: 'خطة التغذية الوريدية (TPN/PPN)',
            titleEn: 'Parenteral Regimen (TPN/PPN)',
            scoreLabel: `${pnRes.estimatedOsmolarity} mOsm/L`,
            severity: pnRes.accessRoute === 'central' ? 'rose' : 'emerald',
            summaryAr: `${pnRes.totalKcal} kcal (${pnRes.kcalPerKg}/kg) · GIR ${pnRes.girMgKgMin} · NPC:N ${pnRes.npcToNRatio}:1 · مسار ${pnRes.accessRoute === 'central' ? 'مركزي' : 'طرفي'}`,
            summaryEn: `${pnRes.totalKcal} kcal (${pnRes.kcalPerKg}/kg) · GIR ${pnRes.girMgKgMin} · NPC:N ${pnRes.npcToNRatio}:1 · ${pnRes.accessRoute} route`,
          };
        }}
      />
    </div>
  );
};
