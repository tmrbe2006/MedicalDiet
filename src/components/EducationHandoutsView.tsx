import React, { useState } from 'react';
import {
  Printer,
  Copy,
  MessageCircle,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { EDUCATION_HANDOUTS } from '../../shared/educationHandouts.ts';
import type { PatientRecord } from '../types.ts';
import { useClinic } from '../contexts/ClinicContext.tsx';

export const EducationHandoutsView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const { clinic } = useClinic();
  const [selectedId, setSelectedId] = useState(EDUCATION_HANDOUTS[0].id);
  const [copied, setCopied] = useState(false);

  const h = EDUCATION_HANDOUTS.find((x) => x.id === selectedId) || EDUCATION_HANDOUTS[0];

  const buildShareText = () => {
    const lines = [
      `${clinic.clinicName || 'Medical Diet Calculator Pro'}`,
      isAr ? h.titleAr : h.titleEn,
      selectedPatient ? `${isAr ? 'الاسم:' : 'Patient:'} ${selectedPatient.full_name}` : '',
      '',
      `${isAr ? 'القاعدة الذهبية:' : 'Core Rule:'} ${isAr ? h.coreRuleAr : h.coreRuleEn}`,
      '',
      isAr ? 'مسموح بحرية:' : 'Eat Freely:',
      ...(isAr ? h.eatFreelyAr : h.eatFreelyEn).map((x) => `✅ ${x}`),
      '',
      isAr ? 'قلّل / تجنّب:' : 'Limit / Avoid:',
      ...(isAr ? h.limitAvoidAr : h.limitAvoidEn).map((x) => `⚠️ ${x}`),
      '',
      isAr ? 'إرشادات يومية:' : 'Daily Tips:',
      ...(isAr ? h.dailyTipsAr : h.dailyTipsEn).map((x) => `• ${x}`),
      '',
      `🚨 ${isAr ? h.redFlagsAr : h.redFlagsEn}`,
    ].filter(Boolean);
    return lines.join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildShareText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard denial
    }
  };

  const waUrl = `https://wa.me/?text=${encodeURIComponent(buildShareText())}`;

  return (
    <div className="space-y-4">
      {/* Condition selector */}
      <div className="no-print skin-bg-surface border skin-border rounded-lg p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold skin-text">
            <BookOpen className="w-4 h-4 skin-accent-text" />
            <span>{isAr ? 'كتيبات التثقيف الغذائي (8 حالات سريرية)' : 'Patient Education Handouts (8 Conditions)'}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border skin-border text-xs font-medium skin-text cursor-pointer hover:skin-bg-surface-alt"
            >
              {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ النص' : 'Copy Text')}</span>
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{isAr ? 'إرسال واتساب' : 'WhatsApp'}</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isAr ? 'طباعة A4' : 'Print A4'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {EDUCATION_HANDOUTS.map((item) => {
            const active = item.id === h.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`text-start p-2.5 rounded-lg border text-xs transition cursor-pointer ${
                  active ? 'skin-accent-bg border-transparent font-bold' : 'skin-border skin-text hover:skin-bg-surface-alt'
                }`}
              >
                <div className="truncate">{isAr ? item.titleAr : item.titleEn}</div>
                <div className={`text-[10px] mt-0.5 truncate ${active ? 'opacity-90' : 'skin-text-subtle'}`}>
                  {isAr ? item.subtitleAr : item.subtitleEn}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Crisp White Paper A4 Handout */}
      <article className="bg-white text-slate-900 border border-slate-300 rounded-xl p-6 max-w-4xl mx-auto space-y-5 shadow-sm">
        <header className="flex items-start justify-between gap-4 border-b-2 pb-4" style={{ borderColor: h.accent }}>
          <div className="flex items-center gap-3">
            {clinic.logoDataUrl && (
              <img src={clinic.logoDataUrl} alt="" className="w-12 h-12 rounded object-contain border border-slate-200" />
            )}
            <div>
              <div className="text-xs font-semibold text-slate-500">{clinic.clinicName || 'Medical Diet Calculator Pro'}</div>
              <h1 className="text-xl font-extrabold text-slate-900 mt-0.5">{isAr ? h.titleAr : h.titleEn}</h1>
              <p className="text-xs text-slate-600 mt-0.5">{isAr ? h.subtitleAr : h.subtitleEn}</p>
            </div>
          </div>
          {selectedPatient && (
            <div className="text-end text-xs text-slate-600 shrink-0">
              <div className="font-bold text-slate-900">{selectedPatient.full_name}</div>
              <div>{new Date().toISOString().slice(0, 10)}</div>
            </div>
          )}
        </header>

        {/* Core Rule */}
        <section className="rounded-lg border p-4" style={{ borderColor: h.accent, backgroundColor: '#f8fafc' }}>
          <div className="flex items-center gap-2 text-xs font-bold mb-1" style={{ color: h.accent }}>
            <Sparkles className="w-4 h-4" />
            <span>{isAr ? 'القاعدة الذهبية' : 'Golden Rule'}</span>
          </div>
          <p className="text-sm font-medium text-slate-900 leading-relaxed">{isAr ? h.coreRuleAr : h.coreRuleEn}</p>
        </section>

        {/* Eat Freely vs Limit/Avoid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="rounded-lg border border-emerald-300 bg-emerald-50/50 p-4">
            <h2 className="text-sm font-bold text-emerald-900 mb-2">
              {isAr ? '✅ الأطعمة الموصى بها' : '✅ Foods to Emphasize'}
            </h2>
            <ul className="space-y-1.5 text-xs text-slate-800 leading-relaxed">
              {(isAr ? h.eatFreelyAr : h.eatFreelyEn).map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-lg border border-amber-300 bg-amber-50/50 p-4">
            <h2 className="text-sm font-bold text-amber-900 mb-2">
              {isAr ? '⚠️ أطعمة يُنصح بتقليلها أو تجنّبها' : '⚠️ Foods to Limit / Avoid'}
            </h2>
            <ul className="space-y-1.5 text-xs text-slate-800 leading-relaxed">
              {(isAr ? h.limitAvoidAr : h.limitAvoidEn).map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
          </section>
        </div>

        {/* Daily Tips */}
        <section className="rounded-lg border border-slate-200 p-4">
          <h2 className="text-sm font-bold text-slate-900 mb-2">
            {isAr ? 'إرشادات يومية عملية' : 'Practical Daily Tips'}
          </h2>
          <ul className="space-y-1.5 text-xs text-slate-800 leading-relaxed">
            {(isAr ? h.dailyTipsAr : h.dailyTipsEn).map((line, i) => (
              <li key={i}>✓ {line}</li>
            ))}
          </ul>
        </section>

        {/* Red Flags */}
        <section className="rounded-lg border border-rose-300 bg-rose-50/60 p-3.5 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
          <p className="text-xs text-rose-900 leading-relaxed font-medium">
            {isAr ? h.redFlagsAr : h.redFlagsEn}
          </p>
        </section>

        <footer className="pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>{clinic.address || clinic.website || clinic.clinicName}</span>
          <span>{clinic.phone || (isAr ? 'مادة تثقيفية مساندة لخطة الأخصائي' : 'Educational patient guidance')}</span>
        </footer>
      </article>
    </div>
  );
};
