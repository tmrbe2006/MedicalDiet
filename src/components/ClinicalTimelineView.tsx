import React, { useEffect, useMemo, useState } from 'react';
import { History, Printer } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface TimelineEvent {
  id: string;
  type: 'visit' | 'lab' | 'inbody' | 'soap' | 'package' | string;
  date: string;
  title: string;
  detail: string;
}

const TYPE_META: Record<string, { ar: string; en: string; badge: string }> = {
  visit: { ar: 'زيارة متابعة', en: 'Visit', badge: 'bg-teal-100 text-teal-800' },
  lab: { ar: 'تحليل مخبري', en: 'Lab', badge: 'bg-indigo-100 text-indigo-800' },
  inbody: { ar: 'قياس InBody', en: 'InBody', badge: 'bg-sky-100 text-sky-800' },
  soap: { ar: 'ملاحظة SOAP', en: 'SOAP Note', badge: 'bg-amber-100 text-amber-800' },
  package: { ar: 'باقة متابعة', en: 'Package', badge: 'bg-emerald-100 text-emerald-800' },
};

export const ClinicalTimelineView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [filterType, setFilterType] = useState<string>('all');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedPatient?.id) {
      setEvents([]);
      return;
    }
    setLoading(true);
    apiFetch<{ events: TimelineEvent[] }>(`/api/patients/${encodeURIComponent(selectedPatient.id)}/timeline`)
      .then((res) => setEvents(Array.isArray(res?.events) ? res.events : []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, [selectedPatient?.id]);

  const visible = useMemo(
    () => (filterType === 'all' ? events : events.filter((e) => e.type === filterType)),
    [events, filterType],
  );

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <History className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'الخط الزمني السريري الشامل للمريض' : 'Unified Patient Clinical Timeline'}</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
          >
            <option value="all">{isAr ? 'كل الأحداث' : 'All Events'}</option>
            {Object.entries(TYPE_META).map(([k, v]) => (
              <option key={k} value={k}>{isAr ? v.ar : v.en}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة السجل A4' : 'Print A4'}</span>
          </button>
        </div>
      </div>

      {!selectedPatient ? (
        <div className="skin-bg-surface border skin-border rounded-lg p-10 text-center text-xs skin-text-subtle">
          {isAr ? 'اختر مريضاً من الشريط العلوي لاستعراض خطه الزمني الكامل.' : 'Select a patient to view their unified clinical timeline.'}
        </div>
      ) : (
        <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-300 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{selectedPatient.full_name}</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {isAr ? 'السجل الزمني الموحّد للزيارات والتحاليل والقياسات والملاحظات' : 'Unified chronological history of visits, labs, scans, notes & packages'}
              </p>
            </div>
            <div className="text-xs font-mono-num text-slate-600">
              {visible.length} {isAr ? 'حدث' : 'events'}
            </div>
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">{isAr ? 'جاري التحميل...' : 'Loading...'}</div>
          ) : visible.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              {isAr ? 'لا توجد سجلات مطابقة لهذا المريض بعد.' : 'No timeline events recorded yet.'}
            </div>
          ) : (
            <div className="relative border-s-2 border-slate-200 ps-4 space-y-3 ms-2">
              {visible.map((ev) => {
                const meta = TYPE_META[ev.type] || { ar: ev.type, en: ev.type, badge: 'bg-slate-100 text-slate-700' };
                return (
                  <div key={ev.id} className="relative border border-slate-200 rounded-md p-3">
                    <span className="absolute -start-[23px] top-4 w-3 h-3 rounded-full bg-teal-600 border-2 border-white" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${meta.badge}`}>
                          {isAr ? meta.ar : meta.en}
                        </span>
                        <span className="text-xs font-bold text-slate-900">{ev.title}</span>
                      </div>
                      <span className="text-[11px] font-mono-num text-slate-500">{ev.date}</span>
                    </div>
                    {ev.detail && <div className="text-[11px] text-slate-600 mt-1">{ev.detail}</div>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
