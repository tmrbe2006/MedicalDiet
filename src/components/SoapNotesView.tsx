import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Plus, Trash2, Printer, Sparkles } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface SoapNoteRow {
  id: string;
  patientId: string;
  patientName: string;
  visitDate: string;
  title: string;
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  authorName: string;
}

const TEMPLATES = [
  {
    id: 'weight_followup',
    ar: 'متابعة نزول وزن',
    en: 'Weight-Loss Follow-up',
    sAr: 'المريض يلتزم بالخطة بنسبة جيدة، يشكو من جوع مسائي بسيط، نوم ~6.5 ساعة.',
    sEn: 'Good plan adherence; mild evening hunger; sleep ~6.5 hrs/night.',
    oAr: 'الوزن: ___ كجم | محيط الخصر: ___ سم | الالتزام: ___%',
    oEn: 'Weight: ___ kg | Waist: ___ cm | Adherence: ___%',
    aAr: 'تحسن تدريجي ومتوافق مع المعدل الآمن (0.5–1 كجم/أسبوع).',
    aEn: 'Steady progress within safe range (0.5–1 kg/week).',
    pAr: 'تثبيت السعرات الحالية، رفع البروتين في وجبة العشاء، شرب 2.5 لتر ماء، متابعة بعد أسبوعين.',
    pEn: 'Maintain target kcal, shift protein higher at dinner, hydrate 2.5 L/day, follow up in 2 weeks.',
  },
  {
    id: 'diabetes',
    ar: 'متابعة سكري ومقاومة إنسولين',
    en: 'Diabetes / Insulin Resistance',
    sAr: 'استقرار قراءات الصائم، انخفاض نوبات الخمول بعد الغداء.',
    sEn: 'Stable fasting readings; fewer post-lunch energy crashes.',
    oAr: 'HbA1c: ___% | سكر صائم: ___ mg/dL | الوزن: ___ كجم',
    oEn: 'HbA1c: ___% | FBG: ___ mg/dL | Weight: ___ kg',
    aAr: 'استجابة جيدة لتنظيم الكربوهيدرات والألياف.',
    aEn: 'Positive response to glycemic-load & fiber pacing.',
    pAr: 'توزيع النشويات المعقدة على الوجبات، المشي 15 دقيقة بعد الغداء والعشاء، إعادة HbA1c بعد 3 أشهر.',
    pEn: 'Pace complex carbs evenly, 15-min post-meal walk, repeat HbA1c in 3 months.',
  },
  {
    id: 'initial',
    ar: 'تقييم أولي شامل',
    en: 'Initial Nutrition Assessment',
    sAr: 'الهدف الرئيسي: ___ | التاريخ المرضي والحساسية: ___ | عادات النوم والنشاط: ___',
    sEn: 'Primary goal: ___ | PMH & allergies: ___ | Sleep & activity: ___',
    oAr: 'الطول: ___ سم | الوزن: ___ كجم | BMI: ___ | تحاليل مرفقة: ___',
    oEn: 'Height: ___ cm | Weight: ___ kg | BMI: ___ | Baseline labs: ___',
    aAr: 'حالة غذائية مبدئية تتطلب تعديل السعرات وجودة البروتين والألياف.',
    aEn: 'Baseline status requiring calibrated deficit, protein floor, and fiber intake.',
    pAr: 'بدء الخطة الأسبوعية الأولى، طلب التحاليل الناقصة، مراجعة بعد 14 يوماً.',
    pEn: 'Initiate week-1 meal plan, order missing labs, review in 14 days.',
  },
];

export const SoapNotesView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
  patients: PatientRecord[];
}> = ({ lang, selectedPatient, patients }) => {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<SoapNoteRow[]>([]);
  const [patientId, setPatientId] = useState(selectedPatient?.id || '');
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [title, setTitle] = useState('');
  const [subjective, setSubjective] = useState('');
  const [objective, setObjective] = useState('');
  const [assessment, setAssessment] = useState('');
  const [plan, setPlan] = useState('');
  const [activeNote, setActiveNote] = useState<SoapNoteRow | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (selectedPatient?.id) setPatientId(selectedPatient.id);
  }, [selectedPatient?.id]);

  const loadNotes = useCallback(async () => {
    try {
      const qs = selectedPatient?.id ? `?patientId=${encodeURIComponent(selectedPatient.id)}` : '';
      const res = await apiFetch<SoapNoteRow[]>(`/api/soap-notes${qs}`);
      const list = Array.isArray(res) ? res : [];
      setRows(list);
      setActiveNote(list[0] ?? null);
    } catch {
      setRows([]);
    }
  }, [selectedPatient?.id]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const applyTemplate = (tplId: string) => {
    const t = TEMPLATES.find((x) => x.id === tplId);
    if (!t) return;
    setTitle(isAr ? t.ar : t.en);
    setSubjective(isAr ? t.sAr : t.sEn);
    setObjective(isAr ? t.oAr : t.oEn);
    setAssessment(isAr ? t.aAr : t.aEn);
    setPlan(isAr ? t.pAr : t.pEn);
  };

  const saveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const targetPt = patientId || selectedPatient?.id || patients[0]?.id;
    if (!targetPt) {
      setError(isAr ? 'اختر مريضاً أولاً.' : 'Select a patient first.');
      return;
    }
    try {
      await apiFetch('/api/soap-notes', {
        method: 'POST',
        body: JSON.stringify({ patientId: targetPt, visitDate, title, subjective, objective, assessment, plan }),
      });
      setTitle('');
      setSubjective('');
      setObjective('');
      setAssessment('');
      setPlan('');
      loadNotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save note');
    }
  };

  const deleteNote = async (id: string) => {
    await apiFetch(`/api/soap-notes/${encodeURIComponent(id)}`, { method: 'DELETE' });
    loadNotes();
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <ClipboardList className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'ملاحظات الزيارة السريرية بنظام SOAP' : 'Structured SOAP Clinical Visit Notes'}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => applyTemplate(t.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border skin-border skin-bg-surface-alt skin-text text-[11px] font-medium cursor-pointer"
            >
              <Sparkles className="w-3 h-3 skin-accent-text" />
              <span>{isAr ? t.ar : t.en}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة الملاحظة A4' : 'Print A4'}</span>
          </button>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={saveNote} className="no-print skin-bg-surface border skin-border rounded-lg p-4 space-y-3 text-xs">
        {error && <div className="text-rose-600 font-semibold">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <select
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          >
            <option value="">{isAr ? 'اختر المريض...' : 'Select patient...'}</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{p.full_name}</option>
            ))}
          </select>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isAr ? 'عنوان الزيارة (مثال: متابعة الأسبوع الرابع)' : 'Visit title'}
            className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          />
          <input
            type="date"
            value={visitDate}
            onChange={(e) => setVisitDate(e.target.value)}
            className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="font-bold skin-text">S — {isAr ? 'شكوى ومعلومات المريض (Subjective)' : 'Subjective'}</span>
            <textarea
              rows={3}
              value={subjective}
              onChange={(e) => setSubjective(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold skin-text">O — {isAr ? 'القياسات والتحاليل (Objective)' : 'Objective'}</span>
            <textarea
              rows={3}
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold skin-text">A — {isAr ? 'التقييم السريري (Assessment)' : 'Assessment'}</span>
            <textarea
              rows={3}
              value={assessment}
              onChange={(e) => setAssessment(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold skin-text">P — {isAr ? 'الخطة العلاجية (Plan)' : 'Plan'}</span>
            <textarea
              rows={3}
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
            />
          </label>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-md skin-accent-bg font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'حفظ ملاحظة SOAP' : 'Save SOAP Note'}</span>
          </button>
        </div>
      </form>

      {/* Saved List */}
      {rows.length > 0 && (
        <div className="no-print flex flex-wrap gap-2">
          {rows.map((r) => (
            <div
              key={r.id}
              onClick={() => setActiveNote(r)}
              className={`cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded border text-xs ${
                activeNote?.id === r.id ? 'skin-accent-bg border-transparent' : 'skin-bg-surface skin-border skin-text'
              }`}
            >
              <span className="font-mono-num font-bold">{r.visitDate}</span>
              <span>{r.title || r.patientName}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteNote(r.id);
                }}
                className="opacity-75 hover:opacity-100 cursor-pointer"
                aria-label={isAr ? 'حذف' : 'Delete'}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Printable A4 Active Note */}
      {activeNote && (
        <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{activeNote.title || (isAr ? 'ملاحظة زيارة سريرية (SOAP)' : 'Clinical SOAP Note')}</h2>
              <p className="text-xs text-slate-600 mt-0.5">{activeNote.patientName}</p>
            </div>
            <div className="text-xs text-slate-600 font-mono-num text-end">
              <div>{activeNote.visitDate}</div>
              <div>{activeNote.authorName}</div>
            </div>
          </div>
          {[
            { k: 'S', label: isAr ? 'شكوى المريض (Subjective)' : 'Subjective', v: activeNote.subjective },
            { k: 'O', label: isAr ? 'القياسات الموضوعية (Objective)' : 'Objective', v: activeNote.objective },
            { k: 'A', label: isAr ? 'التقييم السريري (Assessment)' : 'Assessment', v: activeNote.assessment },
            { k: 'P', label: isAr ? 'الخطة والتوصيات (Plan)' : 'Plan', v: activeNote.plan },
          ].map((sec) => (
            <div key={sec.k} className="border border-slate-200 rounded-md p-3">
              <div className="text-xs font-bold text-teal-800 mb-1">{sec.k} — {sec.label}</div>
              <div className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">{sec.v || '—'}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
