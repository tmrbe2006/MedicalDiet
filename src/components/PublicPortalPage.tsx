import React, { useEffect, useState } from 'react';
import { CalendarDays, Scale, Ticket, Utensils, Phone, AlertCircle } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';

interface PublicPortalData {
  clinic: { name: string; phone: string; address: string };
  patient: { fullName: string; currentWeightKg: number; targetWeightKg: number | null; nextAppointment: string | null };
  weeklyPlan: {
    title: string;
    targetKcal: number;
    notes: string;
    days: Array<{
      dayLabel?: string;
      meals?: Array<{ slot?: string; name?: string; title?: string; kcal?: number }>;
    }>;
  } | null;
  activePackage: {
    packageName: string;
    totalSessions: number;
    usedSessions: number;
    remainingSessions: number;
    expiryDate: string;
  } | null;
  expiresAt: string;
}

export const PublicPortalPage: React.FC<{ token: string; lang: Lang }> = ({ token, lang }) => {
  const isAr = lang === 'ar';
  const [data, setData] = useState<PublicPortalData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(`/api/public/portal/${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('expired');
        return (await res.json()) as PublicPortalData;
      })
      .then((json) => setData(json))
      .catch(() => setError(true));
  }, [token]);

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 text-center space-y-2 shadow-sm">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <h1 className="text-base font-bold text-slate-900">
            {isAr ? 'انتهت صلاحية الرابط أو تم إيقافه' : 'This portal link has expired or been revoked'}
          </h1>
          <p className="text-xs text-slate-600">
            {isAr ? 'يرجى التواصل مع العيادة للحصول على بطاقة متابعة جديدة.' : 'Please contact your clinic for a fresh QR link.'}
          </p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 text-xs text-slate-500">
        {isAr ? 'جاري تحميل بطاقة المتابعة...' : 'Loading your follow-up card...'}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-6" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="text-xs font-bold text-teal-700">{data.clinic.name}</div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">{data.patient.fullName}</h1>
          {data.clinic.phone && (
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 mt-1 font-mono-num">
              <Phone className="w-3.5 h-3.5" />
              <span>{data.clinic.phone}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Scale className="w-4 h-4 text-teal-600" />
              <span>{isAr ? 'الوزن الحالي / المستهدف' : 'Weight / Target'}</span>
            </div>
            <div className="text-lg font-bold font-mono-num text-slate-900 mt-1">
              {data.patient.currentWeightKg} kg
              {data.patient.targetWeightKg ? ` → ${data.patient.targetWeightKg} kg` : ''}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <CalendarDays className="w-4 h-4 text-indigo-600" />
              <span>{isAr ? 'الموعد القادم' : 'Next Appointment'}</span>
            </div>
            <div className="text-lg font-bold font-mono-num text-slate-900 mt-1">
              {data.patient.nextAppointment || (isAr ? 'غير محدد' : 'Not scheduled')}
            </div>
          </div>
        </div>

        {data.activePackage && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Ticket className="w-4 h-4 text-emerald-600" />
                <span>{data.activePackage.packageName}</span>
              </div>
              <div className="text-xs text-slate-500 mt-1 font-mono-num">
                {isAr ? 'تنتهي في:' : 'Expires:'} {data.activePackage.expiryDate}
              </div>
            </div>
            <div className="text-end font-mono-num">
              <div className="text-2xl font-bold text-emerald-700">{data.activePackage.remainingSessions}</div>
              <div className="text-[11px] text-slate-500">{isAr ? 'جلسات متبقية' : 'left'}</div>
            </div>
          </div>
        )}

        {data.weeklyPlan && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Utensils className="w-4 h-4 text-teal-600" />
                <span>{data.weeklyPlan.title}</span>
              </div>
              <span className="text-xs font-mono-num font-bold text-teal-700">{data.weeklyPlan.targetKcal} kcal</span>
            </div>
            {data.weeklyPlan.notes && <p className="text-xs text-slate-600">{data.weeklyPlan.notes}</p>}
            {Array.isArray(data.weeklyPlan.days) && data.weeklyPlan.days.length > 0 && (
              <div className="space-y-2">
                {data.weeklyPlan.days.slice(0, 7).map((d, idx) => (
                  <div key={idx} className="border border-slate-200 rounded-lg p-3 text-xs">
                    <div className="font-bold text-slate-800 mb-1">
                      {d.dayLabel || `${isAr ? 'اليوم' : 'Day'} ${idx + 1}`}
                    </div>
                    {Array.isArray(d.meals) && d.meals.length > 0 && (
                      <div className="space-y-1 text-slate-700">
                        {d.meals.map((m, mi) => (
                          <div key={mi} className="flex justify-between gap-2">
                            <span>{m.title || m.name || m.slot}</span>
                            {m.kcal ? <span className="font-mono-num text-slate-500">{m.kcal} kcal</span> : null}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="text-center text-[11px] text-slate-500 font-mono-num pb-4">
          {isAr ? 'بطاقة قراءة فقط صالحة حتى' : 'Read-only card valid until'} {data.expiresAt.slice(0, 10)}
        </div>
      </div>
    </div>
  );
};
