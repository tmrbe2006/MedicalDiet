import React, { useState, useEffect } from 'react';
import { ShieldCheck, Globe, Sun, Moon, Building2, Lock } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { SessionUser } from '../types.ts';
import { apiFetch, setAuthToken } from '../api.ts';

interface AuthGateProps {
  lang: Lang;
  onToggleLang: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onAuthenticated: (user: SessionUser) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  lang,
  onToggleLang,
  isDark,
  onToggleTheme,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'loading' | 'setup' | 'login' | 'register'>('loading');
  const [requiresCode, setRequiresCode] = useState(false);
  const [isTrialBuild, setIsTrialBuild] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Shared fields
  const [clinicName, setClinicName] = useState('');
  const [country, setCountry] = useState<'EG' | 'SA' | 'AE' | 'INTL'>('EG');
  const [fullName, setFullName] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [setupCode, setSetupCode] = useState('');
  const [loadSampleData, setLoadSampleData] = useState(true);

  useEffect(() => {
    apiFetch<{ needsSetup: boolean; requiresSetupCode: boolean; isTrialBuild?: boolean }>('/api/auth/status')
      .then((res) => {
        setRequiresCode(res.requiresSetupCode);
        const trial = Boolean(res.isTrialBuild);
        setIsTrialBuild(trial);
        if (trial) setLoadSampleData(false);
        setMode(res.needsSetup ? 'setup' : 'login');
      })
      .catch(() => setMode('login'));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await apiFetch<{ token: string; user: SessionUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      } else {
        const endpoint = mode === 'setup' ? '/api/auth/setup' : '/api/auth/register-tenant';
        const res = await apiFetch<{ token: string; user: SessionUser }>(endpoint, {
          method: 'POST',
          body: JSON.stringify({
            clinicName,
            country,
            fullName,
            qualifications,
            email,
            password,
            setupCode: requiresCode ? setupCode : undefined,
            loadSampleData: isTrialBuild ? false : loadSampleData,
          }),
        });
        setAuthToken(res.token);
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'loading') {
    return (
      <div className="min-h-screen skin-bg-canvas flex items-center justify-center p-6">
        <div className="skin-text-muted text-sm">{lang === 'ar' ? 'جاري تهيئة النظام...' : 'Initializing clinical workspace...'}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen skin-bg-canvas flex flex-col">
      <div className="flex items-center justify-between px-6 py-4 border-b skin-border skin-bg-surface">
        <div className="flex items-center gap-2.5 text-base font-semibold skin-text whitespace-nowrap">
          <img
            src="/app-icon.jpg"
            alt="Medical Diet Calculator Pro"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border skin-border shrink-0 shadow-sm"
          />
          <span>Medical Diet Calculator Professional</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border skin-border skin-bg-surface skin-text hover:opacity-80 transition cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === 'ar' ? 'English' : 'العربية'}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center justify-center p-1.5 rounded-md border skin-border skin-bg-surface skin-text hover:opacity-80 transition cursor-pointer"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 max-w-6xl w-full mx-auto items-center gap-10 p-6 lg:p-10">
        {/* Left Clinical Product Overview */}
        <div className="lg:col-span-6 space-y-6">
          <img
            src="/app-icon.jpg"
            alt="Medical Diet Calculator Professional"
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-2xl object-cover shadow-md border skin-border"
          />
          <h1 className="text-3xl lg:text-4xl font-bold leading-tight skin-text" style={{ textWrap: 'balance' }}>
            {lang === 'ar'
              ? 'نظام التغذية العلاجية المتقدم للعيادات والمستشفيات'
              : 'Advanced Clinical Nutrition & Diet Therapy System'}
          </h1>
          <p className="text-sm lg:text-base leading-relaxed skin-text-muted max-w-xl">
            {lang === 'ar'
              ? 'منصة طبية علمية متكاملة لحساب الاحتياجات الغذائية، تصميم الخطط العلاجية، إدارة ملفات المرضى، التحاليل المعملية، وبروتوكولات التغذية المعتمدة على ADA وKDIGO وESPEN وWHO — مع عزل كامل لبيانات كل مركز.'
              : 'Commercial-grade clinical platform for anthropometric screening, 8 peer-reviewed energy equations, USDA & regional Arab food databases, MNT protocols (ADA, KDIGO, ESPEN, WHO), labs, and multi-tenant isolation.'}
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t skin-border">
            <div className="pt-3">
              <div className="text-2xl font-bold font-mono-num skin-accent-text">8</div>
              <div className="text-xs skin-text-subtle mt-0.5">
                {lang === 'ar' ? 'معادلات طاقة علمية موثقة' : 'Peer-reviewed energy equations'}
              </div>
            </div>
            <div className="pt-3">
              <div className="text-2xl font-bold font-mono-num skin-accent-text">25</div>
              <div className="text-xs skin-text-subtle mt-0.5">
                {lang === 'ar' ? 'بروتوكول تغذية علاجية MNT' : 'Evidence-based MNT protocols'}
              </div>
            </div>
            <div className="pt-3">
              <div className="text-2xl font-bold font-mono-num skin-accent-text">18</div>
              <div className="text-xs skin-text-subtle mt-0.5">
                {lang === 'ar' ? 'فئة غذائية (مصرية وخليجية وعالمية)' : 'Food categories (USDA/Egypt/Gulf)'}
              </div>
            </div>
            <div className="pt-3">
              <div className="text-2xl font-bold font-mono-num skin-accent-text">20</div>
              <div className="text-xs skin-text-subtle mt-0.5">
                {lang === 'ar' ? 'تصميماً (Skins) بوضع فاتح وداكن' : 'Clinical skins (Light & Dark)'}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 text-xs skin-text-subtle pt-2">
            <ShieldCheck className="w-4 h-4 shrink-0 skin-accent-text mt-0.5" />
            <span>
              {lang === 'ar'
                ? 'يعمل محلياً عبر قاعدة بيانات SQLite حقيقية مع عزل متعدد العيادات (Multi-Tenant) وتشفير كلمات المرور عبر scrypt.'
                : 'Runs on a real local SQLite database with strict multi-tenant clinic isolation, scrypt password hashing, and in-memory session tokens.'}
            </span>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6">
          <div className="skin-bg-surface border skin-border rounded-xl p-6 lg:p-8 shadow-sm">
            {mode !== 'setup' && (
              <div className="flex items-center gap-1 p-1 rounded-lg skin-bg-surface-alt border skin-border mb-6">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); }}
                  className={`flex-1 py-2 px-3 text-xs font-medium rounded-md transition cursor-pointer ${
                    mode === 'login' ? 'skin-accent-bg' : 'skin-text-muted hover:opacity-80'
                  }`}
                >
                  {lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setError(''); }}
                  className={`flex-1 py-2 px-3 text-xs font-medium rounded-md transition cursor-pointer ${
                    mode === 'register' ? 'skin-accent-bg' : 'skin-text-muted hover:opacity-80'
                  }`}
                >
                  {lang === 'ar' ? 'تسجيل مركز / عيادة جديدة' : 'New Clinic Workspace'}
                </button>
              </div>
            )}

            <div className="flex items-center gap-2.5 mb-5">
              {mode === 'login' ? (
                <Lock className="w-5 h-5 skin-accent-text" />
              ) : (
                <Building2 className="w-5 h-5 skin-accent-text" />
              )}
              <div>
                <h2 className="text-lg font-semibold skin-text">
                  {mode === 'setup'
                    ? lang === 'ar' ? 'الإعداد الأولي لمالك العيادة' : 'Initial Clinic Owner Setup'
                    : mode === 'register'
                      ? lang === 'ar' ? 'إنشاء مساحة عيادة معزولة' : 'Register Isolated Clinic Tenant'
                      : lang === 'ar' ? 'دخول أخصائي التغذية / المركز' : 'Sign In to Your Clinic'}
                </h2>
                <p className="text-xs skin-text-subtle">
                  {mode === 'setup'
                    ? lang === 'ar' ? 'يتم تنفيذ هذه الخطوة مرة واحدة فقط لإنشاء الحساب الرئيسي.' : 'One-time bootstrap creating the first isolated clinic owner account.'
                    : mode === 'register'
                      ? lang === 'ar' ? 'تحصل كل عيادة على قاعدة بيانات مرضى معزولة تماماً.' : 'Each clinic receives strictly isolated patient records and plans.'
                      : lang === 'ar' ? 'أدخل بريدك الإلكتروني وكلمة المرور.' : 'Enter your credentials to access your clinic workspace.'}
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode !== 'login' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium skin-text-muted mb-1">
                        {lang === 'ar' ? 'اسم العيادة / المركز الطبي' : 'Clinic / Center Name'}
                      </label>
                      <input
                        type="text"
                        required
                        value={clinicName}
                        onChange={(e) => setClinicName(e.target.value)}
                        placeholder={lang === 'ar' ? 'مثال: عيادة الشفاء للتغذية العلاجية' : 'e.g., Al-Shifa Nutrition Clinic'}
                        className="w-full px-3 py-2 text-sm rounded-lg border skin-border skin-bg-surface skin-text focus:outline-none focus:ring-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium skin-text-muted mb-1">
                        {lang === 'ar' ? 'الدولة' : 'Country'}
                      </label>
                      <select
                        value={country}
                        onChange={(e) => setCountry(e.target.value as 'EG' | 'SA' | 'AE' | 'INTL')}
                        className="w-full px-3 py-2 text-sm rounded-lg border skin-border skin-bg-surface skin-text"
                      >
                        <option value="EG">{lang === 'ar' ? 'مصر' : 'Egypt'}</option>
                        <option value="SA">{lang === 'ar' ? 'السعودية' : 'Saudi Arabia'}</option>
                        <option value="AE">{lang === 'ar' ? 'الإمارات' : 'UAE'}</option>
                        <option value="INTL">{lang === 'ar' ? 'دولي' : 'International'}</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium skin-text-muted mb-1">
                        {lang === 'ar' ? 'اسم الأخصائي / المالك' : 'Full Name'}
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={lang === 'ar' ? 'د. عبد الرحمن تامر' : 'Dr. Full Name'}
                        className="w-full px-3 py-2 text-sm rounded-lg border skin-border skin-bg-surface skin-text"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium skin-text-muted mb-1">
                        {lang === 'ar' ? 'المؤهلات (اختياري)' : 'Qualifications (optional)'}
                      </label>
                      <input
                        type="text"
                        value={qualifications}
                        onChange={(e) => setQualifications(e.target.value)}
                        placeholder="MSc Clinical Nutrition, RD"
                        className="w-full px-3 py-2 text-sm rounded-lg border skin-border skin-bg-surface skin-text"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium skin-text-muted mb-1">
                  {lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="clinician@clinic.com"
                  className="w-full px-3 py-2 text-sm rounded-lg border skin-border skin-bg-surface skin-text"
                />
              </div>

              <div>
                <label className="block text-xs font-medium skin-text-muted mb-1">
                  {lang === 'ar' ? 'كلمة المرور' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={mode === 'login' ? 1 : 8}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? '••••••••' : lang === 'ar' ? '8 أحرف على الأقل' : 'Minimum 8 characters'}
                  className="w-full px-3 py-2 text-sm rounded-lg border skin-border skin-bg-surface skin-text"
                />
              </div>

              {mode === 'setup' && requiresCode && (
                <div>
                  <label className="block text-xs font-medium skin-text-muted mb-1">
                    {lang === 'ar' ? 'رمز الإعداد' : 'Setup Code'}
                  </label>
                  <input
                    type="password"
                    required
                    value={setupCode}
                    onChange={(e) => setSetupCode(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border skin-border skin-bg-surface skin-text"
                  />
                </div>
              )}

              {mode !== 'login' && !isTrialBuild && (
                <label className="flex items-center gap-2 text-xs skin-text-muted cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={loadSampleData}
                    onChange={(e) => setLoadSampleData(e.target.checked)}
                    className="rounded"
                  />
                  <span>
                    {lang === 'ar'
                      ? 'إضافة 4 ملفات مرضى سريرية نموذجية مع تحاليل وزيارات لبدء العمل فوراً داخل عيادتك'
                      : 'Seed 4 clinical reference patient records (visits, labs, meds) inside your isolated clinic workspace'}
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold skin-accent-bg transition cursor-pointer disabled:opacity-60"
              >
                {busy
                  ? lang === 'ar' ? 'جاري التنفيذ...' : 'Processing...'
                  : mode === 'setup'
                    ? lang === 'ar' ? 'إنشاء حساب المالك وبدء النظام' : 'Create Clinic Owner & Launch'
                    : mode === 'register'
                      ? lang === 'ar' ? 'إنشاء العيادة والدخول' : 'Create Clinic Workspace'
                      : lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
