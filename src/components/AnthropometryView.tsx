import React, { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceDot,
  Legend,
} from 'recharts';
import { Save, AlertTriangle, Activity, Plus } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import {
  calculateAnthropometry,
  getWhoGrowthCurve,
  type MetricResult,
} from '../../shared/clinicalEngine.ts';
import {
  calculateExtendedAnthropometry,
  type ExtendedMetric,
} from '../../shared/clinicalExtras.ts';
import { CustomEquationsPanel } from './CustomEquationsPanel.tsx';
import { apiFetch } from '../api.ts';

interface AnthropometryViewProps {
  lang: Lang;
  selectedPatient: PatientRecord | null;
  onPatientUpdated: () => void;
}

export const AnthropometryView: React.FC<AnthropometryViewProps> = ({
  lang,
  selectedPatient,
  onPatientUpdated,
}) => {
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [ageYears, setAgeYears] = useState(35);
  const [heightCm, setHeightCm] = useState(176);
  const [weightKg, setWeightKg] = useState(94.5);
  const [waistCm, setWaistCm] = useState<string>('102');
  const [hipCm, setHipCm] = useState<string>('106');
  const [neckCm, setNeckCm] = useState<string>('41');
  const [wristCm, setWristCm] = useState<string>('17.5');
  const [muacCm, setMuacCm] = useState<string>('');
  const [tricepsSkinfoldMm, setTricepsSkinfoldMm] = useState<string>('');
  const [bodyFatPct, setBodyFatPct] = useState<string>('');
  const [prevWeightKg, setPrevWeightKg] = useState<string>('');
  const [daysSince, setDaysSince] = useState<string>('30');
  const [savedMsg, setSavedMsg] = useState('');
  const [openEqSignal, setOpenEqSignal] = useState(0);

  useEffect(() => {
    if (selectedPatient) {
      setGender(selectedPatient.gender);
      setAgeYears(selectedPatient.age_years);
      setHeightCm(selectedPatient.height_cm);
      setWeightKg(selectedPatient.current_weight_kg);
      setWaistCm(selectedPatient.waist_cm ? String(selectedPatient.waist_cm) : '');
      setHipCm(selectedPatient.hip_cm ? String(selectedPatient.hip_cm) : '');
      setNeckCm(selectedPatient.neck_cm ? String(selectedPatient.neck_cm) : '');
      setSavedMsg('');
    }
  }, [selectedPatient]);

  const result = calculateAnthropometry({
    gender,
    ageYears: Number(ageYears),
    heightCm: Number(heightCm),
    weightKg: Number(weightKg),
    waistCm: waistCm ? Number(waistCm) : undefined,
    hipCm: hipCm ? Number(hipCm) : undefined,
    neckCm: neckCm ? Number(neckCm) : undefined,
    previousWeightKg: prevWeightKg ? Number(prevWeightKg) : undefined,
    daysSincePrevious: daysSince ? Number(daysSince) : undefined,
  });

  const extendedMetrics: ExtendedMetric[] = calculateExtendedAnthropometry({
    gender,
    ageYears: Number(ageYears),
    heightCm: Number(heightCm),
    weightKg: Number(weightKg),
    waistCm: waistCm ? Number(waistCm) : undefined,
    hipCm: hipCm ? Number(hipCm) : undefined,
    neckCm: neckCm ? Number(neckCm) : undefined,
    wristCm: wristCm ? Number(wristCm) : undefined,
    muacCm: muacCm ? Number(muacCm) : undefined,
    tricepsSkinfoldMm: tricepsSkinfoldMm ? Number(tricepsSkinfoldMm) : undefined,
    bodyFatPct: bodyFatPct ? Number(bodyFatPct) : (result.estimatedBodyFatUsNavy.value ?? undefined),
  });

  const growthCurve = result.isPediatric && ageYears >= 5 && ageYears <= 19 ? getWhoGrowthCurve(gender) : null;

  const saveToPatient = async () => {
    if (!selectedPatient) return;
    await apiFetch('/api/anthropometry/calculate', {
      method: 'POST',
      body: JSON.stringify({
        gender,
        ageYears: Number(ageYears),
        heightCm: Number(heightCm),
        weightKg: Number(weightKg),
        waistCm: waistCm ? Number(waistCm) : undefined,
        hipCm: hipCm ? Number(hipCm) : undefined,
        neckCm: neckCm ? Number(neckCm) : undefined,
        previousWeightKg: prevWeightKg ? Number(prevWeightKg) : undefined,
        daysSincePrevious: daysSince ? Number(daysSince) : undefined,
        saveToPatientId: selectedPatient.id,
      }),
    });
    setSavedMsg(lang === 'ar' ? 'تم حفظ القياسات في ملف المريض بنجاح.' : 'Measurements saved to patient chart.');
    onPatientUpdated();
  };

  const rows: Array<{ title: string; m: MetricResult }> = [
    { title: lang === 'ar' ? '1. مؤشر كتلة الجسم (BMI)' : '1. Body Mass Index (BMI)', m: result.bmi },
    { title: lang === 'ar' ? '2. الوزن المثالي (Devine 1974)' : '2. Ideal Body Weight (Devine)', m: result.ibwDevine },
    { title: lang === 'ar' ? '3. الوزن المثالي (Robinson 1983)' : '3. Ideal Body Weight (Robinson)', m: result.ibwRobinson },
    { title: lang === 'ar' ? '4. الوزن المعدّل (ABW)' : '4. Adjusted Body Weight (ABW)', m: result.abw },
    { title: lang === 'ar' ? '5. نسبة الخصر إلى الورك (WHR)' : '5. Waist-to-Hip Ratio (WHR)', m: result.whr },
    { title: lang === 'ar' ? '6. نسبة الخصر إلى الطول (WHtR)' : '6. Waist-to-Height Ratio (WHtR)', m: result.whtr },
    { title: lang === 'ar' ? '7. مساحة سطح الجسم (Mosteller)' : '7. Body Surface Area (Mosteller)', m: result.bsaMosteller },
    { title: lang === 'ar' ? '8. مساحة سطح الجسم (Du Bois)' : '8. Body Surface Area (Du Bois)', m: result.bsaDuBois },
    { title: lang === 'ar' ? '9. نسبة تغيّر الوزن (%)' : '9. Percentage Weight Change', m: result.percentWeightChange },
    { title: lang === 'ar' ? '10. معدل تغيّر الوزن الأسبوعي' : '10. Weekly Loss / Gain Rate', m: result.weightChangeRateWeekly },
    { title: lang === 'ar' ? '11. نسبة الدهون المقدرة (US Navy)' : '11. Est. Body Fat % (US Navy)', m: result.estimatedBodyFatUsNavy },
  ];

  const statusTextClass = (s: MetricResult['status']) =>
    s === 'alert'
      ? 'text-red-700 dark:text-red-400'
      : s === 'warning'
        ? 'text-amber-700 dark:text-amber-400'
        : s === 'normal'
          ? 'text-emerald-700 dark:text-emerald-400'
          : 'skin-text-muted';

  return (
    <div className="space-y-5">
      {/* Inputs */}
      <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold skin-text">
              {lang === 'ar' ? 'بيانات القياسات الجسمانية الموسّعة' : 'Extended Anthropometric Measurements Input'}
            </h2>
            <p className="text-xs skin-text-subtle">
              {selectedPatient
                ? `${lang === 'ar' ? 'المريض النشط:' : 'Active Patient:'} ${selectedPatient.full_name} (${selectedPatient.patient_code})`
                : lang === 'ar' ? 'أدخل القيم يدوياً أو اختر مريضاً من الشريط العلوي' : 'Enter measurements or pick a patient from the top bar'}
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOpenEqSignal((n) => n + 1);
                document.getElementById('equations-by-me-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border skin-accent-border skin-accent-text hover:opacity-80 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {lang === 'ar' ? 'إضافة معادلة بواسطتي' : 'Add Equation by Me'}
            </button>
            {selectedPatient && (
              <button
                type="button"
                onClick={saveToPatient}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md skin-accent-bg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {lang === 'ar' ? 'حفظ في ملف المريض' : 'Save to Patient Chart'}
              </button>
            )}
          </div>
        </div>
        {savedMsg && <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">{savedMsg}</div>}

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 gap-3 text-xs">
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'النوع' : 'Sex'}</label>
            <select value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female')} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              <option value="male">{lang === 'ar' ? 'ذكر' : 'Male'}</option>
              <option value="female">{lang === 'ar' ? 'أنثى' : 'Female'}</option>
            </select>
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'العمر (سنة)' : 'Age (yrs)'}</label>
            <input type="number" min={1} max={120} value={ageYears} onChange={(e) => setAgeYears(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الطول (سم)' : 'Height (cm)'}</label>
            <input type="number" step="0.1" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'}</label>
            <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الخصر (سم)' : 'Waist (cm)'}</label>
            <input type="number" step="0.1" value={waistCm} onChange={(e) => setWaistCm(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الورك (سم)' : 'Hip (cm)'}</label>
            <input type="number" step="0.1" value={hipCm} onChange={(e) => setHipCm(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الرقبة (سم)' : 'Neck (cm)'}</label>
            <input type="number" step="0.1" value={neckCm} onChange={(e) => setNeckCm(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'وزن سابق' : 'Prev Weight'}</label>
            <input type="number" step="0.1" value={prevWeightKg} onChange={(e) => setPrevWeightKg(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الأيام' : 'Days'}</label>
            <input type="number" value={daysSince} onChange={(e) => setDaysSince(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
        </div>

        {/* Optional Extended Body Composition Inputs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-3 border-t skin-border">
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'محيط المعصم (سم) — اختياري' : 'Wrist Circumference (cm, opt.)'}</label>
            <input type="number" step="0.1" placeholder="e.g. 17.5" value={wristCm} onChange={(e) => setWristCm(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'محيط منتصف العضد MUAC (سم)' : 'MUAC (cm, opt.)'}</label>
            <input type="number" step="0.1" placeholder="e.g. 30" value={muacCm} onChange={(e) => setMuacCm(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'طية العضلة ثلاثية الرؤوس (مم)' : 'Triceps Skinfold TSF (mm, opt.)'}</label>
            <input type="number" step="0.5" placeholder="e.g. 15" value={tricepsSkinfoldMm} onChange={(e) => setTricepsSkinfoldMm(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'نسبة الدهون (إن وجدت من InBody %)' : 'Measured Body Fat % (opt.)'}</label>
            <input type="number" step="0.1" placeholder="InBody / DEXA %" value={bodyFatPct} onChange={(e) => setBodyFatPct(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
          </div>
        </div>

        {result.isPediatric && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'ar'
                ? 'مريض أطفال/مراهق (<18 سنة): تم تعطيل تصنيفات البالغين تلقائياً وتطبيق منحنى النمو لمنظمة الصحة العالمية (WHO 2007 BMI-for-age).'
                : 'Pediatric Patient (<18 yrs): Adult BMI classifications are disabled; WHO 2007 BMI-for-age reference applied automatically.'}
            </span>
          </div>
        )}
      </div>

      {/* Core Results Scientific Table */}
      <div className="skin-bg-surface border skin-border rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b skin-border">
          <h3 className="text-sm font-semibold skin-text">
            {lang === 'ar' ? 'المؤشرات الجسمانية الأساسية (11 مؤشراً)' : 'Core Anthropometric Indices (11 Metrics)'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                <th className="py-2.5 px-4 text-start font-medium">{lang === 'ar' ? 'المؤشر' : 'Metric'}</th>
                <th className="py-2.5 px-4 text-end font-medium">{lang === 'ar' ? 'النتيجة' : 'Value'}</th>
                <th className="py-2.5 px-4 text-start font-medium">{lang === 'ar' ? 'التصنيف السريري' : 'Classification'}</th>
                <th className="py-2.5 px-4 text-start font-medium">{lang === 'ar' ? 'المعادلة والمصدر العلمي' : 'Formula & Reference'}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ title, m }, i) => (
                <tr key={i} className="border-b skin-border last:border-b-0">
                  <td className="py-2.5 px-4 font-medium skin-text whitespace-nowrap">{title}</td>
                  <td className="py-2.5 px-4 text-end font-mono-num font-semibold skin-text whitespace-nowrap" dir="ltr">
                    {m.value !== null ? `${m.value} ${m.unit}` : '—'}
                  </td>
                  <td className={`py-2.5 px-4 font-medium ${statusTextClass(m.status)}`}>
                    {m.classification[lang]}
                  </td>
                  <td className="py-2.5 px-4 skin-text-subtle">
                    <div className="font-mono text-[11px]" dir="ltr">{m.formula}</div>
                    <div className="text-[11px]">{m.reference}</div>
                  </td>
                </tr>
              ))}
              {result.leanBodyMassKg !== null && (
                <tr className="skin-bg-surface-alt">
                  <td className="py-2.5 px-4 font-semibold skin-text">
                    {lang === 'ar' ? 'الكتلة الخالية من الدهون المقدرة (LBM)' : 'Estimated Lean Body Mass (LBM)'}
                  </td>
                  <td className="py-2.5 px-4 text-end font-mono-num font-bold skin-accent-text" dir="ltr">
                    {result.leanBodyMassKg} kg
                  </td>
                  <td colSpan={2} className="py-2.5 px-4 skin-text-subtle">
                    {lang === 'ar' ? 'يُستخدم تلقائياً في معادلتي Katch-McArdle وCunningham.' : 'Auto-available for Katch-McArdle & Cunningham energy equations.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Extended Anthropometric Indices Table */}
      <div className="skin-bg-surface border skin-border rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b skin-border flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold skin-text flex items-center gap-2">
              <Activity className="w-4 h-4 skin-accent-text" />
              {lang === 'ar' ? `المؤشرات الجسمانية المتقدمة (${extendedMetrics.length} معادلة)` : `Extended Anthropometric & Body Composition Indices (${extendedMetrics.length})`}
            </h3>
            <p className="text-xs skin-text-subtle mt-0.5">
              {lang === 'ar'
                ? 'تشمل Hamwi، Miller، Boer، James، Hume، FFMI، FMI، Ponderal، BAI، Conicity، ABSI، حجم الهيكل العظمي، MUAC، وcMAMA.'
                : 'Includes Hamwi, Miller, Boer, James, Hume, FFMI, FMI, Ponderal, BAI, Conicity, ABSI, Frame Size, MUAC, and cMAMA.'}
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                <th className="py-2.5 px-4 text-start font-medium">{lang === 'ar' ? 'المؤشر المتقدم' : 'Extended Metric'}</th>
                <th className="py-2.5 px-4 text-end font-medium">{lang === 'ar' ? 'النتيجة' : 'Value'}</th>
                <th className="py-2.5 px-4 text-start font-medium">{lang === 'ar' ? 'التفسير السريري' : 'Clinical Interpretation'}</th>
                <th className="py-2.5 px-4 text-start font-medium">{lang === 'ar' ? 'المعادلة والمصدر' : 'Formula & Reference'}</th>
              </tr>
            </thead>
            <tbody>
              {extendedMetrics.map((m) => (
                <tr key={m.id} className="border-b skin-border last:border-b-0 hover:skin-bg-surface-alt">
                  <td className="py-2.5 px-4 font-medium skin-text whitespace-nowrap">{m.title[lang]}</td>
                  <td className="py-2.5 px-4 text-end font-mono-num font-semibold skin-text whitespace-nowrap" dir="ltr">
                    {m.value !== null ? `${m.value} ${m.unit}` : '—'}
                  </td>
                  <td className={`py-2.5 px-4 font-medium ${statusTextClass(m.status)}`}>
                    {m.classification[lang]}
                  </td>
                  <td className="py-2.5 px-4 skin-text-subtle">
                    <div className="font-mono text-[11px]" dir="ltr">{m.formula}</div>
                    <div className="text-[11px]">{m.reference}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Equations by Me (معادلات بواسطتي) */}
      <div id="equations-by-me-section">
        <CustomEquationsPanel
          lang={lang}
          openCreateSignal={openEqSignal}
          compactTable
          defaultCategory={lang === 'ar' ? 'معادلات بواسطتي' : 'Equations by Me'}
          presetValues={{
            weight: Number(weightKg) || undefined,
            height: Number(heightCm) || undefined,
            age: Number(ageYears) || undefined,
            waist: waistCm ? Number(waistCm) : undefined,
            hip: hipCm ? Number(hipCm) : undefined,
            neck: neckCm ? Number(neckCm) : undefined,
            wrist: wristCm ? Number(wristCm) : undefined,
            muac: muacCm ? Number(muacCm) : undefined,
            tsf: tricepsSkinfoldMm ? Number(tricepsSkinfoldMm) : undefined,
            bodyfat: bodyFatPct ? Number(bodyFatPct) : (result.estimatedBodyFatUsNavy.value ?? undefined),
          }}
        />
      </div>

      {/* WHO Pediatric Growth Chart (Rendered for Ages 5–19) */}
      {growthCurve && result.bmi.value !== null && (
        <div className="skin-bg-surface border skin-border rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold skin-text">
                {lang === 'ar' ? 'منحنى النمو للأطفال والمراهقين (WHO 2007 BMI-for-Age)' : 'WHO 2007 Pediatric BMI-for-Age Growth Chart'}
              </h3>
              <p className="text-xs skin-text-subtle">
                {gender === 'male' ? (lang === 'ar' ? 'ذكور 5–19 سنة' : 'Boys 5–19 yrs') : (lang === 'ar' ? 'إناث 5–19 سنة' : 'Girls 5–19 yrs')} · z-score = {result.pediatricGrowth?.zScore} · P{result.pediatricGrowth?.percentile}
              </p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthCurve}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="age" type="number" domain={[5, 19]} tick={{ fontSize: 11 }} label={{ value: lang === 'ar' ? 'العمر (سنة)' : 'Age (yrs)', position: 'insideBottom', offset: -2, fontSize: 11 }} />
                <YAxis domain={[12, 34]} tick={{ fontSize: 11 }} label={{ value: 'BMI', angle: -90, position: 'insideLeft', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--skin-surface)', borderColor: 'var(--skin-border)', fontSize: '12px' }} />
                <Legend />
                <Line type="monotone" dataKey="p97" name="97th" stroke="#dc2626" dot={false} strokeWidth={1.5} />
                <Line type="monotone" dataKey="p85" name="85th" stroke="#d97706" dot={false} strokeWidth={1.5} />
                <Line type="monotone" dataKey="p50" name="50th (Median)" stroke="#16a34a" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="p15" name="15th" stroke="#0284c7" dot={false} strokeWidth={1.5} />
                <Line type="monotone" dataKey="p5" name="5th" stroke="#64748b" dot={false} strokeWidth={1.5} />
                <ReferenceDot x={Math.min(19, Math.max(5, ageYears))} y={result.bmi.value} r={6} fill="var(--skin-accent)" stroke="#ffffff" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
