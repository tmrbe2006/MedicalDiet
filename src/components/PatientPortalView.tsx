import React, { useCallback, useEffect, useState } from 'react';
import { QrCode, Copy, Check, Trash2, Printer, Plus } from 'lucide-react';
import QRCode from 'qrcode';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface PortalTokenRow {
  id: string;
  token: string;
  expiresAt: string;
  revoked: boolean;
  createdBy: string;
  createdAt: string;
}

export const PatientPortalView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [tokens, setTokens] = useState<PortalTokenRow[]>([]);
  const [validDays, setValidDays] = useState(14);
  const [activeToken, setActiveToken] = useState<PortalTokenRow | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const loadTokens = useCallback(async () => {
    if (!selectedPatient) {
      setTokens([]);
      setActiveToken(null);
      setQrDataUrl('');
      return;
    }
    try {
      const res = await apiFetch<PortalTokenRow[]>(`/api/portal/list/${encodeURIComponent(selectedPatient.id)}`);
      const list = Array.isArray(res) ? res : [];
      setTokens(list);
      const latestValid = list.find((t) => !t.revoked && Date.parse(t.expiresAt) > Date.now()) ?? null;
      setActiveToken(latestValid);
    } catch {
      setTokens([]);
    }
  }, [selectedPatient]);

  useEffect(() => {
    loadTokens();
  }, [loadTokens]);

  const portalUrl = activeToken
    ? `${window.location.origin}${window.location.pathname}?portal=${encodeURIComponent(activeToken.token)}`
    : '';

  useEffect(() => {
    if (!portalUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(portalUrl, { width: 220, margin: 2 })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [portalUrl]);

  const createLink = async () => {
    if (!selectedPatient) return;
    await apiFetch('/api/portal/create', {
      method: 'POST',
      body: JSON.stringify({ patientId: selectedPatient.id, validDays }),
    });
    loadTokens();
  };

  const revokeLink = async (id: string) => {
    await apiFetch(`/api/portal/${encodeURIComponent(id)}`, { method: 'DELETE' });
    loadTokens();
  };

  const copyLink = async () => {
    if (!portalUrl) return;
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <QrCode className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'بوابة متابعة المريض الذاتية برمز QR' : 'Patient Self-Service QR Portal'}</span>
        </div>
        {selectedPatient && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={validDays}
              onChange={(e) => setValidDays(Number(e.target.value) || 14)}
              className="px-2 py-1.5 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
            >
              <option value={7}>{isAr ? 'صالح 7 أيام' : 'Valid 7 days'}</option>
              <option value={14}>{isAr ? 'صالح 14 يوماً' : 'Valid 14 days'}</option>
              <option value={30}>{isAr ? 'صالح 30 يوماً' : 'Valid 30 days'}</option>
              <option value={90}>{isAr ? 'صالح 90 يوماً' : 'Valid 90 days'}</option>
            </select>
            <button
              type="button"
              onClick={createLink}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'توليد بطاقة QR جديدة' : 'Generate QR Link'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={!qrDataUrl}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border skin-border skin-bg-surface-alt skin-text text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isAr ? 'طباعة البطاقة' : 'Print Card'}</span>
            </button>
          </div>
        )}
      </div>

      {!selectedPatient ? (
        <div className="skin-bg-surface border skin-border rounded-lg p-10 text-center text-xs skin-text-subtle">
          {isAr ? 'اختر مريضاً من الشريط العلوي لتوليد رابط وبطاقة متابعة QR خاصة به.' : 'Select a patient from the top bar to generate a QR portal card.'}
        </div>
      ) : (
        <>
          {activeToken && qrDataUrl && (
            <div className="bg-white text-slate-900 border border-slate-200 rounded-lg p-6 shadow-sm flex flex-col sm:flex-row items-center gap-6">
              <img src={qrDataUrl} alt="Patient QR" className="w-48 h-48 border border-slate-200 rounded-md shrink-0" />
              <div className="space-y-2.5 text-center sm:text-start flex-1 min-w-0">
                <h2 className="text-lg font-bold text-slate-900">
                  {isAr ? 'بطاقة متابعتك الخاصة' : 'Your Personal Follow-up Card'}
                </h2>
                <p className="text-xs text-slate-700 font-semibold">{selectedPatient.full_name}</p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr
                    ? 'امسح رمز QR بكاميرا جوالك لمشاهدة خطتك الغذائية الأسبوعية، رصيد باقة المتابعة، وموعد زيارتك القادم (قراءة فقط).'
                    : 'Scan this QR code on your phone to view your latest weekly meal plan, remaining package sessions, and next appointment (read-only).'}
                </p>
                <div className="text-[11px] font-mono-num text-slate-500">
                  {isAr ? 'تنتهي صلاحية الرابط في:' : 'Expires:'} {activeToken.expiresAt.slice(0, 10)}
                </div>
                <div className="no-print flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
                  <button
                    type="button"
                    onClick={copyLink}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ الرابط' : 'Copy Link')}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Token History */}
          <div className="no-print skin-bg-surface border skin-border rounded-lg p-4 overflow-x-auto">
            <div className="text-xs font-bold skin-text mb-2">{isAr ? 'سجل روابط QR المُصدرة' : 'Issued QR Links'}</div>
            {tokens.length === 0 ? (
              <div className="py-6 text-center text-xs skin-text-subtle">
                {isAr ? 'لم يتم توليد أي رابط بعد.' : 'No QR links generated yet.'}
              </div>
            ) : (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b skin-border skin-text-subtle">
                    <th className="py-2 px-2 text-start">{isAr ? 'تاريخ الإنشاء' : 'Created'}</th>
                    <th className="py-2 px-2 text-center">{isAr ? 'ينتهي في' : 'Expires'}</th>
                    <th className="py-2 px-2 text-center">{isAr ? 'الحالة' : 'Status'}</th>
                    <th className="py-2 px-2 text-center">{isAr ? 'إلغاء' : 'Revoke'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y skin-border">
                  {tokens.map((t) => {
                    const expired = Date.parse(t.expiresAt) <= Date.now();
                    const active = !t.revoked && !expired;
                    return (
                      <tr key={t.id}>
                        <td className="py-2 px-2 font-mono-num skin-text">{t.createdAt.slice(0, 16).replace('T', ' ')}</td>
                        <td className="py-2 px-2 text-center font-mono-num skin-text">{t.expiresAt.slice(0, 10)}</td>
                        <td className="py-2 px-2 text-center">
                          <span className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                            {t.revoked ? (isAr ? 'ملغي' : 'Revoked') : expired ? (isAr ? 'منتهي' : 'Expired') : (isAr ? 'فعال' : 'Active')}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-center">
                          {active && (
                            <button
                              type="button"
                              onClick={() => revokeLink(t.id)}
                              className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{isAr ? 'إيقاف' : 'Revoke'}</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
};
