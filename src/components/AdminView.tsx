import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Play, Download, Plus, Database, Palette } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { SessionUser } from '../types.ts';
import { CLINICAL_SKINS } from '../../shared/skins.ts';
import { apiFetch, downloadBackupFile } from '../api.ts';
import type { ScientificTestCase } from '../../tests/scientific.test.ts';

interface AdminViewProps {
  lang: Lang;
  user: SessionUser;
  skinId: string;
  onChangeSkin: (id: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const PLAN_TIERS = [
  { id: 'trial', name: 'Free Trial', patients: 25, users: 2, storage: '250 MB' },
  { id: 'basic', name: 'Basic', patients: 100, users: 3, storage: '1 GB' },
  { id: 'professional', name: 'Professional', patients: 500, users: 10, storage: '5 GB' },
  { id: 'clinic', name: 'Clinic', patients: 2500, users: 35, storage: '25 GB' },
  { id: 'enterprise', name: 'Enterprise', patients: 50000, users: 500, storage: '250 GB' },
];

export const AdminView: React.FC<AdminViewProps> = ({
  lang, user, skinId, onChangeSkin, isDark, onToggleTheme,
}) => {
  const [tab, setTab] = useState<'validation' | 'users' | 'subscription' | 'audit' | 'appearance' | 'backup'>('validation');
  const [valResult, setValResult] = useState<{ total: number; passed: number; failed: number; results: ScientificTestCase[] } | null>(null);
  const [usersData, setUsersData] = useState<{ users: Array<Record<string, unknown>>; roles: Array<{ id: string; name_en: string; name_ar: string }> }>({ users: [], roles: [] });
  const [newUser, setNewUser] = useState({ fullName: '', email: '', password: '', qualifications: '', roleId: 'nutritionist' });
  const [auditLogs, setAuditLogs] = useState<Array<Record<string, unknown>>>([]);
  const [subInfo, setSubInfo] = useState<{ subscription: Record<string, unknown>; usage: { patients: number; users: number; mealPlans: number } } | null>(null);
  const [dbInfo, setDbInfo] = useState<{ engine: string; fileName: string; sizeBytes: number; updatedAt: string | null } | null>(null);
  const [msg, setMsg] = useState('');

  const runValidation = () => {
    apiFetch<{ total: number; passed: number; failed: number; results: ScientificTestCase[] }>('/api/validation/run').then(setValResult);
  };

  useEffect(() => {
    if (tab === 'validation') runValidation();
    else if (tab === 'users') apiFetch<typeof usersData>('/api/admin/users').then(setUsersData).catch(() => {});
    else if (tab === 'audit') apiFetch<Array<Record<string, unknown>>>('/api/admin/audit-logs').then(setAuditLogs).catch(() => {});
    else if (tab === 'subscription') apiFetch<typeof subInfo>('/api/admin/subscription').then(setSubInfo).catch(() => {});
    else if (tab === 'backup') apiFetch<typeof dbInfo>('/api/backup/db-info').then(setDbInfo).catch(() => {});
  }, [tab]);

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(newUser) });
      setNewUser({ fullName: '', email: '', password: '', qualifications: '', roleId: 'nutritionist' });
      apiFetch<typeof usersData>('/api/admin/users').then(setUsersData);
      setMsg(lang === 'ar' ? 'تمت إضافة المستخدم بنجاح.' : 'User created successfully.');
    } catch (err) {
      setMsg((err as Error).message);
    }
  };

  const changeTier = async (planTier: string) => {
    await apiFetch('/api/admin/subscription', { method: 'PUT', body: JSON.stringify({ planTier }) });
    apiFetch<typeof subInfo>('/api/admin/subscription').then(setSubInfo);
    setMsg(lang === 'ar' ? `تم تحديث الخطة إلى ${planTier}.` : `Subscription updated to ${planTier}.`);
  };

  const tabs: Array<{ id: typeof tab; ar: string; en: string }> = [
    { id: 'validation', ar: 'التحقق العلمي', en: 'Scientific Validation' },
    { id: 'users', ar: 'المستخدمون والصلاحيات', en: 'Users & RBAC' },
    { id: 'subscription', ar: 'الاشتراكات والتراخيص', en: 'Subscriptions' },
    { id: 'audit', ar: 'سجل التدقيق', en: 'Audit Log' },
    { id: 'appearance', ar: '20 تصميماً (Skins)', en: '20 Skins & Theme' },
    { id: 'backup', ar: 'النسخ الاحتياطي SQLite', en: 'SQLite Backup' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1 p-1 skin-bg-surface border skin-border rounded-lg w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setTab(t.id); setMsg(''); }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition cursor-pointer whitespace-nowrap ${
              tab === t.id ? 'skin-accent-bg' : 'skin-text-muted hover:opacity-80'
            }`}
          >
            {lang === 'ar' ? t.ar : t.en}
          </button>
        ))}
      </div>

      {msg && <div className="p-3 rounded-lg skin-accent-soft border skin-accent-border text-xs skin-text">{msg}</div>}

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

      {/* Users & RBAC Tab */}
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

      {/* 20 Skins & Theme Tab */}
      {tab === 'appearance' && (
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
      )}

      {/* Local SQLite Backup Tab */}
      {tab === 'backup' && (
        <div className="skin-bg-surface border skin-border rounded-lg p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 text-sm font-semibold skin-text">
            <Database className="w-4 h-4 skin-accent-text" />
            {lang === 'ar' ? 'قاعدة البيانات المحلية والنسخ الاحتياطي' : 'Local SQLite Database & Backup'}
          </div>
          {dbInfo && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded skin-bg-surface-alt border skin-border"><span className="skin-text-subtle block">Engine</span><strong>{dbInfo.engine}</strong></div>
              <div className="p-3 rounded skin-bg-surface-alt border skin-border"><span className="skin-text-subtle block">Database File</span><strong className="font-mono">{dbInfo.fileName}</strong></div>
              <div className="p-3 rounded skin-bg-surface-alt border skin-border"><span className="skin-text-subtle block">Size</span><strong className="font-mono-num">{(dbInfo.sizeBytes / 1024).toFixed(1)} KB</strong></div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => downloadBackupFile(`mdcp-backup-${user.tenantId}.json`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded skin-accent-bg font-medium cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {lang === 'ar' ? 'تحميل نسخة احتياطية كاملة (JSON)' : 'Download Full Tenant Backup (JSON)'}
            </button>
          </div>
          <p className="skin-text-subtle">
            {lang === 'ar'
              ? 'لنسخة Windows المحلية، تتوفر ملفات BACKUP.bat وRESTORE.bat لنسخ واستعادة ملف SQLite بالكامل دون اتصال بالإنترنت.'
              : 'For Windows Portable/Installer deployments, BACKUP.bat and RESTORE.bat perform offline SQLite file snapshots and restoration.'}
          </p>
        </div>
      )}
    </div>
  );
};
