import React, { useCallback, useEffect, useState } from 'react';
import { Target, Plus, Trash2, Printer } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface GoalRow {
  id: string;
  patientId: string;
  title: string;
  targetLabel: string;
  daysDone: number[];
  weekStart: string;
}

const DAY_LABELS_AR = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];
const DAY_LABELS_EN = ['S', 'S', 'M', 'T', 'W', 'T', 'F'];

const QUICK_HABITS = [
  { ar: 'شرب 2.5 لتر ماء', en: 'Drink 2.5 L water', target: '2.5 L' },
  { ar: 'المشي 8000 خطوة', en: 'Walk 8,000 steps', target: '8k' },
  { ar: '3 حصص خضار يومياً', en: '3 veggie servings', target: '3x' },
  { ar: 'نوم 7+ ساعات', en: 'Sleep 7+ hours', target: '7h' },
  { ar: 'تغطية هدف البروتين', en: 'Hit protein target', target: '100%' },
];

export const PatientGoalsView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [rows, setRows] = useState<GoalRow[]>([]);
  const [title, setTitle] = useState('');
  const [targetLabel, setTargetLabel] = useState('');

  const loadGoals = useCallback(async () => {
    if (!selectedPatient?.id) {
      setRows([]);
      return;
    }
    try {
      const res = await apiFetch<GoalRow[]>(`/api/goals?patientId=${encodeURIComponent(selectedPatient.id)}`);
      setRows(Array.isArray(res) ? res : []);
    } catch {
      setRows([]);
    }
  }, [selectedPatient?.id]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const addGoal = async (goalTitle: string, goalTarget: string) => {
    if (!selectedPatient?.id || !goalTitle.trim()) return;
    await apiFetch('/api/goals', {
      method: 'POST',
      body: JSON.stringify({ patientId: selectedPatient.id, title: goalTitle.trim(), targetLabel: goalTarget.trim() }),
    });
    setTitle('');
    setTargetLabel('');
    loadGoals();
  };

  const toggleDay = async (id: string, dayIndex: number) => {
    await apiFetch(`/api/goals/${encodeURIComponent(id)}/toggle`, {
      method: 'PUT',
      body: JSON.stringify({ dayIndex }),
    });
    loadGoals();
  };

  const deleteGoal = async (id: string) => {
    await apiFetch(`/api/goals/${encodeURIComponent(id)}`, { method: 'DELETE' });
    loadGoals();
  };

  const totalChecks = rows.reduce((s, r) => s + r.daysDone.filter(Boolean).length, 0);
  const maxChecks = rows.length * 7;
  const pct = maxChecks > 0 ? Math.round((totalChecks / maxChecks) * 100) : 0;
  const labels = isAr ? DAY_LABELS_AR : DAY_LABELS_EN;

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <Target className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'متابعة الأهداف والعادات السلوكية الأسبوعية' : 'Weekly Behavioral Goals & Habit Tracker'}</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isAr ? 'طباعة البطاقة A4' : 'Print Card A4'}</span>
        </button>
      </div>

      {!selectedPatient ? (
        <div className="skin-bg-surface border skin-border rounded-lg p-10 text-center text-xs skin-text-subtle">
          {isAr ? 'اختر مريضاً من الشريط العلوي لتتبع أهدافه الأسبوعية.' : 'Select a patient to track weekly behavioral habits.'}
        </div>
      ) : (
        <>
          <div className="no-print flex flex-wrap gap-1.5">
            {QUICK_HABITS.map((h) => (
              <button
                key={h.en}
                type="button"
                onClick={() => addGoal(isAr ? h.ar : h.en, h.target)}
                className="px-2.5 py-1 rounded border skin-border skin-bg-surface skin-text text-[11px] font-medium cursor-pointer"
              >
                + {isAr ? h.ar : h.en}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addGoal(title, targetLabel);
            }}
            className="no-print grid grid-cols-1 sm:grid-cols-12 gap-2 skin-bg-surface border skin-border rounded-lg p-3 text-xs"
          >
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isAr ? 'عادة أو هدف جديد...' : 'New habit or goal...'}
              className="sm:col-span-7 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
              required
            />
            <input
              type="text"
              value={targetLabel}
              onChange={(e) => setTargetLabel(e.target.value)}
              placeholder={isAr ? 'الهدف اليومي (مثال: 30 دقيقة)' : 'Daily target'}
              className="sm:col-span-3 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
            />
            <button
              type="submit"
              className="sm:col-span-2 flex items-center justify-center gap-1 px-3 py-1.5 rounded-md skin-accent-bg font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'إضافة' : 'Add'}</span>
            </button>
          </form>

          <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-4 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {isAr ? 'بطاقة الإنجاز والعادات الأسبوعية' : 'Weekly Habit Checklist'}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">{selectedPatient.full_name}</p>
              </div>
              <div className="text-end font-mono-num">
                <div className="text-2xl font-bold text-emerald-700">{pct}%</div>
                <div className="text-[11px] text-slate-500">{totalChecks} / {maxChecks}</div>
              </div>
            </div>

            {rows.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                {isAr ? 'أضف عادات من الأزرار السريعة بالأعلى لبدء المتابعة.' : 'Add habits above to start weekly tracking.'}
              </div>
            ) : (
              <table className="w-full text-xs border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 py-2 px-2 text-start">{isAr ? 'العادة / الهدف' : 'Habit / Goal'}</th>
                    {labels.map((l, i) => (
                      <th key={i} className="border border-slate-300 py-2 px-2 text-center w-9">{l}</th>
                    ))}
                    <th className="border border-slate-300 py-2 px-2 text-center w-14">%</th>
                    <th className="no-print border border-slate-300 py-2 px-2 text-center w-10" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const done = r.daysDone.filter(Boolean).length;
                    return (
                      <tr key={r.id}>
                        <td className="border border-slate-300 py-2 px-2 font-semibold">
                          {r.title}
                          {r.targetLabel && <span className="text-slate-500 font-normal mx-1.5">({r.targetLabel})</span>}
                        </td>
                        {r.daysDone.map((val, di) => (
                          <td key={di} className="border border-slate-300 py-1.5 px-1 text-center">
                            <button
                              type="button"
                              onClick={() => toggleDay(r.id, di)}
                              className={`w-6 h-6 rounded text-xs font-bold cursor-pointer border ${
                                val ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-white text-slate-300 border-slate-300'
                              }`}
                            >
                              {val ? '✓' : ''}
                            </button>
                          </td>
                        ))}
                        <td className="border border-slate-300 py-2 px-2 text-center font-mono-num font-bold text-slate-800">
                          {Math.round((done / 7) * 100)}%
                        </td>
                        <td className="no-print border border-slate-300 py-2 px-2 text-center">
                          <button type="button" onClick={() => deleteGoal(r.id)} className="text-rose-600 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
};
