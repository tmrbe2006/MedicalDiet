import React, { useMemo, useState, useEffect } from 'react';
import {
  Sparkles,
  Scale,
  TrendingDown,
  FileSignature,
  Search,
  Copy,
  Check,
  Info,
} from 'lucide-react';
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
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import type { SeverityTone } from '../../shared/clinicalCare.ts';
import { SaveAssessmentBar, type SaveAssessmentDraft } from './SaveAssessmentBar.tsx';
import {
  calculateAmputationAdjustedWeight,
  calculateDryWeight,
  calculatePregnancyGainTarget,
  estimateHeightChumlea,
  calculateBurnsTargets,
  calculateNitrogenBalance,
  simulateWeightTrajectory,
  generateAdimeNote,
  CLINICAL_FOOD_FLAGS,
  type AmputationSelection,
  type FluidLevel,
  type RiskTag,
} from '../../shared/clinicalPhase3.ts';

interface Props {
  lang: Lang;
  selectedPatient: PatientRecord | null;
  initialKcal?: number | null;
}

type TabId = 'special' | 'hall' | 'adime' | 'foodFlags';

const TONE_BADGE: Record<SeverityTone, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  sky: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
};

const RISK_STYLE: Record<RiskTag, string> = {
  low: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  moderate: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
  high: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
};

export const SpecialToolsView: React.FC<Props> = ({ lang, selectedPatient, initialKcal }) => {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<TabId>('special');

  // Shared baseline
  const [gender, setGender] = useState<'male' | 'female'>(selectedPatient?.gender ?? 'male');
  const [ageYears, setAgeYears] = useState<number>(selectedPatient?.age_years ?? 42);
  const [heightCm, setHeightCm] = useState<number>(selectedPatient?.height_cm ?? 172);
  const [weightKg, setWeightKg] = useState<number>(selectedPatient?.current_weight_kg ?? 85);

  useEffect(() => {
    if (!selectedPatient) return;
    setGender(selectedPatient.gender);
    setAgeYears(selectedPatient.age_years ?? 42);
    setHeightCm(selectedPatient.height_cm ?? 172);
    setWeightKg(selectedPatient.current_weight_kg ?? 85);
  }, [selectedPatient?.id]);

  // 1. Amputation
  const [amp, setAmp] = useState<AmputationSelection>({
    hand: 0, forearmHand: 0, upperArm: 0, entireArm: 0, foot: 0, belowKnee: 0, entireLeg: 0,
  });

  // 2. Dry Weight
  const [ascites, setAscites] = useState<FluidLevel>('none');
  const [edema, setEdema] = useState<FluidLevel>('moderate');

  // 3. Pregnancy IOM
  const [preBmi, setPreBmi] = useState<number>(23.0);
  const [gestWeek, setGestWeek] = useState<number>(20);
  const [isTwin, setIsTwin] = useState<boolean>(false);

  // 4. Chumlea Knee Height
  const [kneeHeight, setKneeHeight] = useState<number>(52);

  // 5. Burns
  const [tbsa, setTbsa] = useState<number>(25);

  // 6. Nitrogen Balance
  const [nProtein, setNProtein] = useState<number>(90);
  const [nUun, setNUun] = useState<number>(12);

  // 7. Hall Dynamic Trajectory
  const [kcalDelta, setKcalDelta] = useState<number>(-500);
  const [simWeeks, setSimWeeks] = useState<number>(24);

  // 8. ADIME Note
  const [adimeKcal, setAdimeKcal] = useState<number>(initialKcal ?? 1800);
  const [adimeProtein, setAdimeProtein] = useState<number>(Math.round((selectedPatient?.current_weight_kg ?? 85) * 1.1));
  const [pesProblem, setPesProblem] = useState<string>(isAr ? 'زيادة استهلاك الطاقة' : 'Excessive energy intake');
  const [pesEtiology, setPesEtiology] = useState<string>(isAr ? 'عدم كفاية التثقيف الغذائي واختيارات غذائية عالية السعرات' : 'limited nutrition knowledge and energy-dense food choices');
  const [pesSigns, setPesSigns] = useState<string>(isAr ? 'ارتفاع مؤشر كتلة الجسم ومحيط الخصر' : 'elevated BMI and waist circumference');
  const [interventions, setInterventions] = useState<string>(
    isAr
      ? 'وصف نظام غذائي متوازن بعجز سعري تدريجي، وتطبيق نظام البدائل الغذائية، مع متابعة كل أسبوعين.'
      : 'Prescribe balanced moderate-deficit meal plan using food exchanges with biweekly follow-up.'
  );
  const [monitoringGoal, setMonitoringGoal] = useState<string>(
    isAr
      ? 'خفض الوزن بمعدل 0.5–0.75 كجم/أسبوع ومراجعة التحاليل المعملية بعد 3 أشهر.'
      : 'Target 0.5–0.75 kg/week weight loss and repeat laboratory panel in 3 months.'
  );
  const [copied, setCopied] = useState(false);

  // 9. Clinical Food Flags
  const [foodSearch, setFoodSearch] = useState('');
  const [foodFilter, setFoodFilter] = useState<'all' | 'low_fodmap' | 'low_oxalate' | 'low_purine' | 'alkalizing'>('all');

  const ampRes = useMemo(() => calculateAmputationAdjustedWeight(weightKg, heightCm, amp), [weightKg, heightCm, amp]);
  const dryRes = useMemo(() => calculateDryWeight(weightKg, ascites, edema), [weightKg, ascites, edema]);
  const pregRes = useMemo(() => calculatePregnancyGainTarget(preBmi, gestWeek, isTwin), [preBmi, gestWeek, isTwin]);
  const chumRes = useMemo(() => estimateHeightChumlea(gender, ageYears, kneeHeight), [gender, ageYears, kneeHeight]);
  const burnRes = useMemo(() => calculateBurnsTargets(weightKg, tbsa), [weightKg, tbsa]);
  const nbRes = useMemo(() => calculateNitrogenBalance(nProtein, nUun), [nProtein, nUun]);
  const trajData = useMemo(() => simulateWeightTrajectory(weightKg, kcalDelta, simWeeks), [weightKg, kcalDelta, simWeeks]);

  const bmiVal = heightCm > 0 ? Number((weightKg / Math.pow(heightCm / 100, 2)).toFixed(1)) : null;
  const adimeText = useMemo(
    () =>
      generateAdimeNote({
        lang,
        patientName: selectedPatient?.full_name ?? '',
        ageYears,
        gender,
        heightCm,
        weightKg,
        bmi: bmiVal,
        conditions: selectedPatient?.current_diseases || selectedPatient?.medical_history || '',
        targetKcal: adimeKcal,
        proteinG: adimeProtein,
        pesProblem,
        pesEtiology,
        pesSigns,
        interventions,
        monitoringGoal,
      }),
    [lang, selectedPatient, ageYears, gender, heightCm, weightKg, bmiVal, adimeKcal, adimeProtein, pesProblem, pesEtiology, pesSigns, interventions, monitoringGoal]
  );

  const filteredFoods = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    return CLINICAL_FOOD_FLAGS.filter((f) => {
      if (q && !f.nameAr.includes(q) && !f.nameEn.toLowerCase().includes(q) && !f.groupAr.includes(q)) return false;
      if (foodFilter === 'low_fodmap' && f.fodmap !== 'low') return false;
      if (foodFilter === 'low_oxalate' && f.oxalate !== 'low') return false;
      if (foodFilter === 'low_purine' && f.purine !== 'low') return false;
      if (foodFilter === 'alkalizing' && f.pralMEq100g >= 0) return false;
      return true;
    });
  }, [foodSearch, foodFilter]);

  const handleCopyAdime = async () => {
    try {
      await navigator.clipboard.writeText(adimeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback omitted for iframe restrictions
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40';
  const cardCls =
    'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5';

  const tabs: Array<{ id: TabId; icon: React.ComponentType<{ className?: string }>; ar: string; en: string }> = [
    { id: 'special', icon: Scale, ar: 'حالات الوزن الخاصة والحروق', en: 'Special Cases & Burns' },
    { id: 'hall', icon: TrendingDown, ar: 'توقّع الوزن (Hall/NIH)', en: 'Weight Trajectory' },
    { id: 'adime', icon: FileSignature, ar: 'توثيق ADIME / NCP', en: 'ADIME Note' },
    { id: 'foodFlags', icon: Search, ar: 'PRAL / FODMAP / Oxalate / Purine', en: 'Clinical Food Tags' },
  ];

  const riskLabel = (r: RiskTag) =>
    r === 'low' ? (isAr ? 'منخفض' : 'Low') : r === 'moderate' ? (isAr ? 'متوسط' : 'Mod') : isAr ? 'مرتفع' : 'High';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 skin-text" />
            {isAr ? 'الحالات الخاصة ومسار الوزن وتوثيق ADIME' : 'Special Cases, Trajectory & ADIME'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {isAr
              ? 'المرحلة 3: البتر · الوزن الجاف · الحمل IOM · طول الركبة Chumlea · الحروق · توازن النيتروجين · نموذج Hall · ADIME · تصنيفات PRAL/FODMAP/Oxalate/Purine'
              : 'Phase 3: Amputation · Dry Weight · IOM Pregnancy · Chumlea Height · Burns · Nitrogen Balance · Hall Model · ADIME · PRAL/FODMAP/Oxalate/Purine'}
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                  tab === t.id
                    ? 'skin-bg text-white border-transparent'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {isAr ? t.ar : t.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Shared baseline */}
      {tab !== 'foodFlags' && (
        <div className={cardCls}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isAr ? 'النوع' : 'Sex'}</label>
              <select value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female')} className={inputCls}>
                <option value="male">{isAr ? 'ذكر' : 'Male'}</option>
                <option value="female">{isAr ? 'أنثى' : 'Female'}</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isAr ? 'العمر (سنة)' : 'Age (y)'}</label>
              <input type="number" min={1} max={120} value={ageYears} onChange={(e) => setAgeYears(Math.max(1, Number(e.target.value) || 0))} className={inputCls} />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isAr ? 'الطول (سم)' : 'Height (cm)'}</label>
              <input type="number" min={50} max={250} value={heightCm} onChange={(e) => setHeightCm(Math.max(50, Number(e.target.value) || 170))} className={inputCls} />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">{isAr ? 'الوزن (كجم)' : 'Weight (kg)'}</label>
              <input type="number" step="0.1" min={1} value={weightKg} onChange={(e) => setWeightKg(Math.max(1, Number(e.target.value) || 70))} className={inputCls} />
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 1: SPECIAL CASES ==================== */}
      {tab === 'special' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Amputation */}
          <div className={`${cardCls} space-y-3`}>
            <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'تعديل الوزن في البتر (Osterkamp 1995)' : 'Amputation-Adjusted Weight (Osterkamp)'}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {([
                ['hand', isAr ? 'كف (0.7%)' : 'Hand (0.7%)'],
                ['forearmHand', isAr ? 'ساعد+كف (2.3%)' : 'Forearm+Hand (2.3%)'],
                ['entireArm', isAr ? 'ذراع كامل (5%)' : 'Entire arm (5%)'],
                ['foot', isAr ? 'قدم (1.5%)' : 'Foot (1.5%)'],
                ['belowKnee', isAr ? 'تحت الركبة (5.9%)' : 'Below knee (5.9%)'],
                ['entireLeg', isAr ? 'ساق كاملة (16%)' : 'Entire leg (16%)'],
              ] as Array<[keyof AmputationSelection, string]>).map(([k, lbl]) => (
                <div key={k}>
                  <label className="block text-[10px] text-slate-500 mb-0.5">{lbl}</label>
                  <select value={amp[k]} onChange={(e) => setAmp((p) => ({ ...p, [k]: Number(e.target.value) }))} className={inputCls}>
                    <option value={0}>0</option>
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                  </select>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-700 text-xs">
              <span>{isAr ? `النسبة المفقودة: ${ampRes.missingPct}%` : `Missing mass: ${ampRes.missingPct}%`}</span>
              <span className="font-extrabold text-base tabular-nums">{ampRes.adjustedWeightKg} kg · BMI {ampRes.adjustedBmi}</span>
            </div>
          </div>

          {/* Dry Weight (Ascites & Edema) */}
          <div className={`${cardCls} space-y-3`}>
            <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'الوزن الجاف للاستسقاء والوذمة (Dry Weight)' : 'Ascites & Edema Dry Weight'}</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">{isAr ? 'الاستسقاء (Ascites)' : 'Ascites'}</label>
                <select value={ascites} onChange={(e) => setAscites(e.target.value as FluidLevel)} className={inputCls}>
                  <option value="none">{isAr ? 'لا يوجد (0 كجم)' : 'None (0 kg)'}</option>
                  <option value="minimal">{isAr ? 'خفيف (−2.2 كجم)' : 'Minimal (−2.2 kg)'}</option>
                  <option value="moderate">{isAr ? 'متوسط (−6.0 كجم)' : 'Moderate (−6.0 kg)'}</option>
                  <option value="severe">{isAr ? 'شديد (−14.0 كجم)' : 'Severe (−14.0 kg)'}</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">{isAr ? 'الوذمة الطرفية (Edema)' : 'Peripheral Edema'}</label>
                <select value={edema} onChange={(e) => setEdema(e.target.value as FluidLevel)} className={inputCls}>
                  <option value="none">{isAr ? 'لا يوجد (0 كجم)' : 'None (0 kg)'}</option>
                  <option value="minimal">{isAr ? 'خفيفة (−1.0 كجم)' : 'Minimal (−1.0 kg)'}</option>
                  <option value="moderate">{isAr ? 'متوسطة (−5.0 كجم)' : 'Moderate (−5.0 kg)'}</option>
                  <option value="severe">{isAr ? 'شديدة (−10.0 كجم)' : 'Severe (−10.0 kg)'}</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-700 text-xs">
              <span>{isAr ? `السوائل المخصومة: −${dryRes.deductionKg} كجم` : `Fluid deducted: −${dryRes.deductionKg} kg`}</span>
              <span className="font-extrabold text-base tabular-nums">{isAr ? 'الوزن الجاف:' : 'Dry Wt:'} {dryRes.dryWeightKg} kg</span>
            </div>
          </div>

          {/* Pregnancy IOM */}
          <div className={`${cardCls} space-y-3`}>
            <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'زيادة الوزن في الحمل (IOM / NASEM 2009)' : 'Pregnancy Weight Gain (IOM 2009)'}</h2>
            <div className="grid grid-cols-3 gap-2 items-end">
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'BMI قبل الحمل' : 'Pre-preg BMI'}</label><input type="number" step="0.5" value={preBmi} onChange={(e) => setPreBmi(Number(e.target.value) || 22)} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'أسبوع الحمل' : 'Week (1–42)'}</label><input type="number" min={1} max={42} value={gestWeek} onChange={(e) => setGestWeek(Number(e.target.value) || 20)} className={inputCls} /></div>
              <label className="flex items-center gap-1.5 text-xs p-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"><input type="checkbox" checked={isTwin} onChange={(e) => setIsTwin(e.target.checked)} />{isAr ? 'حمل توأم' : 'Twin'}</label>
            </div>
            <div className="text-xs space-y-1 pt-1 border-t border-slate-200 dark:border-slate-700">
              <div className="font-semibold">{isAr ? pregRes.categoryAr : pregRes.categoryEn}</div>
              <div className="flex justify-between"><span>{isAr ? 'إجمالي الزيادة المستهدفة:' : 'Total target gain:'}</span><strong className="tabular-nums">{pregRes.totalRangeKg[0]}–{pregRes.totalRangeKg[1]} kg</strong></div>
              <div className="flex justify-between"><span>{isAr ? `الزيادة المتوقعة (الأسبوع ${gestWeek}):` : `Expected at week ${gestWeek}:`}</span><strong className="tabular-nums">{pregRes.expectedAtWeekKg[0]}–{pregRes.expectedAtWeekKg[1]} kg</strong></div>
              <div className="flex justify-between"><span>{isAr ? 'السعرات الإضافية اليومية:' : 'Extra kcal/day:'}</span><strong className="tabular-nums">+{pregRes.extraKcalPerDay} kcal</strong></div>
            </div>
          </div>

          {/* Knee Height (Chumlea) + Nitrogen Balance */}
          <div className={`${cardCls} space-y-3`}>
            <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'الطول التقديري (Chumlea) وتوازن النيتروجين' : 'Chumlea Height & Nitrogen Balance'}</h2>
            <div className="grid grid-cols-3 gap-2">
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'ارتفاع الركبة (سم)' : 'Knee Height (cm)'}</label><input type="number" step="0.5" value={kneeHeight} onChange={(e) => setKneeHeight(Number(e.target.value) || 50)} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'بروتين متناول (g/d)' : 'Protein in (g/d)'}</label><input type="number" value={nProtein} onChange={(e) => setNProtein(Number(e.target.value) || 0)} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">UUN 24h (g)</label><input type="number" step="0.5" value={nUun} onChange={(e) => setNUun(Number(e.target.value) || 0)} className={inputCls} /></div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="text-slate-500">{isAr ? 'الطول التقديري (Chumlea)' : 'Est. Height (Chumlea)'}</div>
                <div className="text-lg font-extrabold tabular-nums">{chumRes.heightCm} cm</div>
              </div>
              <div className={`p-2.5 rounded-lg border ${TONE_BADGE[nbRes.tone]}`}>
                <div className="opacity-80">{isAr ? 'توازن النيتروجين' : 'Nitrogen Balance'}</div>
                <div className="text-lg font-extrabold tabular-nums">{nbRes.balance > 0 ? `+${nbRes.balance}` : nbRes.balance} g</div>
              </div>
            </div>
            <div className="text-[11px] text-slate-500">{isAr ? nbRes.labelAr : nbRes.labelEn}</div>
          </div>

          {/* Burns (Parkland & Curreri) */}
          <div className={`${cardCls} lg:col-span-2 space-y-3`}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'حاسبة الحروق: السوائل (Parkland) والطاقة (Curreri)' : 'Burns: Parkland Fluids & Curreri Energy'}</h2>
              <div className="flex items-center gap-2 text-xs">
                <label className="text-slate-500">{isAr ? 'نسبة الحرق %TBSA:' : '%TBSA:'}</label>
                <input type="number" min={1} max={100} value={tbsa} onChange={(e) => setTbsa(Math.min(100, Math.max(1, Number(e.target.value) || 10)))} className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'سوائل أول 24 ساعة' : '24h Parkland'}</div><div className="font-extrabold text-base tabular-nums">{burnRes.parklandTotalMl} mL</div></div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'أول 8 ساعات' : 'First 8 hr'}</div><div className="font-bold tabular-nums">{burnRes.first8hMl} mL ({burnRes.first8hRateMlHr}/hr)</div></div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'الـ 16 ساعة التالية' : 'Next 16 hr'}</div><div className="font-bold tabular-nums">{burnRes.next16hMl} mL ({burnRes.next16hRateMlHr}/hr)</div></div>
              <div className="p-2.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/30"><div className="text-slate-500">{isAr ? 'Curreri / بروتين' : 'Curreri / Protein'}</div><div className="font-extrabold tabular-nums">{burnRes.curreriKcal} kcal · {burnRes.proteinTargetG} g</div></div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: HALL / NIH DYNAMIC TRAJECTORY ==================== */}
      {tab === 'hall' && (
        <div className={`${cardCls} space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">
                {isAr ? 'التنبؤ العلمي بمسار الوزن (Hall / NIH مقارنةً بالقاعدة الخطية 3500)' : 'Dynamic Weight Trajectory (Hall / NIH vs Naive 3500 kcal Rule)'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAr ? 'يحسب التباطؤ الأيضي الحقيقي مع انخفاض الوزن بدلاً من الفرضية الخطية القديمة.' : 'Models physiological metabolic adaptation rather than outdated linear 3500 kcal/lb.'}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'التغير اليومي (kcal/d)' : 'Daily Δ kcal'}</label>
                <input type="number" step="50" value={kcalDelta} onChange={(e) => setKcalDelta(Number(e.target.value) || 0)} className="w-28 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'المدة (أسابيع)' : 'Weeks'}</label>
                <select value={simWeeks} onChange={(e) => setSimWeeks(Number(e.target.value))} className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <option value={12}>12</option>
                  <option value={24}>24</option>
                  <option value={36}>36</option>
                  <option value={52}>52</option>
                </select>
              </div>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trajData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.4} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="dynamicKg" name={isAr ? 'النموذج الفسيولوجي (Hall)' : 'Dynamic Model (Hall)'} stroke="#0284c7" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="naiveLinearKg" name={isAr ? 'القاعدة الخطية (3500 kcal)' : 'Linear (3500 kcal/lb)'} stroke="#94a3b8" strokeDasharray="5 5" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="py-2 text-start">{isAr ? 'الأسبوع' : 'Week'}</th>
                  <th className="py-2 text-end">{isAr ? 'الوزن المتوقع (Hall)' : 'Dynamic (kg)'}</th>
                  <th className="py-2 text-end">{isAr ? 'التغير' : 'Δ (kg)'}</th>
                  <th className="py-2 text-end">{isAr ? 'التقدير الخطي القديم' : 'Linear 3500 (kg)'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {trajData.map((pt) => (
                  <tr key={pt.week}>
                    <td className="py-1.5 font-medium">{pt.week === 0 ? (isAr ? 'البداية' : 'Start') : `${isAr ? 'أسبوع' : 'Week'} ${pt.week}`}</td>
                    <td className="py-1.5 text-end font-bold tabular-nums">{pt.dynamicKg} kg</td>
                    <td className="py-1.5 text-end tabular-nums text-sky-700 dark:text-sky-400">{(pt.dynamicKg - weightKg).toFixed(1)} kg</td>
                    <td className="py-1.5 text-end tabular-nums text-slate-500">{pt.naiveLinearKg} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>Hall KD et al. Lancet 2011;378(9793):826–837 (NIH Body Weight Planner approximation, ρ ≈ 22 kcal/kg/d, τ = 365 d)</span>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: NCP / ADIME NOTE GENERATOR ==================== */}
      {tab === 'adime' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`${cardCls} space-y-3`}>
            <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'إعداد الملاحظة السريرية (NCP / ADIME)' : 'Compose ADIME Note'}</h2>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'السعرات المستهدفة' : 'Target kcal'}</label><input type="number" value={adimeKcal} onChange={(e) => setAdimeKcal(Number(e.target.value) || 0)} className={inputCls} /></div>
              <div><label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'البروتين (g)' : 'Protein (g)'}</label><input type="number" value={adimeProtein} onChange={(e) => setAdimeProtein(Number(e.target.value) || 0)} className={inputCls} /></div>
            </div>
            <div><label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'المشكلة الغذائية (P)' : 'PES — Problem'}</label><input value={pesProblem} onChange={(e) => setPesProblem(e.target.value)} className={inputCls} /></div>
            <div><label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'السبب (E)' : 'PES — Etiology'}</label><input value={pesEtiology} onChange={(e) => setPesEtiology(e.target.value)} className={inputCls} /></div>
            <div><label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'الدلائل والأعراض (S)' : 'PES — Signs & Symptoms'}</label><input value={pesSigns} onChange={(e) => setPesSigns(e.target.value)} className={inputCls} /></div>
            <div><label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'التدخل الغذائي (I)' : 'Intervention'}</label><textarea rows={2} value={interventions} onChange={(e) => setInterventions(e.target.value)} className={inputCls} /></div>
            <div><label className="block text-[11px] text-slate-500 mb-0.5">{isAr ? 'المتابعة والتقييم (M/E)' : 'Monitoring & Evaluation'}</label><textarea rows={2} value={monitoringGoal} onChange={(e) => setMonitoringGoal(e.target.value)} className={inputCls} /></div>
          </div>

          <div className={`${cardCls} flex flex-col gap-3`}>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'المعاينة الجاهزة للنسخ والطباعة' : 'Formatted ADIME Output'}</h2>
              <button
                type="button"
                onClick={handleCopyAdime}
                className="no-print px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ النص' : 'Copy Note'}
              </button>
            </div>
            <pre className="flex-1 whitespace-pre-wrap text-xs leading-relaxed p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans">
              {adimeText}
            </pre>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: PRAL / FODMAP / OXALATE / PURINE ==================== */}
      {tab === 'foodFlags' && (
        <div className={`${cardCls} space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                value={foodSearch}
                onChange={(e) => setFoodSearch(e.target.value)}
                placeholder={isAr ? 'ابحث عن صنف غذائي...' : 'Search clinical food...'}
                className={`${inputCls} ps-9`}
              />
            </div>
            <div className="no-print flex flex-wrap gap-1.5 text-xs">
              {([
                ['all', isAr ? 'الكل' : 'All'],
                ['low_fodmap', isAr ? 'منخفض FODMAP (IBS)' : 'Low FODMAP'],
                ['low_oxalate', isAr ? 'منخفض الأوكسالات (حصوات)' : 'Low Oxalate'],
                ['low_purine', isAr ? 'منخفض البيورين (نقرس)' : 'Low Purine'],
                ['alkalizing', isAr ? 'قلوي PRAL < 0' : 'Alkalizing (PRAL<0)'],
              ] as const).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFoodFilter(k)}
                  className={`px-2.5 py-1 rounded-lg border font-medium ${
                    foodFilter === k
                      ? 'skin-bg text-white border-transparent'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="py-2 text-start">{isAr ? 'الصنف' : 'Food'}</th>
                  <th className="py-2 text-start">{isAr ? 'المجموعة' : 'Group'}</th>
                  <th className="py-2 text-end">PRAL (mEq/100g)</th>
                  <th className="py-2 text-center">FODMAP</th>
                  <th className="py-2 text-center">{isAr ? 'الأوكسالات' : 'Oxalate'}</th>
                  <th className="py-2 text-center">{isAr ? 'البيورين' : 'Purine'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredFoods.map((f) => (
                  <tr key={f.id}>
                    <td className="py-2 font-semibold">{isAr ? f.nameAr : f.nameEn}</td>
                    <td className="py-2 text-slate-500">{isAr ? f.groupAr : f.groupEn}</td>
                    <td className={`py-2 text-end font-bold tabular-nums ${f.pralMEq100g < 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                      {f.pralMEq100g > 0 ? `+${f.pralMEq100g}` : f.pralMEq100g}
                    </td>
                    <td className="py-2 text-center"><span className={`px-2 py-0.5 rounded font-semibold ${RISK_STYLE[f.fodmap]}`}>{riskLabel(f.fodmap)}</span></td>
                    <td className="py-2 text-center"><span className={`px-2 py-0.5 rounded font-semibold ${RISK_STYLE[f.oxalate]}`}>{riskLabel(f.oxalate)}</span></td>
                    <td className="py-2 text-center"><span className={`px-2 py-0.5 rounded font-semibold ${RISK_STYLE[f.purine]}`}>{riskLabel(f.purine)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="text-[11px] text-slate-500">
            Remer & Manz (1995) PRAL · Monash University Low-FODMAP · Harvard T.H. Chan Oxalate · Choi Purine Reference
          </div>
        </div>
      )}

      <SaveAssessmentBar
        lang={lang}
        selectedPatient={selectedPatient}
        filterTypes={['adime', 'special_cases', 'hall_model']}
        buttonLabelAr={tab === 'adime' ? 'حفظ ملاحظة ADIME في ملف المريض والتقرير' : 'حفظ التقييم الحالي في ملف المريض'}
        buttonLabelEn={tab === 'adime' ? 'Save ADIME Note to Chart & Report' : 'Save Current Snapshot to Chart'}
        onBuildDraft={(): SaveAssessmentDraft => {
          if (tab === 'adime') {
            return {
              assessmentType: 'adime',
              titleAr: 'ملاحظة الرعاية الغذائية (ADIME)',
              titleEn: 'ADIME Clinical Note',
              scoreLabel: `${adimeKcal} kcal`,
              severity: 'sky',
              summaryAr: adimeText,
              summaryEn: adimeText,
            };
          }
          if (tab === 'hall') {
            const last = trajData[trajData.length - 1];
            return {
              assessmentType: 'hall_model',
              titleAr: `توقّع مسار الوزن (Hall — ${simWeeks} أسبوعاً)`,
              titleEn: `Weight Trajectory (Hall — ${simWeeks}w)`,
              scoreLabel: `${last?.dynamicKg ?? weightKg} kg`,
              severity: 'sky',
              summaryAr: `من ${weightKg} كجم إلى ${last?.dynamicKg ?? weightKg} كجم عند ${kcalDelta} سعرة/يوم.`,
              summaryEn: `${weightKg} kg → ${last?.dynamicKg ?? weightKg} kg at ${kcalDelta} kcal/d.`,
            };
          }
          return {
            assessmentType: 'special_cases',
            titleAr: 'تقييم الحالات الخاصة (الوزن الجاف/البتر/الحروق/النيتروجين)',
            titleEn: 'Special Cases Assessment',
            scoreLabel: `Dry ${dryRes.dryWeightKg} kg`,
            severity: nbRes.tone,
            summaryAr: `وزن البتر المعدّل: ${ampRes.adjustedWeightKg} kg | الوزن الجاف: ${dryRes.dryWeightKg} kg | Parkland: ${burnRes.parklandTotalMl} mL | توازن النيتروجين: ${nbRes.balance} g`,
            summaryEn: `Amputation Adj Wt: ${ampRes.adjustedWeightKg} kg | Dry Wt: ${dryRes.dryWeightKg} kg | Parkland: ${burnRes.parklandTotalMl} mL | N-Balance: ${nbRes.balance} g`,
          };
        }}
      />
    </div>
  );
};
