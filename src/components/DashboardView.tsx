import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import {
  ArrowRight,
  Calendar,
  Users,
  FileSpreadsheet,
  AlertCircle,
  FlaskConical,
  Database,
  BookOpen,
  ShieldCheck,
  HardDrive,
  Wallet,
  Clock,
} from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { NavSection } from '../types.ts';
import { apiFetch } from '../api.ts';

interface DashboardData {
  kpis: {
    totalPatients: number;
    activePatients: number;
    newPatients: number;
    followUpDue: number;
    lossProgressCount: number;
    gainProgressCount: number;
    averageBmi: number | null;
    activeMealPlans: number;
    upcomingAppointmentsCount: number;
    totalAbnormalLabs: number;
    foodsCount: number;
    protocolCount: number;
    exchangeGroupCount: number;
    labCatalogCount: number;
    customEquationCount: number;
  };
  bmiDistribution: Array<{ category: string; categoryAr: string; count: number }>;
  genderDistribution: Array<{ name: string; nameAr: string; value: number }>;
  ageDistribution: Array<{ group: string; groupAr: string; count: number }>;
  topDiseases: Array<{ name: string; count: number }>;
  visitsByMonth: Array<{ month: string; visits: number; avgCompliance: number }>;
  labFlagsSummary: Array<{ status: string; statusAr: string; value: number }>;
  mealPlanCalories: Array<{ bucket: string; count: number }>;
  foodsByCountry: Array<{ code: string; nameAr: string; nameEn: string; count: number }>;
  backupStatus: { enabled: boolean; frequency: string; lastRunAt: string | null; lastStatus: string | null };
  recentVisits: Array<{ visit_date: string; weight_kg: number; bmi: number; compliance_pct: number; full_name: string }>;
  upcomingAppointments: Array<{ id: string; code: string; name: string; date: string }>;
}

interface ClinicAlerts {
  todayDate: string;
  tomorrowDate: string;
  month: string;
  todayAppointments: Array<{ id: string; appt_time: string; patient_name: string; visit_type: string; status: string }>;
  tomorrowAppointments: Array<{ id: string; appt_time: string; patient_name: string; visit_type: string }>;
  lowPackages: Array<{ id: string; package_name: string; patient_name: string; remaining_sessions: number; total_sessions: number }>;
  monthlyRevenue: number;
  monthlyReceiptsCount: number;
  revenueByCurrency: Array<{ currency: string; total: number }>;
  unpaidPackagesCount: number;
  totalUnpaidBalance: number;
}

interface DashboardViewProps {
  lang: Lang;
  onNavigate: (sec: NavSection) => void;
  onSelectPatientId: (id: string) => void;
}

const PIE_COLORS_GENDER = ['#0284c7', '#ec4899'];
const PIE_COLORS_LABS = ['#10b981', '#ef4444', '#f59e0b'];
const BAR_PALETTE = ['#0f766e', '#0284c7', '#7c3aed', '#d97706', '#e11d48', '#16a34a', '#4f46e5', '#0891b2'];

const tooltipStyle = {
  backgroundColor: 'var(--skin-surface)',
  borderColor: 'var(--skin-border)',
  color: 'var(--skin-text)',
  fontSize: '12px',
  borderRadius: '8px',
};

export const DashboardView: React.FC<DashboardViewProps> = ({ lang, onNavigate, onSelectPatientId }) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [alerts, setAlerts] = useState<ClinicAlerts | null>(null);
  const [loading, setLoading] = useState(true);
  const isAr = lang === 'ar';

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch<DashboardData>('/api/dashboard'),
      apiFetch<ClinicAlerts>('/api/clinic-alerts').catch(() => null),
    ])
      .then(([dash, al]) => {
        setData(dash);
        setAlerts(al);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
          <div key={i} className="h-24 rounded-lg border skin-border skin-bg-surface animate-pulse" />
        ))}
      </div>
    );
  }

  const k = data.kpis;
  const kpiCards = [
    { label: isAr ? 'إجمالي المرضى' : 'Total Patients', val: k.totalPatients, sub: isAr ? `${k.activePatients} نشط · ${k.newPatients} جديد` : `${k.activePatients} active · ${k.newPatients} new`, icon: Users, go: 'patients' as NavSection },
    { label: isAr ? 'متوسط BMI (بالغين)' : 'Average Adult BMI', val: k.averageBmi ?? '—', sub: isAr ? 'كجم/م²' : 'kg/m²', icon: ArrowRight, go: 'anthropometry' as NavSection },
    { label: isAr ? 'الخطط الغذائية النشطة' : 'Active Meal Plans', val: k.activeMealPlans, sub: isAr ? 'قيد المتابعة' : 'In progress', icon: FileSpreadsheet, go: 'mealPlans' as NavSection },
    { label: isAr ? 'أهداف إنقاص / زيادة' : 'Loss / Gain Goals', val: `${k.lossProgressCount} / ${k.gainProgressCount}`, sub: isAr ? 'بأهداف وزن محددة' : 'Target weight goals', icon: ArrowRight, go: 'followup' as NavSection },
    { label: isAr ? 'متابعات مستحقة' : 'Follow-up Due', val: k.followUpDue, sub: isAr ? `${k.upcomingAppointmentsCount} موعد مجدول` : `${k.upcomingAppointmentsCount} scheduled`, icon: Calendar, go: 'followup' as NavSection },
    { label: isAr ? 'تنبيهات التحاليل' : 'Abnormal Lab Flags', val: k.totalAbnormalLabs, sub: isAr ? `${k.labCatalogCount} تحليل بالدليل` : `${k.labCatalogCount} tests in catalog`, icon: FlaskConical, go: 'labs' as NavSection },
    { label: isAr ? 'أصناف قاعدة الأغذية' : 'Food Database Items', val: k.foodsCount, sub: isAr ? `${data.foodsByCountry.length} دول مصنفة` : `${data.foodsByCountry.length} countries`, icon: Database, go: 'foods' as NavSection },
    { label: isAr ? 'البروتوكولات العلاجية' : 'MNT Protocols', val: k.protocolCount, sub: isAr ? `${k.exchangeGroupCount} مجموعة بدائل` : `${k.exchangeGroupCount} exchange groups`, icon: BookOpen, go: 'protocols' as NavSection },
    { label: isAr ? 'معادلات طبية مخصصة' : 'Custom Equations', val: k.customEquationCount, sub: isAr ? 'منشئ المعادلات التفاعلي' : 'Interactive builder', icon: ShieldCheck, go: 'energy' as NavSection },
    {
      label: isAr ? 'النسخ الاحتياطي التلقائي' : 'Auto Backup Status',
      val: data.backupStatus.enabled ? (isAr ? 'مفعّل' : 'Active') : (isAr ? 'يدوي' : 'Manual'),
      sub: data.backupStatus.enabled
        ? (isAr ? `مجدول: ${data.backupStatus.frequency}` : `Schedule: ${data.backupStatus.frequency}`)
        : (isAr ? 'اضغط للجدولة' : 'Click to schedule'),
      icon: HardDrive,
      go: 'admin' as NavSection,
    },
  ];

  const bmiChartData = data.bmiDistribution.map((d) => ({
    label: isAr ? d.categoryAr : d.category,
    count: d.count,
  }));

  const genderChartData = data.genderDistribution.map((g) => ({
    name: isAr ? g.nameAr : g.name,
    value: g.value,
  }));

  const ageChartData = data.ageDistribution.map((a) => ({
    label: isAr ? a.groupAr : a.group,
    count: a.count,
  }));

  const labChartData = data.labFlagsSummary.map((l) => ({
    name: isAr ? l.statusAr : l.status,
    value: l.value,
  }));

  const countryChartData = data.foodsByCountry.map((c) => ({
    label: isAr ? c.nameAr : c.nameEn,
    count: c.count,
  }));

  const totalLabsCount = labChartData.reduce((acc, x) => acc + x.value, 0);

  return (
    <div className="space-y-5">
      {/* Expanded KPI Strip (10 cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpiCards.map((c, idx) => {
          const Icon = c.icon;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onNavigate(c.go)}
              className="text-start skin-bg-surface border skin-border rounded-lg p-3.5 hover:skin-accent-border transition cursor-pointer break-inside-avoid"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] font-medium skin-text-subtle truncate">{c.label}</div>
                <Icon className="w-3.5 h-3.5 skin-accent-text shrink-0" />
              </div>
              <div className="text-xl font-bold font-mono-num skin-text mt-1">{c.val}</div>
              <div className="text-[11px] skin-text-subtle mt-0.5 truncate">{c.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Phase 3: Clinic Operations & Finance Alerts Strip */}
      {alerts && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 break-inside-avoid">
          <button
            type="button"
            onClick={() => onNavigate('clinicOps')}
            className="text-start skin-bg-surface border skin-border rounded-lg p-3.5 hover:skin-accent-border transition cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium skin-text-subtle">
                {isAr ? 'مواعيد اليوم / الغد' : 'Today / Tomorrow Appts'}
              </span>
              <Clock className="w-3.5 h-3.5 skin-accent-text shrink-0" />
            </div>
            <div className="text-lg font-bold font-mono-num skin-text mt-1">
              {alerts.todayAppointments.length} / {alerts.tomorrowAppointments.length}
            </div>
            <div className="text-[11px] skin-text-muted mt-0.5 truncate">
              {alerts.todayAppointments.length > 0
                ? `${alerts.todayAppointments[0].appt_time} · ${alerts.todayAppointments[0].patient_name}`
                : (isAr ? 'لا مواعيد مسجلة اليوم' : 'No appointments today')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('clinicOps')}
            className={`text-start skin-bg-surface border rounded-lg p-3.5 transition cursor-pointer ${
              alerts.lowPackages.length > 0 ? 'border-amber-500/70 bg-amber-500/5' : 'skin-border'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium skin-text-subtle">
                {isAr ? 'باقات شارفت على الانتهاء (≤2)' : 'Low-Session Packages (≤2)'}
              </span>
              <AlertCircle className={`w-3.5 h-3.5 shrink-0 ${alerts.lowPackages.length > 0 ? 'text-amber-600' : 'skin-accent-text'}`} />
            </div>
            <div className="text-lg font-bold font-mono-num skin-text mt-1">{alerts.lowPackages.length}</div>
            <div className="text-[11px] skin-text-muted mt-0.5 truncate">
              {alerts.lowPackages.length > 0
                ? `${alerts.lowPackages[0].patient_name} (${alerts.lowPackages[0].remaining_sessions})`
                : (isAr ? 'كل الباقات بحالة ممتازة' : 'All packages healthy')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('clinicOps')}
            className="text-start skin-bg-surface border skin-border rounded-lg p-3.5 hover:skin-accent-border transition cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium skin-text-subtle">
                {isAr ? `إيرادات الشهر (${alerts.month})` : `Monthly Revenue (${alerts.month})`}
              </span>
              <Wallet className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            </div>
            <div className="text-lg font-bold font-mono-num skin-text mt-1">
              {alerts.revenueByCurrency.length > 0
                ? alerts.revenueByCurrency.map((r) => `${r.total} ${r.currency}`).join(' · ')
                : '0'}
            </div>
            <div className="text-[11px] skin-text-muted mt-0.5">
              {isAr ? `${alerts.monthlyReceiptsCount} إيصال مُصدر` : `${alerts.monthlyReceiptsCount} receipts issued`}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('clinicOps')}
            className={`text-start skin-bg-surface border rounded-lg p-3.5 transition cursor-pointer ${
              alerts.unpaidPackagesCount > 0 ? 'border-rose-500/70 bg-rose-500/5' : 'skin-border'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium skin-text-subtle">
                {isAr ? 'مستحقات غير مدفوعة' : 'Unpaid Package Balances'}
              </span>
              <AlertCircle className={`w-3.5 h-3.5 shrink-0 ${alerts.unpaidPackagesCount > 0 ? 'text-rose-600' : 'skin-accent-text'}`} />
            </div>
            <div className="text-lg font-bold font-mono-num skin-text mt-1">{alerts.totalUnpaidBalance}</div>
            <div className="text-[11px] skin-text-muted mt-0.5">
              {alerts.unpaidPackagesCount > 0
                ? (isAr ? `${alerts.unpaidPackagesCount} باقة بها رصيد متبقٍ` : `${alerts.unpaidPackagesCount} packages with balance due`)
                : (isAr ? 'لا توجد مستحقات معلقة' : 'No unpaid balances')}
            </div>
          </button>
        </div>
      )}

      {/* Charts Row 1: BMI + Weight/Compliance Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 skin-bg-surface border skin-border rounded-lg p-4 break-inside-avoid">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold skin-text">
              {isAr ? 'توزيع مؤشر كتلة الجسم (البالغين)' : 'Adult BMI Distribution'}
            </h3>
            <span className="text-[11px] skin-text-subtle">WHO</span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bmiChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name={isAr ? 'عدد المرضى' : 'Patients'} radius={[5, 5, 0, 0]}>
                  {bmiChartData.map((_, i) => (
                    <Cell key={i} fill={BAR_PALETTE[i % BAR_PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 skin-bg-surface border skin-border rounded-lg p-4 break-inside-avoid">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold skin-text">
              {isAr ? 'اتجاه الوزن والالتزام عبر الزيارات الأخيرة' : 'Weight & Compliance Trend'}
            </h3>
            <button type="button" onClick={() => onNavigate('followup')} className="text-xs font-medium skin-accent-text hover:underline cursor-pointer no-print">
              {isAr ? 'فتح المتابعة' : 'Open Follow-up'}
            </button>
          </div>
          {data.recentVisits.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs skin-text-subtle">
              {isAr ? 'لا توجد زيارات متابعة مسجلة بعد.' : 'No follow-up visits recorded yet.'}
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.recentVisits}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="visit_date" tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="weight_kg" name={isAr ? 'الوزن (كجم)' : 'Weight (kg)'} stroke="var(--skin-accent)" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="compliance_pct" name={isAr ? 'الالتزام %' : 'Compliance %'} stroke="#0284c7" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2: Gender Donut + Age Groups + Lab Flags Donut */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="skin-bg-surface border skin-border rounded-lg p-4 break-inside-avoid">
          <h3 className="text-sm font-semibold skin-text mb-2">
            {isAr ? 'توزيع المرضى حسب النوع' : 'Patients by Gender'}
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={genderChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={42} outerRadius={70} paddingAngle={3}>
                  {genderChartData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS_GENDER[i % PIE_COLORS_GENDER.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="skin-bg-surface border skin-border rounded-lg p-4 break-inside-avoid">
          <h3 className="text-sm font-semibold skin-text mb-2">
            {isAr ? 'الفئات العمرية للمرضى' : 'Age Group Distribution'}
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--skin-text-muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name={isAr ? 'مرضى' : 'Patients'} fill="#7c3aed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="skin-bg-surface border skin-border rounded-lg p-4 break-inside-avoid">
          <h3 className="text-sm font-semibold skin-text mb-2">
            {isAr ? 'حالة نتائج التحاليل المعملية' : 'Lab Results Flag Breakdown'}
          </h3>
          {totalLabsCount === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs skin-text-subtle">
              {isAr ? 'لا توجد تحاليل مسجلة.' : 'No lab results yet.'}
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={labChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={42} outerRadius={70} paddingAngle={3}>
                    {labChartData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS_LABS[i % PIE_COLORS_LABS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 3: Top Diseases + Monthly Visits Area + Foods by Country */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 skin-bg-surface border skin-border rounded-lg p-4 break-inside-avoid">
          <h3 className="text-sm font-semibold skin-text mb-3">
            {isAr ? 'أكثر الحالات المرضية المسجلة' : 'Top Clinical Conditions'}
          </h3>
          {data.topDiseases.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs skin-text-subtle">
              {isAr ? 'لا توجد حالات مسجلة.' : 'No conditions recorded.'}
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topDiseases} layout="vertical" margin={{ left: 10, right: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--skin-text-muted)' }} />
                  <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 10, fill: 'var(--skin-text-muted)' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name={isAr ? 'مرضى' : 'Patients'} fill="#d97706" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 skin-bg-surface border skin-border rounded-lg p-4 break-inside-avoid">
          <h3 className="text-sm font-semibold skin-text mb-3">
            {isAr ? 'الزيارات الشهرية ومتوسط الالتزام' : 'Monthly Visits & Avg Compliance'}
          </h3>
          {data.visitsByMonth.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs skin-text-subtle">
              {isAr ? 'لا توجد بيانات زيارات شهرية.' : 'No monthly visits yet.'}
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.visitsByMonth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'var(--skin-text-muted)' }} />
                  <YAxis tick={{ fontSize: 10, fill: 'var(--skin-text-muted)' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Area type="monotone" dataKey="avgCompliance" name={isAr ? 'متوسط الالتزام %' : 'Avg Compliance %'} stroke="#0f766e" fill="#0f766e" fillOpacity={0.2} />
                  <Area type="monotone" dataKey="visits" name={isAr ? 'عدد الزيارات' : 'Visits'} stroke="#0284c7" fill="#0284c7" fillOpacity={0.25} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 skin-bg-surface border skin-border rounded-lg p-4 break-inside-avoid">
          <h3 className="text-sm font-semibold skin-text mb-3">
            {isAr ? 'قاعدة الأغذية حسب البلد' : 'Food Database by Country'}
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={countryChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--skin-text-muted)' }} interval={0} angle={-20} textAnchor="end" height={45} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--skin-text-muted)' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name={isAr ? 'عدد الأصناف' : 'Foods'} fill="#0891b2" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Operational Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 skin-bg-surface border skin-border rounded-lg p-4 break-inside-avoid">
          <h3 className="text-sm font-semibold skin-text mb-3">
            {isAr ? 'توزيع الخطط الغذائية حسب السعرات' : 'Meal Plans by Calorie Bucket'}
          </h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.mealPlanCalories}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: 'var(--skin-text-muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--skin-text-muted)' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name={isAr ? 'خطط' : 'Plans'} fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 skin-bg-surface border skin-border rounded-lg p-4 break-inside-avoid">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 skin-accent-text" />
              <h3 className="text-sm font-semibold skin-text">
                {isAr ? 'المواعيد والمتابعات القادمة' : 'Upcoming Appointments'}
              </h3>
            </div>
          </div>
          {data.upcomingAppointments.length === 0 ? (
            <div className="text-xs skin-text-subtle py-6 text-center">
              {isAr ? 'لا توجد مواعيد قادمة مجدولة.' : 'No upcoming appointments scheduled.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b skin-border skin-text-subtle">
                    <th className="py-2 text-start font-medium">{isAr ? 'الكود' : 'Code'}</th>
                    <th className="py-2 text-start font-medium">{isAr ? 'اسم المريض' : 'Patient'}</th>
                    <th className="py-2 text-start font-medium">{isAr ? 'التاريخ' : 'Date'}</th>
                    <th className="py-2 text-end font-medium no-print">{isAr ? 'إجراء' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.upcomingAppointments.map((a) => (
                    <tr key={a.id} className="border-b skin-border last:border-b-0 hover:skin-bg-surface-alt">
                      <td className="py-2 font-mono-num skin-text-muted">{a.code}</td>
                      <td className="py-2 font-medium skin-text">{a.name}</td>
                      <td className="py-2 font-mono-num skin-text-muted">{a.date}</td>
                      <td className="py-2 text-end no-print">
                        <button
                          type="button"
                          onClick={() => { onSelectPatientId(a.id); onNavigate('followup'); }}
                          className="skin-accent-text hover:underline font-medium cursor-pointer"
                        >
                          {isAr ? 'فتح' : 'Open'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-3 skin-bg-surface border skin-border rounded-lg p-4 flex flex-col justify-between gap-3 no-print">
          <div>
            <h3 className="text-sm font-semibold skin-text mb-2">
              {isAr ? 'إجراءات سريعة' : 'Quick Actions'}
            </h3>
            <div className="divide-y skin-border">
              {[
                { label: isAr ? 'ملفات المرضى' : 'Patient Records', sec: 'patients' as NavSection, icon: Users },
                { label: isAr ? 'المعادلات الطبية والمخصصة' : 'Equations & Builder', sec: 'energy' as NavSection, icon: ArrowRight },
                { label: isAr ? 'إدارة دليل التحاليل' : 'Lab Catalog & Results', sec: 'labs' as NavSection, icon: FlaskConical },
                { label: isAr ? 'مصمم التقارير الاحترافي' : 'Report Designer', sec: 'reports' as NavSection, icon: FileSpreadsheet },
                { label: isAr ? 'النسخ التلقائي والصلاحيات' : 'Backups & RBAC', sec: 'admin' as NavSection, icon: AlertCircle },
              ].map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onNavigate(item.sec)}
                  className="w-full py-2 flex items-center justify-between text-xs font-medium skin-text hover:skin-accent-text transition cursor-pointer"
                >
                  <span>{item.label}</span>
                  <item.icon className="w-3.5 h-3.5 skin-text-subtle" />
                </button>
              ))}
            </div>
          </div>
          <div className="text-[11px] skin-text-subtle pt-2 border-t skin-border">
            {isAr
              ? 'أداة دعم قرار للأخصائيين ولا تغني عن التقييم الطبي.'
              : 'Clinical decision-support tool — not a substitute for physician care.'}
          </div>
        </div>
      </div>
    </div>
  );
};
