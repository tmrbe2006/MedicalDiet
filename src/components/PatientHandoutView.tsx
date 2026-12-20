import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, MessageCircle, Copy, Check, QrCode, ShoppingCart, Calendar } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord, SessionUser } from '../types.ts';
import { buildWeeklyGroceryList } from '../../shared/clinicalPhase5.ts';
import { useClinic } from '../contexts/ClinicContext.tsx';
import { apiFetch } from '../api.ts';

interface Props {
  lang: Lang;
  user: SessionUser;
  selectedPatient: PatientRecord | null;
  initialKcal: number;
}

export const PatientHandoutView: React.FC<Props> = ({ lang, user, selectedPatient, initialKcal }) => {
  const isAr = lang === 'ar';
  const { clinic } = useClinic();
  const [phone, setPhone] = useState('');
  const [customTips, setCustomTips] = useState(
    isAr
      ? 'اشرب 2–3 لتر ماء يومياً · التزم بمواعيد الوجبات · المشي 30 دقيقة معظم أيام الأسبوع.'
      : 'Drink 2–3 L water daily · Keep consistent meal times · Walk 30 min most days.',
  );
  const [latestPlan, setLatestPlan] = useState<Record<string, unknown> | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!selectedPatient) {
      setLatestPlan(null);
      return;
    }
    apiFetch<Array<Record<string, unknown>>>(`/api/meal-plans?patientId=${selectedPatient.id}`)
      .then((plans) => setLatestPlan(plans[0] || null))
      .catch(() => setLatestPlan(null));
  }, [selectedPatient?.id]);

  const targetKcal = Number(latestPlan?.target_kcal) || initialKcal || 1800;
  const proteinG = Math.round((targetKcal * 0.25) / 4);
  const carbsG = Math.round((targetKcal * 0.45) / 4);
  const fatG = Math.round((targetKcal * 0.3) / 9);
  const grocery = useMemo(() => buildWeeklyGroceryList(targetKcal, 7), [targetKcal]);

  const mealsSummary = useMemo(() => {
    const arr = (latestPlan?.meals as Array<Record<string, unknown>>) || [];
    return arr.slice(0, 6).map((m) => ({
      name: String(m.meal_name || m.slot || ''),
      items: ((m.items as Array<Record<string, unknown>>) || [])
        .map((it) => `${isAr ? it.food_name_ar || it.food_name_en : it.food_name_en || it.food_name_ar} (${it.quantity_g}g)`)
        .join(' · '),
    }));
  }, [latestPlan, isAr]);

  const shareMessage = useMemo(() => {
    const lines: string[] = [];
    lines.push(`${clinic.clinicName || 'Medical Diet Calculator Pro'}`);
    if (selectedPatient) lines.push(`${isAr ? 'الاسم:' : 'Patient:'} ${selectedPatient.full_name}`);
    lines.push(`${isAr ? 'الهدف اليومي:' : 'Daily Target:'} ${targetKcal} kcal (P ${proteinG}g | C ${carbsG}g | F ${fatG}g)`);
    if (selectedPatient?.next_appointment) {
      lines.push(`${isAr ? 'موعد المتابعة القادم:' : 'Next Visit:'} ${selectedPatient.next_appointment}`);
    }
    if (mealsSummary.length > 0) {
      lines.push('');
      lines.push(isAr ? 'ملخص الوجبات:' : 'Meal Plan Summary:');
      mealsSummary.forEach((m) => lines.push(`• ${m.name}: ${m.items || '—'}`));
    }
    lines.push('');
    lines.push(`${isAr ? 'إرشادات:' : 'Tips:'} ${customTips}`);
    if (clinic.phone) lines.push(`${isAr ? 'للتواصل:' : 'Contact:'} ${clinic.phone}`);
    return lines.join('\n');
  }, [clinic, selectedPatient, targetKcal, proteinG, carbsG, fatG, mealsSummary, customTips, isAr]);

  useEffect(() => {
    QRCode.toDataURL(shareMessage.slice(0, 900), { width: 156, margin: 1, color: { dark: '#0f172a', light: '#ffffff' } })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [shareMessage]);

  const cleanPhone = phone.replace(/[^\d]/g, '');
  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(shareMessage)}`
    : `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls bar (hidden on print) */}
      <div className="no-print skin-bg-surface border skin-border rounded-xl p-4 flex flex-wrap items-end gap-3 text-xs">
        <div className="min-w-[180px]">
          <label className="block skin-text-subtle mb-1">{isAr ? 'رقم واتساب المريض (بكود الدولة)' : 'WhatsApp Phone (with country code)'}</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="2010XXXXXXXX" dir="ltr" className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
        </div>
        <div className="flex-1 min-w-[220px]">
          <label className="block skin-text-subtle mb-1">{isAr ? 'إرشادات يومية سريعة للمريض' : 'Quick Patient Tips'}</label>
          <input value={customTips} onChange={(e) => setCustomTips(e.target.value)} className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
        </div>
        <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text font-medium cursor-pointer">
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ الرسالة' : 'Copy Text')}
        </button>
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-emerald-600 text-white font-semibold hover:bg-emerald-700">
          <MessageCircle className="w-3.5 h-3.5" />
          {isAr ? 'إرسال عبر واتساب' : 'Send via WhatsApp'}
        </a>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded skin-accent-bg font-semibold cursor-pointer">
          <Printer className="w-3.5 h-3.5" />
          {isAr ? 'طباعة بطاقة A4' : 'Print A4 Card'}
        </button>
      </div>

      {/* Single-page pure-white Patient Handout Card */}
      <div className="bg-white text-slate-900 border border-slate-300 rounded-xl p-6 sm:p-8 shadow-sm max-w-4xl mx-auto space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
          <div className="flex items-center gap-3">
            {clinic.logoDataUrl && <img src={clinic.logoDataUrl} alt="" className="h-14 w-auto object-contain" />}
            <div>
              <h2 className="text-xl font-bold text-slate-900">{clinic.clinicName || 'Medical Diet Calculator Pro'}</h2>
              <p className="text-xs text-slate-600">{user.fullName}{user.qualifications ? ` · ${user.qualifications}` : ''}</p>
              {clinic.phone && <p className="text-[11px] text-slate-500 font-mono-num" dir="ltr">{clinic.phone}</p>}
            </div>
          </div>
          <div className="text-end text-xs">
            <div className="font-bold text-base text-slate-900">{selectedPatient?.full_name || (isAr ? 'بطاقة المريض اليومية' : 'Patient Daily Card')}</div>
            {selectedPatient?.patient_code && <div className="font-mono-num text-slate-500">{selectedPatient.patient_code}</div>}
            {selectedPatient?.next_appointment && (
              <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 border border-slate-300 rounded text-slate-700 font-medium">
                <Calendar className="w-3 h-3" /> {isAr ? 'المتابعة القادمة:' : 'Next Visit:'} {selectedPatient.next_appointment}
              </div>
            )}
          </div>
        </div>

        {/* Daily Targets */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="border border-slate-300 rounded-lg p-3">
            <div className="text-[11px] text-slate-500">{isAr ? 'السعرات اليومية' : 'Daily Calories'}</div>
            <div className="text-xl font-extrabold font-mono-num">{targetKcal} kcal</div>
          </div>
          <div className="border border-slate-300 rounded-lg p-3">
            <div className="text-[11px] text-slate-500">{isAr ? 'البروتين' : 'Protein'}</div>
            <div className="text-xl font-extrabold font-mono-num">{proteinG} g</div>
          </div>
          <div className="border border-slate-300 rounded-lg p-3">
            <div className="text-[11px] text-slate-500">{isAr ? 'الكربوهيدرات' : 'Carbs'}</div>
            <div className="text-xl font-extrabold font-mono-num">{carbsG} g</div>
          </div>
          <div className="border border-slate-300 rounded-lg p-3">
            <div className="text-[11px] text-slate-500">{isAr ? 'الدهون الصحية' : 'Healthy Fat'}</div>
            <div className="text-xl font-extrabold font-mono-num">{fatG} g</div>
          </div>
        </div>

        {/* Meal Summary */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1">
            {isAr ? 'خطة الوجبات اليومية' : 'Daily Meal Plan'}
          </h3>
          {mealsSummary.length === 0 ? (
            <p className="text-xs text-slate-500">{isAr ? 'لا توجد خطة وجبات محفوظة لهذا المريض بعد — صمّم خطة في «مصمم الخطط الغذائية».' : 'No saved meal plan yet for this patient.'}</p>
          ) : (
            <table className="w-full text-xs border border-slate-300">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-2 border border-slate-300 text-start w-32">{isAr ? 'الوجبة' : 'Meal'}</th>
                  <th className="p-2 border border-slate-300 text-start">{isAr ? 'المكونات والكميات' : 'Foods & Portions'}</th>
                </tr>
              </thead>
              <tbody>
                {mealsSummary.map((m, i) => (
                  <tr key={i}>
                    <td className="p-2 border border-slate-300 font-semibold">{m.name}</td>
                    <td className="p-2 border border-slate-300">{m.items || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Grocery list + QR */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
          <div className="sm:col-span-8 space-y-2">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1 flex items-center gap-1.5">
              <ShoppingCart className="w-4 h-4" /> {isAr ? 'قائمة المشتريات الأسبوعية المقترحة' : 'Suggested Weekly Grocery List'}
            </h3>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {grocery.slice(0, 12).map((g, i) => (
                <div key={i} className="flex items-center justify-between border border-slate-200 rounded px-2 py-1">
                  <span>☐ {isAr ? g.nameAr : g.nameEn}</span>
                  <span className="font-mono-num text-slate-600">{g.qty}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="sm:col-span-4 border border-slate-300 rounded-lg p-3 text-center space-y-1.5">
            <div className="text-[11px] font-bold text-slate-800 flex items-center justify-center gap-1">
              <QrCode className="w-3.5 h-3.5" /> {isAr ? 'امسح الكود لحفظ خطتك' : 'Scan to Save Summary'}
            </div>
            {qrDataUrl && <img src={qrDataUrl} alt="Patient Summary QR" className="w-32 h-32 mx-auto" />}
            <div className="text-[10px] text-slate-500">{isAr ? 'ملخص الخطة والموعد على هاتفك' : 'Your plan & appointment on mobile'}</div>
          </div>
        </div>

        {/* Tips */}
        <div className="border-t border-slate-200 pt-3 text-xs text-slate-700 leading-relaxed">
          <strong>{isAr ? 'إرشادات يومية مهمة:' : 'Important Daily Tips:'}</strong> {customTips}
        </div>
      </div>
    </div>
  );
};
