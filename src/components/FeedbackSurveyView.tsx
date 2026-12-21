import React, { useCallback, useEffect, useState } from 'react';
import { Star, Plus, Trash2, Printer } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface FeedbackItem {
  id: string;
  patientName: string;
  ratingStars: number;
  npsScore: number;
  comment: string;
  visitDate: string;
}

interface FeedbackSummary {
  count: number;
  avgStars: number;
  nps: number;
  promoters: number;
  detractors: number;
}

export const FeedbackSurveyView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [summary, setSummary] = useState<FeedbackSummary>({ count: 0, avgStars: 0, nps: 0, promoters: 0, detractors: 0 });
  const [items, setItems] = useState<FeedbackItem[]>([]);

  const [ratingStars, setRatingStars] = useState(5);
  const [npsScore, setNpsScore] = useState(9);
  const [comment, setComment] = useState('');
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().slice(0, 10));

  const loadFeedback = useCallback(async () => {
    try {
      const res = await apiFetch<{ summary: FeedbackSummary; items: FeedbackItem[] }>('/api/feedback');
      if (res?.summary) setSummary(res.summary);
      setItems(Array.isArray(res?.items) ? res.items : []);
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/feedback', {
      method: 'POST',
      body: JSON.stringify({
        patientId: selectedPatient?.id || null,
        ratingStars,
        npsScore,
        comment: comment.trim(),
        visitDate,
      }),
    });
    setComment('');
    loadFeedback();
  };

  const deleteRow = async (id: string) => {
    await apiFetch(`/api/feedback/${encodeURIComponent(id)}`, { method: 'DELETE' });
    loadFeedback();
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <Star className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'استبيان رضا المرضى ومؤشر التوصية (NPS)' : 'Patient Feedback & NPS Satisfaction'}</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isAr ? 'طباعة التقرير A4' : 'Print A4'}</span>
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="skin-bg-surface border skin-border rounded-lg p-4">
          <div className="text-xs skin-text-subtle">{isAr ? 'متوسط التقييم (من 5)' : 'Average Rating'}</div>
          <div className="text-2xl font-bold font-mono-num text-amber-500 mt-1">{summary.avgStars} ★</div>
        </div>
        <div className="skin-bg-surface border skin-border rounded-lg p-4">
          <div className="text-xs skin-text-subtle">{isAr ? 'مؤشر التوصية NPS' : 'Net Promoter Score (NPS)'}</div>
          <div className={`text-2xl font-bold font-mono-num mt-1 ${summary.nps >= 30 ? 'text-emerald-600' : summary.nps >= 0 ? 'skin-text' : 'text-rose-600'}`}>
            {summary.nps}
          </div>
        </div>
        <div className="skin-bg-surface border skin-border rounded-lg p-4">
          <div className="text-xs skin-text-subtle">{isAr ? 'إجمالي الاستجابات' : 'Responses'}</div>
          <div className="text-2xl font-bold font-mono-num skin-text mt-1">{summary.count}</div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={submitFeedback} className="no-print skin-bg-surface border skin-border rounded-lg p-4 space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div className="space-y-1">
            <span className="block skin-text-subtle">{isAr ? 'تقييم الخدمة (1–5 نجوم)' : 'Star Rating (1–5)'}</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRatingStars(n)}
                  className={`w-8 h-8 rounded border cursor-pointer text-sm ${
                    n <= ratingStars ? 'bg-amber-400 text-slate-900 border-amber-500' : 'skin-bg-surface-alt skin-border skin-text-subtle'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
          <label className="space-y-1">
            <span className="block skin-text-subtle">{isAr ? `احتمالية التوصية بالعيادة (0–10): ${npsScore}` : `NPS Score (0–10): ${npsScore}`}</span>
            <input
              type="range"
              min={0}
              max={10}
              value={npsScore}
              onChange={(e) => setNpsScore(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="block skin-text-subtle">{isAr ? 'تاريخ الزيارة' : 'Visit Date'}</span>
            <input
              type="date"
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={isAr ? 'ملاحظات المريض أو اقتراح التحسين...' : 'Patient comment or suggestion...'}
            className="flex-1 min-w-[220px] px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          />
          <button
            type="submit"
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-md skin-accent-bg font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'تسجيل التقييم' : 'Record Feedback'}</span>
          </button>
        </div>
      </form>

      {/* Table */}
      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-5 shadow-sm overflow-x-auto">
        {items.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            {isAr ? 'لا توجد تقييمات مسجلة بعد.' : 'No feedback recorded yet.'}
          </div>
        ) : (
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'التاريخ' : 'Date'}</th>
                <th className="border border-slate-300 py-2 px-2 text-start">{isAr ? 'المريض' : 'Patient'}</th>
                <th className="border border-slate-300 py-2 px-2 text-center">{isAr ? 'النجوم' : 'Stars'}</th>
                <th className="border border-slate-300 py-2 px-2 text-center">NPS</th>
                <th className="border border-slate-300 py-2 px-2 text-start">{isAr ? 'الملاحظة' : 'Comment'}</th>
                <th className="no-print border border-slate-300 py-2 px-2 text-center" />
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id}>
                  <td className="border border-slate-300 py-2 px-2 text-center font-mono-num">{it.visitDate}</td>
                  <td className="border border-slate-300 py-2 px-2 font-semibold">{it.patientName || (isAr ? 'غير مسمّى' : 'Anonymous')}</td>
                  <td className="border border-slate-300 py-2 px-2 text-center text-amber-500 font-mono-num">{'★'.repeat(it.ratingStars)}</td>
                  <td className="border border-slate-300 py-2 px-2 text-center font-mono-num font-bold">{it.npsScore}</td>
                  <td className="border border-slate-300 py-2 px-2">{it.comment || '—'}</td>
                  <td className="no-print border border-slate-300 py-2 px-2 text-center">
                    <button type="button" onClick={() => deleteRow(it.id)} className="text-rose-600 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
