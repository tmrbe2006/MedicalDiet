import React, { useState, useEffect } from 'react';
import { MessageCircle, Copy, CheckCircle2, Send } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import {
  WHATSAPP_TEMPLATES,
  renderWhatsAppMessage,
  buildWhatsAppUrl,
} from '../../shared/whatsappTemplates.ts';
import type { PatientRecord } from '../types.ts';
import { useClinic } from '../contexts/ClinicContext.tsx';

export const WhatsAppCenterView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const { clinic } = useClinic();
  const [selectedId, setSelectedId] = useState(WHATSAPP_TEMPLATES[0].id);
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('11:00');
  const [remaining, setRemaining] = useState('1');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const tpl = WHATSAPP_TEMPLATES.find((t) => t.id === selectedId) || WHATSAPP_TEMPLATES[0];
    setMessage(
      renderWhatsAppMessage(isAr ? tpl.bodyAr : tpl.bodyEn, {
        name: selectedPatient?.full_name || (isAr ? 'عميلنا العزيز' : 'Valued Patient'),
        clinic: clinic.clinicName || 'Medical Diet Clinic',
        date,
        time,
        remaining,
      }),
    );
  }, [selectedId, selectedPatient, clinic.clinicName, date, time, remaining, isAr]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard denial
    }
  };

  const waUrl = buildWhatsAppUrl(phone, message);

  return (
    <div className="space-y-4">
      <div className="skin-bg-surface border skin-border rounded-lg p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <MessageCircle className="w-4 h-4 text-emerald-600" />
          <span>{isAr ? 'قوالب رسائل واتساب السريعة للمتابعة' : 'Quick WhatsApp Follow-Up Templates'}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {WHATSAPP_TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              className={`px-2.5 py-2 rounded-lg border text-xs font-medium text-start cursor-pointer transition ${
                t.id === selectedId
                  ? 'bg-emerald-600 text-white border-transparent'
                  : 'skin-border skin-text hover:skin-bg-surface-alt'
              }`}
            >
              {isAr ? t.labelAr : t.labelEn}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-2">
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'رقم واتساب المريض (بمفتاح الدولة)' : 'Patient WhatsApp Phone'}</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={isAr ? 'مثال: 201012345678' : 'e.g. 201012345678'}
              className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
            />
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'التاريخ' : 'Date'}</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
            />
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'الساعة' : 'Time'}</label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
            />
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'الجلسات المتبقية (لتذكير الباقة)' : 'Sessions Left'}</label>
            <input
              type="number"
              min={0}
              value={remaining}
              onChange={(e) => setRemaining(e.target.value)}
              className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num"
            />
          </div>
        </div>
      </div>

      <div className="skin-bg-surface border skin-border rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold skin-text">{isAr ? 'معاينة وتعديل نص الرسالة قبل الإرسال' : 'Edit & Preview Message'}</label>
          <span className="text-[11px] skin-text-subtle">
            {selectedPatient ? `${isAr ? 'المريض:' : 'Patient:'} ${selectedPatient.full_name}` : (isAr ? 'بدون مريض محدد' : 'No patient selected')}
          </span>
        </div>
        <textarea
          rows={7}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full p-3 text-sm rounded-lg border skin-border skin-bg-surface-alt skin-text leading-relaxed"
        />
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
          >
            <Send className="w-4 h-4" />
            <span>{isAr ? 'فتح وإرسال عبر واتساب' : 'Open & Send in WhatsApp'}</span>
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md border skin-border text-xs font-semibold skin-text cursor-pointer hover:skin-bg-surface-alt"
          >
            {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? (isAr ? 'تم النسخ!' : 'Copied!') : (isAr ? 'نسخ الرسالة' : 'Copy Message')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
