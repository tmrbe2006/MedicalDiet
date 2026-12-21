import React, { useEffect, useState, useCallback } from 'react';
import { FilePlus2, Save, Printer, Trash2, CheckCircle2 } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';
import { useClinic } from '../contexts/ClinicContext.tsx';

interface ReferralRow {
  id: string;
  letter_date: string;
  specialty_ar: string;
  specialty_en: string;
  doctor_name: string;
  urgency: 'routine' | 'soon' | 'urgent';
  reason: string;
  summary_notes: string;
  created_by: string;
}

const SPECIALTIES = [
  { ar: 'غدد صماء وسكري', en: 'Endocrinology & Diabetes' },
  { ar: 'القلب والأوعية الدموية', en: 'Cardiology' },
  { ar: 'أمراض الكلى', en: 'Nephrology' },
  { ar: 'الجهاز الهضمي والكبد', en: 'Gastroenterology & Hepatology' },
  { ar: 'جراحات السمنة والمناظير', en: 'Bariatric Surgery' },
  { ar: 'الطب النفسي واضطرابات الأكل', en: 'Psychiatry / Eating Disorders' },
  { ar: 'النساء والتوليد', en: 'Obstetrics & Gynecology' },
  { ar: 'طب الأطفال', en: 'Pediatrics' },
];

export const ReferralLettersView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const { clinic } = useClinic();
  const [history, setHistory] = useState<ReferralRow[]>([]);
  const [toast, setToast] = useState('');

  const [letterDate, setLetterDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [specIdx, setSpecIdx] = useState(0);
  const [doctorName, setDoctorName] = useState('');
  const [urgency, setUrgency] = useState<'routine' | 'soon' | 'urgent'>('routine');
  const [reason, setReason] = useState('');
  const [summaryNotes, setSummaryNotes] = useState('');

  const loadData = useCallback(async () => {
    if (!selectedPatient) {
      setHistory([]);
      return;
    }
    try {
      const list = await apiFetch<ReferralRow[]>(`/api/referrals/${selectedPatient.id}`);
      setHistory(Array.isArray(list) ? list : []);
    } catch {
      setHistory([]);
    }
  }, [selectedPatient]);

  useEffect(() => {
    loadData();
    if (selectedPatient) {
      const bmi = selectedPatient.bmi ? `${selectedPatient.bmi} kg/m²` : '—';
      setSummaryNotes(
        isAr
          ? `الوزن الحالي: ${selectedPatient.current_weight_kg} كجم | الطول: ${selectedPatient.height_cm} سم | BMI: ${bmi}\nالأمراض المزمنة: ${selectedPatient.current_diseases || 'غير مسجل'}\nالأدوية الحالية: ${selectedPatient.medications_summary || 'غير مسجل'}\nالحساسية الغذائية: ${selectedPatient.food_allergies || 'لا يوجد'}`
          : `Weight: ${selectedPatient.current_weight_kg} kg | Height: ${selectedPatient.height_cm} cm | BMI: ${bmi}\nConditions: ${selectedPatient.current_diseases || 'None'}\nMedications: ${selectedPatient.medications_summary || 'None'}\nAllergies: ${selectedPatient.food_allergies || 'None'}`,
      );
    }
  }, [loadData, selectedPatient, isAr]);

  const handleSave = async () => {
    if (!selectedPatient) return;
    const sp = SPECIALTIES[specIdx] || SPECIALTIES[0];
    await apiFetch('/api/referrals', {
      method: 'POST',
      body: JSON.stringify({
        patientId: selectedPatient.id,
        letterDate,
        specialtyAr: sp.ar,
        specialtyEn: sp.en,
        doctorName,
        urgency,
        reason,
        summaryNotes,
      }),
    });
    setToast(isAr ? 'تم حفظ خطاب التحويل الطبي' : 'Referral letter saved');
    setTimeout(() => setToast(''), 2500);
    loadData();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/referrals/${id}`, { method: 'DELETE' });
    loadData();
  };

  if (!selectedPatient) {
    return (
      <div className="skin-bg-surface border skin-border rounded-lg p-8 text-center text-sm skin-text-subtle">
        {isAr ? 'اختر مريضاً أولاً من الشريط العلوي لإنشاء خطاب تحويل طبي رسمي.' : 'Select a patient first to create a physician referral letter.'}
      </div>
    );
  }

  const sp = SPECIALTIES[specIdx] || SPECIALTIES[0];
  const urgencyLabel = {
    routine: isAr ? 'روتيني' : 'Routine',
    soon: isAr ? 'خلال أسبوعين' : 'Soon',
    urgent: isAr ? 'عاجل' : 'Urgent',
  }[urgency];

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <FilePlus2 className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'خطاب التحويل الطبي الرسمي (Referral Letter)' : 'Physician Referral Letters'}</span>
        </div>
        <div className="flex items-center gap-2">
          {toast && (
            <span className="text-xs text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> {toast}
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isAr ? 'حفظ الخطاب' : 'Save Letter'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border skin-border text-xs font-medium skin-text cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة رسمية A4' : 'Print A4'}</span>
          </button>
        </div>
      </div>

      {/* Form controls */}
      <div className="no-print grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 skin-bg-surface border skin-border rounded-lg p-4 text-xs">
        <div>
          <label className="text-[11px] skin-text-subtle">{isAr ? 'التاريخ' : 'Date'}</label>
          <input type="date" value={letterDate} onChange={(e) => setLetterDate(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
        </div>
        <div>
          <label className="text-[11px] skin-text-subtle">{isAr ? 'التخصص المحال إليه' : 'Target Specialty'}</label>
          <select value={specIdx} onChange={(e) => setSpecIdx(Number(e.target.value))} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
            {SPECIALTIES.map((s, i) => (
              <option key={i} value={i}>{isAr ? s.ar : s.en}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[11px] skin-text-subtle">{isAr ? 'اسم الطبيب (اختياري)' : 'Physician Name'}</label>
          <input value={doctorName} onChange={(e) => setDoctorName(e.target.value)} placeholder={isAr ? 'د. ...' : 'Dr. ...'} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
        </div>
        <div>
          <label className="text-[11px] skin-text-subtle">{isAr ? 'درجة الأولوية' : 'Urgency'}</label>
          <select value={urgency} onChange={(e) => setUrgency(e.target.value as 'routine' | 'soon' | 'urgent')} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
            <option value="routine">{isAr ? 'روتيني' : 'Routine'}</option>
            <option value="soon">{isAr ? 'خلال أسبوعين' : 'Soon'}</option>
            <option value="urgent">{isAr ? 'عاجل' : 'Urgent'}</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="text-[11px] skin-text-subtle">{isAr ? 'سبب التحويل الطبي' : 'Reason for Referral'}</label>
          <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={isAr ? 'مثال: تقييم ارتفاع HbA1c ومراجعة الجرعة الدوائية...' : 'e.g. Evaluate elevated HbA1c and medication adjustment...'} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
        </div>
        <div className="md:col-span-2">
          <label className="text-[11px] skin-text-subtle">{isAr ? 'ملخص الحالة والتحاليل والأدوية' : 'Clinical Summary'}</label>
          <textarea rows={3} value={summaryNotes} onChange={(e) => setSummaryNotes(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
        </div>
      </div>

      {/* Crisp White Paper A4 Letter */}
      <article className="bg-white text-slate-900 border border-slate-300 rounded-xl p-8 max-w-4xl mx-auto space-y-5 shadow-sm">
        <header className="flex items-start justify-between border-b-2 border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            {clinic.logoDataUrl && (
              <img src={clinic.logoDataUrl} alt="" className="w-12 h-12 rounded object-contain border border-slate-200" />
            )}
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">{clinic.clinicName || 'Medical Diet Calculator Pro'}</h1>
              <div className="text-xs text-slate-600">{clinic.address || ''} {clinic.phone ? `· ${clinic.phone}` : ''}</div>
            </div>
          </div>
          <div className="text-end text-xs text-slate-600">
            <div className="font-bold text-slate-900">{isAr ? 'خطاب تحويل طبي' : 'Medical Referral Letter'}</div>
            <div className="font-mono-num">{letterDate}</div>
            <div className={`font-semibold mt-0.5 ${urgency === 'urgent' ? 'text-rose-700' : 'text-slate-700'}`}>
              {isAr ? `الأولوية: ${urgencyLabel}` : `Priority: ${urgencyLabel}`}
            </div>
          </div>
        </header>

        <div className="text-sm text-slate-800 space-y-2 leading-relaxed">
          <p>
            <strong>{isAr ? 'إلى السيد / السيدة الطبيب المختص في:' : 'To:'}</strong>{' '}
            {isAr ? sp.ar : sp.en} {doctorName ? `— ${doctorName}` : ''}
          </p>
          <p>
            {isAr ? 'تحية طيبة وبعد، نحيل إليكم المريض/ة الموضحة بياناته/ها أدناه للتقييم الطبي المتخصص:' : 'Dear Colleague, please find the clinical referral summary for the patient below:'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
          <div><span className="text-slate-500">{isAr ? 'الاسم:' : 'Patient:'}</span> <strong>{selectedPatient.full_name}</strong></div>
          <div><span className="text-slate-500">{isAr ? 'العمر:' : 'Age:'}</span> <strong className="font-mono-num">{selectedPatient.age_years}</strong></div>
          <div><span className="text-slate-500">{isAr ? 'الوزن:' : 'Weight:'}</span> <strong className="font-mono-num">{selectedPatient.current_weight_kg} kg</strong></div>
          <div><span className="text-slate-500">{isAr ? 'الكود:' : 'ID:'}</span> <strong className="font-mono-num">{selectedPatient.patient_code}</strong></div>
        </div>

        <section className="space-y-1.5 text-sm">
          <h2 className="font-bold text-slate-900 border-b border-slate-200 pb-1">{isAr ? 'سبب الإحالة:' : 'Reason for Referral:'}</h2>
          <p className="text-slate-800 whitespace-pre-line leading-relaxed">{reason || '—'}</p>
        </section>

        <section className="space-y-1.5 text-sm">
          <h2 className="font-bold text-slate-900 border-b border-slate-200 pb-1">{isAr ? 'الملخص السريري والتغذوي:' : 'Clinical & Nutritional Summary:'}</h2>
          <p className="text-slate-800 whitespace-pre-line leading-relaxed">{summaryNotes || '—'}</p>
        </section>

        <div className="pt-8 flex items-end justify-between text-xs text-slate-700">
          <div>
            <div>{isAr ? 'مع خالص الشكر والتقدير،' : 'Sincerely,'}</div>
            <div className="font-bold text-slate-900 mt-1">{clinic.clinicName || ''}</div>
          </div>
          <div className="border-t border-slate-500 pt-2 w-56 text-center">
            {isAr ? 'التوقيع والختم' : 'Signature & Stamp'}
          </div>
        </div>
      </article>

      {history.length > 0 && (
        <div className="no-print skin-bg-surface border skin-border rounded-lg p-3 space-y-2">
          <div className="text-xs font-bold skin-text">{isAr ? 'خطابات التحويل السابقة' : 'Saved Referral Letters'}</div>
          <div className="divide-y skin-border">
            {history.map((r) => (
              <div key={r.id} className="py-2 flex items-center justify-between text-xs gap-2">
                <div>
                  <span className="font-mono-num font-semibold skin-text">{r.letter_date}</span>
                  <span className="skin-text-muted ms-2">{isAr ? r.specialty_ar : r.specialty_en}</span>
                  {r.doctor_name && <span className="skin-text-subtle ms-2">({r.doctor_name})</span>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLetterDate(r.letter_date);
                      setDoctorName(r.doctor_name);
                      setUrgency(r.urgency);
                      setReason(r.reason);
                      setSummaryNotes(r.summary_notes);
                    }}
                    className="px-2 py-1 rounded border skin-border skin-accent-text cursor-pointer"
                  >
                    {isAr ? 'فتح' : 'Load'}
                  </button>
                  <button type="button" onClick={() => handleDelete(r.id)} className="text-rose-500 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
