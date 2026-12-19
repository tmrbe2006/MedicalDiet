import React, { useEffect, useState, useCallback } from 'react';
import {
  CheckCircle2, XCircle, Play, Download, Plus, Database, Palette, Building2,
  ShieldCheck, Clock, Trash2, Upload, ChevronDown, ChevronRight, Save,
} from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { SessionUser } from '../types.ts';
import { CLINICAL_SKINS } from '../../shared/skins.ts';
import { apiFetch, downloadBackupFile, getAuthToken } from '../api.ts';
import type { ScientificTestCase } from '../../tests/scientific.test.ts';
import { useClinic, type ClinicProfile } from '../contexts/ClinicContext.tsx';
import { usePermissions } from '../contexts/PermissionsContext.tsx';
import type {
  FieldAccessLevel,
  RolePermissionsPayload,
  ScreenPermDef,
  ScreenPermissionState,
} from '../../shared/permissionsRegistry.ts';

interface AdminViewProps {
  lang: Lang;
  user: SessionUser;
  skinId: string;
  onChangeSkin: (id: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  fontScale?: number;
  onChangeFontScale?: (n: number) => void;
}

interface BackupScheduleState {
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'monthly';
  timeOfDay: string;
  dayOfWeek: number;
  dayOfMonth: number;
  targetDir: string;
  retentionCount: number;
  lastRunAt: string | null;
  lastStatus: string | null;
  lastFile: string | null;
}

interface BackupFileEntry {
  fileName: string;
  sizeBytes: number;
  createdAt: string;
  dir: string;
}

const PLAN_TIERS = [
  { id: 'trial', name: 'Free Trial', patients: 25, users: 2, storage: '250 MB' },
  { id: 'basic', name: 'Basic', patients: 100, users: 3, storage: '1 GB' },
  { id: 'professional', name: 'Professional', patients: 500, users: 10, storage: '5 GB' },
  { id: 'clinic', name: 'Clinic', patients: 2500, users: 35, storage: '25 GB' },
  { id: 'enterprise', name: 'Enterprise', patients: 50000, users: 500, storage: '250 GB' },
];

const WEEKDAYS = [
  { v: 0, ar: 'الأحد', en: 'Sunday' },
  { v: 1, ar: 'الاثنين', en: 'Monday' },
  { v: 2, ar: 'الثلاثاء', en: 'Tuesday' },
  { v: 3, ar: 'الأربعاء', en: 'Wednesday' },
  { v: 4, ar: 'الخميس', en: 'Thursday' },
  { v: 5, ar: 'الجمعة', en: 'Friday' },
  { v: 6, ar: 'السبت', en: 'Saturday' },
];

const FONT_PRESETS = [85, 95, 100, 110, 120, 135, 150];

export const AdminView: React.FC<AdminViewProps> = ({
  lang, user, skinId, onChangeSkin, isDark, onToggleTheme, fontScale = 100, onChangeFontScale,
}) => {
  const { clinic, refreshClinic } = useClinic();
  const { refreshPermissions } = usePermissions();

  const [tab, setTab] = useState<'clinic' | 'permissions' | 'backup' | 'validation' | 'users' | 'subscription' | 'audit' | 'appearance'>('clinic');
  const [valResult, setValResult] = useState<{ total: number; passed: number; failed: number; results: ScientificTestCase[] } | null>(null);
  const [usersData, setUsersData] = useState<{ users: Array<Record<string, unknown>>; roles: Array<{ id: string; name_en: string; name_ar: string }> }>({ users: [], roles: [] });
  const [newUser, setNewUser] = useState({ fullName: '', email: '', password: '', qualifications: '', roleId: 'nutritionist' });
  const [auditLogs, setAuditLogs] = useState<Array<Record<string, unknown>>>([]);
  const [subInfo, setSubInfo] = useState<{ subscription: Record<string, unknown>; usage: { patients: number; users: number; mealPlans: number } } | null>(null);
  const [dbInfo, setDbInfo] = useState<{ engine: string; fileName: string; sizeBytes: number; updatedAt: string | null } | null>(null);
  const [msg, setMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  // Clinic Profile state
  const [clinicForm, setClinicForm] = useState<ClinicProfile>(clinic);
  useEffect(() => { setClinicForm(clinic); }, [clinic]);

  // Granular Permissions state
  const [permRegistry, setPermRegistry] = useState<ScreenPermDef[]>([]);
  const [permMatrix, setPermMatrix] = useState<Array<{ role: { id: string; name_en: string; name_ar: string }; permissions: RolePermissionsPayload }>>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>('nutritionist');
  const [expandedScreens, setExpandedScreens] = useState<Record<string, boolean>>({});

  // Backup Scheduler state
  const [schedule, setSchedule] = useState<BackupScheduleState>({
    enabled: false,
    frequency: 'daily',
    timeOfDay: '02:00',
    dayOfWeek: 0,
    dayOfMonth: 1,
    targetDir: '',
    retentionCount: 14,
    lastRunAt: null,
    lastStatus: null,
    lastFile: null,
  });
  const [backupFiles, setBackupFiles] = useState<BackupFileEntry[]>([]);
  const [dbPath, setDbPath] = useState('');
  const [backingUp, setBackingUp] = useState(false);

  const runValidation = () => {
    apiFetch<{ total: number; passed: number; failed: number; results: ScientificTestCase[] }>('/api/validation/run').then(setValResult);
  };

  const loadPermissionsMatrix = useCallback(async () => {
    try {
      const data = await apiFetch<{ registry: ScreenPermDef[]; matrix: typeof permMatrix }>('/api/admin/screen-permissions');
      setPermRegistry(data.registry);
      setPermMatrix(data.matrix);
    } catch (err) {
      setErrMsg((err as Error).message);
    }
  }, []);

  const loadBackupScheduler = useCallback(async () => {
    try {
      apiFetch<typeof dbInfo>('/api/backup/db-info').then(setDbInfo).catch(() => {});
      const data = await apiFetch<{ schedule: BackupScheduleState; backups: BackupFileEntry[]; dbPath: string }>('/api/admin/backup-schedule');
      setSchedule(data.schedule);
      setBackupFiles(data.backups);
      setDbPath(data.dbPath);
    } catch (err) {
      setErrMsg((err as Error).message);
    }
  }, []);

  useEffect(() => {
    setMsg('');
    setErrMsg('');
    if (tab === 'validation') runValidation();
    else if (tab === 'users') apiFetch<typeof usersData>('/api/admin/users').then(setUsersData).catch(() => {});
    else if (tab === 'audit') apiFetch<Array<Record<string, unknown>>>('/api/admin/audit-logs').then(setAuditLogs).catch(() => {});
    else if (tab === 'subscription') apiFetch<typeof subInfo>('/api/admin/subscription').then(setSubInfo).catch(() => {});
    else if (tab === 'backup') loadBackupScheduler();
    else if (tab === 'permissions') loadPermissionsMatrix();
  }, [tab, loadBackupScheduler, loadPermissionsMatrix]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      setErrMsg(lang === 'ar' ? 'يرجى اختيار صورة صالحة (PNG / JPEG / WebP / GIF).' : 'Please select a valid image (PNG/JPEG/WebP/GIF).');
      return;
    }
    if (file.size > 450 * 1024) {
      setErrMsg(lang === 'ar' ? 'حجم الشعار يجب أن لا يتجاوز 450 كيلوبايت.' : 'Logo image must be 450 KB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setClinicForm((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
        setErrMsg('');
      }
    };
    reader.readAsDataURL(file);
  };

  const saveClinicProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErrMsg('');
    try {
      await apiFetch('/api/clinic-profile', { method: 'PUT', body: JSON.stringify(clinicForm) });
      await refreshClinic();
      setMsg(lang === 'ar' ? 'تم حفظ بيانات المركز الطبي والشعار وسيظهر في جميع التقارير.' : 'Clinic profile and logo saved for all reports.');
    } catch (err) {
      setErrMsg((err as Error).message);
    }
  };

  const activeMatrixEntry = permMatrix.find((m) => m.role.id === selectedRoleId);

  const toggleScreenPerm = (screenId: string, action: keyof ScreenPermissionState) => {
    setPermMatrix((prev) => prev.map((entry) => {
      if (entry.role.id !== selectedRoleId) return entry;
      const cur = entry.permissions.screens[screenId] || { canView: true, canCreate: false, canEdit: false, canDelete: false, canPrint: true, canExport: false };
      return {
        ...entry,
        permissions: {
          ...entry.permissions,
          screens: {
            ...entry.permissions.screens,
            [screenId]: { ...cur, [action]: !cur[action] },
          },
        },
      };
    }));
  };

  const setFieldPerm = (screenId: string, fieldKey: string, level: FieldAccessLevel) => {
    setPermMatrix((prev) => prev.map((entry) => {
      if (entry.role.id !== selectedRoleId) return entry;
      return {
        ...entry,
        permissions: {
          ...entry.permissions,
          fields: {
            ...entry.permissions.fields,
            [screenId]: { ...(entry.permissions.fields[screenId] || {}), [fieldKey]: level },
          },
        },
      };
    }));
  };

  const saveRolePermissions = async () => {
    if (!activeMatrixEntry) return;
    setMsg('');
    setErrMsg('');
    try {
      await apiFetch('/api/admin/screen-permissions', {
        method: 'PUT',
        body: JSON.stringify({
          roleId: selectedRoleId,
          screens: activeMatrixEntry.permissions.screens,
          fields: activeMatrixEntry.permissions.fields,
        }),
      });
      await refreshPermissions();
      setMsg(lang === 'ar' ? `تم حفظ صلاحيات الشاشات والحقول لدور: ${activeMatrixEntry.role.name_ar}` : `Saved screen & field permissions for ${activeMatrixEntry.role.name_en}`);
    } catch (err) {
      setErrMsg((err as Error).message);
    }
  };

  const saveSchedule = async () => {
    setMsg('');
    setErrMsg('');
    try {
      const res = await apiFetch<{ schedule: BackupScheduleState }>('/api/admin/backup-schedule', {
        method: 'PUT',
        body: JSON.stringify({
          enabled: schedule.enabled,
          frequency: schedule.frequency,
          timeOfDay: schedule.timeOfDay,
          dayOfWeek: schedule.dayOfWeek,
          dayOfMonth: schedule.dayOfMonth,
          targetDir: schedule.targetDir,
          retentionCount: schedule.retentionCount,
        }),
      });
      setSchedule(res.schedule);
      setMsg(lang === 'ar' ? 'تم حفظ جدولة النسخ الاحتياطي التلقائي بنجاح.' : 'Backup schedule saved.');
    } catch (err) {
      setErrMsg((err as Error).message);
    }
  };

  const triggerManualBackup = async () => {
    setBackingUp(true);
    setMsg('');
    setErrMsg('');
    try {
      const res = await apiFetch<{ backup: BackupFileEntry; backups: BackupFileEntry[]; schedule: BackupScheduleState }>('/api/admin/backup-now', {
        method: 'POST',
      });
      setBackupFiles(res.backups);
      setSchedule(res.schedule);
      setMsg(lang === 'ar' ? `تم إنشاء نسخة احتياطية فورية: ${res.backup.fileName}` : `Snapshot created: ${res.backup.fileName}`);
    } catch (err) {
      setErrMsg((err as Error).message);
    } finally {
      setBackingUp(false);
    }
  };

  const downloadSqliteBackup = async (fileName: string) => {
    setErrMsg('');
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`/api/admin/backups/download/${encodeURIComponent(fileName)}`, { headers });
      if (!res.ok) throw new Error(`Download failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrMsg((err as Error).message);
    }
  };

  const deleteSqliteBackup = async (fileName: string) => {
    setErrMsg('');
    try {
      await apiFetch(`/api/admin/backups/${encodeURIComponent(fileName)}`, { method: 'DELETE' });
      setBackupFiles((prev) => prev.filter((f) => f.fileName !== fileName));
      setMsg(lang === 'ar' ? 'تم حذف النسخة الاحتياطية.' : 'Backup file deleted.');
    } catch (err) {
      setErrMsg((err as Error).message);
    }
  };

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(newUser) });
      setNewUser({ fullName: '', email: '', password: '', qualifications: '', roleId: 'nutritionist' });
      apiFetch<typeof usersData>('/api/admin/users').then(setUsersData);
      setMsg(lang === 'ar' ? 'تمت إضافة المستخدم بنجاح.' : 'User created successfully.');
    } catch (err) {
      setErrMsg((err as Error).message);
    }
  };

  const changeTier = async (planTier: string) => {
    await apiFetch('/api/admin/subscription', { method: 'PUT', body: JSON.stringify({ planTier }) });
    apiFetch<typeof subInfo>('/api/admin/subscription').then(setSubInfo);
    setMsg(lang === 'ar' ? `تم تحديث الخطة إلى ${planTier}.` : `Subscription updated to ${planTier}.`);
  };

  const tabs: Array<{ id: typeof tab; ar: string; en: string }> = [
    { id: 'clinic', ar: 'بيانات المركز والشعار', en: 'Clinic Profile' },
    { id: 'permissions', ar: 'صلاحيات الشاشات والحقول', en: 'Screen & Field RBAC' },
    { id: 'backup', ar: 'النسخ الاحتياطي المجدول', en: 'Auto-Backup Scheduler' },
    { id: 'users', ar: 'المستخدمون', en: 'Users' },
    { id: 'validation', ar: 'التحقق العلمي', en: 'Scientific Validation' },
    { id: 'appearance', ar: 'المظهر وحجم الخط', en: 'Skins & Font Size' },
    { id: 'subscription', ar: 'الاشتراكات', en: 'Subscriptions' },
    { id: 'audit', ar: 'سجل التدقيق', en: 'Audit Log' },
  ];

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center gap-1 p-1 skin-bg-surface border skin-border rounded-lg w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer whitespace-nowrap ${
              tab === t.id ? 'skin-accent-bg' : 'skin-text-muted hover:opacity-80'
            }`}
          >
            {lang === 'ar' ? t.ar : t.en}
          </button>
        ))}
      </div>

      {msg && <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">{msg}</div>}
      {errMsg && <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-300">{errMsg}</div>}

      {/* Clinic Profile & Logo Tab */}
      {tab === 'clinic' && (
        <form onSubmit={saveClinicProfile} className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b skin-border pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 skin-accent-text" />
              <div>
                <h3 className="text-sm font-semibold skin-text">
                  {lang === 'ar' ? 'بيانات المركز الطبي والشعار (تظهر تلقائياً على جميع التقارير والطباعة)' : 'Medical Center Profile & Logo (Printed on All Reports)'}
                </h3>
                <p className="skin-text-subtle">
                  {lang === 'ar' ? 'يتم حفظها داخل قاعدة البيانات المحلية SQLite وتُطبع في رأس وتذييل كل شاشة وكل تقرير.' : 'Saved in SQLite and displayed on every printed screen and designer report.'}
                </p>
              </div>
            </div>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded skin-accent-bg font-semibold cursor-pointer">
              <Save className="w-3.5 h-3.5" /> {lang === 'ar' ? 'حفظ البيانات' : 'Save Profile'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'اسم المركز / العيادة *' : 'Clinic / Center Name *'}</label>
              <input required value={clinicForm.clinicName} onChange={(e) => setClinicForm({ ...clinicForm, clinicName: e.target.value })} className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الوصف الفرعي / التخصص' : 'Subtitle / Specialty'}</label>
              <input value={clinicForm.subtitle} onChange={(e) => setClinicForm({ ...clinicForm, subtitle: e.target.value })} className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'رقم الهاتف' : 'Phone'}</label>
              <input value={clinicForm.phone} onChange={(e) => setClinicForm({ ...clinicForm, phone: e.target.value })} className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}</label>
              <input type="email" value={clinicForm.email} onChange={(e) => setClinicForm({ ...clinicForm, email: e.target.value })} className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الموقع الإلكتروني' : 'Website'}</label>
              <input value={clinicForm.website} onChange={(e) => setClinicForm({ ...clinicForm, website: e.target.value })} className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'رقم الترخيص الطبي' : 'Medical License No.'}</label>
              <input value={clinicForm.licenseNo} onChange={(e) => setClinicForm({ ...clinicForm, licenseNo: e.target.value })} className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الرقم الضريبي / السجل' : 'Tax / Registration No.'}</label>
              <input value={clinicForm.taxNo} onChange={(e) => setClinicForm({ ...clinicForm, taxNo: e.target.value })} className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div className="md:col-span-2">
              <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'العنوان الكامل' : 'Full Address'}</label>
              <input value={clinicForm.address} onChange={(e) => setClinicForm({ ...clinicForm, address: e.target.value })} className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div className="md:col-span-3">
              <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'ملاحظة تذييل الطباعة الافتراضية' : 'Default Print Footer Note'}</label>
              <input value={clinicForm.footerNote} onChange={(e) => setClinicForm({ ...clinicForm, footerNote: e.target.value })} placeholder={lang === 'ar' ? 'مثال: مواعيد العمل يومياً 10 ص - 10 م | هذا التقرير سري وخاص بالمريض' : 'e.g. Open daily 10 AM - 10 PM | Confidential clinical report'} className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
          </div>

          {/* Logo Upload */}
          <div className="pt-3 border-t skin-border flex flex-wrap items-center gap-4">
            <div className="w-24 h-24 rounded-lg border skin-border skin-bg-surface-alt flex items-center justify-center overflow-hidden">
              {clinicForm.logoDataUrl ? (
                <img src={clinicForm.logoDataUrl} alt="Logo Preview" className="w-full h-full object-contain p-1" />
              ) : (
                <span className="skin-text-subtle text-[10px] text-center px-2">{lang === 'ar' ? 'لا يوجد شعار' : 'No Logo'}</span>
              )}
            </div>
            <div className="space-y-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border skin-border skin-bg-surface-alt font-medium cursor-pointer hover:opacity-80">
                <Upload className="w-3.5 h-3.5" />
                {lang === 'ar' ? 'رفع شعار المركز (PNG/JPG ≤ 450KB)' : 'Upload Logo (PNG/JPG ≤ 450KB)'}
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleLogoUpload} className="hidden" />
              </label>
              {clinicForm.logoDataUrl && (
                <button type="button" onClick={() => setClinicForm({ ...clinicForm, logoDataUrl: '' })} className="block text-rose-600 cursor-pointer">
                  {lang === 'ar' ? 'إزالة الشعار' : 'Remove Logo'}
                </button>
              )}
            </div>
          </div>
        </form>
      )}

      {/* Granular Screen & Field Permissions Tab */}
      {tab === 'permissions' && (
        <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b skin-border pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 skin-accent-text" />
              <div>
                <h3 className="text-sm font-semibold skin-text">
                  {lang === 'ar' ? 'مصفوفة الصلاحيات الكاملة لكل شاشة ولكل حقل في كل فورم' : 'Granular Screen & Form Field Permissions Matrix'}
                </h3>
                <p className="skin-text-subtle">
                  {lang === 'ar' ? 'اختر الدور ثم عدّل صلاحيات العرض/الإضافة/التعديل/الحذف/الطباعة/التصدير بالإضافة لحالة كل حقل (قابل للتعديل / قراءة فقط / مخفي).' : 'Select a role to configure per-screen actions and per-field access (editable / readonly / hidden).'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={selectedRoleId}
                onChange={(e) => setSelectedRoleId(e.target.value)}
                className="px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text font-medium"
              >
                {permMatrix.map((m) => (
                  <option key={m.role.id} value={m.role.id}>
                    {lang === 'ar' ? m.role.name_ar : m.role.name_en} ({m.role.id})
                  </option>
                ))}
              </select>
              <button type="button" onClick={saveRolePermissions} className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded skin-accent-bg font-semibold cursor-pointer">
                <Save className="w-3.5 h-3.5" /> {lang === 'ar' ? 'حفظ صلاحيات الدور' : 'Save Role Permissions'}
              </button>
            </div>
          </div>

          {activeMatrixEntry && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                    <th className="py-2.5 px-3 text-start">{lang === 'ar' ? 'الشاشة / الفورم' : 'Screen / Form'}</th>
                    <th className="py-2.5 px-2 text-center">{lang === 'ar' ? 'عرض' : 'View'}</th>
                    <th className="py-2.5 px-2 text-center">{lang === 'ar' ? 'إضافة' : 'Create'}</th>
                    <th className="py-2.5 px-2 text-center">{lang === 'ar' ? 'تعديل' : 'Edit'}</th>
                    <th className="py-2.5 px-2 text-center">{lang === 'ar' ? 'حذف' : 'Delete'}</th>
                    <th className="py-2.5 px-2 text-center">{lang === 'ar' ? 'طباعة' : 'Print'}</th>
                    <th className="py-2.5 px-2 text-center">{lang === 'ar' ? 'تصدير PDF' : 'Export'}</th>
                    <th className="py-2.5 px-2 text-center">{lang === 'ar' ? 'الحقول' : 'Fields'}</th>
                  </tr>
                </thead>
                <tbody>
                  {permRegistry.map((sc) => {
                    const perms = activeMatrixEntry.permissions.screens[sc.id] || { canView: true, canCreate: false, canEdit: false, canDelete: false, canPrint: true, canExport: false };
                    const expanded = Boolean(expandedScreens[sc.id]);
                    const lockedOwnerAdmin = selectedRoleId === 'owner' && sc.id === 'admin';
                    return (
                      <React.Fragment key={sc.id}>
                        <tr className="border-b skin-border hover:skin-bg-surface-alt">
                          <td className="py-2 px-3 font-medium skin-text">
                            <button
                              type="button"
                              onClick={() => setExpandedScreens((prev) => ({ ...prev, [sc.id]: !prev[sc.id] }))}
                              className="inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                              <span>{lang === 'ar' ? sc.ar : sc.en}</span>
                            </button>
                          </td>
                          {(['canView', 'canCreate', 'canEdit', 'canDelete', 'canPrint', 'canExport'] as Array<keyof ScreenPermissionState>).map((act) => (
                            <td key={act} className="py-2 px-2 text-center">
                              <input
                                type="checkbox"
                                checked={lockedOwnerAdmin && ['canView', 'canCreate', 'canEdit', 'canDelete'].includes(act) ? true : perms[act]}
                                disabled={lockedOwnerAdmin && ['canView', 'canCreate', 'canEdit', 'canDelete'].includes(act)}
                                onChange={() => toggleScreenPerm(sc.id, act)}
                                className="cursor-pointer"
                              />
                            </td>
                          ))}
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => setExpandedScreens((prev) => ({ ...prev, [sc.id]: !prev[sc.id] }))}
                              className="px-2 py-0.5 rounded border skin-border skin-text-muted hover:opacity-80 cursor-pointer"
                            >
                              {sc.fields.length}
                            </button>
                          </td>
                        </tr>
                        {expanded && (
                          <tr className="skin-bg-surface-alt border-b skin-border">
                            <td colSpan={8} className="p-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {sc.fields.map((f) => {
                                  const lvl = activeMatrixEntry.permissions.fields[sc.id]?.[f.key] || 'editable';
                                  return (
                                    <div key={f.key} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border skin-border skin-bg-surface">
                                      <span className="skin-text">{lang === 'ar' ? f.ar : f.en}</span>
                                      <select
                                        value={lvl}
                                        onChange={(e) => setFieldPerm(sc.id, f.key, e.target.value as FieldAccessLevel)}
                                        className="px-2 py-0.5 rounded border skin-border skin-bg-surface skin-text text-[11px]"
                                      >
                                        <option value="editable">{lang === 'ar' ? 'قابل للتعديل' : 'Editable'}</option>
                                        <option value="readonly">{lang === 'ar' ? 'قراءة فقط' : 'Read-only'}</option>
                                        <option value="hidden">{lang === 'ar' ? 'مخفي' : 'Hidden'}</option>
                                      </select>
                                    </div>
                                  );
                                })}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Scheduled SQLite Backup Tab */}
      {tab === 'backup' && (
        <div className="space-y-4 text-xs">
          <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b skin-border pb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 skin-accent-text" />
                <div>
                  <h3 className="text-sm font-semibold skin-text">
                    {lang === 'ar' ? 'النسخ الاحتياطي التلقائي المجدول لقاعدة البيانات (يومي / أسبوعي / شهري)' : 'Automatic Scheduled SQLite Backups (Daily / Weekly / Monthly)'}
                  </h3>
                  <p className="skin-text-subtle">
                    {lang === 'ar' ? 'يستخدم VACUUM INTO لأخذ لقطة آمنة بدون إيقاف البرنامج، مع حذف النسخ الأقدم تلقائياً.' : 'Uses WAL-safe SQLite VACUUM INTO snapshots with automatic retention pruning.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={backingUp}
                  onClick={triggerManualBackup}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded border skin-accent-border skin-accent-text font-semibold cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  {backingUp ? (lang === 'ar' ? 'جارٍ النسخ...' : 'Backing up...') : (lang === 'ar' ? 'نسخة احتياطية الآن' : 'Backup Now')}
                </button>
                <button
                  type="button"
                  onClick={saveSchedule}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded skin-accent-bg font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> {lang === 'ar' ? 'حفظ الجدولة' : 'Save Schedule'}
                </button>
              </div>
            </div>

            {dbInfo && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded skin-bg-surface-alt border skin-border"><span className="skin-text-subtle block">Engine</span><strong>{dbInfo.engine}</strong></div>
                <div className="p-3 rounded skin-bg-surface-alt border skin-border"><span className="skin-text-subtle block">{lang === 'ar' ? 'ملف القاعدة' : 'Database File'}</span><strong className="font-mono">{dbInfo.fileName}</strong></div>
                <div className="p-3 rounded skin-bg-surface-alt border skin-border"><span className="skin-text-subtle block">{lang === 'ar' ? 'الحجم الحالي' : 'Current Size'}</span><strong className="font-mono-num">{(dbInfo.sizeBytes / 1024).toFixed(1)} KB</strong></div>
                <div className="p-3 rounded skin-bg-surface-alt border skin-border"><span className="skin-text-subtle block">{lang === 'ar' ? 'آخر نسخة' : 'Last Backup'}</span><strong>{schedule.lastRunAt ? `${schedule.lastStatus} · ${new Date(schedule.lastRunAt).toLocaleString()}` : (lang === 'ar' ? 'لم تُنفَّذ بعد' : 'Never')}</strong></div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
              <label className="flex items-center gap-2 pb-2 cursor-pointer font-semibold skin-text">
                <input type="checkbox" checked={schedule.enabled} onChange={(e) => setSchedule({ ...schedule, enabled: e.target.checked })} />
                {lang === 'ar' ? 'تفعيل النسخ التلقائي' : 'Enable Auto-Backup'}
              </label>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'التكرار' : 'Frequency'}</label>
                <select value={schedule.frequency} onChange={(e) => setSchedule({ ...schedule, frequency: e.target.value as BackupScheduleState['frequency'] })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  <option value="daily">{lang === 'ar' ? 'يومياً' : 'Daily'}</option>
                  <option value="weekly">{lang === 'ar' ? 'أسبوعياً' : 'Weekly'}</option>
                  <option value="monthly">{lang === 'ar' ? 'شهرياً' : 'Monthly'}</option>
                </select>
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الوقت (24 ساعة)' : 'Time (HH:MM)'}</label>
                <input type="time" value={schedule.timeOfDay} onChange={(e) => setSchedule({ ...schedule, timeOfDay: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              {schedule.frequency === 'weekly' && (
                <div>
                  <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'يوم الأسبوع' : 'Day of Week'}</label>
                  <select value={schedule.dayOfWeek} onChange={(e) => setSchedule({ ...schedule, dayOfWeek: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                    {WEEKDAYS.map((d) => <option key={d.v} value={d.v}>{lang === 'ar' ? d.ar : d.en}</option>)}
                  </select>
                </div>
              )}
              {schedule.frequency === 'monthly' && (
                <div>
                  <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'يوم الشهر (1–28)' : 'Day of Month'}</label>
                  <input type="number" min={1} max={28} value={schedule.dayOfMonth} onChange={(e) => setSchedule({ ...schedule, dayOfMonth: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
                </div>
              )}
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الاحتفاظ بآخر (عدد)' : 'Keep Last N'}</label>
                <input type="number" min={3} max={90} value={schedule.retentionCount} onChange={(e) => setSchedule({ ...schedule, retentionCount: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div className="col-span-2">
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'مجلد الحفظ المخصص (اختياري على Windows)' : 'Custom Backup Folder (Optional)'}</label>
                <input value={schedule.targetDir} onChange={(e) => setSchedule({ ...schedule, targetDir: e.target.value })} placeholder="D:\MedicalDietBackups" dir="ltr" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono" />
              </div>
            </div>

            {dbPath && (
              <div className="text-[11px] skin-text-subtle font-mono" dir="ltr">DB: {dbPath}</div>
            )}
          </div>

          {/* Saved SQLite Backups List */}
          <div className="skin-bg-surface border skin-border rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b skin-border flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-semibold skin-text">
                {lang === 'ar' ? `النسخ الاحتياطية المحفوظة (${backupFiles.length})` : `Saved SQLite Snapshots (${backupFiles.length})`}
              </h4>
              <button
                type="button"
                onClick={() => downloadBackupFile(`mdcp-backup-${user.tenantId}.json`)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded border skin-border skin-bg-surface-alt font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {lang === 'ar' ? 'تحميل نسخة JSON' : 'Export JSON'}
              </button>
            </div>
            {backupFiles.length === 0 ? (
              <div className="p-6 text-center skin-text-subtle">
                {lang === 'ar' ? 'لا توجد نسخ SQLite محفوظة بعد. اضغط على "نسخة احتياطية الآن" لإنشاء أول نسخة.' : 'No SQLite snapshots yet. Click "Backup Now" to create one.'}
              </div>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                    <th className="py-2 px-4 text-start">{lang === 'ar' ? 'اسم الملف' : 'File Name'}</th>
                    <th className="py-2 px-4 text-end">{lang === 'ar' ? 'الحجم' : 'Size'}</th>
                    <th className="py-2 px-4 text-start">{lang === 'ar' ? 'التاريخ' : 'Created'}</th>
                    <th className="py-2 px-4 text-center">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody>
                  {backupFiles.map((f) => (
                    <tr key={f.fileName} className="border-b skin-border last:border-b-0">
                      <td className="py-2 px-4 font-mono skin-text" dir="ltr">{f.fileName}</td>
                      <td className="py-2 px-4 text-end font-mono-num" dir="ltr">{(f.sizeBytes / 1024).toFixed(1)} KB</td>
                      <td className="py-2 px-4 font-mono-num skin-text-subtle">{new Date(f.createdAt).toLocaleString()}</td>
                      <td className="py-2 px-4 text-center">
                        <div className="inline-flex items-center gap-2">
                          <button type="button" onClick={() => downloadSqliteBackup(f.fileName)} className="inline-flex items-center gap-1 px-2 py-1 rounded border skin-border skin-bg-surface-alt cursor-pointer">
                            <Download className="w-3 h-3" /> {lang === 'ar' ? 'تنزيل' : 'Download'}
                          </button>
                          <button type="button" onClick={() => deleteSqliteBackup(f.fileName)} className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 text-rose-600 cursor-pointer">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Scientific Validation Tab */}
      {tab === 'validation' && (
        <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold skin-text">
                {lang === 'ar' ? 'وحدة الاختبار والتحقق العلمي المستقل' : 'Independent Scientific Validation Suite'}
              </h3>
              <p className="text-xs skin-text-subtle">
                {valResult ? `${valResult.passed}/${valResult.total} ${lang === 'ar' ? 'اختبار ناجح' : 'passed'} · ${valResult.failed} failed` : ''}
              </p>
            </div>
            <button type="button" onClick={runValidation} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded skin-accent-bg cursor-pointer">
              <Play className="w-3.5 h-3.5" /> {lang === 'ar' ? 'إعادة تشغيل الاختبارات' : 'Re-run All Tests'}
            </button>
          </div>
          {valResult && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                    <th className="py-2 px-3 text-start">ID</th>
                    <th className="py-2 px-3 text-start">{lang === 'ar' ? 'الاختبار' : 'Test Case'}</th>
                    <th className="py-2 px-3 text-start">{lang === 'ar' ? 'المعادلة المرجعية' : 'Equation'}</th>
                    <th className="py-2 px-3 text-start">{lang === 'ar' ? 'المتوقع' : 'Expected'}</th>
                    <th className="py-2 px-3 text-start">{lang === 'ar' ? 'الفعلي' : 'Actual'}</th>
                    <th className="py-2 px-3 text-center">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody>
                  {valResult.results.map((r) => (
                    <tr key={r.id} className="border-b skin-border last:border-b-0">
                      <td className="py-2 px-3 font-mono-num skin-text-muted">{r.id}</td>
                      <td className="py-2 px-3 font-medium skin-text">{r.name}</td>
                      <td className="py-2 px-3 font-mono text-[11px] skin-text-subtle" dir="ltr">{r.equation}</td>
                      <td className="py-2 px-3 font-mono-num" dir="ltr">{r.expected}</td>
                      <td className="py-2 px-3 font-mono-num font-semibold" dir="ltr">{r.actual}</td>
                      <td className="py-2 px-3 text-center">
                        {r.passed ? <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" /> : <XCircle className="w-4 h-4 text-red-600 inline" />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Users Tab */}
      {tab === 'users' && (
        <div className="space-y-4">
          <form onSubmit={addUser} className="skin-bg-surface border skin-border rounded-lg p-4 grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs items-end">
            <input required placeholder={lang === 'ar' ? 'الاسم الكامل' : 'Full Name'} value={newUser.fullName} onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            <input required type="email" placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            <input required type="password" minLength={8} placeholder={lang === 'ar' ? 'كلمة مرور (8+)' : 'Password (8+)'} value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            <input placeholder={lang === 'ar' ? 'المؤهلات' : 'Qualifications'} value={newUser.qualifications} onChange={(e) => setNewUser({ ...newUser, qualifications: e.target.value })} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            <select value={newUser.roleId} onChange={(e) => setNewUser({ ...newUser, roleId: e.target.value })} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
              {usersData.roles.map((r) => (
                <option key={r.id} value={r.id}>{lang === 'ar' ? r.name_ar : r.name_en}</option>
              ))}
            </select>
            <button type="submit" className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded skin-accent-bg font-medium cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> {lang === 'ar' ? 'إضافة مستخدم' : 'Add User'}
            </button>
          </form>

          <div className="skin-bg-surface border skin-border rounded-lg overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                  <th className="py-2 px-3 text-start">{lang === 'ar' ? 'الاسم' : 'Name'}</th>
                  <th className="py-2 px-3 text-start">Email</th>
                  <th className="py-2 px-3 text-start">{lang === 'ar' ? 'الدور' : 'Role'}</th>
                  <th className="py-2 px-3 text-start">{lang === 'ar' ? 'المؤهلات' : 'Qualifications'}</th>
                </tr>
              </thead>
              <tbody>
                {usersData.users.map((u) => (
                  <tr key={String(u.id)} className="border-b skin-border last:border-b-0">
                    <td className="py-2 px-3 font-medium skin-text">{String(u.full_name)}</td>
                    <td className="py-2 px-3 font-mono text-[11px] skin-text-muted">{String(u.email)}</td>
                    <td className="py-2 px-3 capitalize skin-accent-text font-medium">{String(u.role_id)}</td>
                    <td className="py-2 px-3 skin-text-subtle">{String(u.qualifications || '—')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Commercial Subscriptions Tab */}
      {tab === 'subscription' && subInfo && (
        <div className="space-y-4">
          <div className="skin-bg-surface border skin-border rounded-lg p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div>
              <div className="skin-text-subtle">{lang === 'ar' ? 'الخطة النشطة للعيادة:' : 'Active Clinic Plan:'} {user.tenantName}</div>
              <div className="text-xl font-bold capitalize skin-accent-text mt-1">{String(subInfo.subscription.plan_tier)}</div>
              <div className="skin-text-muted mt-1 font-mono-num">
                Patients: {subInfo.usage.patients} / {String(subInfo.subscription.max_patients)} · Users: {subInfo.usage.users} / {String(subInfo.subscription.max_users)} · Plans: {subInfo.usage.mealPlans} / {String(subInfo.subscription.max_meal_plans)}
              </div>
            </div>
            <div className="skin-text-subtle">
              {lang === 'ar' ? 'لا يتم حذف أو فقدان بيانات المرضى عند انتهاء الاشتراك.' : 'Patient data is preserved safely even if a subscription lapses.'}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {PLAN_TIERS.map((pt) => {
              const active = subInfo.subscription.plan_tier === pt.id;
              return (
                <div key={pt.id} className={`skin-bg-surface border rounded-lg p-4 space-y-2 text-xs ${active ? 'skin-accent-border' : 'skin-border'}`}>
                  <div className="font-bold text-sm skin-text">{pt.name}</div>
                  <div className="font-mono-num skin-text-muted">{pt.patients.toLocaleString()} {lang === 'ar' ? 'مريض' : 'patients'}</div>
                  <div className="font-mono-num skin-text-muted">{pt.users} {lang === 'ar' ? 'مستخدم' : 'users'}</div>
                  <div className="font-mono-num skin-text-muted">{pt.storage}</div>
                  <button
                    type="button"
                    disabled={active}
                    onClick={() => changeTier(pt.id)}
                    className={`w-full mt-2 py-1.5 rounded font-medium cursor-pointer ${active ? 'skin-bg-surface-alt skin-text-subtle cursor-default' : 'skin-accent-bg'}`}
                  >
                    {active ? (lang === 'ar' ? 'الخطة الحالية' : 'Current') : (lang === 'ar' ? 'تفعيل الخطة' : 'Activate')}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Audit Log Tab */}
      {tab === 'audit' && (
        <div className="skin-bg-surface border skin-border rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                <th className="py-2 px-3 text-start">{lang === 'ar' ? 'الوقت' : 'Timestamp'}</th>
                <th className="py-2 px-3 text-start">{lang === 'ar' ? 'المستخدم' : 'User'}</th>
                <th className="py-2 px-3 text-start">{lang === 'ar' ? 'العملية' : 'Action'}</th>
                <th className="py-2 px-3 text-start">{lang === 'ar' ? 'الكيان' : 'Entity'}</th>
                <th className="py-2 px-3 text-start">{lang === 'ar' ? 'التفاصيل' : 'Details'}</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((a) => (
                <tr key={String(a.id)} className="border-b skin-border last:border-b-0">
                  <td className="py-2 px-3 font-mono-num text-[11px] skin-text-subtle">{String(a.created_at)}</td>
                  <td className="py-2 px-3 skin-text">{String(a.user_name || '—')}</td>
                  <td className="py-2 px-3 font-semibold skin-accent-text">{String(a.action)}</td>
                  <td className="py-2 px-3 skin-text-muted">{String(a.entity)}</td>
                  <td className="py-2 px-3 skin-text-subtle">{String(a.details || '—')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 20 Skins, Theme & Font Size Scaling Tab */}
      {tab === 'appearance' && (
        <div className="space-y-4">
          {onChangeFontScale && (
            <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-sm skin-text">
                  {lang === 'ar' ? `حجم الخط العام للبرنامج (${fontScale}%)` : `Global Application Font Scale (${fontScale}%)`}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {FONT_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onChangeFontScale(p)}
                      className={`px-2.5 py-1 rounded border font-mono-num cursor-pointer ${fontScale === p ? 'skin-accent-bg border-transparent' : 'skin-border skin-bg-surface-alt'}`}
                    >
                      {p}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="range"
                min={85}
                max={150}
                step={5}
                value={fontScale}
                onChange={(e) => onChangeFontScale(Number(e.target.value))}
                className="w-full"
              />
            </div>
          )}

          <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 skin-accent-text" />
                <h3 className="text-sm font-semibold skin-text">
                  {lang === 'ar' ? 'اختر من بين 20 تصميماً احترافياً (Skins)' : 'Select from 20 Commercial Clinical Skins'}
                </h3>
              </div>
              <button type="button" onClick={onToggleTheme} className="px-3 py-1.5 text-xs rounded border skin-border cursor-pointer">
                {isDark ? (lang === 'ar' ? 'التبديل للوضع الفاتح' : 'Switch to Light Mode') : (lang === 'ar' ? 'التبديل للوضع الداكن' : 'Switch to Dark Mode')}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
              {CLINICAL_SKINS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onChangeSkin(s.id)}
                  className={`p-3 rounded-lg border text-start transition cursor-pointer ${skinId === s.id ? 'skin-accent-border ring-1' : 'skin-border hover:opacity-85'}`}
                >
                  <div className="h-6 rounded mb-2" style={{ backgroundColor: s.accent }} />
                  <div className="text-xs font-semibold skin-text">{lang === 'ar' ? s.nameAr : s.nameEn}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
