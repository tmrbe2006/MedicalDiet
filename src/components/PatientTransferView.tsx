import React, { useState } from 'react';
import { Download, Upload, CheckCircle2, AlertCircle, FileJson } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

export const PatientTransferView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
  onPatientImported: () => void;
}> = ({ lang, selectedPatient, onPatientImported }) => {
  const isAr = lang === 'ar';
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleExport = async () => {
    if (!selectedPatient) return;
    setBusy(true);
    setMsg(null);
    try {
      const bundle = await apiFetch<Record<string, unknown>>(`/api/patients/${selectedPatient.id}/export`);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `patient-${selectedPatient.patient_code}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setMsg({
        type: 'ok',
        text: isAr ? 'تم تصدير ملف المريض بالكامل بنجاح.' : 'Patient bundle exported successfully.',
      });
    } catch {
      setMsg({
        type: 'err',
        text: isAr ? 'تعذّر تصدير ملف المريض.' : 'Failed to export patient bundle.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await apiFetch<{ patientCode: string; importedVisits: number; importedLabs: number; importedInbody: number }>(
        '/api/patients/import',
        { method: 'POST', body: JSON.stringify(parsed) },
      );
      onPatientImported();
      setMsg({
        type: 'ok',
        text: isAr
          ? `تم استيراد المريض (${res.patientCode}): ${res.importedVisits} زيارة، ${res.importedLabs} تحليل، ${res.importedInbody} قياس InBody.`
          : `Imported (${res.patientCode}): ${res.importedVisits} visits, ${res.importedLabs} labs, ${res.importedInbody} InBody scans.`,
      });
    } catch {
      setMsg({
        type: 'err',
        text: isAr ? 'ملف غير صالح — تأكد أنه ملف تصدير مريض بصيغة JSON من نفس النظام.' : 'Invalid patient JSON bundle file.',
      });
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <FileJson className="w-5 h-5 skin-accent-text" />
          <span>{isAr ? 'تصدير ملف مريض كامل (نسخة فردية)' : 'Export Full Single-Patient Bundle'}</span>
        </div>
        <p className="text-xs skin-text-muted leading-relaxed">
          {isAr
            ? 'يشمل التصدير البيانات الشخصية والتاريخ الطبي والزيارات والتحاليل والأدوية وقياسات InBody وسجلات GLP-1 ومفكرة الأعراض في ملف واحد يمكن نقله لفرع أو جهاز آخر.'
            : 'Exports demographics, medical history, visits, labs, medications, InBody scans, GLP-1 logs, and symptom diary into one portable JSON file.'}
        </p>
        <button
          type="button"
          disabled={!selectedPatient || busy}
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          <span>
            {selectedPatient
              ? (isAr ? `تصدير ملف: ${selectedPatient.full_name}` : `Export: ${selectedPatient.full_name}`)
              : (isAr ? 'اختر مريضاً أولاً من الأعلى' : 'Select a patient first')}
          </span>
        </button>
      </div>

      <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <Upload className="w-5 h-5 text-emerald-600" />
          <span>{isAr ? 'استيراد ملف مريض من جهاز أو فرع آخر' : 'Import Patient Bundle'}</span>
        </div>
        <p className="text-xs skin-text-muted leading-relaxed">
          {isAr
            ? 'يُنشئ الاستيراد سجلاً جديداً بكود فريد داخل العيادة الحالية دون استبدال أي مريض موجود مسبقاً.'
            : 'Creates a brand-new patient record with a unique code in the current clinic without overwriting existing records.'}
        </p>
        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer">
          <Upload className="w-4 h-4" />
          <span>{busy ? (isAr ? 'جاري التنفيذ...' : 'Processing...') : (isAr ? 'اختيار ملف JSON للاستيراد' : 'Choose JSON Bundle')}</span>
          <input type="file" accept="application/json,.json" onChange={handleImportFile} className="hidden" disabled={busy} />
        </label>
      </div>

      {msg && (
        <div className={`rounded-lg border p-3.5 text-xs flex items-center gap-2 font-medium ${
          msg.type === 'ok'
            ? 'border-emerald-400 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
            : 'border-rose-400 bg-rose-500/10 text-rose-700 dark:text-rose-400'
        }`}>
          {msg.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}
    </div>
  );
};
