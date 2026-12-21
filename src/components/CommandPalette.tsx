import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Search, Users, Compass, X } from 'lucide-react';
import { UI_LABELS, type Lang } from '../../shared/i18n.ts';
import type { NavSection, PatientRecord } from '../types.ts';

export const CommandPalette: React.FC<{
  lang: Lang;
  open: boolean;
  onClose: () => void;
  patients: PatientRecord[];
  allowedScreens: NavSection[];
  onNavigate: (nav: NavSection) => void;
  onSelectPatient: (id: string) => void;
}> = ({ lang, open, onClose, patients, allowedScreens, onNavigate, onSelectPatient }) => {
  const isAr = lang === 'ar';
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const q = query.trim().toLowerCase();

  const matchedScreens = useMemo(() => {
    return allowedScreens
      .filter((id) => {
        if (!q) return true;
        const lbl = UI_LABELS.nav[id];
        return (
          lbl.ar.toLowerCase().includes(q) ||
          lbl.en.toLowerCase().includes(q) ||
          id.toLowerCase().includes(q)
        );
      })
      .slice(0, q ? 12 : 8);
  }, [allowedScreens, q]);

  const matchedPatients = useMemo(() => {
    return patients
      .filter((p) => {
        if (!q) return true;
        return (
          p.full_name.toLowerCase().includes(q) ||
          p.patient_code.toLowerCase().includes(q) ||
          (p.current_diseases || '').toLowerCase().includes(q)
        );
      })
      .slice(0, q ? 10 : 5);
  }, [patients, q]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 bg-black/50 backdrop-blur-[1px] px-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border skin-border skin-bg-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-3.5 py-3 border-b skin-border">
          <Search className="w-4 h-4 skin-accent-text shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? 'ابحث عن شاشة أو مريض أو مرض... (ESC للإغلاق)'
                : 'Search screens, patients, or conditions... (ESC to close)'
            }
            className="flex-1 bg-transparent outline-none text-sm skin-text"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded skin-text-subtle hover:skin-text cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          {matchedScreens.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-semibold skin-text-subtle flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                <span>{isAr ? 'الشاشات والأدوات' : 'Screens & Tools'}</span>
              </div>
              <div className="space-y-0.5">
                {matchedScreens.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onNavigate(id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs skin-text hover:skin-bg-surface-alt cursor-pointer text-start"
                  >
                    <span className="font-medium">{UI_LABELS.nav[id][lang]}</span>
                    <span className="text-[10px] skin-text-subtle">{isAr ? UI_LABELS.nav[id].en : UI_LABELS.nav[id].ar}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedPatients.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[11px] font-semibold skin-text-subtle flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>{isAr ? 'ملفات المرضى' : 'Patients'}</span>
              </div>
              <div className="space-y-0.5">
                {matchedPatients.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSelectPatient(p.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs skin-text hover:skin-bg-surface-alt cursor-pointer text-start"
                  >
                    <div>
                      <div className="font-medium">{p.full_name}</div>
                      {p.current_diseases && (
                        <div className="text-[10px] skin-text-subtle truncate max-w-[300px]">{p.current_diseases}</div>
                      )}
                    </div>
                    <span className="text-[11px] font-mono-num skin-accent-text shrink-0">{p.patient_code}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedScreens.length === 0 && matchedPatients.length === 0 && (
            <div className="py-10 text-center text-xs skin-text-subtle">
              {isAr ? 'لا توجد نتائج مطابقة.' : 'No matching results found.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
