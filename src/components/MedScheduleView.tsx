import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Plus, Trash2, Printer, AlertTriangle, RefreshCw } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';
import {
  buildDailyMedSchedule,
  type SchedulableItem,
  type TimingSlot,
} from '../../shared/medScheduler.ts';

interface MedScheduleViewProps {
  lang: Lang;
  selectedPatient: PatientRecord | null;
}

const SLOTS: Array<{ id: TimingSlot; ar: string; en: string; timeAr: string; timeEn: string; accent: string }> = [
  { id: 'fasting', ar: 'على الريق (قبل الإفطار)', en: 'Fasting (Pre-Breakfast)', timeAr: '6:30 – 7:00 ص', timeEn: '6:30 – 7:00 AM', accent: 'border-s-4 border-s-amber-500' },
  { id: 'breakfast', ar: 'مع الإفطار', en: 'With Breakfast', timeAr: '8:00 ص', timeEn: '8:00 AM', accent: 'border-s-4 border-s-orange-500' },
  { id: 'lunch', ar: 'مع الغداء (الوجبة الرئيسية)', en: 'With Lunch (Main Meal)', timeAr: '2:00 م', timeEn: '2:00 PM', accent: 'border-s-4 border-s-teal-600' },
  { id: 'dinner', ar: 'مع العشاء / مساءً', en: 'With Dinner / Evening', timeAr: '8:00 م', timeEn: '8:00 PM', accent: 'border-s-4 border-s-indigo-500' },
  { id: 'bedtime', ar: 'قبل النوم', en: 'At Bedtime', timeAr: '10:30 م', timeEn: '10:30 PM', accent: 'border-s-4 border-s-slate-600' },
];

export const MedScheduleView: React.FC<MedScheduleViewProps> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [items, setItems] = useState<SchedulableItem[]>([
    { name: 'Levothyroxine', dose: '50 mcg', kind: 'medication' },
    { name: 'Iron', dose: '65 mg', kind: 'supplement' },
    { name: 'Calcium', dose: '500 mg', kind: 'supplement' },
    { name: 'Vitamin D3', dose: '2000 IU', kind: 'supplement' },
    { name: 'Magnesium', dose: '300 mg', kind: 'supplement' },
  ]);
  const [loading, setLoading] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDose, setNewDose] = useState('');
  const [newKind, setNewKind] = useState<'medication' | 'supplement'>('supplement');

  const loadFromPatient = async () => {
    if (!selectedPatient) return;
    setLoading(true);
    try {
      const res = await apiFetch<{
        medications: Array<{ product_name: string; dosage?: string }>;
        supplements: Array<{ product_name: string; dosage?: string }>;
      }>(`/api/medications/${encodeURIComponent(selectedPatient.id)}`);

      const pulled: SchedulableItem[] = [
        ...(Array.isArray(res?.medications) ? res.medications : []).map((m) => ({
          name: m.product_name,
          dose: m.dosage || '',
          kind: 'medication' as const,
        })),
        ...(Array.isArray(res?.supplements) ? res.supplements : []).map((s) => ({
          name: s.product_name,
          dose: s.dosage || '',
          kind: 'supplement' as const,
        })),
      ];
      if (pulled.length > 0) setItems(pulled);
    } catch {
      // Keep current list on error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedPatient) {
      loadFromPatient();
    }
  }, [selectedPatient?.id]);

  const { schedule, conflicts } = useMemo(() => buildDailyMedSchedule(items), [items]);

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    setItems((prev) => [...prev, { name: trimmed, dose: newDose.trim(), kind: newKind }]);
    setNewName('');
    setNewDose('');
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <Clock className="w-4 h-4 skin-accent-text" />
          <span>
            {isAr
              ? 'جدول مواعيد الأدوية والمكملات اليومي الذكي'
              : 'Daily Medication & Supplement Timing Scheduler'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {selectedPatient && (
            <button
              type="button"
              onClick={loadFromPatient}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border skin-border skin-bg-surface-alt skin-text text-xs font-medium cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{isAr ? 'تحديث من ملف المريض' : 'Sync from Patient'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة الجدول A4' : 'Print Chart A4'}</span>
          </button>
        </div>
      </div>

      {/* Quick Add Form */}
      <form
        onSubmit={addItem}
        className="no-print grid grid-cols-1 sm:grid-cols-12 gap-2 skin-bg-surface border skin-border rounded-lg p-3"
      >
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={isAr ? 'اسم الدواء أو المكمل (مثال: Zinc, Metformin, حديد)' : 'Medication or supplement name'}
          className="sm:col-span-5 px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
        />
        <input
          type="text"
          value={newDose}
          onChange={(e) => setNewDose(e.target.value)}
          placeholder={isAr ? 'الجرعة (مثال: 500 mg)' : 'Dose (e.g., 500 mg)'}
          className="sm:col-span-3 px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
        />
        <select
          value={newKind}
          onChange={(e) => setNewKind(e.target.value as 'medication' | 'supplement')}
          className="sm:col-span-2 px-2 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
        >
          <option value="supplement">{isAr ? 'مكمل غذائي' : 'Supplement'}</option>
          <option value="medication">{isAr ? 'دواء' : 'Medication'}</option>
        </select>
        <button
          type="submit"
          className="sm:col-span-2 flex items-center justify-center gap-1 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isAr ? 'إضافة للجدول' : 'Add Item'}</span>
        </button>
      </form>

      {/* Active Items Chips */}
      <div className="no-print flex flex-wrap gap-1.5">
        {items.map((it, idx) => (
          <span
            key={`${it.name}-${idx}`}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border skin-border skin-bg-surface text-xs skin-text"
          >
            <span className="font-semibold">{it.name}</span>
            {it.dose && <span className="skin-text-subtle font-mono-num">({it.dose})</span>}
            <button
              type="button"
              onClick={() => removeItem(idx)}
              className="text-rose-500 hover:text-rose-700 cursor-pointer"
              aria-label={isAr ? 'حذف' : 'Remove'}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>

      {/* White Paper A4 5-Slot Chart */}
      <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isAr ? 'جدول مواعيد الأدوية والمكملات اليومي' : 'Daily Medication & Supplement Timing Chart'}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {selectedPatient
                ? `${isAr ? 'اسم الحالة:' : 'Patient:'} ${selectedPatient.full_name}`
                : isAr
                  ? 'نموذج إرشادي عام للمريض'
                  : 'General patient guidance chart'}
            </p>
          </div>
          <div className="text-xs text-slate-600 font-mono-num">{new Date().toISOString().slice(0, 10)}</div>
        </div>

        {conflicts.length > 0 && (
          <div className="space-y-2">
            {conflicts.map((c, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2 rounded border p-2.5 text-xs ${
                  c.severity === 'high'
                    ? 'bg-rose-50 border-rose-300 text-rose-900'
                    : 'bg-amber-50 border-amber-300 text-amber-900'
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-medium">{isAr ? c.messageAr : c.messageEn}</span>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-3">
          {SLOTS.map((slot) => {
            const entries = schedule.filter((s) => s.slot === slot.id);
            return (
              <div key={slot.id} className={`border border-slate-200 rounded-md p-3 ${slot.accent}`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="text-xs font-bold text-slate-900">{isAr ? slot.ar : slot.en}</div>
                  <div className="text-[11px] font-mono-num text-slate-500">{isAr ? slot.timeAr : slot.timeEn}</div>
                </div>
                {entries.length === 0 ? (
                  <div className="text-[11px] text-slate-400">{isAr ? '— لا توجد بنود في هذا الموعد' : '— No items scheduled'}</div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {entries.map((e, i) => (
                      <div key={`${e.name}-${i}`} className="py-1.5 flex flex-wrap items-baseline justify-between gap-2">
                        <div className="text-xs">
                          <span className="font-bold text-slate-900">{e.name}</span>
                          {e.dose && <span className="text-slate-600 font-mono-num mx-1.5">({e.dose})</span>}
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                            {e.kind === 'medication'
                              ? isAr ? 'دواء' : 'Med'
                              : isAr ? 'مكمل' : 'Supp'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600">{isAr ? e.reasonAr : e.reasonEn}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-500">
          {isAr
            ? 'تنبيه: هذا الجدول لتنظيم التوقيت وتجنب تعارض الامتصاص فقط، ولا يُعد بديلاً عن تعليمات الطبيب أو الصيدلي.'
            : 'Disclaimer: This chart optimizes dosing separation for absorption only and does not replace prescriber or pharmacist instructions.'}
        </div>
      </div>
    </div>
  );
};
