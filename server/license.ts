/**
 * Offline Ed25519 License Verification & Trial Edition Manager
 * Contains ONLY the public verification key — safe to bundle in client builds.
 * The private signing key NEVER leaves the owner's machine (license_keys/private.pem).
 */
import crypto from 'node:crypto';
import os from 'node:os';
import { db } from './db.ts';

export const TRIAL_MAX_PATIENTS = 5;

const LICENSE_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAp06+SrIqB5oFtyiuh2j+y7X5+nCIuaDo1Ztd8HlJNm4=
-----END PUBLIC KEY-----`;

export interface LicensePayload {
  v: 1;
  licenseId: string;
  edition: 'trial' | 'full' | 'pro';
  clinic: string;
  deviceId: string;
  maxPatients: number | null;
  issuedAt: string;
  expiresAt: string | null;
}

export interface LicenseStatus {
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

let schemaReady = false;

export function ensureLicenseSchema() {
  if (schemaReady) return;
  db.exec(`
    CREATE TABLE IF NOT EXISTS app_license (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      device_id TEXT NOT NULL,
      license_key TEXT,
      edition TEXT,
      clinic_name TEXT,
      license_id TEXT,
      max_patients INTEGER,
      issued_at TEXT,
      expires_at TEXT,
      activated_at TEXT
    );
  `);
  schemaReady = true;
}

function generateDeviceId(): string {
  const seed = `${os.hostname()}|${os.platform()}|${os.arch()}|${crypto.randomBytes(16).toString('hex')}`;
  const hex = crypto.createHash('sha256').update(seed).digest('hex').slice(0, 12).toUpperCase();
  return `MDCP-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}

export function getOrCreateDeviceId(): string {
  ensureLicenseSchema();
  const row = db.prepare(`SELECT device_id FROM app_license WHERE id = 1`).get() as { device_id: string } | undefined;
  if (row?.device_id) return row.device_id;
  const deviceId = generateDeviceId();
  db.prepare(`INSERT OR IGNORE INTO app_license (id, device_id) VALUES (1, ?)`).run(deviceId);
  return deviceId;
}

export function verifyLicenseKeyOffline(
  rawKey: string,
  expectedDeviceId: string,
): { valid: true; payload: LicensePayload } | { valid: false; reason: string; expired?: boolean } {
  const key = String(rawKey || '').trim();
  const parts = key.split('.');
  if (parts.length !== 3 || parts[0] !== 'MDCP1') {
    return { valid: false, reason: 'صيغة مفتاح التفعيل غير صحيحة (يجب أن يبدأ بـ MDCP1.) / Invalid key format' };
  }
  const [, payloadB64, sigB64] = parts;
  let sigOk = false;
  try {
    sigOk = crypto.verify(
      null,
      Buffer.from(payloadB64, 'utf8'),
      LICENSE_PUBLIC_KEY_PEM,
      Buffer.from(sigB64, 'base64url'),
    );
  } catch {
    sigOk = false;
  }
  if (!sigOk) {
    return { valid: false, reason: 'التوقيع الرقمي للمفتاح غير صالح / Invalid cryptographic signature' };
  }

  let payload: LicensePayload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as LicensePayload;
  } catch {
    return { valid: false, reason: 'تعذر قراءة بيانات مفتاح التفعيل / Corrupted license payload' };
  }

  if (payload.v !== 1) {
    return { valid: false, reason: 'إصدار مفتاح التفعيل غير مدعوم / Unsupported license version' };
  }
  const keyDevice = String(payload.deviceId || '').trim().toUpperCase();
  if (keyDevice !== '*' && keyDevice !== expectedDeviceId.toUpperCase()) {
    return {
      valid: false,
      reason: `هذا المفتاح مرتبط بجهاز آخر (${keyDevice}) وليس هذا الجهاز (${expectedDeviceId}) / Key bound to another device`,
    };
  }
  if (payload.expiresAt) {
    const expMs = new Date(payload.expiresAt).getTime();
    if (Number.isNaN(expMs) || expMs < Date.now()) {
      return { valid: false, expired: true, reason: 'انتهت صلاحية مفتاح التفعيل / License key has expired' };
    }
  }
  return { valid: true, payload };
}

export function isTrialBuildEnv(): boolean {
  return String(process.env.APP_EDITION || '').trim().toLowerCase() === 'trial';
}

export function getLicenseStatus(tenantId: string): LicenseStatus {
  ensureLicenseSchema();
  const deviceId = getOrCreateDeviceId();
  const isTrialBuild = isTrialBuildEnv();
  const patientCount = (
    db.prepare(`SELECT COUNT(*) as c FROM patients WHERE tenant_id = ?`).get(tenantId) as { c: number }
  ).c;

  const row = db.prepare(`SELECT * FROM app_license WHERE id = 1`).get() as
    | {
        license_key: string | null;
        edition: string | null;
        clinic_name: string | null;
        license_id: string | null;
        max_patients: number | null;
        issued_at: string | null;
        expires_at: string | null;
      }
    | undefined;

  if (row?.license_key) {
    const verified = verifyLicenseKeyOffline(row.license_key, deviceId);
    if (verified.valid) {
      const p = verified.payload;
      const effectiveMax = p.maxPatients && p.maxPatients > 0 ? p.maxPatients : null;
      const isTrialLicense = p.edition === 'trial';
      return {
        edition: p.edition,
        isTrialBuild,
        isTrialMode: isTrialLicense,
        isActivated: !isTrialLicense,
        isExpired: false,
        deviceId,
        maxPatients: effectiveMax,
        patientCount,
        remainingSlots: effectiveMax === null ? null : Math.max(0, effectiveMax - patientCount),
        clinicName: p.clinic,
        licenseId: p.licenseId,
        issuedAt: p.issuedAt,
        expiresAt: p.expiresAt,
      };
    }
    if (verified.expired && isTrialBuild) {
      return {
        edition: 'trial',
        isTrialBuild,
        isTrialMode: true,
        isActivated: false,
        isExpired: true,
        deviceId,
        maxPatients: TRIAL_MAX_PATIENTS,
        patientCount,
        remainingSlots: Math.max(0, TRIAL_MAX_PATIENTS - patientCount),
        clinicName: row.clinic_name,
        licenseId: row.license_id,
        issuedAt: row.issued_at,
        expiresAt: row.expires_at,
      };
    }
  }

  if (isTrialBuild) {
    return {
      edition: 'trial',
      isTrialBuild: true,
      isTrialMode: true,
      isActivated: false,
      isExpired: false,
      deviceId,
      maxPatients: TRIAL_MAX_PATIENTS,
      patientCount,
      remainingSlots: Math.max(0, TRIAL_MAX_PATIENTS - patientCount),
      clinicName: null,
      licenseId: null,
      issuedAt: null,
      expiresAt: null,
    };
  }

  // Standard Full Edition build (default when APP_EDITION is unset)
  const sub = db
    .prepare(`SELECT max_patients FROM subscriptions WHERE tenant_id = ?`)
    .get(tenantId) as { max_patients: number } | undefined;
  const maxP = sub?.max_patients ?? null;
  return {
    edition: 'full',
    isTrialBuild: false,
    isTrialMode: false,
    isActivated: true,
    isExpired: false,
    deviceId,
    maxPatients: maxP,
    patientCount,
    remainingSlots: maxP === null ? null : Math.max(0, maxP - patientCount),
    clinicName: null,
    licenseId: null,
    issuedAt: null,
    expiresAt: null,
  };
}

/**
 * Enforces the effective patient cap (Trial 5-patient hard cap OR activated license/subscription cap).
 * Returns null when adding a new patient is allowed, or a bilingual error message if blocked.
 */
export function checkCanAddPatient(tenantId: string): { allowed: true } | { allowed: false; error: string; status: LicenseStatus } {
  const status = getLicenseStatus(tenantId);
  if (status.isTrialMode && status.patientCount >= (status.maxPatients ?? TRIAL_MAX_PATIENTS)) {
    const cap = status.maxPatients ?? TRIAL_MAX_PATIENTS;
    return {
      allowed: false,
      status,
      error: `تم الوصول للحد الأقصى للنسخة التجريبية (${cap} سجلات مرضى). أدخل مفتاح التفعيل لترقية نفس البيانات للنسخة الكاملة دون حذف أي سجل. / Trial limit reached (${cap} patients). Activate a license key to unlock unlimited records.`,
    };
  }
  if (status.maxPatients !== null && status.patientCount >= status.maxPatients) {
    return {
      allowed: false,
      status,
      error: `تم الوصول للحد الأقصى للمرضى في خطتك الحالية (${status.maxPatients} مريضاً). / Patient limit reached (${status.maxPatients}).`,
    };
  }
  return { allowed: true };
}

export function activateLicenseKey(tenantId: string, rawKey: string) {
  ensureLicenseSchema();
  const deviceId = getOrCreateDeviceId();
  const verified = verifyLicenseKeyOffline(rawKey, deviceId);
  if (!verified.valid) {
    return { ok: false as const, error: verified.reason };
  }
  const p = verified.payload;
  const trimmedKey = String(rawKey || '').trim();
  const nowIso = new Date().toISOString();

  db.prepare(`
    INSERT INTO app_license (id, device_id, license_key, edition, clinic_name, license_id, max_patients, issued_at, expires_at, activated_at)
    VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      license_key = excluded.license_key,
      edition = excluded.edition,
      clinic_name = excluded.clinic_name,
      license_id = excluded.license_id,
      max_patients = excluded.max_patients,
      issued_at = excluded.issued_at,
      expires_at = excluded.expires_at,
      activated_at = excluded.activated_at
  `).run(deviceId, trimmedKey, p.edition, p.clinic, p.licenseId, p.maxPatients, p.issuedAt, p.expiresAt, nowIso);

  // Seamless lossless upgrade: update existing tenant subscription & license_key on the exact same DB
  const subMax = p.maxPatients && p.maxPatients > 0 ? p.maxPatients : 100000;
  const subTier = p.edition === 'trial' ? 'trial' : p.edition === 'pro' ? 'clinic' : 'professional';
  db.prepare(`UPDATE tenants SET license_key = ? WHERE id = ?`).run(p.licenseId, tenantId);
  db.prepare(`
    UPDATE subscriptions
    SET plan_tier = ?, max_patients = ?, status = 'active', expires_at = ?
    WHERE tenant_id = ?
  `).run(subTier, subMax, p.expiresAt || '2099-12-31', tenantId);

  return { ok: true as const, status: getLicenseStatus(tenantId), payload: p };
}

export function clearActivatedLicense() {
  ensureLicenseSchema();
  db.prepare(`
    UPDATE app_license
    SET license_key = NULL, edition = NULL, clinic_name = NULL, license_id = NULL, max_patients = NULL, issued_at = NULL, expires_at = NULL, activated_at = NULL
    WHERE id = 1
  `).run();
}
