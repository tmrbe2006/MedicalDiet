import React, { useMemo, useState, useEffect } from 'react';
import { ShieldPlus, Heart, ShoppingCart, Moon, ArrowRightLeft, RefreshCw } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import type { SeverityTone } from '../../shared/clinicalCare.ts';
import { fetchPatientLabSnapshot } from '../utils/labLookup.ts';
import { SaveAssessmentBar, type SaveAssessmentDraft } from './SaveAssessmentBar.tsx';
import {
  calculateCardioMetabolic,
  MEDAS_QUESTIONS,
  scoreMedas,
  calculateBariatricOutcomes,
  ASMBS_MICRONUTRIENTS,
  BARIATRIC_PHASES,
  calculatePgSgaShort,
  splitFastingDay,
  buildWeeklyGroceryList,
} from '../../shared/clinicalPhase5.ts';

interface Props {
  lang: Lang;
  selectedPatient: PatientRecord | null;
  initialKcal?: number | null;
}

type TabId = 'cardio' | 'bariatrics' | 'practice';

const TONE_BADGE: Record<SeverityTone, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  rose: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  sky: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
};

export const WellnessPracticeView: React.FC<Props> = ({ lang, selectedPatient, initialKcal }) => {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<TabId>('cardio');

  // Shared patient baseline
  const [gender, setGender] = useState<'male' | 'female'>(selectedPatient?.gender ?? 'male');
  const [weightKg, setWeightKg] = useState<number>(selectedPatient?.current_weight_kg ?? 88);
  const [waistCm, setWaistCm] = useState<number>(selectedPatient?.waist_cm ?? 98);
  const [bmi, setBmi] = useState<number>(() => {
    if (selectedPatient?.bmi && selectedPatient.bmi > 0) return Number(selectedPatient.bmi.toFixed(1));
    return 29.5;
  });

  useEffect(() => {
    if (!selectedPatient) return;
    setGender(selectedPatient.gender);
    setWeightKg(selectedPatient.current_weight_kg ?? 88);
    if (selectedPatient.waist_cm) setWaistCm(selectedPatient.waist_cm);
    if (selectedPatient.bmi && selectedPatient.bmi > 0) setBmi(Number(selectedPatient.bmi.toFixed(1)));
  }, [selectedPatient?.id]);

  // Tab 1: Cardiometabolic + MEDAS-14
  const [tg, setTg] = useState(185);
  const [hdl, setHdl] = useState(42);
  const [ast, setAst] = useState(32);
  const [alt, setAlt] = useState(45);
  const [hasDm, setHasDm] = useState(false);
  const [medasAns, setMedasAns] = useState<Record<string, boolean>>({
    olive_oil_main: true,
    veg_2: true,
    red_meat_low: true,
    butter_low: true,
    soda_low: true,
    poultry_pref: true,
    whole_grains: true,
  });

  // Tab 2: Bariatrics & Oncology
  const [preOpWt, setPreOpWt] = useState(125);
  const [currBarWt, setCurrBarWt] = useState(88);
  const [ibwKg, setIbwKg] = useState(68);
  const [pgWl, setPgWl] = useState(2);
  const [pgIn, setPgIn] = useState(1);
  const [pgSym, setPgSym] = useState(2);
  const [pgAct, setPgAct] = useState(1);

  // Tab 3: Ramadan / IF, Grocery, Before/After
  const [fastMode, setFastMode] = useState<'ramadan' | 'if_16_8'>('ramadan');
  const [planKcal, setPlanKcal] = useState(initialKcal ?? 1800);
  const [planProt, setPlanProt] = useState(105);
  const [planFluid, setPlanFluid] = useState(2400);
  const [grocDays, setGrocDays] = useState(7);

  // Before vs After comparison card
  const [baWt0, setBaWt0] = useState(96);
  const [baWt1, setBaWt1] = useState(selectedPatient?.current_weight_kg ?? 84);
  const [baWc0, setBaWc0] = useState(108);
  const [baWc1, setBaWc1] = useState(selectedPatient?.waist_cm ?? 95);
  const [baA1c0, setBaA1c0] = useState(7.4);
  const [baA1c1, setBaA1c1] = useState(6.1);
  const [baLdl0, setBaLdl0] = useState(165);
  const [baLdl1, setBaLdl1] = useState(118);

  useEffect(() => {
    if (initialKcal && initialKcal > 500) setPlanKcal(Math.round(initialKcal));
  }, [initialKcal]);

  const [labSyncNote, setLabSyncNote] = useState('');
  const [syncingLabs, setSyncingLabs] = useState(false);

  const syncLabsFromPatient = async (silent = false) => {
    if (!selectedPatient) return;
    setSyncingLabs(true);
    try {
      const snap = await fetchPatientLabSnapshot(selectedPatient.id);
      const l = snap.latest;
      const e = snap.earliest;
      if (l.tg !== undefined) setTg(l.tg);
      if (l.hdl !== undefined) setHdl(l.hdl);
      if (l.ast !== undefined) setAst(l.ast);
      if (l.alt !== undefined) setAlt(l.alt);
      if (l.hba1c !== undefined) setBaA1c1(l.hba1c);
      if (e.hba1c !== undefined) setBaA1c0(e.hba1c);
      if (l.ldl !== undefined) setBaLdl1(l.ldl);
      if (e.ldl !== undefined) setBaLdl0(e.ldl);
      if (snap.matchedCount > 0) {
        setLabSyncNote(
          isAr
            ? `تم سحب ${snap.matchedCount} تحاليل تلقائياً لملخص القلب وقبل/بعد (${snap.lastDate ?? ''})`
            : `Synced ${snap.matchedCount} labs for Cardio & Before/After (${snap.lastDate ?? ''})`
        );
      } else if (!silent) {
        setLabSyncNote(isAr ? 'لا توجد تحاليل مطابقة مسجلة' : 'No matching labs found');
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

  const cmRes = useMemo(
    () =>
      calculateCardioMetabolic({
        gender,
        waistCm,
        bmi,
        tgMgDl: tg,
        hdlMgDl: hdl,
        astUL: ast,
        altUL: alt,
        hasDiabetes: hasDm,
      }),
    [gender, waistCm, bmi, tg, hdl, ast, alt, hasDm]
  );

  const medasRes = useMemo(() => scoreMedas(medasAns), [medasAns]);
  const barRes = useMemo(() => calculateBariatricOutcomes(preOpWt, currBarWt, ibwKg), [preOpWt, currBarWt, ibwKg]);
  const pgRes = useMemo(
    () =>
      calculatePgSgaShort({
        weightLossScore: pgWl,
        intakeScore: pgIn,
        symptomCount: pgSym,
        activityScore: pgAct,
        weightKg,
      }),
    [pgWl, pgIn, pgSym, pgAct, weightKg]
  );
  const fastRes = useMemo(
    () => splitFastingDay({ mode: fastMode, targetKcal: planKcal, targetProteinG: planProt, targetFluidMl: planFluid }),
    [fastMode, planKcal, planProt, planFluid]
  );
  const grocery = useMemo(() => buildWeeklyGroceryList(planKcal, grocDays), [planKcal, grocDays]);

  const inputCls =
    'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40';
  const cardCls =
    'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5';

  const baRows = [
    { labelAr: 'الوزن (kg)', labelEn: 'Weight (kg)', b: baWt0, a: baWt1, setB: setBaWt0, setA: setBaWt1 },
    { labelAr: 'محيط الخصر (cm)', labelEn: 'Waist (cm)', b: baWc0, a: baWc1, setB: setBaWc0, setA: setBaWc1 },
    { labelAr: 'التراكمي HbA1c (%)', labelEn: 'HbA1c (%)', b: baA1c0, a: baA1c1, setB: setBaA1c0, setA: setBaA1c1 },
    { labelAr: 'الكوليسترول LDL', labelEn: 'LDL (mg/dL)', b: baLdl0, a: baLdl1, setB: setBaLdl0, setA: setBaLdl1 },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldPlus className="w-6 h-6 skin-text" />
            {isAr ? 'القلب والأورام وجراحات السمنة وأدوات العيادة' : 'Cardio, Bariatrics, Oncology & Clinic Tools'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {isAr
              ? 'المرحلة 5: VAI · LAP · HSI · De Ritis · MEDAS-14 · %TWL/%EWL · ASMBS · PG-SGA · رمضان/الصيام المتقطع · المشتريات · قبل/بعد'
              : 'Phase 5: VAI · LAP · HSI · De Ritis · MEDAS-14 · %TWL/%EWL · ASMBS · PG-SGA · Ramadan/IF · Grocery List · Before/After'}
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-1.5">
          {([
            ['cardio', Heart, isAr ? 'القلب والمتوسط' : 'Cardio & MEDAS'],
            ['bariatrics', ShieldPlus, isAr ? 'السمنة والأورام' : 'Bariatrics & Oncology'],
            ['practice', Moon, isAr ? 'رمضان والمشتريات وقبل/بعد' : 'Fasting, Grocery & Progress'],
          ] as const).map(([id, Icon, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 ${
                tab === id ? 'skin-bg text-white border-transparent' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* ======================== TAB 1: CARDIOMETABOLIC & MEDAS-14 ======================== */}
      {tab === 'cardio' && (
        <div className="space-y-4">
          <div className={cardCls}>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 items-end">
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'النوع' : 'Sex'}</label><select value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female')} className={inputCls}><option value="male">{isAr ? 'ذكر' : 'M'}</option><option value="female">{isAr ? 'أنثى' : 'F'}</option></select></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">BMI</label><input type="number" step="0.1" value={bmi} onChange={(e) => setBmi(Number(e.target.value) || 25)} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'الخصر (cm)' : 'Waist'}</label><input type="number" value={waistCm} onChange={(e) => setWaistCm(Number(e.target.value) || 90)} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">TG</label><input type="number" value={tg} onChange={(e) => setTg(Number(e.target.value) || 100)} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">HDL</label><input type="number" value={hdl} onChange={(e) => setHdl(Number(e.target.value) || 40)} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">AST</label><input type="number" value={ast} onChange={(e) => setAst(Number(e.target.value) || 20)} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">ALT</label><input type="number" value={alt} onChange={(e) => setAlt(Number(e.target.value) || 20)} className={inputCls} /></div>
              <label className="flex items-center gap-1.5 text-xs p-2 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"><input type="checkbox" checked={hasDm} onChange={(e) => setHasDm(e.target.checked)} />{isAr ? 'سكري' : 'DM'}</label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-center text-xs">
              <div className={`p-3 rounded-lg border ${TONE_BADGE[cmRes.vaiTone]}`}><div className="opacity-80">VAI (Visceral Adiposity)</div><div className="text-2xl font-extrabold tabular-nums mt-0.5">{cmRes.vai}</div></div>
              <div className={`p-3 rounded-lg border ${TONE_BADGE[cmRes.lapTone]}`}><div className="opacity-80">LAP (Lipid Accum.)</div><div className="text-2xl font-extrabold tabular-nums mt-0.5">{cmRes.lap}</div></div>
              <div className={`p-3 rounded-lg border ${TONE_BADGE[cmRes.hsiTone]}`}><div className="opacity-80">HSI (Fatty Liver)</div><div className="text-2xl font-extrabold tabular-nums mt-0.5">{cmRes.hsi}</div></div>
              <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">De Ritis (AST/ALT)</div><div className="text-2xl font-extrabold tabular-nums mt-0.5">{cmRes.deRitis}</div></div>
            </div>
            <div className="text-[11px] text-slate-500 mt-2">{cmRes.reference}</div>
          </div>

          <div className={`${cardCls} space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'مقياس الالتزام بحمية البحر المتوسط (MEDAS-14)' : 'Mediterranean Diet Adherence (MEDAS-14)'}</h2>
              <span className={`px-3 py-1 rounded-lg border text-xs font-bold ${TONE_BADGE[medasRes.tone]}`}>
                {medasRes.score}/14 — {isAr ? medasRes.labelAr : medasRes.labelEn}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {MEDAS_QUESTIONS.map((q) => (
                <label key={q.id} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(medasAns[q.id])}
                    onChange={(e) => setMedasAns((prev) => ({ ...prev, [q.id]: e.target.checked }))}
                  />
                  <span>{isAr ? q.ar : q.en}</span>
                </label>
              ))}
            </div>
            <div className="text-[11px] text-slate-500">{medasRes.reference}</div>
          </div>
        </div>
      )}

      {/* ======================== TAB 2: BARIATRICS & ONCOLOGY ======================== */}
      {tab === 'bariatrics' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* %TWL & %EWL */}
            <div className={`${cardCls} space-y-3`}>
              <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'نتائج جراحات السمنة (%TWL & %EWL)' : 'Bariatric Outcomes (%TWL & %EWL)'}</h2>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'قبل العملية (kg)' : 'Pre-Op (kg)'}</label><input type="number" value={preOpWt} onChange={(e) => setPreOpWt(Number(e.target.value) || 100)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'الحالي (kg)' : 'Current (kg)'}</label><input type="number" value={currBarWt} onChange={(e) => setCurrBarWt(Number(e.target.value) || 80)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'المثالي IBW (kg)' : 'IBW (kg)'}</label><input type="number" value={ibwKg} onChange={(e) => setIbwKg(Number(e.target.value) || 65)} className={inputCls} /></div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'المفقود' : 'Lost'}</div><div className="text-lg font-bold tabular-nums">{barRes.lostKg} kg</div></div>
                <div className="p-2.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/30"><div className="text-slate-500">%TWL</div><div className="text-lg font-extrabold tabular-nums">{barRes.twlPct}%</div></div>
                <div className={`p-2.5 rounded-lg border ${TONE_BADGE[barRes.tone]}`}><div className="opacity-80">%EWL</div><div className="text-lg font-extrabold tabular-nums">{barRes.ewlPct}%</div></div>
              </div>
              <div className="space-y-1.5 text-xs pt-1 border-t border-slate-200 dark:border-slate-700">
                {BARIATRIC_PHASES.map((p) => (
                  <div key={p.phase} className="flex flex-col sm:flex-row sm:justify-between gap-0.5">
                    <strong>{isAr ? `${p.phase}. ${p.ar}` : `${p.phase}. ${p.en}`}</strong>
                    <span className="text-slate-500">{isAr ? p.targetAr : p.en}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Oncology PG-SGA Short */}
            <div className={`${cardCls} space-y-3`}>
              <h2 className="font-bold text-slate-900 dark:text-white">{isAr ? 'مقياس الأورام المبسّط (PG-SGA Short)' : 'Oncology PG-SGA Short Scorer'}</h2>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'فقدان الوزن (0–4)' : 'Weight loss (0–4)'}</label><input type="number" min={0} max={4} value={pgWl} onChange={(e) => setPgWl(Number(e.target.value) || 0)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'نقص الأكل (0–4)' : 'Intake (0–4)'}</label><input type="number" min={0} max={4} value={pgIn} onChange={(e) => setPgIn(Number(e.target.value) || 0)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'نقاط الأعراض (غثيان/فقدان شهية)' : 'Symptoms pts'}</label><input type="number" min={0} max={15} value={pgSym} onChange={(e) => setPgSym(Number(e.target.value) || 0)} className={inputCls} /></div>
                <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'النشاط الوظيفي (0–3)' : 'Activity (0–3)'}</label><input type="number" min={0} max={3} value={pgAct} onChange={(e) => setPgAct(Number(e.target.value) || 0)} className={inputCls} /></div>
              </div>
              <div className={`px-3 py-2 rounded-lg border text-xs font-bold ${TONE_BADGE[pgRes.tone]}`}>
                {pgRes.total} pts — {isAr ? pgRes.labelAr : pgRes.labelEn}
              </div>
              <div className="grid grid-cols-2 gap-2 text-center text-xs">
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'أهداف السعرات (ESPEN)' : 'Cancer kcal'}</div><div className="font-bold tabular-nums">{pgRes.kcalTarget[0]}–{pgRes.kcalTarget[1]} kcal</div></div>
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-700"><div className="text-slate-500">{isAr ? 'البروتين (ESPEN)' : 'Cancer Protein'}</div><div className="font-bold tabular-nums">{pgRes.proteinTarget[0]}–{pgRes.proteinTarget[1]} g/d</div></div>
              </div>
              <div className="text-[11px] text-slate-500">{pgRes.reference}</div>
            </div>
          </div>

          {/* ASMBS Micronutrient Matrix */}
          <div className={`${cardCls} space-y-2`}>
            <h3 className="font-bold text-slate-900 dark:text-white">{isAr ? 'دليل مكملات ما بعد جراحات السمنة (ASMBS)' : 'Post-Bariatric Micronutrient Protocol (ASMBS)'}</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                    <th className="py-2 text-start">{isAr ? 'المكمل' : 'Supplement'}</th>
                    <th className="py-2 text-start">{isAr ? 'الجرعة الموصى بها' : 'Recommended Dose'}</th>
                    <th className="py-2 text-start">{isAr ? 'ملاحظات سريرية' : 'Clinical Notes'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {ASMBS_MICRONUTRIENTS.map((m) => (
                    <tr key={m.nameEn}>
                      <td className="py-2 font-semibold">{isAr ? m.nameAr : m.nameEn}</td>
                      <td className="py-2 font-mono text-[11px]">{m.dose}</td>
                      <td className="py-2 text-slate-500">{isAr ? m.noteAr : m.noteEn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================== TAB 3: RAMADAN / IF, GROCERY & BEFORE/AFTER ======================== */}
      {tab === 'practice' && (
        <div className="space-y-4">
          {/* Ramadan & IF Splitter */}
          <div className={`${cardCls} space-y-3`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Moon className="w-4 h-4 skin-text" />
                {isAr ? 'مخطط وجبات رمضان والصيام المتقطع (16:8)' : 'Ramadan & Intermittent Fasting (16:8) Splitter'}
              </h2>
              <select value={fastMode} onChange={(e) => setFastMode(e.target.value as 'ramadan' | 'if_16_8')} className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                <option value="ramadan">{isAr ? 'صيام رمضان (إفطار + سحور)' : 'Ramadan (Iftar & Suhoor)'}</option>
                <option value="if_16_8">{isAr ? 'صيام متقطع 16:8' : 'Intermittent Fasting 16:8'}</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'السعرات (kcal)' : 'kcal'}</label><input type="number" step="50" value={planKcal} onChange={(e) => setPlanKcal(Number(e.target.value) || 1800)} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'البروتين (g)' : 'Protein (g)'}</label><input type="number" step="5" value={planProt} onChange={(e) => setPlanProt(Number(e.target.value) || 100)} className={inputCls} /></div>
              <div><label className="block text-[10px] text-slate-500 mb-0.5">{isAr ? 'السوائل (mL)' : 'Fluids (mL)'}</label><input type="number" step="100" value={planFluid} onChange={(e) => setPlanFluid(Number(e.target.value) || 2400)} className={inputCls} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              {fastRes.meals.map((m) => (
                <div key={m.nameEn} className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40">
                  <div className="font-bold text-slate-900 dark:text-white">{isAr ? m.nameAr : m.nameEn}</div>
                  <div className="mt-1 tabular-nums text-slate-600 dark:text-slate-300">{m.kcal} kcal · {m.proteinG}g P · {m.fluidMl} mL</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Smart Grocery List */}
            <div className={`${cardCls} space-y-3`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ShoppingCart className="w-4 h-4 skin-text" />
                  {isAr ? 'قائمة المشتريات الذكية' : 'Smart Grocery List'}
                </h2>
                <select value={grocDays} onChange={(e) => setGrocDays(Number(e.target.value))} className="px-2.5 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <option value={7}>{isAr ? '7 أيام' : '7 days'}</option>
                  <option value={14}>{isAr ? '14 يوماً' : '14 days'}</option>
                </select>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {grocery.map((g, i) => (
                  <label key={i} className="py-1.5 flex items-center justify-between gap-2 cursor-pointer">
                    <span className="flex items-center gap-2"><input type="checkbox" className="rounded" /><span><strong>{isAr ? g.nameAr : g.nameEn}</strong> <span className="text-slate-400">({isAr ? g.deptAr : g.deptEn})</span></span></span>
                    <span className="font-bold tabular-nums">{g.qty}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Before vs After Progress Card */}
            <div className={`${cardCls} space-y-3`}>
              <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <ArrowRightLeft className="w-4 h-4 skin-text" />
                {isAr ? 'بطاقة مقارنة التقدّم (قبل وبعد)' : 'Before vs After Progress Card'}
              </h2>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                    <th className="py-1.5 text-start">{isAr ? 'المؤشر' : 'Metric'}</th>
                    <th className="py-1.5 text-center">{isAr ? 'قبل' : 'Before'}</th>
                    <th className="py-1.5 text-center">{isAr ? 'بعد' : 'After'}</th>
                    <th className="py-1.5 text-end">{isAr ? 'التغير' : 'Change'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {baRows.map((r) => {
                    const delta = Number((r.a - r.b).toFixed(1));
                    const pct = r.b > 0 ? Number(((delta / r.b) * 100).toFixed(1)) : 0;
                    return (
                      <tr key={r.labelEn}>
                        <td className="py-2 font-semibold">{isAr ? r.labelAr : r.labelEn}</td>
                        <td className="py-2 text-center"><input type="number" step="0.1" value={r.b} onChange={(e) => r.setB(Number(e.target.value) || 0)} className="w-16 text-center px-1 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" /></td>
                        <td className="py-2 text-center"><input type="number" step="0.1" value={r.a} onChange={(e) => r.setA(Number(e.target.value) || 0)} className="w-16 text-center px-1 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" /></td>
                        <td className={`py-2 text-end font-bold tabular-nums ${delta <= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                          {delta > 0 ? `+${delta}` : delta} ({pct}%)
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {selectedPatient && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/60 dark:bg-sky-950/25 px-3 py-2 text-xs">
          <span className="text-sky-800 dark:text-sky-300 font-medium">
            {labSyncNote || (isAr ? 'اسحب آخر تحاليل المريض لتحديث مؤشرات القلب ومقارنة قبل/بعد.' : 'Sync patient labs for Cardio indices & Before/After.')}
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
        filterTypes={['cardio', 'medas', 'bariatrics', 'pgsga', 'progress_ba']}
        onBuildDraft={(): SaveAssessmentDraft => {
          if (tab === 'cardio') {
            return {
              assessmentType: 'cardio',
              titleAr: 'مؤشرات القلب والأيض وMEDAS-14',
              titleEn: 'Cardiometabolic & MEDAS-14',
              scoreLabel: `MEDAS ${medasRes.score}/14`,
              severity: medasRes.tone,
              summaryAr: `VAI: ${cmRes.vai} | LAP: ${cmRes.lap} | HSI: ${cmRes.hsi} | De Ritis: ${cmRes.deRitis} | MEDAS: ${medasRes.score}/14 (${medasRes.labelAr})`,
              summaryEn: `VAI: ${cmRes.vai} | LAP: ${cmRes.lap} | HSI: ${cmRes.hsi} | De Ritis: ${cmRes.deRitis} | MEDAS: ${medasRes.score}/14 (${medasRes.labelEn})`,
            };
          }
          if (tab === 'bariatrics') {
            return {
              assessmentType: 'pgsga',
              titleAr: 'نتائج جراحات السمنة ومقياس PG-SGA',
              titleEn: 'Bariatrics & PG-SGA',
              scoreLabel: `%EWL ${barRes.ewlPct}%`,
              severity: pgRes.tone,
              summaryAr: `%TWL: ${barRes.twlPct}% | %EWL: ${barRes.ewlPct}% | PG-SGA: ${pgRes.total} (${pgRes.labelAr})`,
              summaryEn: `%TWL: ${barRes.twlPct}% | %EWL: ${barRes.ewlPct}% | PG-SGA: ${pgRes.total} (${pgRes.labelEn})`,
            };
          }
          return {
            assessmentType: 'progress_ba',
            titleAr: 'بطاقة مقارنة التقدّم (قبل وبعد)',
            titleEn: 'Before vs After Progress',
            scoreLabel: `${baWt0} → ${baWt1} kg`,
            severity: baWt1 <= baWt0 ? 'emerald' : 'amber',
            summaryAr: `الوزن: ${baWt0}→${baWt1} kg | الخصر: ${baWc0}→${baWc1} cm | HbA1c: ${baA1c0}→${baA1c1}% | LDL: ${baLdl0}→${baLdl1}`,
            summaryEn: `Wt: ${baWt0}→${baWt1} kg | Waist: ${baWc0}→${baWc1} cm | HbA1c: ${baA1c0}→${baA1c1}% | LDL: ${baLdl0}→${baLdl1}`,
          };
        }}
      />
    </div>
  );
};
