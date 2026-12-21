import React, { useMemo, useState } from 'react';
import { Brain, Printer, CheckCircle2 } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { evaluateSleepAndStress } from '../../shared/sleepStress.ts';

const FREQ_OPTIONS = [
  { v: 0, ar: 'أبداً', en: 'Never' },
  { v: 1, ar: 'نادراً', en: 'Almost Never' },
  { v: 2, ar: 'أحياناً', en: 'Sometimes' },
  { v: 3, ar: 'غالباً', en: 'Fairly Often' },
  { v: 4, ar: 'كثيراً جداً', en: 'Very Often' },
];

export const SleepStressView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [sleepHours, setSleepHours] = useState(6.5);
  const [sleepQuality, setSleepQuality] = useState(3);
  const [wakeUps, setWakeUps] = useState(1);
  const [q1, setQ1] = useState(2);
  const [q2, setQ2] = useState(2);
  const [q3, setQ3] = useState(2);
  const [q4, setQ4] = useState(2);

  const result = useMemo(
    () =>
      evaluateSleepAndStress({
        sleepHours,
        sleepQuality1To5: sleepQuality,
        wakeUpsPerNight: wakeUps,
        pssQ1UnableControl: q1,
        pssQ2ConfidentHandle: q2,
        pssQ3ThingsGoingWay: q3,
        pssQ4DifficultiesPiling: q4,
      }),
    [sleepHours, sleepQuality, wakeUps, q1, q2, q3, q4],
  );

  const questions = [
    { v: q1, set: setQ1, ar: '1. شعرت أنك غير قادر على التحكم في الأمور المهمة بحياتك؟', en: '1. Felt unable to control the important things in your life?' },
    { v: q2, set: setQ2, ar: '2. شعرت بثقة في قدرتك على التعامل مع مشاكلك الشخصية؟ (عكسي)', en: '2. Felt confident in handling personal problems? (reverse)' },
    { v: q3, set: setQ3, ar: '3. شعرت أن الأمور تسير بالطريقة التي تريدها؟ (عكسي)', en: '3. Felt things were going your way? (reverse)' },
    { v: q4, set: setQ4, ar: '4. شعرت أن الصعوبات تتراكم بدرجة يصعب تجاوزها؟', en: '4. Felt difficulties were piling up so high you could not overcome them?' },
  ];

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <Brain className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'تقييم النوم والتوتر (PSS-4) وعلاقتهما بثبات الوزن' : 'Sleep Quality & PSS-4 Stress Assessment'}</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isAr ? 'طباعة التقرير A4' : 'Print Report A4'}</span>
        </button>
      </div>

      {/* Inputs */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="skin-bg-surface border skin-border rounded-lg p-4 space-y-3 text-xs">
          <div className="font-bold skin-text">{isAr ? 'مؤشرات النوم الليلي' : 'Sleep Metrics'}</div>
          <label className="block space-y-1">
            <span className="skin-text-subtle">{isAr ? `متوسط ساعات النوم: ${sleepHours}` : `Avg Sleep Hours: ${sleepHours}`}</span>
            <input type="range" min={3} max={11} step={0.5} value={sleepHours} onChange={(e) => setSleepHours(Number(e.target.value))} className="w-full" />
          </label>
          <label className="block space-y-1">
            <span className="skin-text-subtle">{isAr ? `جودة النوم (1–5): ${sleepQuality}` : `Sleep Quality (1–5): ${sleepQuality}`}</span>
            <input type="range" min={1} max={5} step={1} value={sleepQuality} onChange={(e) => setSleepQuality(Number(e.target.value))} className="w-full" />
          </label>
          <label className="block space-y-1">
            <span className="skin-text-subtle">{isAr ? 'عدد مرات الاستيقاظ ليلاً' : 'Night Awakenings'}</span>
            <input type="number" min={0} max={10} value={wakeUps} onChange={(e) => setWakeUps(Number(e.target.value) || 0)} className="w-24 px-2 py-1 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          </label>
        </div>

        <div className="skin-bg-surface border skin-border rounded-lg p-4 space-y-2.5 text-xs">
          <div className="font-bold skin-text">{isAr ? 'استبيان التوتر السريع PSS-4 (آخر شهر)' : 'PSS-4 Stress Scale (past month)'}</div>
          {questions.map((q, idx) => (
            <div key={idx} className="flex flex-wrap items-center justify-between gap-2">
              <span className="skin-text flex-1 min-w-[200px]">{isAr ? q.ar : q.en}</span>
              <select
                value={q.v}
                onChange={(e) => q.set(Number(e.target.value))}
                className="px-2 py-1 rounded border skin-border skin-bg-surface-alt skin-text"
              >
                {FREQ_OPTIONS.map((o) => (
                  <option key={o.v} value={o.v}>{isAr ? o.ar : o.en}</option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Printable Result Sheet */}
      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
        <div className="border-b border-slate-300 pb-3">
          <h2 className="text-lg font-bold text-slate-900">
            {isAr ? 'تقرير جودة النوم والتوتر وتأثيرهما الأيضي' : 'Sleep & Stress Metabolic Recovery Report'}
          </h2>
          {selectedPatient && <p className="text-xs text-slate-600 mt-0.5">{selectedPatient.full_name}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="border border-slate-200 rounded-md p-4 bg-slate-50">
            <div className="text-xs text-slate-500">{isAr ? 'مؤشر جودة النوم' : 'Sleep Quality Score'}</div>
            <div className="text-2xl font-bold font-mono-num text-slate-900 mt-1">{result.sleepScore} / 100</div>
            <div className="text-xs font-semibold text-teal-700 mt-1">{isAr ? result.sleepStatusAr : result.sleepStatusEn}</div>
          </div>
          <div className="border border-slate-200 rounded-md p-4 bg-slate-50">
            <div className="text-xs text-slate-500">{isAr ? 'مقياس التوتر PSS-4' : 'PSS-4 Stress Score'}</div>
            <div className="text-2xl font-bold font-mono-num text-slate-900 mt-1">{result.pss4Score} / 16</div>
            <div className={`text-xs font-semibold mt-1 ${result.stressLevel === 'high' ? 'text-rose-700' : result.stressLevel === 'moderate' ? 'text-amber-700' : 'text-emerald-700'}`}>
              {isAr ? result.stressLabelAr : result.stressLabelEn}
            </div>
          </div>
        </div>

        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
          {isAr ? result.riskTagAr : result.riskTagEn}
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-bold text-slate-800">{isAr ? 'التوصيات العملية:' : 'Action Plan:'}</div>
          {(isAr ? result.recommendationsAr : result.recommendationsEn).map((rec, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-slate-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{rec}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
