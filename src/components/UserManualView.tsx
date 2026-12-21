import React, { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  Search,
  Printer,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Stethoscope,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { NavSection } from '../types.ts';
import {
  MANUAL_ENTRIES,
  MANUAL_GROUPS,
  END_TO_END_CASES,
  type ManualGroupId,
} from '../../shared/userManualData.ts';

interface Props {
  lang: Lang;
  onNavigate: (section: NavSection) => void;
}

export function UserManualView({ lang, onNavigate }: Props) {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<'screens' | 'cases' | 'trial'>('screens');
  const [groupFilter, setGroupFilter] = useState<'all' | ManualGroupId>('all');
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    dashboard: true,
    patients: true,
    anthropometry: true,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MANUAL_ENTRIES.filter((entry) => {
      if (groupFilter !== 'all' && entry.group !== groupFilter) return false;
      if (!q) return true;
      const hay = [
        entry.title.ar,
        entry.title.en,
        entry.purpose.ar,
        entry.purpose.en,
        entry.caseTitle.ar,
        entry.caseTitle.en,
        entry.caseExample.ar,
        entry.caseExample.en,
        ...entry.steps.ar,
        ...entry.steps.en,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [groupFilter, query]);

  const toggleAll = (open: boolean) => {
    const next: Record<string, boolean> = {};
    for (const e of filtered) next[e.id] = open;
    setExpanded(next);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="skin-bg-surface border skin-border rounded-xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl skin-accent-bg flex items-center justify-center shrink-0">
            <BookOpenCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold skin-text">
              {isAr ? 'دليل الاستخدام الشامل وأمثلة الحالات' : 'Complete User Manual & Clinical Cases'}
            </h1>
            <p className="text-sm skin-text-muted mt-0.5">
              {isAr
                ? 'شرح عملي لكل شاشة من الشاشات الـ 59 خطوة بخطوة مع أمثلة سريرية حقيقية، بالإضافة إلى 4 حالات متكاملة من البداية للنهاية.'
                : 'Step-by-step guide to all 59 modules with real clinical case examples and 4 end-to-end patient walkthroughs.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium skin-accent-bg hover:opacity-90 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{isAr ? 'طباعة الدليل / PDF' : 'Print / Save PDF'}</span>
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2 no-print">
        <button
          type="button"
          onClick={() => setTab('screens')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border cursor-pointer ${
            tab === 'screens'
              ? 'skin-accent-bg border-transparent'
              : 'skin-bg-surface skin-border skin-text hover:opacity-80'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>{isAr ? 'شرح جميع الشاشات (59)' : 'All 59 Screens'}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('cases')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border cursor-pointer ${
            tab === 'cases'
              ? 'skin-accent-bg border-transparent'
              : 'skin-bg-surface skin-border skin-text hover:opacity-80'
          }`}
        >
          <Stethoscope className="w-4 h-4" />
          <span>{isAr ? 'حالات متكاملة (4)' : 'End-to-End Cases (4)'}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('trial')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border cursor-pointer ${
            tab === 'trial'
              ? 'skin-accent-bg border-transparent'
              : 'skin-bg-surface skin-border skin-text hover:opacity-80'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{isAr ? 'النسخة التجريبية (5 مرضى)' : 'Trial Edition (5 Patients)'}</span>
        </button>
      </div>

      {/* Tab 1: All 59 Screens */}
      {tab === 'screens' && (
        <div className="space-y-4">
          {/* Quick Start Box */}
          <div className="skin-bg-surface-alt border skin-border rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 skin-accent-text shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold skin-text">{isAr ? '1. اختر المريض أولاً' : '1. Select Active Patient'}</div>
                <p className="skin-text-muted mt-0.5">
                  {isAr
                    ? 'اختيار المريض من الشريط العلوي يملأ الوزن والطول والعمر والأمراض والحساسية تلقائياً في كل الحاسبات.'
                    : 'Selecting a patient in the top bar auto-fills metrics, diseases, and allergies across tools.'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 skin-accent-text shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold skin-text">{isAr ? '2. ابحث أو ثبّت المفضلة' : '2. Search & Pin Favorites'}</div>
                <p className="skin-text-muted mt-0.5">
                  {isAr
                    ? 'استخدم البحث أعلى القائمة الجانبية أو علامة الدبوس لتثبيت الشاشات اليومية في الأعلى.'
                    : 'Use sidebar search or the pin icon to keep daily modules right at the top.'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 skin-accent-text shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold skin-text">{isAr ? '3. احفظ نسخاً احتياطية' : '3. Back Up Regularly'}</div>
                <p className="skin-text-muted mt-0.5">
                  {isAr
                    ? 'فعّل النسخ الاحتياطي التلقائي اليومي من شاشة الإدارة أو شغّل windows\\BACKUP.bat على ويندوز.'
                    : 'Enable daily auto-backup inside Admin or run windows\\BACKUP.bat anytime.'}
                </p>
              </div>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="skin-bg-surface border skin-border rounded-xl p-4 space-y-3 no-print">
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
              <div className="relative flex-1">
                <Search className="w-4 h-4 skin-text-muted absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    isAr
                      ? 'ابحث باسم الشاشة أو مرض أو دواء أو مثال (مثل: سكري، كلى، رمضان، Metformin)...'
                      : 'Search by screen, condition, medication, or case (e.g. CKD, Ramadan, Metformin)...'
                  }
                  className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border skin-border skin-bg-surface-alt skin-text focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleAll(true)}
                  className="px-2.5 py-2 text-xs rounded-lg border skin-border skin-bg-surface-alt skin-text hover:opacity-80 cursor-pointer"
                >
                  {isAr ? 'توسيع الكل' : 'Expand All'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleAll(false)}
                  className="px-2.5 py-2 text-xs rounded-lg border skin-border skin-bg-surface-alt skin-text hover:opacity-80 cursor-pointer"
                >
                  {isAr ? 'طي الكل' : 'Collapse All'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {MANUAL_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGroupFilter(g.id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                    groupFilter === g.id
                      ? 'skin-accent-bg border-transparent'
                      : 'skin-bg-surface-alt skin-border skin-text hover:opacity-80'
                  }`}
                >
                  {g.label[lang]}
                </button>
              ))}
            </div>
          </div>

          {/* Count */}
          <div className="text-xs skin-text-muted px-1">
            {isAr
              ? `عرض ${filtered.length} من أصل ${MANUAL_ENTRIES.length} شاشة`
              : `Showing ${filtered.length} of ${MANUAL_ENTRIES.length} screens`}
          </div>

          {/* Accordion List */}
          <div className="space-y-2.5">
            {filtered.map((entry, idx) => {
              const isOpen = Boolean(expanded[entry.id]) || Boolean(query.trim());
              return (
                <div
                  key={entry.id}
                  className="skin-bg-surface border skin-border rounded-xl overflow-hidden break-inside-avoid"
                >
                  <button
                    type="button"
                    onClick={() => setExpanded((prev) => ({ ...prev, [entry.id]: !prev[entry.id] }))}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-start hover:opacity-90 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg skin-bg-surface-alt border skin-border text-xs font-bold font-mono-num flex items-center justify-center shrink-0 skin-accent-text">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold skin-text truncate">{entry.title[lang]}</div>
                        <div className="text-xs skin-text-muted truncate">{entry.purpose[lang]}</div>
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 skin-text-muted shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 skin-text-muted shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-2 border-t skin-border space-y-3 text-sm">
                      <p className="skin-text leading-relaxed">{entry.purpose[lang]}</p>

                      <div>
                        <div className="text-xs font-bold skin-text mb-1.5">
                          {isAr ? 'خطوات الاستخدام:' : 'How to use:'}
                        </div>
                        <ol className="list-decimal list-inside space-y-1 text-xs skin-text-muted">
                          {entry.steps[lang].map((step, sIdx) => (
                            <li key={sIdx}>{step}</li>
                          ))}
                        </ol>
                      </div>

                      <div className="rounded-lg border skin-border skin-bg-surface-alt p-3">
                        <div className="text-xs font-bold skin-accent-text mb-1 flex items-center gap-1.5">
                          <Stethoscope className="w-3.5 h-3.5" />
                          <span>
                            {isAr ? 'مثال حالة حقيقية: ' : 'Real Case Example: '}
                            {entry.caseTitle[lang]}
                          </span>
                        </div>
                        <p className="text-xs skin-text leading-relaxed">{entry.caseExample[lang]}</p>
                      </div>

                      <div className="flex justify-end no-print">
                        <button
                          type="button"
                          onClick={() => onNavigate(entry.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium skin-accent-bg hover:opacity-90 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{isAr ? 'افتح الشاشة الآن' : 'Open Screen'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="skin-bg-surface border skin-border rounded-xl p-8 text-center text-sm skin-text-muted">
                {isAr ? 'لا توجد نتائج مطابقة للبحث.' : 'No matching manual entries found.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: 4 End-to-End Cases */}
      {tab === 'cases' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {END_TO_END_CASES.map((c) => (
            <div key={c.id} className="skin-bg-surface border skin-border rounded-xl p-5 space-y-3 break-inside-avoid">
              <div>
                <h2 className="text-base font-bold skin-text">{c.title[lang]}</h2>
                <p className="text-xs skin-text-muted mt-0.5">{c.profile[lang]}</p>
              </div>
              <div className="space-y-2">
                {c.steps.map((s, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-2 rounded-lg border skin-border skin-bg-surface-alt p-2.5 text-xs"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-md skin-accent-bg font-bold font-mono-num flex items-center justify-center shrink-0 text-[11px]">
                        {i + 1}
                      </span>
                      <span className="skin-text leading-relaxed">{s.action[lang]}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(s.screenId)}
                      className="text-[11px] font-medium skin-accent-text hover:underline shrink-0 cursor-pointer no-print"
                    >
                      {isAr ? 'فتح' : 'Open'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Trial Edition (5 Patients) */}
      {tab === 'trial' && (
        <div className="skin-bg-surface border skin-border rounded-xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg skin-accent-bg flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold skin-text">
                {isAr
                  ? 'نعم — يمكن عمل نسخة تجريبية منفصلة لـ 5 مرضى فقط بجانب النسخة الأصلية'
                  : 'Yes — A Separate 5-Patient Trial Edition Is 100% Possible'}
              </h2>
              <p className="text-sm skin-text-muted mt-1 leading-relaxed">
                {isAr
                  ? 'البرنامج يدعم بالفعل تحديد حد أقصى للمرضى داخل الخادم (max_patients). لذلك يمكن تجهيز نسخة تجريبية مستقلة تماماً (Setup EXE / Portable ZIP منفصل) لا تؤثر نهائياً على النسخة الأصلية أو بياناتها.'
                  : 'The server already enforces max_patients on patient creation. We can ship a separate Trial build (standalone Setup EXE / Portable ZIP) completely isolated from the full edition.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            {[
              {
                ar: 'مجلد وقاعدة بيانات SQLite منفصلان تماماً عن النسخة الأصلية.',
                en: 'Dedicated folder and separate SQLite database isolated from the full edition.',
              },
              {
                ar: 'حد صلب 5 مرضى فقط يُفرض داخل الخادم (لا يمكن إضافة المريض السادس).',
                en: 'Hard server-side cap of 5 patients (blocks adding a 6th patient).',
              },
              {
                ar: 'متابعة كاملة 100% للمرضى الخمسة: زيارات، تحاليل، خطط، SOAP، صور، وتقارير.',
                en: 'Full follow-up for those 5 patients: visits, labs, plans, SOAP, photos, and reports.',
              },
              {
                ar: 'شارة واضحة بعدّاد «نسخة تجريبية: X من 5 مرضى» وإمكانية الترقية دون فقدان البيانات.',
                en: 'Clear counter badge ("Trial: X / 5 patients") with lossless upgrade to full edition.',
              },
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2 p-3 rounded-lg border skin-border skin-bg-surface-alt text-xs skin-text">
                <CheckCircle2 className="w-4 h-4 skin-accent-text shrink-0 mt-0.5" />
                <span>{item[lang]}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
