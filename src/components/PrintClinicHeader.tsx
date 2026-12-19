import React from 'react';
import type { Lang } from '../../shared/i18n.ts';
import type { SessionUser } from '../types.ts';
import { useClinic } from '../contexts/ClinicContext.tsx';

export function PrintClinicHeader({
  lang,
  user,
  screenTitle,
}: {
  lang: Lang;
  user: SessionUser;
  screenTitle: string;
}) {
  const { clinic } = useClinic();
  const isAr = lang === 'ar';
  const today = new Date().toLocaleString(isAr ? 'ar-EG' : 'en-US');

  return (
    <div className="print-only mb-4 pb-3 border-b-2 border-slate-800 text-slate-900">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          {clinic.logoDataUrl && (
            <img
              src={clinic.logoDataUrl}
              alt={clinic.clinicName}
              className="w-16 h-16 object-contain rounded border border-slate-200 p-0.5 bg-white"
            />
          )}
          <div>
            <div className="text-lg font-bold text-slate-900 leading-tight">{clinic.clinicName}</div>
            {clinic.subtitle && <div className="text-xs text-slate-600 mt-0.5">{clinic.subtitle}</div>}
            <div className="text-[11px] text-slate-600 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
              {clinic.phone && <span>{isAr ? 'هاتف:' : 'Tel:'} {clinic.phone}</span>}
              {clinic.email && <span>{clinic.email}</span>}
              {clinic.website && <span>{clinic.website}</span>}
              {clinic.licenseNo && <span>{isAr ? 'ترخيص:' : 'Lic:'} {clinic.licenseNo}</span>}
            </div>
            {clinic.address && <div className="text-[11px] text-slate-500 mt-0.5">{clinic.address}</div>}
          </div>
        </div>
        <div className={`text-[11px] text-slate-600 shrink-0 ${isAr ? 'text-left' : 'text-right'}`}>
          <div className="text-sm font-semibold text-slate-900">{screenTitle}</div>
          <div>{user.fullName}</div>
          {user.qualifications && <div className="text-slate-500">{user.qualifications}</div>}
          <div className="mt-1 font-mono-num">{today}</div>
        </div>
      </div>
    </div>
  );
}
