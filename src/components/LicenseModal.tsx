import React, { useState } from 'react';
import { KeyRound, Copy, Check, ShieldCheck, AlertTriangle, X } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { apiFetch } from '../api.ts';

export interface ClientLicenseStatus {
  edition: 'trial' | 'full' | 'pro';
  isTrialBuild: boolean;
  isTrialMode: boolean;
  isActivated: boolean;
  isExpired: boolean;
  deviceId: string;
  maxPatients: number | null;
  patientCount: number;
  remainingSlots: number | null;
  clinicName: string | null;
  licenseId: string | null;
  issuedAt: string | null;
  expiresAt: string | null;
}

interface Props {
  lang: Lang;
  open: boolean;
  status: ClientLicenseStatus | null;
  onClose: () => void;
  onUpdated: (next: ClientLicenseStatus) => void;
}

export function LicenseModal({ lang, open, status, onClose, onUpdated }: Props) {
  const isAr = lang === 'ar';
  const [keyInput, setKeyInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open || !status) return null;

  const handleCopyDevice = async () => {
    try {
      await navigator.clipboard.writeText(status.deviceId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!keyInput.trim()) {
      setError(isAr ? 'يرجى لصق مفتاح التفعيل أولاً.' : 'Please paste a license key first.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ ok: boolean; status: ClientLicenseStatus }>('/api/license/activate', {
        method: 'POST',
        body: JSON.stringify({ licenseKey: keyInput.trim() }),
      });
      onUpdated(res.status);
      setKeyInput('');
      setSuccess(
        isAr
          ? 'تم تفعيل النسخة الكاملة بنجاح! تم الاحتفاظ بجميع سجلات المرضى والمتابعات كما هي.'
          : 'Full edition activated! All patient records and follow-up history remain intact.',
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const pct =
    status.maxPatients && status.maxPatients > 0
      ? Math.min(100, Math.round((status.patientCount / status.maxPatients) * 100))
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 no-print">
      <div className="w-full max-w-lg rounded-2xl border skin-border skin-bg-surface shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b skin-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg skin-accent-bg flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold skin-text">
                {isAr ? 'إدارة الترخيص وتفعيل النسخة الكاملة' : 'License & Full Edition Activation'}
              </h2>
              <p className="text-xs skin-text-muted">
                {status.isTrialMode
                  ? isAr
                    ? `نسخة تجريبية (${status.patientCount} / ${status.maxPatients ?? 5} مرضى)`
                    : `Trial Edition (${status.patientCount} / ${status.maxPatients ?? 5} patients)`
                  : isAr
                    ? 'نسخة مفعّلة وكاملة'
                    : 'Licensed Full Edition'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:skin-bg-surface-alt skin-text-muted cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Trial progress or Activated badge */}
          {status.isTrialMode ? (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-amber-700 dark:text-amber-300">
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  {isAr ? 'الحد الأقصى للنسخة التجريبية' : 'Trial Patient Limit'}
                </span>
                <span className="font-mono-num">
                  {status.patientCount} / {status.maxPatients ?? 5}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-amber-500/20 overflow-hidden">
                <div className="h-full bg-amber-500 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <p className="text-[11px] skin-text-muted leading-relaxed">
                {isAr
                  ? 'يمكنك متابعة المرضى المسجلين بالكامل (زيارات، تحاليل، خطط، تقارير). عند إدخال مفتاح التفعيل تتحول نفس قاعدة البيانات إلى النسخة الكاملة فوراً دون فقدان أي سجل.'
                  : 'Full follow-up is unlocked for registered trial patients. Activating a license key upgrades this exact database with zero data loss.'}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 flex items-center gap-3">
              <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="text-xs space-y-0.5">
                <div className="font-bold text-emerald-700 dark:text-emerald-300">
                  {isAr ? 'البرنامج مفعّل بنسخة كاملة' : 'Full Edition Active'}
                </div>
                <div className="skin-text-muted">
                  {status.clinicName ? `${status.clinicName} · ` : ''}
                  {status.licenseId ? `${status.licenseId} · ` : ''}
                  {status.maxPatients === null
                    ? isAr
                      ? 'عدد مرضى غير محدود'
                      : 'Unlimited patients'
                    : isAr
                      ? `حتى ${status.maxPatients} مريض`
                      : `Up to ${status.maxPatients} patients`}
                  {status.expiresAt ? ` · ${status.expiresAt.slice(0, 10)}` : isAr ? ' · مدى الحياة' : ' · Lifetime'}
                </div>
              </div>
            </div>
          )}

          {/* Device ID box */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold skin-text">
              {isAr ? 'معرّف الجهاز (أرسله للحصول على مفتاح التفعيل):' : 'Device ID (share this to receive your key):'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={status.deviceId}
                className="flex-1 px-3 py-2 text-sm font-mono-num font-bold rounded-lg border skin-border skin-bg-surface-alt skin-text select-all"
              />
              <button
                type="button"
                onClick={handleCopyDevice}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border skin-border skin-bg-surface skin-text hover:opacity-80 cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Activation Form */}
          <form onSubmit={handleActivate} className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold skin-text">
                {isAr ? 'مفتاح التفعيل الموقّع (MDCP1....):' : 'Signed License Key (MDCP1....):'}
              </label>
              <textarea
                rows={3}
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="MDCP1.xxxxx.yyyyy"
                className="w-full px-3 py-2 text-xs font-mono-num rounded-lg border skin-border skin-bg-surface-alt skin-text resize-none focus:outline-none"
                dir="ltr"
              />
            </div>

            {error && (
              <div className="text-xs rounded-lg border border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300 px-3 py-2">
                {error}
              </div>
            )}
            {success && (
              <div className="text-xs rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-3 py-2">
                {success}
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border skin-border skin-bg-surface-alt skin-text hover:opacity-80 cursor-pointer"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg skin-accent-bg hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>
                  {busy
                    ? isAr
                      ? 'جاري التحقق...'
                      : 'Verifying...'
                    : isAr
                      ? 'تفعيل النسخة الكاملة'
                      : 'Activate Full Edition'}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
