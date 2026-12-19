import React, { useEffect, useState, useCallback } from 'react';
import {
  LayoutDashboard,
  Users,
  Ruler,
  Flame,
  PieChart,
  Database,
  ArrowLeftRight,
  BookOpen,
  CalendarRange,
  TrendingDown,
  FlaskConical,
  Pill,
  FileText,
  ShieldCheck,
  Globe,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { UI_LABELS, type Lang } from '../shared/i18n.ts';
import { applySkinToDocument, CLINICAL_SKINS } from '../shared/skins.ts';
import type { NavSection, PatientRecord, SessionUser } from './types.ts';
import { apiFetch, setAuthToken } from './api.ts';
import { AuthGate } from './components/AuthGate.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { PatientsView } from './components/PatientsView.tsx';
import { AnthropometryView } from './components/AnthropometryView.tsx';
import { EnergyCalcView } from './components/EnergyCalcView.tsx';
import { MacrosView } from './components/MacrosView.tsx';
import { FoodDatabaseView } from './components/FoodDatabaseView.tsx';
import { ExchangeSystemView } from './components/ExchangeSystemView.tsx';
import { ProtocolsView } from './components/ProtocolsView.tsx';
import { MealPlanBuilderView } from './components/MealPlanBuilderView.tsx';
import { FollowUpView } from './components/FollowUpView.tsx';
import { LabsView } from './components/LabsView.tsx';
import { MedicationsView } from './components/MedicationsView.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { AdminView } from './components/AdminView.tsx';

export default function App() {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('mdcp_lang') as Lang) || 'ar');
  const [isDark, setIsDark] = useState<boolean>(() => localStorage.getItem('mdcp_theme') === 'dark');
  const [skinId, setSkinId] = useState<string>(() => localStorage.getItem('mdcp_skin') || 'slate-teal');

  const [user, setUser] = useState<SessionUser | null>(null);
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [sharedTargetKcal, setSharedTargetKcal] = useState<number>(1850);

  // Sync RTL/LTR & Skin/Theme
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('mdcp_lang', lang);
  }, [lang]);

  useEffect(() => {
    applySkinToDocument(skinId, isDark);
    localStorage.setItem('mdcp_skin', skinId);
    localStorage.setItem('mdcp_theme', isDark ? 'dark' : 'light');
  }, [skinId, isDark]);

  const loadPatients = useCallback(async () => {
    if (!user) return;
    try {
      const list = await apiFetch<PatientRecord[]>('/api/patients?status=all');
      setPatients(list);
      setSelectedPatientId((prev) => {
        if (prev && list.some((p) => p.id === prev)) return prev;
        const firstActive = list.find((p) => p.status === 'active') || list[0];
        return firstActive ? firstActive.id : '';
      });
    } catch {
      // ignore if unauthorized role
    }
  }, [user]);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setPatients([]);
    setSelectedPatientId('');
  };

  if (!user) {
    return (
      <AuthGate
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onAuthenticated={(u) => setUser(u)}
      />
    );
  }

  const selectedPatient = patients.find((p) => p.id === selectedPatientId) ?? null;

  const navGroups: Array<{
    title: { ar: string; en: string };
    items: Array<{ id: NavSection; icon: React.ComponentType<{ className?: string }> }>;
  }> = [
    {
      title: UI_LABELS.groups.overview,
      items: [
        { id: 'dashboard', icon: LayoutDashboard },
        { id: 'patients', icon: Users },
      ],
    },
    {
      title: UI_LABELS.groups.clinical,
      items: [
        { id: 'anthropometry', icon: Ruler },
        { id: 'energy', icon: Flame },
        { id: 'macros', icon: PieChart },
      ],
    },
    {
      title: UI_LABELS.groups.nutrition,
      items: [
        { id: 'foods', icon: Database },
        { id: 'exchanges', icon: ArrowLeftRight },
        { id: 'protocols', icon: BookOpen },
        { id: 'mealPlans', icon: CalendarRange },
      ],
    },
    {
      title: UI_LABELS.groups.records,
      items: [
        { id: 'followup', icon: TrendingDown },
        { id: 'labs', icon: FlaskConical },
        { id: 'medications', icon: Pill },
      ],
    },
    {
      title: UI_LABELS.groups.system,
      items: [
        { id: 'reports', icon: FileText },
        { id: 'admin', icon: ShieldCheck },
      ],
    },
  ];

  const handleNavClick = (id: NavSection) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-4 border-b skin-sidebar-border">
        <div className="text-sm font-bold skin-text whitespace-nowrap truncate">Medical Diet Calc Pro</div>
        <div className="text-[11px] skin-text-subtle truncate mt-0.5">{user.tenantName}</div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {navGroups.map((g, gi) => (
          <div key={gi}>
            <div className="px-2.5 mb-1 text-[11px] font-medium skin-text-subtle">
              {g.title[lang]}
            </div>
            <div className="space-y-0.5">
              {g.items.map(({ id, icon: Icon }) => {
                const active = activeNav === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleNavClick(id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-md transition cursor-pointer whitespace-nowrap ${
                      active ? 'skin-accent-bg' : 'skin-text-muted hover:skin-bg-surface-alt hover:skin-text'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{UI_LABELS.nav[id][lang]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t skin-sidebar-border text-xs space-y-2">
        <div className="px-1">
          <div className="font-medium skin-text truncate">{user.fullName}</div>
          <div className="text-[11px] skin-text-subtle capitalize">{user.roleId}</div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border skin-border skin-text-muted hover:skin-text transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{UI_LABELS.common.logout[lang]}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex skin-bg-canvas">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-64 shrink-0 skin-bg-sidebar border-e skin-sidebar-border h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[80vw] skin-bg-sidebar border-e skin-sidebar-border h-full relative">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 end-3 p-1 skin-text-muted cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarContent}
          </div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* DevExpress-style Top Toolbar */}
        <header className="no-print h-14 px-4 lg:px-6 skin-bg-surface border-b skin-border flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded border skin-border skin-text cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-sm lg:text-base font-semibold skin-text whitespace-nowrap truncate">
              {UI_LABELS.nav[activeNav][lang]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Active Patient Context Selector */}
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="hidden sm:block max-w-[200px] px-2.5 py-1.5 text-xs rounded-md border skin-border skin-bg-surface-alt skin-text truncate"
              aria-label="Active patient selector"
            >
              <option value="">{lang === 'ar' ? '— اختر المريض —' : '— Select Patient —'}</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.patient_code} · {p.full_name}
                </option>
              ))}
            </select>

            {/* Quick Skin Selector */}
            <select
              value={skinId}
              onChange={(e) => setSkinId(e.target.value)}
              className="hidden md:block max-w-[130px] px-2 py-1.5 text-xs rounded-md border skin-border skin-bg-surface skin-text"
              aria-label="UI Skin"
            >
              {CLINICAL_SKINS.map((s) => (
                <option key={s.id} value={s.id}>{lang === 'ar' ? s.nameAr : s.nameEn}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border skin-border skin-bg-surface skin-text hover:opacity-80 cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'EN' : 'AR'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="inline-flex items-center justify-center p-1.5 rounded-md border skin-border skin-bg-surface skin-text hover:opacity-80 cursor-pointer"
              aria-label="Toggle dark mode"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {activeNav === 'dashboard' && (
            <DashboardView
              lang={lang}
              onNavigate={handleNavClick}
              onSelectPatientId={setSelectedPatientId}
            />
          )}
          {activeNav === 'patients' && (
            <PatientsView
              lang={lang}
              patients={patients}
              onRefresh={loadPatients}
              onSelectPatient={setSelectedPatientId}
            />
          )}
          {activeNav === 'anthropometry' && (
            <AnthropometryView
              lang={lang}
              selectedPatient={selectedPatient}
              onPatientUpdated={loadPatients}
            />
          )}
          {activeNav === 'energy' && (
            <EnergyCalcView
              lang={lang}
              selectedPatient={selectedPatient}
              onApplyTargetKcal={(kcal, nextNav) => {
                setSharedTargetKcal(kcal);
                setActiveNav(nextNav);
              }}
            />
          )}
          {activeNav === 'macros' && (
            <MacrosView
              lang={lang}
              selectedPatient={selectedPatient}
              initialKcal={sharedTargetKcal}
            />
          )}
          {activeNav === 'foods' && <FoodDatabaseView lang={lang} />}
          {activeNav === 'exchanges' && <ExchangeSystemView lang={lang} />}
          {activeNav === 'protocols' && <ProtocolsView lang={lang} />}
          {activeNav === 'mealPlans' && (
            <MealPlanBuilderView
              lang={lang}
              selectedPatient={selectedPatient}
              initialKcal={sharedTargetKcal}
            />
          )}
          {activeNav === 'followup' && (
            <FollowUpView
              lang={lang}
              selectedPatient={selectedPatient}
              onPatientUpdated={loadPatients}
            />
          )}
          {activeNav === 'labs' && <LabsView lang={lang} selectedPatient={selectedPatient} />}
          {activeNav === 'medications' && <MedicationsView lang={lang} selectedPatient={selectedPatient} />}
          {activeNav === 'reports' && (
            <ReportsView lang={lang} user={user} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'admin' && (
            <AdminView
              lang={lang}
              user={user}
              skinId={skinId}
              onChangeSkin={setSkinId}
              isDark={isDark}
              onToggleTheme={() => setIsDark((d) => !d)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
