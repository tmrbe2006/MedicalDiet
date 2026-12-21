import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  TrendingDown,
  Award,
  FlaskConical,
  Users,
  CheckCircle2,
  Package,
  Printer,
} from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { apiFetch } from '../api.ts';

interface OutcomesData {
  totalPatients: number;
  activePatients: number;
  trackedWeightPatients: number;
  avgWeightLossKg: number;
  avgTwlPct: number;
  pctAchieved5Loss: number;
  pctAchieved10Loss: number;
  achieved5Count: number;
  weightDistribution: {
    lossGe10: number;
    loss5To10: number;
    loss0To5: number;
    gainedOrSame: number;
  };
  avgCompliancePct: number;
  hba1cTracked: number;
  hba1cImproved: number;
  avgHba1cDelta: number;
  ldlTracked: number;
  ldlImproved: number;
  avgLdlDelta: number;
  packageCount: number;
  packageCompletionRate: number;
  topConditions: Array<{ condition: string; count: number }>;
  topImprovers: Array<{ patientId: string; fullName: string; startKg: number; latestKg: number; deltaKg: number; twlPct: number }>;
}

const tooltipStyle = {
  backgroundColor: 'var(--skin-surface)',
  borderColor: 'var(--skin-border)',
  color: 'var(--skin-text)',
  fontSize: '12px',
  borderRadius: '8px',
};

const DIST_COLORS = ['#059669', '#0284c7', '#f59e0b', '#e11d48'];

export const OutcomesView: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [data, setData] = useState<OutcomesData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<OutcomesData>('/api/outcomes')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-lg border skin-border skin-bg-surface animate-pulse" />
        ))}
      </div>
    );
  }

  const distData = [
    { label: isAr ? 'نزول ≥10%' : '≥10% Loss', count: data.weightDistribution.lossGe10 },
    { label: isAr ? 'نزول 5–10%' : '5–10% Loss', count: data.weightDistribution.loss5To10 },
    { label: isAr ? 'نزول 0–5%' : '0–5% Loss', count: data.weightDistribution.loss0To5 },
    { label: isAr ? 'ثبات / زيادة' : 'Same / Gain', count: data.weightDistribution.gainedOrSame },
  ];

  const kpis = [
    {
      label: isAr ? 'متوسط نزول الوزن' : 'Avg Weight Loss',
      val: `${data.avgWeightLossKg} kg`,
      sub: isAr ? `${data.avgTwlPct}% من الوزن الأولي (${data.trackedWeightPatients} مريض)` : `${data.avgTwlPct}% TWL (${data.trackedWeightPatients} tracked)`,
      icon: TrendingDown,
    },
    {
      label: isAr ? 'حققوا ≥5% نزولاً' : 'Achieved ≥5% Loss',
      val: `${data.pctAchieved5Loss}%`,
      sub: isAr ? `${data.achieved5Count} حالة · ≥10%: ${data.pctAchieved10Loss}%` : `${data.achieved5Count} pts · ≥10%: ${data.pctAchieved10Loss}%`,
      icon: Award,
    },
    {
      label: isAr ? 'تحسّن HbA1c / LDL' : 'HbA1c / LDL Improved',
      val: `${data.hba1cImproved} / ${data.ldlImproved}`,
      sub: isAr
        ? `ΔHbA1c: ${data.avgHba1cDelta > 0 ? '+' : ''}${data.avgHba1cDelta}% · ΔLDL: ${data.avgLdlDelta > 0 ? '+' : ''}${data.avgLdlDelta}`
        : `ΔHbA1c: ${data.avgHba1cDelta}% · ΔLDL: ${data.avgLdlDelta}`,
      icon: FlaskConical,
    },
    {
      label: isAr ? 'متوسط الالتزام بالخطة' : 'Avg Plan Compliance',
      val: `${data.avgCompliancePct}%`,
      sub: isAr ? `${data.activePatients} نشط من ${data.totalPatients}` : `${data.activePatients} active of ${data.totalPatients}`,
      icon: CheckCircle2,
    },
    {
      label: isAr ? 'معدل استكمال الباقات' : 'Package Completion',
      val: `${data.packageCompletionRate}%`,
      sub: isAr ? `${data.packageCount} باقة مسجلة` : `${data.packageCount} packages`,
      icon: Package,
    },
    {
      label: isAr ? 'مرضى متابعة الوزن' : 'Weight-Tracked Patients',
      val: data.trackedWeightPatients,
      sub: isAr ? 'لديهم زيارتان أو أكثر' : 'With ≥2 recorded visits',
      icon: Users,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="no-print flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold skin-text">
            {isAr ? 'لوحة تحليلات نتائج العيادة السريرية' : 'Clinical Outcomes Analytics'}
          </h2>
          <p className="text-xs skin-text-subtle">
            {isAr ? 'محسوبة لحظياً من السجلات الفعلية للمرضى والزيارات والتحاليل والباقات.' : 'Computed live from real patient visits, labs, and packages.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md skin-accent-bg text-xs font-semibold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isAr ? 'طباعة التقرير A4' : 'Print A4'}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {kpis.map((k, idx) => {
          const Icon = k.icon;
          return (
            <div key={idx} className="skin-bg-surface border skin-border rounded-lg p-3.5 break-inside-avoid">
              <div className="flex items-center justify-between">
                <span className="text-[11px] skin-text-subtle">{k.label}</span>
                <Icon className="w-4 h-4 skin-accent-text" />
              </div>
              <div className="text-xl font-bold font-mono-num skin-text mt-1">{k.val}</div>
              <div className="text-[11px] skin-text-subtle mt-0.5">{k.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="skin-bg-surface border skin-border rounded-lg p-4 break-inside-avoid">
          <h3 className="text-sm font-bold skin-text mb-3">
            {isAr ? 'توزيع نسب نزول الوزن الكلية (%TWL)' : 'Weight Loss Distribution (%TWL)'}
          </h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name={isAr ? 'عدد المرضى' : 'Patients'} radius={[6, 6, 0, 0]}>
                  {distData.map((_, i) => (
                    <Cell key={i} fill={DIST_COLORS[i % DIST_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="skin-bg-surface border skin-border rounded-lg p-4 break-inside-avoid">
          <h3 className="text-sm font-bold skin-text mb-3">
            {isAr ? 'أكثر الحالات السريرية شيوعاً بالعيادة' : 'Top Clinical Conditions'}
          </h3>
          {data.topConditions.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs skin-text-subtle">
              {isAr ? 'لا توجد أمراض مسجلة في ملفات المرضى بعد.' : 'No conditions recorded yet.'}
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topConditions} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                  <YAxis type="category" dataKey="condition" width={120} tick={{ fontSize: 11, fill: 'var(--skin-text-muted)' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name={isAr ? 'عدد الحالات' : 'Cases'} fill="var(--skin-accent)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Top Improvers Table */}
      {data.topImprovers.length > 0 && (
        <div className="skin-bg-surface border skin-border rounded-lg p-4 overflow-x-auto break-inside-avoid">
          <h3 className="text-sm font-bold skin-text mb-2.5">
            {isAr ? 'أبرز قصص التحسّن في نزول الوزن' : 'Top Weight Loss Progress'}
          </h3>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b skin-border skin-text-subtle">
                <th className="py-2 px-2 text-start">{isAr ? 'المريض' : 'Patient'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'البداية' : 'Start'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'الأحدث' : 'Latest'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'التغيّر' : 'Change'}</th>
                <th className="py-2 px-2 text-center">%TWL</th>
              </tr>
            </thead>
            <tbody className="divide-y skin-border">
              {data.topImprovers.map((r) => (
                <tr key={r.patientId}>
                  <td className="py-2 px-2 font-medium skin-text">{r.fullName}</td>
                  <td className="py-2 px-2 text-center font-mono-num skin-text">{r.startKg} kg</td>
                  <td className="py-2 px-2 text-center font-mono-num skin-text">{r.latestKg} kg</td>
                  <td className={`py-2 px-2 text-center font-mono-num font-bold ${r.deltaKg < 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {r.deltaKg > 0 ? `+${r.deltaKg}` : r.deltaKg} kg
                  </td>
                  <td className="py-2 px-2 text-center font-mono-num font-bold skin-accent-text">{r.twlPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
