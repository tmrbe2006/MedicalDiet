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
} from 'recharts';
import { ArrowRight, Calendar, Users, FileSpreadsheet, AlertCircle } from 'lucide-react';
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
  };
  bmiDistribution: Array<{ category: string; categoryAr: string; count: number }>;
  recentVisits: Array<{ visit_date: string; weight_kg: number; bmi: number; compliance_pct: number; full_name: string }>;
  upcomingAppointments: Array<{ id: string; code: string; name: string; date: string }>;
}

interface DashboardViewProps {
  lang: Lang;
  onNavigate: (sec: NavSection) => void;
  onSelectPatientId: (id: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ lang, onNavigate, onSelectPatientId }) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<DashboardData>('/api/dashboard')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-24 rounded-lg border skin-border skin-bg-surface animate-pulse" />
        ))}
      </div>
    );
  }

  const k = data.kpis;
  const kpiCards = [
    { label: lang === 'ar' ? 'إجمالي المرضى' : 'Total Patients', val: k.totalPatients, sub: lang === 'ar' ? `${k.activePatients} نشط · ${k.newPatients} جديد` : `${k.activePatients} active · ${k.newPatients} new` },
    { label: lang === 'ar' ? 'متوسط مؤشر الكتلة (البالغين)' : 'Average Adult BMI', val: k.averageBmi ?? '—', sub: lang === 'ar' ? 'كجم/م²' : 'kg/m²' },
    { label: lang === 'ar' ? 'خطط غذائية نشطة' : 'Active Meal Plans', val: k.activeMealPlans, sub: lang === 'ar' ? 'قيد المتابعة' : 'In progress' },
    { label: lang === 'ar' ? 'برامج إنقاص / زيادة وزن' : 'Loss / Gain Goals', val: `${k.lossProgressCount} / ${k.gainProgressCount}`, sub: lang === 'ar' ? 'مرضى بأهداف مسجلة' : 'Active target goals' },
    { label: lang === 'ar' ? 'متابعات مستحقة' : 'Follow-up Due', val: k.followUpDue, sub: lang === 'ar' ? `${k.upcomingAppointmentsCount} مواعيد مجدولة` : `${k.upcomingAppointmentsCount} scheduled` },
  ];

  const bmiChartData = data.bmiDistribution.map((d) => ({
    label: lang === 'ar' ? d.categoryAr : d.category,
    count: d.count,
  }));

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiCards.map((c, idx) => (
          <div key={idx} className="skin-bg-surface border skin-border rounded-lg p-4">
            <div className="text-xs font-medium skin-text-subtle">{c.label}</div>
            <div className="text-2xl font-bold font-mono-num skin-text mt-1.5">{c.val}</div>
            <div className="text-xs skin-text-subtle mt-1">{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 skin-bg-surface border skin-border rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold skin-text">
              {lang === 'ar' ? 'توزيع مؤشر كتلة الجسم (البالغين)' : 'Adult BMI Distribution'}
            </h3>
            <span className="text-xs skin-text-subtle">WHO Classification</span>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bmiChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--skin-surface)',
                    borderColor: 'var(--skin-border)',
                    color: 'var(--skin-text)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="var(--skin-accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 skin-bg-surface border skin-border rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold skin-text">
              {lang === 'ar' ? 'اتجاه الوزن والالتزام عبر الزيارات الأخيرة' : 'Recent Weight & Compliance Trend'}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('followup')}
              className="text-xs font-medium skin-accent-text hover:underline cursor-pointer"
            >
              {lang === 'ar' ? 'فتح المتابعة' : 'Open Follow-up'}
            </button>
          </div>
          {data.recentVisits.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs skin-text-subtle">
              {lang === 'ar' ? 'لا توجد زيارات متابعة مسجلة بعد.' : 'No follow-up visits recorded yet.'}
            </div>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.recentVisits}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="visit_date" tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--skin-surface)',
                      borderColor: 'var(--skin-border)',
                      color: 'var(--skin-text)',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="weight_kg" name={lang === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'} stroke="var(--skin-accent)" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="compliance_pct" name={lang === 'ar' ? 'الالتزام %' : 'Compliance %'} stroke="#64748b" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Operational Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 skin-bg-surface border skin-border rounded-lg p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 skin-accent-text" />
              <h3 className="text-sm font-semibold skin-text">
                {lang === 'ar' ? 'المواعيد والمتابعات القادمة' : 'Upcoming Appointments'}
              </h3>
            </div>
          </div>
          {data.upcomingAppointments.length === 0 ? (
            <div className="text-xs skin-text-subtle py-6 text-center">
              {lang === 'ar' ? 'لا توجد مواعيد قادمة مجدولة.' : 'No upcoming appointments scheduled.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b skin-border skin-text-subtle">
                    <th className="py-2 text-start font-medium">{lang === 'ar' ? 'الكود' : 'Code'}</th>
                    <th className="py-2 text-start font-medium">{lang === 'ar' ? 'اسم المريض' : 'Patient'}</th>
                    <th className="py-2 text-start font-medium">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                    <th className="py-2 text-end font-medium">{lang === 'ar' ? 'إجراء' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.upcomingAppointments.map((a) => (
                    <tr key={a.id} className="border-b skin-border last:border-b-0 hover:skin-bg-surface-alt">
                      <td className="py-2.5 font-mono-num skin-text-muted">{a.code}</td>
                      <td className="py-2.5 font-medium skin-text">{a.name}</td>
                      <td className="py-2.5 font-mono-num skin-text-muted">{a.date}</td>
                      <td className="py-2.5 text-end">
                        <button
                          type="button"
                          onClick={() => { onSelectPatientId(a.id); onNavigate('followup'); }}
                          className="skin-accent-text hover:underline font-medium cursor-pointer"
                        >
                          {lang === 'ar' ? 'فتح المتابعة' : 'Open'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 skin-bg-surface border skin-border rounded-lg p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold skin-text mb-3">
              {lang === 'ar' ? 'إجراءات سريعة' : 'Quick Clinical Workflows'}
            </h3>
            <div className="divide-y skin-border">
              {[
                { label: lang === 'ar' ? 'إضافة أو استعراض ملفات المرضى' : 'Manage Patient Records', sec: 'patients' as NavSection, icon: Users },
                { label: lang === 'ar' ? 'مقارنة معادلات الطاقة الثمانية (BMR/TDEE)' : 'Compare 8 Energy Equations', sec: 'energy' as NavSection, icon: ArrowRight },
                { label: lang === 'ar' ? 'تصميم خطة غذائية أو استخدام المساعد بالقواعد' : 'Open Meal Plan Builder', sec: 'mealPlans' as NavSection, icon: FileSpreadsheet },
                { label: lang === 'ar' ? 'تشغيل اختبارات التحقق العلمي' : 'Run Scientific Validation Suite', sec: 'admin' as NavSection, icon: AlertCircle },
              ].map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onNavigate(item.sec)}
                  className="w-full py-2.5 flex items-center justify-between text-xs font-medium skin-text hover:skin-accent-text transition cursor-pointer"
                >
                  <span>{item.label}</span>
                  <item.icon className="w-3.5 h-3.5 skin-text-subtle" />
                </button>
              ))}
            </div>
          </div>
          <div className="text-xs skin-text-subtle pt-3 border-t skin-border">
            {lang === 'ar'
              ? 'تنبيه سلامة: هذا البرنامج أداة دعم قرار للأخصائي ولا يُغني عن التقييم الطبي المباشر.'
              : 'Safety Notice: Clinical decision-support tool for nutrition professionals — not a substitute for physician care.'}
          </div>
        </div>
      </div>
    </div>
  );
};
