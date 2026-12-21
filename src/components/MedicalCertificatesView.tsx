import React, { useCallback, useEffect, useState } from 'react';
import { FileBadge2, Plus, Trash2, Printer } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';
import { useClinic } from '../contexts/ClinicContext.tsx';

interface CertRow {
  id: string;
  patientId: string;
  patientName: string;
  certType: string;
  recipient: string;
  issueDate: string;
  subject: string;
  body: string;
  issuedBy: string;
}

const TEMPLATES = [
  {
    type: 'attendance',
    ar: 'شهادة حضور ومراجعة عيادة',
    en: 'Clinic Attendance Certificate',
    subjAr: 'إفادة مراجعة ومتابعة طبية',
    subjEn: 'Medical Clinic Attendance Confirmation',
    bodyAr: 'تشهد العيادة بأن السيد/السيدة {name} قد حضر/ت جلسة متابعة تغذية علاجية بتاريخ {date}، وقد استدعى ذلك التواجد بالعيادة خلال فترة الكشف.',
    bodyEn: 'This certifies that {name} attended a scheduled clinical nutrition consultation on {date}.',
  },
  {
    type: 'dietary_work',
    ar: 'خطاب توصية غذائية للعمل / المدرسة',
    en: 'Dietary Accommodation Letter',
    subjAr: 'توصية طبية لتوفير بيئة غذائية مناسبة',
    subjEn: 'Medical Dietary Accommodation Request',
    bodyAr: 'يُوصى طبياً بأن يُتاح للسيد/السيدة {name} الالتزام بنظام غذائي علاجي خاص مع توفير وجبات خالية من المسببات الغذائية وتسهيل شرب الماء بانتظام خلال ساعات الدوام.',
    bodyEn: 'We medically recommend that {name} be permitted to follow a prescribed therapeutic diet with safe meal options and regular hydration access.',
  },
  {
    type: 'gym_clearance',
    ar: 'توصية غذائية للنادي الرياضي',
    en: 'Sports Nutrition Guidance Note',
    subjAr: 'إرشاد تغذية علاجية داعم للتمرين',
    subjEn: 'Nutrition Guidance for Fitness Training',
    bodyAr: 'يتابع السيد/السيدة {name} برنامج تغذية علاجية بالعيادة، ويُوصى بالتدرج في شدة التمارين مع مراعاة تعويض السوائل والبروتين بعد النشاط الرياضي.',
    bodyEn: '{name} is actively enrolled in a clinical nutrition program; progressive training intensity with adequate protein and hydration recovery is advised.',
  },
];

export const MedicalCertificatesView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
  patients: PatientRecord[];
}> = ({ lang, selectedPatient, patients }) => {
  const isAr = lang === 'ar';
  const { clinic } = useClinic();
  const [rows, setRows] = useState<CertRow[]>([]);
  const [patientId, setPatientId] = useState(selectedPatient?.id || '');
  const [certType, setCertType] = useState('attendance');
  const [recipient, setRecipient] = useState(isAr ? 'إلى من يهمه الأمر' : 'To Whom It May Concern');
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [subject, setSubject] = useState(isAr ? TEMPLATES[0].subjAr : TEMPLATES[0].subjEn);
  const [body, setBody] = useState(
    (isAr ? TEMPLATES[0].bodyAr : TEMPLATES[0].bodyEn)
      .replace('{name}', selectedPatient?.full_name || '___')
      .replace('{date}', new Date().toISOString().slice(0, 10)),
  );
  const [active, setActive] = useState<CertRow | null>(null);

  useEffect(() => {
    if (selectedPatient?.id) setPatientId(selectedPatient.id);
  }, [selectedPatient?.id]);

  const loadCerts = useCallback(async () => {
    try {
      const res = await apiFetch<CertRow[]>('/api/certificates');
      const list = Array.isArray(res) ? res : [];
      setRows(list);
      setActive(list[0] ?? null);
    } catch {
      setRows([]);
    }
  }, []);

  useEffect(() => {
    loadCerts();
  }, [loadCerts]);

  const applyTemplate = (type: string) => {
    const t = TEMPLATES.find((x) => x.type === type);
    if (!t) return;
    const ptName = patients.find((p) => p.id === (patientId || selectedPatient?.id))?.full_name || '___';
    setCertType(type);
    setSubject(isAr ? t.subjAr : t.subjEn);
    setBody((isAr ? t.bodyAr : t.bodyEn).replace('{name}', ptName).replace('{date}', issueDate));
  };

  const issueCert = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetPt = patientId || selectedPatient?.id || patients[0]?.id;
    if (!targetPt || !body.trim()) return;
    await apiFetch('/api/certificates', {
      method: 'POST',
      body: JSON.stringify({ patientId: targetPt, certType, recipient, issueDate, subject, body }),
    });
    loadCerts();
  };

  const removeCert = async (id: string) => {
    await apiFetch(`/api/certificates/${encodeURIComponent(id)}`, { method: 'DELETE' });
    loadCerts();
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <FileBadge2 className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'مولّد الشهادات والخطابات الطبية الرسمية' : 'Official Medical Certificates & Letters'}</span>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isAr ? 'طباعة الشهادة A4' : 'Print Certificate A4'}</span>
        </button>
      </div>

      <div className="no-print flex flex-wrap gap-1.5">
        {TEMPLATES.map((t) => (
          <button
            key={t.type}
            type="button"
            onClick={() => applyTemplate(t.type)}
            className="px-2.5 py-1 rounded border skin-border skin-bg-surface skin-text text-[11px] font-medium cursor-pointer"
          >
            {isAr ? t.ar : t.en}
          </button>
        ))}
      </div>

      <form onSubmit={issueCert} className="no-print skin-bg-surface border skin-border rounded-lg p-4 space-y-2.5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <select
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          >
            <option value="">{isAr ? 'اختر المريض...' : 'Select patient...'}</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{p.full_name}</option>
            ))}
          </select>
          <input
            type="text"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder={isAr ? 'الجهة الموجه إليها' : 'Recipient'}
            className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          />
          <input
            type="date"
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
            className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
          />
        </div>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder={isAr ? 'موضوع الخطاب' : 'Subject'}
          className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
        />
        <textarea
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text"
          required
        />
        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-md skin-accent-bg font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'حفظ وإصدار الشهادة' : 'Issue Certificate'}</span>
          </button>
        </div>
      </form>

      {rows.length > 0 && (
        <div className="no-print flex flex-wrap gap-1.5">
          {rows.map((r) => (
            <div
              key={r.id}
              onClick={() => setActive(r)}
              className={`cursor-pointer flex items-center gap-2 px-3 py-1 rounded border text-xs ${
                active?.id === r.id ? 'skin-accent-bg border-transparent' : 'skin-bg-surface skin-border skin-text'
              }`}
            >
              <span className="font-mono-num">{r.issueDate}</span>
              <span>{r.patientName}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeCert(r.id);
                }}
                className="opacity-75 hover:opacity-100 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Official Letterhead A4 */}
      {active && (
        <div className="bg-white text-slate-900 border border-slate-300 rounded-lg p-8 shadow-sm space-y-6">
          <div className="flex items-start justify-between border-b-2 border-teal-700 pb-4">
            <div>
              <h2 className="text-xl font-bold text-teal-800">{clinic.clinicName || 'Medical Nutrition Clinic'}</h2>
              {clinic.address && <div className="text-xs text-slate-600 mt-0.5">{clinic.address}</div>}
              {clinic.phone && <div className="text-xs text-slate-600 font-mono-num">{clinic.phone}</div>}
            </div>
            <div className="text-xs text-slate-600 font-mono-num text-end">
              <div>{isAr ? 'التاريخ:' : 'Date:'} {active.issueDate}</div>
              <div>{isAr ? 'رقم المرجع:' : 'Ref:'} {active.id.slice(-6).toUpperCase()}</div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600">{active.recipient}</div>
            <h3 className="text-base font-bold text-slate-900 underline underline-offset-4">{active.subject}</h3>
          </div>

          <p className="text-sm text-slate-800 leading-8 whitespace-pre-wrap">{active.body}</p>

          <div className="pt-10 grid grid-cols-2 gap-10 text-xs text-slate-700">
            <div className="space-y-1">
              <div className="border-t border-slate-400 pt-2 font-semibold">{active.issuedBy || (isAr ? 'الطبيب المعالج' : 'Attending Clinician')}</div>
              <div className="text-[11px] text-slate-500">{isAr ? 'التوقيع' : 'Signature'}</div>
            </div>
            <div className="space-y-1 text-center">
              <div className="border-t border-slate-400 pt-2 font-semibold">{isAr ? 'ختم العيادة الرسمي' : 'Official Clinic Stamp'}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
