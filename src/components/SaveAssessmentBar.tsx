import React, { useEffect, useState, useCallback } from 'react';
import { Save, CheckCircle2, History, Trash2, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

export interface SavedAssessmentDto {
  id: string;
  patientId: string;
  assessmentType: string;
  titleAr: string;
  titleEn: string;
  scoreLabel: string;
  severity: 'emerald' | 'amber' | 'rose' | 'sky' | 'normal';
  summaryAr: string;
  summaryEn: string;
  payload: Record<string, unknown>;
  assessedBy: string;
  assessedDate: string;
  createdAt: string;
}

export interface SaveAssessmentDraft {
  assessmentType: string;
  titleAr: string;
  titleEn: string;
  scoreLabel: string;
  severity: 'emerald' | 'amber' | 'rose' | 'sky' | 'normal';
  summaryAr: string;
  summaryEn: string;
  payload?: Record<string, unknown>;
}

interface Props {
  lang: Lang;
  selectedPatient: PatientRecord | null;
  filterTypes: string[];
  buttonLabelAr?: string;
  buttonLabelEn?: string;
  onBuildDraft: () => SaveAssessmentDraft;
}

const SEV_DOT: Record<string, string> = {
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  sky: 'bg-sky-500',
  normal: 'bg-slate-400',
};

export const SaveAssessmentBar: React.FC<Props> = ({
  lang,
  selectedPatient,
  filterTypes,
  buttonLabelAr,
  buttonLabelEn,
  onBuildDraft,
}) => {
  const isAr = lang === 'ar';
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedAssessmentDto[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const loadHistory = useCallback(async () => {
    if (!selectedPatient) {
      setHistory([]);
      return;
    }
    try {
      const rows = await apiFetch<SavedAssessmentDto[]>(`/api/assessments/${selectedPatient.id}`);
      setHistory(rows.filter((r) => filterTypes.includes(r.assessmentType)));
    } catch {
      setHistory([]);
    }
  }, [selectedPatient?.id, filterTypes.join(',')]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleSave = async () => {
    if (!selectedPatient) {
      setErrorMsg(isAr ? 'اختر مريضاً أولاً من الشريط العلوي لحفظ النتيجة.' : 'Select a patient first to save to their chart.');
      setTimeout(() => setErrorMsg(null), 3000);
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      const draft = onBuildDraft();
      await apiFetch('/api/assessments', {
        method: 'POST',
        body: JSON.stringify({
          patientId: selectedPatient.id,
          ...draft,
        }),
      });
      setSavedMsg(isAr ? 'تم الحفظ في ملف المريض والتقارير ✓' : 'Saved to patient chart & reports ✓');
      await loadHistory();
      setShowHistory(true);
      setTimeout(() => setSavedMsg(null), 3000);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : isAr ? 'تعذّر الحفظ' : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/api/assessments/${id}`, { method: 'DELETE' });
      await loadHistory();
    } catch {
      // ignore
    }
  };

  return (
    <div className="no-print rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-3.5 py-2 rounded-lg text-xs font-bold skin-bg text-white flex items-center gap-1.5 hover:opacity-90 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {saving
              ? isAr ? 'جاري الحفظ...' : 'Saving...'
              : isAr ? buttonLabelAr || 'حفظ النتيجة الحالية في ملف المريض' : buttonLabelEn || 'Save Current Result to Patient Chart'}
          </button>

          {selectedPatient && (
            <button
              type="button"
              onClick={() => setShowHistory((s) => !s)}
              className="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
            >
              <History className="w-3.5 h-3.5" />
              {isAr ? `السجل المحفوظ (${history.length})` : `Saved History (${history.length})`}
              {showHistory ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        <div className="text-xs">
          {savedMsg && (
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {savedMsg}
            </span>
          )}
          {errorMsg && (
            <span className="text-rose-700 dark:text-rose-400 font-semibold flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {errorMsg}
            </span>
          )}
          {!savedMsg && !errorMsg && (
            <span className="text-slate-500">
              {selectedPatient
                ? isAr ? `المريض: ${selectedPatient.full_name}` : `Patient: ${selectedPatient.full_name}`
                : isAr ? 'اختر مريضاً لحفظ السجلات وربطها بالتقرير' : 'Select a patient to save & include in reports'}
            </span>
          )}
        </div>
      </div>

      {showHistory && selectedPatient && (
        <div className="border-t border-slate-200 dark:border-slate-700 pt-2">
          {history.length === 0 ? (
            <p className="text-xs text-slate-500 py-1">{isAr ? 'لا توجد تقييمات محفوظة في هذا القسم بعد.' : 'No saved assessments in this section yet.'}</p>
          ) : (
            <div className="space-y-1.5 max-h-52 overflow-y-auto">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${SEV_DOT[item.severity] || SEV_DOT.normal}`} />
                      <span>{isAr ? item.titleAr : item.titleEn}</span>
                      {item.scoreLabel && (
                        <span className="text-[11px] font-mono text-sky-700 dark:text-sky-400">({item.scoreLabel})</span>
                      )}
                      <span className="text-[10px] text-slate-400 font-normal">{item.assessedDate}</span>
                    </div>
                    {(isAr ? item.summaryAr : item.summaryEn) && (
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2 whitespace-pre-wrap">
                        {isAr ? item.summaryAr : item.summaryEn}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    title={isAr ? 'حذف' : 'Delete'}
                    className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
