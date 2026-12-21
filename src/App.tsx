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
  Printer,
  FileDown,
  HeartPulse,
  Stethoscope,
  Sparkles,
  Dumbbell,
  ShieldPlus,
  Utensils,
  Share2,
  CalendarDays,
  CalendarClock,
  GraduationCap,
  Activity,
  Calculator,
  FileSignature,
  BarChart3,
  MessageCircle,
  FilePlus2,
  Wallet,
  Camera,
  BellRing,
  Search,
  Syringe,
  Package,
  NotebookPen,
  Percent,
  FileJson,
  TrendingUp,
  Clock,
  FileSpreadsheet,
  UsersRound,
  Ticket,
  MoonStar,
  Droplets,
  UtensilsCrossed,
  Plane,
  QrCode,
  ClipboardList,
  CalendarCheck2,
  ShieldAlert,
  BriefcaseBusiness,
  Brain,
  ChefHat,
  History,
  Target,
  Zap,
  FileBadge2,
  Star,
  ChevronDown,
  ChevronRight,
  Pin,
  BookOpenCheck,
  KeyRound,
} from 'lucide-react';
import { UI_LABELS, type Lang } from '../shared/i18n.ts';
import { applySkinToDocument, CLINICAL_SKINS } from '../shared/skins.ts';
import type { NavSection, PatientRecord, SessionUser } from './types.ts';
import { apiFetch, setAuthToken } from './api.ts';
import { ClinicProvider, useClinic } from './contexts/ClinicContext.tsx';
import { PermissionsProvider, usePermissions } from './contexts/PermissionsContext.tsx';
import { PrintClinicHeader } from './components/PrintClinicHeader.tsx';
import { AuthGate } from './components/AuthGate.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { PatientsView } from './components/PatientsView.tsx';
import { AnthropometryView } from './components/AnthropometryView.tsx';
import { EnergyCalcView } from './components/EnergyCalcView.tsx';
import { MacrosView } from './components/MacrosView.tsx';
import { ClinicalCareView } from './components/ClinicalCareView.tsx';
import { SpecialtyCalcsView } from './components/SpecialtyCalcsView.tsx';
import { SpecialToolsView } from './components/SpecialToolsView.tsx';
import { SportsPediatricsView } from './components/SportsPediatricsView.tsx';
import { WellnessPracticeView } from './components/WellnessPracticeView.tsx';
import { FoodDatabaseView } from './components/FoodDatabaseView.tsx';
import { ExchangeSystemView } from './components/ExchangeSystemView.tsx';
import { ProtocolsView } from './components/ProtocolsView.tsx';
import { MealPlanBuilderView } from './components/MealPlanBuilderView.tsx';
import { FollowUpView } from './components/FollowUpView.tsx';
import { LabsView } from './components/LabsView.tsx';
import { MedicationsView } from './components/MedicationsView.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { AdminView } from './components/AdminView.tsx';
import { DietaryRecallView } from './components/DietaryRecallView.tsx';
import { PatientHandoutView } from './components/PatientHandoutView.tsx';
import { ClinicOpsView } from './components/ClinicOpsView.tsx';
import { WeeklyPlannerView } from './components/WeeklyPlannerView.tsx';
import { EducationHandoutsView } from './components/EducationHandoutsView.tsx';
import { InBodyView } from './components/InBodyView.tsx';
import { LabToolsView } from './components/LabToolsView.tsx';
import { IntakeConsentView } from './components/IntakeConsentView.tsx';
import { OutcomesView } from './components/OutcomesView.tsx';
import { WhatsAppCenterView } from './components/WhatsAppCenterView.tsx';
import { ReferralLettersView } from './components/ReferralLettersView.tsx';
import { ClinicFinanceView } from './components/ClinicFinanceView.tsx';
import { ProgressPhotosView } from './components/ProgressPhotosView.tsx';
import { RecallQueueView } from './components/RecallQueueView.tsx';
import { CommandPalette } from './components/CommandPalette.tsx';
import { Glp1TrackerView } from './components/Glp1TrackerView.tsx';
import { InventoryView } from './components/InventoryView.tsx';
import { SymptomDiaryView } from './components/SymptomDiaryView.tsx';
import { CommissionsView } from './components/CommissionsView.tsx';
import { PatientTransferView } from './components/PatientTransferView.tsx';
import { ReverseDietView } from './components/ReverseDietView.tsx';
import { MedScheduleView } from './components/MedScheduleView.tsx';
import { MonthlyClosingView } from './components/MonthlyClosingView.tsx';
import { FamilyMealsView } from './components/FamilyMealsView.tsx';
import { PackagesView } from './components/PackagesView.tsx';
import { FastingPlannerView } from './components/FastingPlannerView.tsx';
import { HydrationTrackerView } from './components/HydrationTrackerView.tsx';
import { DiningOutView } from './components/DiningOutView.tsx';
import { TravelGuideView } from './components/TravelGuideView.tsx';
import { PatientPortalView } from './components/PatientPortalView.tsx';
import { PublicPortalPage } from './components/PublicPortalPage.tsx';
import { SoapNotesView } from './components/SoapNotesView.tsx';
import { LabScheduleView } from './components/LabScheduleView.tsx';
import { AllergySwapsView } from './components/AllergySwapsView.tsx';
import { ShiftWorkPlannerView } from './components/ShiftWorkPlannerView.tsx';
import { SleepStressView } from './components/SleepStressView.tsx';
import { RecipeScalerView } from './components/RecipeScalerView.tsx';
import { ClinicalTimelineView } from './components/ClinicalTimelineView.tsx';
import { PatientGoalsView } from './components/PatientGoalsView.tsx';
import { WorkoutFuelingView } from './components/WorkoutFuelingView.tsx';
import { MedicalCertificatesView } from './components/MedicalCertificatesView.tsx';
import { FeedbackSurveyView } from './components/FeedbackSurveyView.tsx';
import { UserManualView } from './components/UserManualView.tsx';
import { LicenseModal, type ClientLicenseStatus } from './components/LicenseModal.tsx';

function AppShell({
  lang,
  onToggleLang,
  isDark,
  onToggleTheme,
  skinId,
  onChangeSkin,
  fontScale,
  onChangeFontScale,
  user,
  onLogout,
}: {
  lang: Lang;
  onToggleLang: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  skinId: string;
  onChangeSkin: (id: string) => void;
  fontScale: number;
  onChangeFontScale: (n: number) => void;
  user: SessionUser;
  onLogout: () => void;
}) {
  const { clinic } = useClinic();
  const { canView, canAction } = usePermissions();

  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [pinnedScreens, setPinnedScreens] = useState<NavSection[]>(() => {
    try {
      const raw = localStorage.getItem('mdcp_fav_screens');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as NavSection[];
      }
    } catch {
      // fall through
    }
    return ['dashboard', 'patients', 'weeklyPlanner', 'clinicOps', 'reports'];
  });
  const [collapsedGroups, setCollapsedGroups] = useState<Record<number, boolean>>(() => {
    try {
      const raw = localStorage.getItem('mdcp_collapsed_groups');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed as Record<number, boolean>;
      }
    } catch {
      // fall through
    }
    return {};
  });

  const togglePin = (id: NavSection, e: React.MouseEvent) => {
    e.stopPropagation();
    setPinnedScreens((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem('mdcp_fav_screens', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleGroup = (gi: number) => {
    setCollapsedGroups((prev) => {
      const next = { ...prev, [gi]: !prev[gi] };
      try {
        localStorage.setItem('mdcp_collapsed_groups', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [sharedTargetKcal, setSharedTargetKcal] = useState<number>(1850);
  const [licenseStatus, setLicenseStatus] = useState<ClientLicenseStatus | null>(null);
  const [licenseOpen, setLicenseOpen] = useState(false);

  const loadLicense = useCallback(async () => {
    try {
      const st = await apiFetch<ClientLicenseStatus>('/api/license/status');
      setLicenseStatus(st);
    } catch {
      // ignore if offline or unauthorized
    }
  }, []);

  const loadPatients = useCallback(async () => {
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
    loadLicense();
  }, [loadLicense]);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  // Ensure active screen stays accessible when permissions change
  useEffect(() => {
    if (!canView(activeNav)) {
      const fallbackOrder: NavSection[] = ['dashboard', 'patients', 'clinicalTimeline', 'patientGoals', 'patientTransfer', 'patientPortal', 'anthropometry', 'inbody', 'progressPhotos', 'energy', 'macros', 'reverseDiet', 'hydrationTracker', 'sleepStressTracker', 'workoutFueling', 'fastingPlanner', 'clinicalCare', 'specialtyCalcs', 'specialTools', 'sportsPediatrics', 'wellnessPractice', 'glp1Tracker', 'dietaryRecall', 'symptomDiary', 'familyMeals', 'recipeScaler', 'allergySwapMatrix', 'shiftWorkPlanner', 'diningOut', 'travelGuide', 'weeklyPlanner', 'patientHandout', 'education', 'whatsappCenter', 'clinicOps', 'soapNotes', 'medicalCertificates', 'packages', 'clinicFinance', 'commissions', 'monthlyClosing', 'inventory', 'recallQueue', 'intakeForms', 'referrals', 'feedbackSurvey', 'outcomes', 'foods', 'exchanges', 'protocols', 'mealPlans', 'followup', 'labs', 'labSchedule', 'labTools', 'medications', 'medSchedule', 'reports', 'admin'];
      const allowed = fallbackOrder.find((s) => canView(s));
      if (allowed && allowed !== activeNav) setActiveNav(allowed);
    }
  }, [activeNav, canView]);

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
        { id: 'patientTransfer', icon: FileJson },
        { id: 'patientPortal', icon: QrCode },
        { id: 'userManual', icon: BookOpenCheck },
      ],
    },
    {
      title: UI_LABELS.groups.clinical,
      items: [
        { id: 'anthropometry', icon: Ruler },
        { id: 'inbody', icon: Activity },
        { id: 'progressPhotos', icon: Camera },
        { id: 'energy', icon: Flame },
        { id: 'macros', icon: PieChart },
        { id: 'clinicalCare', icon: HeartPulse },
        { id: 'specialtyCalcs', icon: Stethoscope },
        { id: 'specialTools', icon: Sparkles },
        { id: 'sportsPediatrics', icon: Dumbbell },
        { id: 'wellnessPractice', icon: ShieldPlus },
        { id: 'glp1Tracker', icon: Syringe },
        { id: 'reverseDiet', icon: TrendingUp },
        { id: 'hydrationTracker', icon: Droplets },
        { id: 'sleepStressTracker', icon: Brain },
      ],
    },
    {
      title: UI_LABELS.groups.nutrition,
      items: [
        { id: 'dietaryRecall', icon: Utensils },
        { id: 'symptomDiary', icon: NotebookPen },
        { id: 'familyMeals', icon: UsersRound },
        { id: 'recipeScaler', icon: ChefHat },
        { id: 'workoutFueling', icon: Zap },
        { id: 'allergySwapMatrix', icon: ShieldAlert },
        { id: 'shiftWorkPlanner', icon: BriefcaseBusiness },
        { id: 'fastingPlanner', icon: MoonStar },
        { id: 'diningOut', icon: UtensilsCrossed },
        { id: 'travelGuide', icon: Plane },
        { id: 'foods', icon: Database },
        { id: 'exchanges', icon: ArrowLeftRight },
        { id: 'protocols', icon: BookOpen },
        { id: 'mealPlans', icon: CalendarRange },
        { id: 'weeklyPlanner', icon: CalendarClock },
        { id: 'patientHandout', icon: Share2 },
        { id: 'education', icon: GraduationCap },
        { id: 'whatsappCenter', icon: MessageCircle },
      ],
    },
    {
      title: UI_LABELS.groups.records,
      items: [
        { id: 'clinicOps', icon: CalendarDays },
        { id: 'soapNotes', icon: ClipboardList },
        { id: 'packages', icon: Ticket },
        { id: 'clinicFinance', icon: Wallet },
        { id: 'commissions', icon: Percent },
        { id: 'monthlyClosing', icon: FileSpreadsheet },
        { id: 'inventory', icon: Package },
        { id: 'recallQueue', icon: BellRing },
        { id: 'intakeForms', icon: FileSignature },
        { id: 'referrals', icon: FilePlus2 },
        { id: 'followup', icon: TrendingDown },
        { id: 'labs', icon: FlaskConical },
        { id: 'labSchedule', icon: CalendarCheck2 },
        { id: 'labTools', icon: Calculator },
        { id: 'medications', icon: Pill },
        { id: 'medSchedule', icon: Clock },
      ],
    },
    {
      title: UI_LABELS.groups.system,
      items: [
        { id: 'outcomes', icon: BarChart3 },
        { id: 'clinicalTimeline', icon: History },
        { id: 'patientGoals', icon: Target },
        { id: 'medicalCertificates', icon: FileBadge2 },
        { id: 'feedbackSurvey', icon: Star },
        { id: 'reports', icon: FileText },
        { id: 'admin', icon: ShieldCheck },
      ],
    },
  ];

  const handleNavClick = (id: NavSection) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
  };

  const handlePrintScreen = () => {
    window.print();
  };

  const handleExportPdf = () => {
    const prevTitle = document.title;
    const screenName = UI_LABELS.nav[activeNav][lang];
    const patientSuffix = selectedPatient ? ` - ${selectedPatient.full_name}` : '';
    const dateSuffix = new Date().toISOString().slice(0, 10);
    document.title = `${clinic.clinicName || 'MDCP'} - ${screenName}${patientSuffix} (${dateSuffix})`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 1000);
  };

  const canPrintHere = canAction(activeNav, 'canPrint');
  const canExportHere = canAction(activeNav, 'canExport');

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-4 border-b skin-sidebar-border flex items-center gap-2.5">
        <img
          src={clinic.logoDataUrl || '/app-icon.jpg'}
          alt="Medical Diet Calculator Pro"
          referrerPolicy="no-referrer"
          className="w-9 h-9 rounded-lg object-cover border skin-border shrink-0 shadow-sm"
        />
        <div className="min-w-0">
          <div className="text-sm font-bold skin-text whitespace-nowrap truncate">Medical Diet Calc Pro</div>
          <div className="text-[11px] skin-text-subtle truncate mt-0.5">{clinic.clinicName || user.tenantName}</div>
        </div>
      </div>

      <div className="px-3 pt-2.5 pb-1">
        <div className="relative">
          <Search className="w-3.5 h-3.5 skin-text-subtle absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
          <input
            type="text"
            value={sidebarSearch}
            onChange={(e) => setSidebarSearch(e.target.value)}
            placeholder={lang === 'ar' ? 'ابحث في الشاشات...' : 'Filter screens...'}
            className="w-full ps-8 pe-7 py-1.5 text-xs rounded-md border skin-border skin-bg-surface-alt skin-text placeholder:skin-text-subtle focus:outline-none"
          />
          {sidebarSearch && (
            <button
              type="button"
              onClick={() => setSidebarSearch('')}
              className="absolute top-1/2 -translate-y-1/2 end-2 skin-text-subtle hover:skin-text cursor-pointer"
              aria-label="Clear filter"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-3">
        {(() => {
          const q = sidebarSearch.trim().toLowerCase();
          const allFlat = navGroups.flatMap((g) => g.items);
          const pinnedItems = pinnedScreens
            .map((pid) => allFlat.find((it) => it.id === pid))
            .filter((it): it is NonNullable<typeof it> => Boolean(it && canView(it.id)))
            .filter((it) => {
              if (!q) return true;
              const lbl = UI_LABELS.nav[it.id];
              return lbl.ar.toLowerCase().includes(q) || lbl.en.toLowerCase().includes(q) || it.id.toLowerCase().includes(q);
            });

          const renderRow = (id: NavSection, Icon: React.ComponentType<{ className?: string }>, keyPrefix: string) => {
            const active = activeNav === id;
            const isPinned = pinnedScreens.includes(id);
            return (
              <div
                key={`${keyPrefix}_${id}`}
                className={`group flex items-center rounded-md transition ${
                  active ? 'skin-accent-bg' : 'skin-text-muted hover:skin-bg-surface-alt hover:skin-text'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleNavClick(id)}
                  className="flex-1 min-w-0 flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{UI_LABELS.nav[id][lang]}</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => togglePin(id, e)}
                  title={isPinned ? (lang === 'ar' ? 'إزالة من المفضلة' : 'Unpin') : (lang === 'ar' ? 'تثبيت في المفضلة' : 'Pin to favorites')}
                  aria-label={isPinned ? 'Unpin screen' : 'Pin screen'}
                  className={`p-1.5 me-1 rounded cursor-pointer transition shrink-0 ${
                    isPinned
                      ? active
                        ? 'opacity-90'
                        : 'skin-accent-text opacity-85 hover:opacity-100'
                      : 'opacity-0 group-hover:opacity-60 hover:!opacity-100'
                  }`}
                >
                  <Pin className={`w-3 h-3 ${isPinned ? 'fill-current' : ''}`} />
                </button>
              </div>
            );
          };

          return (
            <>
              {pinnedItems.length > 0 && (
                <div className="pb-2 border-b skin-sidebar-border">
                  <div className="px-2.5 mb-1 flex items-center gap-1.5 text-[11px] font-semibold skin-accent-text">
                    <Pin className="w-3 h-3 fill-current" />
                    <span>{lang === 'ar' ? 'المفضلة المثبّتة' : 'Pinned Favorites'}</span>
                  </div>
                  <div className="space-y-0.5">
                    {pinnedItems.map(({ id, icon: Icon }) => renderRow(id, Icon, 'pin'))}
                  </div>
                </div>
              )}

              {navGroups.map((g, gi) => {
                const visibleItems = g.items
                  .filter(({ id }) => canView(id))
                  .filter(({ id }) => {
                    if (!q) return true;
                    const lbl = UI_LABELS.nav[id];
                    return lbl.ar.toLowerCase().includes(q) || lbl.en.toLowerCase().includes(q) || id.toLowerCase().includes(q);
                  });
                if (visibleItems.length === 0) return null;
                const isCollapsed = !q && Boolean(collapsedGroups[gi]);
                return (
                  <div key={gi}>
                    <button
                      type="button"
                      onClick={() => toggleGroup(gi)}
                      className="w-full px-2.5 py-1 mb-0.5 flex items-center justify-between gap-1 text-[11px] font-semibold skin-text-subtle hover:skin-text transition cursor-pointer rounded"
                    >
                      <span className="flex items-center gap-1 truncate">
                        {isCollapsed ? (
                          <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${lang === 'ar' ? 'rotate-180' : ''}`} />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="truncate">{g.title[lang]}</span>
                      </span>
                      <span className="text-[10px] font-mono-num opacity-70">{visibleItems.length}</span>
                    </button>
                    {!isCollapsed && (
                      <div className="space-y-0.5">
                        {visibleItems.map(({ id, icon: Icon }) => renderRow(id, Icon, `g${gi}`))}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          );
        })()}
      </nav>

      <div className="p-3 border-t skin-sidebar-border text-xs space-y-2">
        <div className="px-1">
          <div className="font-medium skin-text truncate">{user.fullName}</div>
          <div className="text-[11px] skin-text-subtle capitalize">{user.roleId}</div>
        </div>
        <button
          type="button"
          onClick={onLogout}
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
        {/* Top Toolbar with Print, Export PDF & Font Size Scaling on EVERY screen */}
        <header className="no-print min-h-14 py-1.5 px-3 lg:px-5 skin-bg-surface border-b skin-border flex flex-wrap items-center justify-between gap-2 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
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

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {/* Global Quick Search (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md border skin-border skin-bg-surface-alt skin-text-muted hover:skin-text cursor-pointer"
              title="Ctrl + K"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{lang === 'ar' ? 'بحث سريع' : 'Quick Find'}</span>
              <kbd className="hidden md:inline text-[10px] px-1 rounded border skin-border font-mono-num">Ctrl+K</kbd>
            </button>

            {/* Active Patient Context Selector */}
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="hidden sm:block max-w-[180px] px-2 py-1 text-xs rounded-md border skin-border skin-bg-surface-alt skin-text truncate"
              aria-label="Active patient selector"
            >
              <option value="">{lang === 'ar' ? '— اختر المريض —' : '— Select Patient —'}</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.patient_code} · {p.full_name}
                </option>
              ))}
            </select>

            {/* Global Print & Export PDF buttons (present on EVERY screen) */}
            {(user.roleId === 'owner' || user.roleId === 'administrator') && (
              <button
                type="button"
                onClick={() => setLicenseOpen(true)}
                title={lang === 'ar' ? 'الترخيص وتفعيل النسخة الكاملة' : 'License & Activation'}
                className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md border cursor-pointer whitespace-nowrap ${
                  licenseStatus?.isTrialMode
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'skin-border skin-bg-surface skin-text hover:opacity-80'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                {licenseStatus?.isTrialMode && (
                  <span className="font-mono-num">
                    {licenseStatus.patientCount}/{licenseStatus.maxPatients ?? 5}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNavClick('userManual')}
              title={lang === 'ar' ? 'دليل الاستخدام وأمثلة الحالات' : 'User Manual & Clinical Cases'}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border skin-border skin-bg-surface skin-text hover:opacity-80 cursor-pointer whitespace-nowrap"
            >
              <BookOpenCheck className="w-3.5 h-3.5 skin-accent-text" />
              <span className="hidden lg:inline">{lang === 'ar' ? 'دليل الاستخدام' : 'Manual'}</span>
            </button>
            {canPrintHere && (
              <button
                type="button"
                onClick={handlePrintScreen}
                title={lang === 'ar' ? 'طباعة الشاشة الحالية بترويسة المركز الطبي' : 'Print current screen with clinic header'}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border skin-border skin-bg-surface skin-text hover:opacity-80 cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 skin-accent-text" />
                <span className="hidden md:inline">{lang === 'ar' ? 'طباعة' : 'Print'}</span>
              </button>
            )}
            {canExportHere && (
              <button
                type="button"
                onClick={handleExportPdf}
                title={lang === 'ar' ? 'تصدير PDF (اختر Save as PDF في نافذة الطباعة)' : 'Export PDF (Choose Save as PDF in print dialog)'}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md skin-accent-bg hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span className="hidden md:inline">PDF</span>
              </button>
            )}

            {/* Font Size Scaling Controls */}
            <div className="inline-flex items-center rounded-md border skin-border skin-bg-surface overflow-hidden" title={lang === 'ar' ? 'تكبير/تصغير خط البرنامج' : 'Adjust app font size'}>
              <button
                type="button"
                onClick={() => onChangeFontScale(Math.max(85, fontScale - 10))}
                className="px-2 py-1 text-xs font-bold skin-text hover:skin-bg-surface-alt cursor-pointer"
                aria-label="Decrease font size"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => onChangeFontScale(100)}
                className="px-1.5 py-1 text-[11px] font-mono-num skin-text-muted border-x skin-border hover:skin-bg-surface-alt cursor-pointer"
                title={lang === 'ar' ? 'إعادة ضبط الحجم 100%' : 'Reset font size to 100%'}
              >
                {fontScale}%
              </button>
              <button
                type="button"
                onClick={() => onChangeFontScale(Math.min(150, fontScale + 10))}
                className="px-2 py-1 text-xs font-bold skin-text hover:skin-bg-surface-alt cursor-pointer"
                aria-label="Increase font size"
              >
                A+
              </button>
            </div>

            {/* Quick Skin Selector */}
            <select
              value={skinId}
              onChange={(e) => onChangeSkin(e.target.value)}
              className="hidden xl:block max-w-[125px] px-2 py-1 text-xs rounded-md border skin-border skin-bg-surface skin-text"
              aria-label="UI Skin"
            >
              {CLINICAL_SKINS.map((s) => (
                <option key={s.id} value={s.id}>{lang === 'ar' ? s.nameAr : s.nameEn}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md border skin-border skin-bg-surface skin-text hover:opacity-80 cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'EN' : 'AR'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center justify-center p-1.5 rounded-md border skin-border skin-bg-surface skin-text hover:opacity-80 cursor-pointer"
              aria-label="Toggle dark mode"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {/* Trial Edition Banner (only visible when running in Trial Mode) */}
          {licenseStatus?.isTrialMode && (
            <div className="no-print mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-semibold text-amber-800 dark:text-amber-200">
                {lang === 'ar'
                  ? `النسخة التجريبية — تم تسجيل ${licenseStatus.patientCount} من ${licenseStatus.maxPatients ?? 5} مرضى مسموح بهم (المتابعة كاملة لجميع الحالات المسجلة)`
                  : `Trial Edition — ${licenseStatus.patientCount} of ${licenseStatus.maxPatients ?? 5} patient records used (full follow-up enabled)`}
              </div>
              <button
                type="button"
                onClick={() => setLicenseOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold bg-amber-600 text-white hover:opacity-90 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'تفعيل النسخة الكاملة' : 'Activate Full Edition'}</span>
              </button>
            </div>
          )}
          {/* Printed Medical Center header on every screen except Report Designer (which renders its own styled header) */}
          {activeNav !== 'reports' && (
            <PrintClinicHeader lang={lang} user={user} screenTitle={UI_LABELS.nav[activeNav][lang]} />
          )}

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
          {activeNav === 'clinicalCare' && (
            <ClinicalCareView
              lang={lang}
              selectedPatient={selectedPatient}
              initialKcal={sharedTargetKcal}
            />
          )}
          {activeNav === 'specialtyCalcs' && (
            <SpecialtyCalcsView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'specialTools' && (
            <SpecialToolsView
              lang={lang}
              selectedPatient={selectedPatient}
              initialKcal={sharedTargetKcal}
            />
          )}
          {activeNav === 'sportsPediatrics' && (
            <SportsPediatricsView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'wellnessPractice' && (
            <WellnessPracticeView
              lang={lang}
              selectedPatient={selectedPatient}
              initialKcal={sharedTargetKcal}
            />
          )}
          {activeNav === 'dietaryRecall' && (
            <DietaryRecallView
              lang={lang}
              selectedPatient={selectedPatient}
              initialKcal={sharedTargetKcal}
            />
          )}
          {activeNav === 'patientHandout' && (
            <PatientHandoutView
              lang={lang}
              user={user}
              selectedPatient={selectedPatient}
              initialKcal={sharedTargetKcal}
            />
          )}
          {activeNav === 'clinicOps' && (
            <ClinicOpsView
              lang={lang}
              user={user}
              patients={patients}
              selectedPatient={selectedPatient}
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
          {activeNav === 'weeklyPlanner' && (
            <WeeklyPlannerView
              lang={lang}
              selectedPatient={selectedPatient}
              initialKcal={sharedTargetKcal}
            />
          )}
          {activeNav === 'education' && (
            <EducationHandoutsView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'inbody' && (
            <InBodyView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'labTools' && <LabToolsView lang={lang} />}
          {activeNav === 'intakeForms' && (
            <IntakeConsentView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'outcomes' && <OutcomesView lang={lang} />}
          {activeNav === 'whatsappCenter' && (
            <WhatsAppCenterView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'referrals' && (
            <ReferralLettersView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'clinicFinance' && <ClinicFinanceView lang={lang} />}
          {activeNav === 'progressPhotos' && (
            <ProgressPhotosView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'recallQueue' && <RecallQueueView lang={lang} />}
          {activeNav === 'glp1Tracker' && (
            <Glp1TrackerView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'inventory' && <InventoryView lang={lang} />}
          {activeNav === 'symptomDiary' && (
            <SymptomDiaryView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'commissions' && <CommissionsView lang={lang} />}
          {activeNav === 'patientTransfer' && (
            <PatientTransferView
              lang={lang}
              selectedPatient={selectedPatient}
              onPatientImported={loadPatients}
            />
          )}
          {activeNav === 'reverseDiet' && (
            <ReverseDietView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'medSchedule' && (
            <MedScheduleView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'monthlyClosing' && <MonthlyClosingView lang={lang} />}
          {activeNav === 'familyMeals' && <FamilyMealsView lang={lang} />}
          {activeNav === 'packages' && (
            <PackagesView lang={lang} selectedPatient={selectedPatient} patients={patients} />
          )}
          {activeNav === 'fastingPlanner' && (
            <FastingPlannerView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'hydrationTracker' && (
            <HydrationTrackerView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'diningOut' && <DiningOutView lang={lang} />}
          {activeNav === 'travelGuide' && (
            <TravelGuideView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'patientPortal' && (
            <PatientPortalView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'soapNotes' && (
            <SoapNotesView lang={lang} selectedPatient={selectedPatient} patients={patients} />
          )}
          {activeNav === 'labSchedule' && (
            <LabScheduleView lang={lang} selectedPatient={selectedPatient} patients={patients} />
          )}
          {activeNav === 'allergySwapMatrix' && <AllergySwapsView lang={lang} />}
          {activeNav === 'shiftWorkPlanner' && (
            <ShiftWorkPlannerView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'sleepStressTracker' && (
            <SleepStressView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'recipeScaler' && <RecipeScalerView lang={lang} />}
          {activeNav === 'clinicalTimeline' && (
            <ClinicalTimelineView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'patientGoals' && (
            <PatientGoalsView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'workoutFueling' && (
            <WorkoutFuelingView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'medicalCertificates' && (
            <MedicalCertificatesView lang={lang} selectedPatient={selectedPatient} patients={patients} />
          )}
          {activeNav === 'feedbackSurvey' && (
            <FeedbackSurveyView lang={lang} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'userManual' && (
            <UserManualView lang={lang} onNavigate={handleNavClick} />
          )}
          {activeNav === 'reports' && (
            <ReportsView lang={lang} user={user} selectedPatient={selectedPatient} />
          )}
          {activeNav === 'admin' && (
            <AdminView
              lang={lang}
              user={user}
              skinId={skinId}
              onChangeSkin={onChangeSkin}
              isDark={isDark}
              onToggleTheme={onToggleTheme}
              fontScale={fontScale}
              onChangeFontScale={onChangeFontScale}
            />
          )}

          {/* Printed Footer Note on every non-report screen */}
          {activeNav !== 'reports' && (clinic.footerNote || clinic.clinicName) && (
            <div className="print-only mt-6 pt-2 border-t border-slate-300 text-[10px] text-slate-500 flex items-center justify-between">
              <span>{clinic.footerNote || clinic.clinicName}</span>
              <span>{clinic.phone || clinic.website}</span>
            </div>
          )}
        </main>
      </div>

      <CommandPalette
        lang={lang}
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        patients={patients}
        allowedScreens={navGroups.flatMap((g) => g.items.map((i) => i.id)).filter((id) => canView(id))}
        onNavigate={handleNavClick}
        onSelectPatient={setSelectedPatientId}
      />

      <LicenseModal
        lang={lang}
        open={licenseOpen}
        status={licenseStatus}
        onClose={() => setLicenseOpen(false)}
        onUpdated={(next) => {
          setLicenseStatus(next);
          loadPatients();
        }}
      />
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('mdcp_lang') as Lang) || 'ar');
  const [isDark, setIsDark] = useState<boolean>(() => localStorage.getItem('mdcp_theme') === 'dark');
  const [skinId, setSkinId] = useState<string>(() => localStorage.getItem('mdcp_skin') || 'slate-teal');
  const [fontScale, setFontScale] = useState<number>(() => {
    const saved = Number(localStorage.getItem('mdcp_font_scale') || '100');
    return Number.isFinite(saved) && saved >= 85 && saved <= 150 ? saved : 100;
  });

  const [user, setUser] = useState<SessionUser | null>(null);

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

  useEffect(() => {
    document.documentElement.style.fontSize = `${fontScale}%`;
    localStorage.setItem('mdcp_font_scale', String(fontScale));
  }, [fontScale]);

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
  };

  const portalToken =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('portal')
      : null;

  if (portalToken) {
    return <PublicPortalPage token={portalToken} lang={lang} />;
  }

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

  return (
    <ClinicProvider userId={user.id} fallbackName={user.tenantName}>
      <PermissionsProvider userId={user.id} roleId={user.roleId}>
        <AppShell
          lang={lang}
          onToggleLang={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          skinId={skinId}
          onChangeSkin={setSkinId}
          fontScale={fontScale}
          onChangeFontScale={setFontScale}
          user={user}
          onLogout={handleLogout}
        />
      </PermissionsProvider>
    </ClinicProvider>
  );
}
