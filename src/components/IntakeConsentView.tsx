import React, { useEffect, useState, useCallback } from 'react';
import { FileSignature, Save, Printer, Trash2, CheckCircle2 } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';
import { useClinic } from '../contexts/ClinicContext.tsx';

interface IntakeFormRow {
  id: string;
  form_date: string;
  chief_goal: string;
  meal_pattern: string;
  water_liters: number;
  sleep_hours: number;
  stress_level: number;
  exercise_days: number;
  digestive_issues: string;
  consent_agreed: number;
  signer_name: string;
  guardian_name: string;
  notes: string;
  created_by: string;
}

export const IntakeConsentView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const { clinic } = useClinic();
  const [forms, setForms] = useState<IntakeFormRow[]>([]);
  const [toast, setToast] = useState('');

  const [formDate, setFormDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [chiefGoal, setChiefGoal] = useState('');
  const [mealPattern, setMealPattern] = useState('');
  const [waterLiters, setWaterLiters] = useState(2);
  const [sleepHours, setSleepHours] = useState(7);
  const [stressLevel, setStressLevel] = useState(5);
  const [exerciseDays, setExerciseDays] = useState(2);
  const [digestiveIssues, setDigestiveIssues] = useState('');
  const [consentAgreed, setConsentAgreed] = useState(true);
  const [signerName, setSignerName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [notes, setNotes] = useState('');

  const loadForms = useCallback(async () => {
    if (!selectedPatient) {
      setForms([]);
      return;
    }
    try {
      const list = await apiFetch<IntakeFormRow[]>(`/api/intake-forms/${selectedPatient.id}`);
      setForms(Array.isArray(list) ? list : []);
    } catch {
      setForms([]);
    }
  }, [selectedPatient]);

  useEffect(() => {
    loadForms();
    if (selectedPatient) {
      setSignerName(selectedPatient.full_name);
    }
  }, [loadForms, selectedPatient]);

  const handleSave = async () => {
    if (!selectedPatient) return;
    await apiFetch('/api/intake-forms', {
      method: 'POST',
      body: JSON.stringify({
        patientId: selectedPatient.id,
        formDate,
        chiefGoal,
        mealPattern,
        waterLiters: Number(waterLiters) || 0,
        sleepHours: Number(sleepHours) || 0,
        stressLevel: Number(stressLevel) || 5,
        exerciseDays: Number(exerciseDays) || 0,
        digestiveIssues,
        consentAgreed,
        signerName,
        guardianName,
        notes,
      }),
    });
    setToast(isAr ? 'تم حفظ الاستمارة والموافقة بنجاح' : 'Intake & consent form saved');
    setTimeout(() => setToast(''), 2500);
    loadForms();
  };

  const handleLoad = (f: IntakeFormRow) => {
    setFormDate(f.form_date);
    setChiefGoal(f.chief_goal);
    setMealPattern(f.meal_pattern);
    setWaterLiters(f.water_liters);
    setSleepHours(f.sleep_hours);
    setStressLevel(f.stress_level);
    setExerciseDays(f.exercise_days);
    setDigestiveIssues(f.digestive_issues);
    setConsentAgreed(Boolean(f.consent_agreed));
    setSignerName(f.signer_name);
    setGuardianName(f.guardian_name);
    setNotes(f.notes);
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/intake-forms/${id}`, { method: 'DELETE' });
    loadForms();
  };

  if (!selectedPatient) {
    return (
      <div className="skin-bg-surface border skin-border rounded-lg p-8 text-center text-sm skin-text-subtle">
        {isAr ? 'اختر مريضاً أولاً من الشريط العلوي لفتح استبيان ما قبل الزيارة والموافقة المستنيرة.' : 'Select a patient first to complete the intake and informed consent form.'}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <FileSignature className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'استبيان ما قبل الزيارة والموافقة المستنيرة' : 'Pre-Visit Intake & Informed Consent'}</span>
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
            <span>{isAr ? 'حفظ الاستمارة' : 'Save Form'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border skin-border text-xs font-medium skin-text cursor-pointer hover:skin-bg-surface-alt"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isAr ? 'طباعة للتوقيع A4' : 'Print A4'}</span>
          </button>
        </div>
      </div>

      {/* Input form */}
      <div className="no-print grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 skin-bg-surface border skin-border rounded-lg p-4 text-xs">
        <div>
          <label className="text-[11px] skin-text-subtle">{isAr ? 'تاريخ الاستمارة' : 'Form Date'}</label>
          <input type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
        </div>
        <div>
          <label className="text-[11px] skin-text-subtle">{isAr ? 'شرب الماء (لتر/يوم)' : 'Water Intake (L/d)'}</label>
          <input type="number" step="0.25" value={waterLiters} onChange={(e) => setWaterLiters(Number(e.target.value))} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
        </div>
        <div>
          <label className="text-[11px] skin-text-subtle">{isAr ? 'ساعات النوم اليومية' : 'Sleep Hours/night'}</label>
          <input type="number" step="0.5" value={sleepHours} onChange={(e) => setSleepHours(Number(e.target.value))} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
        </div>
        <div>
          <label className="text-[11px] skin-text-subtle">{isAr ? 'أيام التمرين أسبوعياً' : 'Exercise Days/wk'}</label>
          <input type="number" min={0} max={7} value={exerciseDays} onChange={(e) => setExerciseDays(Number(e.target.value))} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
        </div>
        <div className="md:col-span-2">
          <label className="text-[11px] skin-text-subtle">{isAr ? 'الهدف الرئيسي من المتابعة' : 'Chief Nutrition Goal'}</label>
          <textarea rows={2} value={chiefGoal} onChange={(e) => setChiefGoal(e.target.value)} placeholder={isAr ? 'إنقاص وزن، ضبط سكر، بناء عضلات...' : 'Weight loss, glycemic control...'} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
        </div>
        <div className="md:col-span-2">
          <label className="text-[11px] skin-text-subtle">{isAr ? 'نمط الوجبات اليومي المعتاد' : 'Typical Meal Pattern'}</label>
          <textarea rows={2} value={mealPattern} onChange={(e) => setMealPattern(e.target.value)} placeholder={isAr ? 'عدد الوجبات، الأوقات، تناول الطعام ليلاً...' : 'Number of meals, timing, snacking...'} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
        </div>
        <div className="md:col-span-2">
          <label className="text-[11px] skin-text-subtle">{isAr ? 'أعراض هضمية (انتفاخ/إمساك/ارتجاع)' : 'Digestive Issues'}</label>
          <input value={digestiveIssues} onChange={(e) => setDigestiveIssues(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
        </div>
        <div>
          <label className="text-[11px] skin-text-subtle">{isAr ? 'مستوى التوتر (1–10)' : 'Stress Level (1–10)'}</label>
          <input type="number" min={1} max={10} value={stressLevel} onChange={(e) => setStressLevel(Number(e.target.value))} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
        </div>
        <div>
          <label className="text-[11px] skin-text-subtle">{isAr ? 'اسم الموقّع / المريض' : 'Signer Name'}</label>
          <input value={signerName} onChange={(e) => setSignerName(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
        </div>
        <div className="md:col-span-2">
          <label className="text-[11px] skin-text-subtle">{isAr ? 'ولي الأمر (في حال القاصرين — اختياري)' : 'Guardian Name (optional for minors)'}</label>
          <input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
        </div>
        <div className="md:col-span-2 flex items-end pb-1">
          <label className="flex items-center gap-2 text-xs skin-text cursor-pointer">
            <input type="checkbox" checked={consentAgreed} onChange={(e) => setConsentAgreed(e.target.checked)} className="w-4 h-4" />
            <span>{isAr ? 'أقر بموافقتي المستنيرة على التقييم والمتابعة الغذائية.' : 'I agree to the informed consent for nutritional assessment.'}</span>
          </label>
        </div>
      </div>

      {/* Crisp White Paper A4 Printable Consent Form */}
      <article className="bg-white text-slate-900 border border-slate-300 rounded-xl p-6 max-w-4xl mx-auto space-y-4">
        <header className="flex items-center justify-between border-b-2 border-slate-800 pb-3">
          <div className="flex items-center gap-3">
            {clinic.logoDataUrl && (
              <img src={clinic.logoDataUrl} alt="" className="w-11 h-11 rounded object-contain border border-slate-200" />
            )}
            <div>
              <div className="text-xs font-semibold text-slate-500">{clinic.clinicName || 'Medical Diet Calculator Pro'}</div>
              <h1 className="text-lg font-extrabold text-slate-900">
                {isAr ? 'استمارة تقييم ما قبل الزيارة والموافقة المستنيرة' : 'Pre-Visit Nutrition Intake & Informed Consent Form'}
              </h1>
            </div>
          </div>
          <div className="text-xs text-slate-600 font-mono-num">{formDate}</div>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs border border-slate-200 rounded p-3 bg-slate-50">
          <div><span className="text-slate-500">{isAr ? 'الاسم:' : 'Name:'}</span> <strong>{selectedPatient.full_name}</strong></div>
          <div><span className="text-slate-500">{isAr ? 'الكود:' : 'Code:'}</span> <strong className="font-mono-num">{selectedPatient.patient_code}</strong></div>
          <div><span className="text-slate-500">{isAr ? 'الوزن:' : 'Weight:'}</span> <strong className="font-mono-num">{selectedPatient.current_weight_kg} kg</strong></div>
          <div><span className="text-slate-500">{isAr ? 'الطول:' : 'Height:'}</span> <strong className="font-mono-num">{selectedPatient.height_cm} cm</strong></div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="border border-slate-200 rounded p-2.5">
            <div className="font-bold text-slate-700 mb-1">{isAr ? 'الهدف الرئيسي:' : 'Chief Goal:'}</div>
            <div className="text-slate-900 min-h-[2rem]">{chiefGoal || '—'}</div>
          </div>
          <div className="border border-slate-200 rounded p-2.5">
            <div className="font-bold text-slate-700 mb-1">{isAr ? 'نمط الوجبات اليومي:' : 'Meal Pattern:'}</div>
            <div className="text-slate-900 min-h-[2rem]">{mealPattern || '—'}</div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 text-xs text-center">
          <div className="border border-slate-200 rounded p-2"><div className="text-slate-500">{isAr ? 'الماء' : 'Water'}</div><div className="font-bold font-mono-num">{waterLiters} L/d</div></div>
          <div className="border border-slate-200 rounded p-2"><div className="text-slate-500">{isAr ? 'النوم' : 'Sleep'}</div><div className="font-bold font-mono-num">{sleepHours} h</div></div>
          <div className="border border-slate-200 rounded p-2"><div className="text-slate-500">{isAr ? 'التوتر' : 'Stress'}</div><div className="font-bold font-mono-num">{stressLevel}/10</div></div>
          <div className="border border-slate-200 rounded p-2"><div className="text-slate-500">{isAr ? 'الرياضة' : 'Exercise'}</div><div className="font-bold font-mono-num">{exerciseDays} d/wk</div></div>
        </div>

        {digestiveIssues && (
          <div className="border border-slate-200 rounded p-2.5 text-xs">
            <strong>{isAr ? 'أعراض هضمية:' : 'Digestive Issues:'}</strong> {digestiveIssues}
          </div>
        )}

        <section className="border border-slate-300 rounded-lg p-4 bg-slate-50 text-xs text-slate-800 leading-relaxed space-y-1.5">
          <div className="font-bold text-slate-900">{isAr ? 'نص الموافقة المستنيرة:' : 'Informed Consent Declaration:'}</div>
          <p>
            {isAr
              ? 'أقرّ بأن المعلومات الطبية والغذائية المقدّمة أعلاه صحيحة حسب علمي، وأوافق على تلقي التقييم والتخطيط الغذائي لدى الأخصائي المختص. أدرك أن الخطة الغذائية أداة مساندة ولا تُعد بديلاً عن التشخيص الطبي أو الأدوية الموصوفة من الطبيب المعالج، كما ألتزم بإبلاغ العيادة بأي حساسية غذائية أو تغيّر صحي طارئ.'
              : 'I confirm that the medical and dietary information provided above is accurate to the best of my knowledge, and I consent to nutrition assessment and counseling. I understand that nutrition plans support medical care and do not replace physician diagnosis or prescribed medications.'}
          </p>
          <div className="font-semibold pt-1">
            {consentAgreed ? (isAr ? '☑ تم الإقرار والموافقة' : '☑ Consent Confirmed') : (isAr ? '☐ قيد المراجعة' : '☐ Pending Confirmation')}
          </div>
        </section>

        <div className="grid grid-cols-2 gap-8 pt-6 text-xs text-slate-700">
          <div className="border-t border-slate-400 pt-2">
            <div><strong>{isAr ? 'توقيع المريض / ولي الأمر:' : 'Patient / Guardian Signature:'}</strong></div>
            <div className="mt-1 text-slate-600">{signerName}{guardianName ? ` (${guardianName})` : ''}</div>
          </div>
          <div className="border-t border-slate-400 pt-2">
            <div><strong>{isAr ? 'توقيع أخصائي التغذية:' : 'Clinician Signature:'}</strong></div>
            <div className="mt-1 text-slate-600">{clinic.clinicName || ''}</div>
          </div>
        </div>
      </article>

      {/* Saved forms history */}
      {forms.length > 0 && (
        <div className="no-print skin-bg-surface border skin-border rounded-lg p-3 space-y-2">
          <div className="text-xs font-bold skin-text">{isAr ? 'الاستمارات المحفوظة للمريض' : 'Saved Intake Forms'}</div>
          <div className="divide-y skin-border">
            {forms.map((f) => (
              <div key={f.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono-num font-semibold skin-text">{f.form_date}</span>
                  <span className="skin-text-subtle ms-2">{f.chief_goal || (isAr ? 'بدون هدف مسجل' : 'No goal')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => handleLoad(f)} className="px-2 py-1 rounded border skin-border skin-accent-text cursor-pointer">
                    {isAr ? 'عرض / طباعة' : 'Load'}
                  </button>
                  <button type="button" onClick={() => handleDelete(f.id)} className="text-rose-500 cursor-pointer">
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
