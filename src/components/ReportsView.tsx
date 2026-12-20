import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Printer, FileText, ArrowUp, ArrowDown, Save, Trash2, Palette, ListOrdered,
  Building2, LayoutTemplate, Check, RotateCcw,
} from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord, SessionUser } from '../types.ts';
import { calculateAnthropometry, compareAllEnergyEquations, calculateMacronutrients } from '../../shared/clinicalEngine.ts';
import { calculateExtendedAnthropometry, calculateFullNutrientProfile } from '../../shared/clinicalExtras.ts';
import { EXCHANGE_GROUPS } from '../../shared/exchangeSystem.ts';
import { useClinic } from '../contexts/ClinicContext.tsx';
import { apiFetch } from '../api.ts';
import type { SavedAssessmentDto } from './SaveAssessmentBar.tsx';

const REPORT_TYPES = [
  { id: 'assessment', ar: '1. تقرير التقييم الغذائي الشامل', en: '1. Comprehensive Nutrition Assessment' },
  { id: 'anthropometry', ar: '2. تقرير القياسات الجسمانية الموسّع', en: '2. Extended Anthropometric Report' },
  { id: 'energy', ar: '3. تقرير احتياجات الطاقة والمعادلات', en: '3. Energy Requirements Report' },
  { id: 'macros', ar: '4. تقرير المغذيات الكبرى والدقيقة (38+)', en: '4. Macros & Micronutrients Report' },
  { id: 'weekly_plan', ar: '5. تقرير الخطة الغذائية الأسبوعية', en: '5. Weekly Meal Plan' },
  { id: 'monthly_plan', ar: '6. تقرير الخطة الغذائية الشهرية', en: '6. Monthly Meal Plan' },
  { id: 'exchanges', ar: '7. تقرير نظام البدائل الغذائية (14 مجموعة)', en: '7. Food Exchange Report (14 Groups)' },
  { id: 'followup', ar: '8. تقرير متابعة المريض والزيارات', en: '8. Patient Follow-up Report' },
  { id: 'progress', ar: '9. تقرير التحاليل والأدوية والتداخلات', en: '9. Labs & Medications Report' },
  { id: 'clinical', ar: '10. التقرير السريري للتغذية العلاجية', en: '10. Clinical Nutrition Report' },
] as const;

type HeaderStyle = 'split' | 'centered' | 'band' | 'minimal' | 'boxed';
type LogoPosition = 'start' | 'center' | 'end';
type SectionId =
  | 'patient_summary'
  | 'anthropometry'
  | 'energy'
  | 'macros'
  | 'meal_plan'
  | 'labs'
  | 'medications'
  | 'clinical_assessments'
  | 'exchanges'
  | 'recommendations'
  | 'references';

interface SectionDef {
  id: SectionId;
  ar: string;
  en: string;
  visible: boolean;
}

interface DesignerConfig {
  headerStyle: HeaderStyle;
  logoPosition: LogoPosition;
  logoSizePx: number;
  accentColor: string;
  fontFamily: string;
  fontScalePct: number;
  orientation: 'portrait' | 'landscape';
  marginMode: 'compact' | 'normal' | 'wide';
  showBorders: boolean;
  showTimestamp: boolean;
  showClinicContact: boolean;
  showDoctorSig: boolean;
  showSecondSig: boolean;
  secondSigLabelAr: string;
  secondSigLabelEn: string;
  watermark: string;
  customHeaderNote: string;
  customFooterNote: string;
  sections: SectionDef[];
}

interface SavedTemplate {
  id: string;
  name: string;
  reportType: string;
  config: Partial<DesignerConfig>;
  isDefault: boolean;
  createdAt: string;
}

const DEFAULT_SECTIONS: SectionDef[] = [
  { id: 'patient_summary', ar: 'بيانات المريض الأساسية', en: 'Patient Summary', visible: true },
  { id: 'anthropometry', ar: 'القياسات الجسمانية الأساسية والمتقدمة', en: 'Core & Extended Anthropometry', visible: true },
  { id: 'energy', ar: 'احتياجات الطاقة (BMR / TDEE / الهدف)', en: 'Energy Requirements', visible: true },
  { id: 'macros', ar: 'توزيع المغذيات الكبرى والفيتامينات والمعادن', en: 'Macros & Micronutrients Profile', visible: true },
  { id: 'meal_plan', ar: 'آخر خطة غذائية محفوظة', en: 'Latest Saved Meal Plan', visible: true },
  { id: 'labs', ar: 'نتائج التحاليل المعملية', en: 'Laboratory Results', visible: true },
  { id: 'medications', ar: 'الأدوية والمكملات والتداخلات', en: 'Medications & DDI Alerts', visible: true },
  { id: 'clinical_assessments', ar: 'التقييمات السريرية وملاحظات ADIME المحفوظة', en: 'Saved Clinical Assessments & ADIME Notes', visible: true },
  { id: 'exchanges', ar: 'الجدول المرجعي للبدائل الغذائية (14 مجموعة)', en: 'Food Exchange Summary (14 Groups)', visible: false },
  { id: 'recommendations', ar: 'توصيات الأخصائي', en: 'Clinician Recommendations', visible: true },
  { id: 'references', ar: 'المراجع العلمية', en: 'Scientific References', visible: true },
];

const DEFAULT_CONFIG: DesignerConfig = {
  headerStyle: 'split',
  logoPosition: 'start',
  logoSizePx: 64,
  accentColor: '#0f766e',
  fontFamily: 'Cairo, Arial, sans-serif',
  fontScalePct: 100,
  orientation: 'portrait',
  marginMode: 'normal',
  showBorders: true,
  showTimestamp: true,
  showClinicContact: true,
  showDoctorSig: true,
  showSecondSig: true,
  secondSigLabelAr: 'ختم المركز / توقيع المريض',
  secondSigLabelEn: 'Center Stamp / Patient Signature',
  watermark: '',
  customHeaderNote: '',
  customFooterNote: '',
  sections: DEFAULT_SECTIONS,
};

const ACCENT_PRESETS = ['#0f766e', '#1d4ed8', '#0369a1', '#047857', '#4f46e5', '#7c2d12', '#334155', '#991b1b'];

const MARGIN_CLASSES: Record<DesignerConfig['marginMode'], string> = {
  compact: 'p-4 lg:p-6',
  normal: 'p-7 lg:p-10',
  wide: 'p-10 lg:p-14',
};

interface ReportsViewProps {
  lang: Lang;
  user: SessionUser;
  selectedPatient: PatientRecord | null;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ lang, user, selectedPatient }) => {
  const { clinic } = useClinic();
  const [reportType, setReportType] = useState<string>('assessment');
  const [reportLang, setReportLang] = useState<Lang>(lang);
  const [recommendations, setRecommendations] = useState('');
  const [designerTab, setDesignerTab] = useState<'design' | 'sections' | 'templates'>('design');
  const [cfg, setCfg] = useState<DesignerConfig>(DEFAULT_CONFIG);
  const [templates, setTemplates] = useState<SavedTemplate[]>([]);
  const [templateName, setTemplateName] = useState('');
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);
  const [tplMsg, setTplMsg] = useState('');

  // Live patient clinical data
  const [patientLabs, setPatientLabs] = useState<Array<Record<string, unknown>>>([]);
  const [patientMeds, setPatientMeds] = useState<{ medications: Array<Record<string, unknown>>; supplements: Array<Record<string, unknown>>; interactions: Array<{ severity: string; summaryAr?: string; summaryEn?: string; medication?: string; nutrients?: string }> }>({ medications: [], supplements: [], interactions: [] });
  const [latestPlan, setLatestPlan] = useState<Record<string, unknown> | null>(null);
  const [patientAssessments, setPatientAssessments] = useState<SavedAssessmentDto[]>([]);

  const previewRef = useRef<HTMLDivElement>(null);

  const loadTemplates = useCallback(async () => {
    try {
      const list = await apiFetch<SavedTemplate[]>('/api/reports/templates');
      setTemplates(list);
      const def = list.find((t) => t.isDefault);
      if (def && !activeTemplateId) {
        setActiveTemplateId(def.id);
        setCfg((prev) => {
          const loaded = Array.isArray(def.config?.sections) && def.config.sections.length > 0 ? def.config.sections : prev.sections;
          const existingIds = new Set(loaded.map((s) => s.id));
          const merged = [...loaded, ...DEFAULT_SECTIONS.filter((d) => !existingIds.has(d.id))];
          return { ...prev, ...def.config, sections: merged };
        });
      }
    } catch {
      // ignore
    }
  }, [activeTemplateId]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  useEffect(() => {
    if (!selectedPatient) {
      setPatientLabs([]);
      setPatientMeds({ medications: [], supplements: [], interactions: [] });
      setLatestPlan(null);
      setPatientAssessments([]);
      return;
    }
    apiFetch<Array<Record<string, unknown>>>(`/api/labs/${selectedPatient.id}`).then(setPatientLabs).catch(() => setPatientLabs([]));
    apiFetch<typeof patientMeds>(`/api/medications/${selectedPatient.id}`).then(setPatientMeds).catch(() => setPatientMeds({ medications: [], supplements: [], interactions: [] }));
    apiFetch<Array<Record<string, unknown>>>(`/api/meal-plans?patientId=${selectedPatient.id}`)
      .then((plans) => setLatestPlan(plans[0] || null))
      .catch(() => setLatestPlan(null));
    apiFetch<SavedAssessmentDto[]>(`/api/assessments/${selectedPatient.id}`)
      .then(setPatientAssessments)
      .catch(() => setPatientAssessments([]));
  }, [selectedPatient]);

  const applyPresetForReportType = (typeId: string) => {
    setReportType(typeId);
    const vis = (id: SectionId) => {
      if (typeId === 'assessment' || typeId === 'clinical') return id !== 'exchanges';
      if (typeId === 'anthropometry') return ['patient_summary', 'anthropometry', 'recommendations', 'references'].includes(id);
      if (typeId === 'energy') return ['patient_summary', 'energy', 'recommendations', 'references'].includes(id);
      if (typeId === 'macros') return ['patient_summary', 'energy', 'macros', 'recommendations', 'references'].includes(id);
      if (typeId === 'weekly_plan' || typeId === 'monthly_plan') return ['patient_summary', 'energy', 'meal_plan', 'recommendations', 'references'].includes(id);
      if (typeId === 'exchanges') return ['patient_summary', 'energy', 'macros', 'exchanges', 'recommendations', 'references'].includes(id);
      if (typeId === 'progress') return ['patient_summary', 'labs', 'medications', 'clinical_assessments', 'recommendations', 'references'].includes(id);
      if (typeId === 'followup') return ['patient_summary', 'anthropometry', 'labs', 'clinical_assessments', 'recommendations', 'references'].includes(id);
      return true;
    };
    setCfg((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => ({ ...s, visible: vis(s.id) })),
    }));
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const next = [...cfg.sections];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setCfg({ ...cfg, sections: next });
  };

  const toggleSection = (id: SectionId) => {
    setCfg((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)),
    }));
  };

  const saveTemplate = async (isDefault = false) => {
    const name = templateName.trim();
    if (!name) {
      setTplMsg(lang === 'ar' ? 'أدخل اسماً للقالب أولاً.' : 'Enter a template name first.');
      return;
    }
    try {
      const res = await apiFetch<{ id: string }>('/api/reports/templates', {
        method: 'POST',
        body: JSON.stringify({ name, reportType, config: cfg, isDefault }),
      });
      setActiveTemplateId(res.id);
      setTemplateName('');
      setTplMsg(lang === 'ar' ? 'تم حفظ قالب التقرير بنجاح.' : 'Report template saved.');
      await loadTemplates();
    } catch (err) {
      setTplMsg((err as Error).message);
    }
  };

  const updateActiveTemplate = async (isDefault?: boolean) => {
    if (!activeTemplateId) return;
    const current = templates.find((t) => t.id === activeTemplateId);
    if (!current) return;
    await apiFetch(`/api/reports/templates/${activeTemplateId}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: templateName.trim() || current.name,
        reportType,
        config: cfg,
        isDefault: isDefault ?? current.isDefault,
      }),
    });
    setTplMsg(lang === 'ar' ? 'تم تحديث القالب بنجاح.' : 'Template updated.');
    await loadTemplates();
  };

  const loadTemplate = (t: SavedTemplate) => {
    setActiveTemplateId(t.id);
    setReportType(t.reportType || reportType);
    const loaded = Array.isArray(t.config?.sections) && t.config.sections.length > 0 ? t.config.sections : DEFAULT_SECTIONS;
    const existingIds = new Set(loaded.map((s) => s.id));
    const merged = [...loaded, ...DEFAULT_SECTIONS.filter((d) => !existingIds.has(d.id))];
    setCfg({
      ...DEFAULT_CONFIG,
      ...t.config,
      sections: merged,
    });
    setTplMsg(lang === 'ar' ? `تم تحميل القالب: ${t.name}` : `Loaded template: ${t.name}`);
  };

  const deleteTemplate = async (id: string) => {
    await apiFetch(`/api/reports/templates/${id}`, { method: 'DELETE' });
    if (activeTemplateId === id) setActiveTemplateId(null);
    await loadTemplates();
  };

  const exportWord = () => {
    if (!previewRef.current) return;
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" dir="${reportLang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${clinic.clinicName}</title><style>body{font-family:${cfg.fontFamily};padding:20px;font-size:${Math.round(12 * (cfg.fontScalePct / 100))}px;}table{width:100%;border-collapse:collapse;margin:10px 0;}th,td{border:1px solid #cbd5e1;padding:6px 8px;font-size:11px;text-align:${reportLang === 'ar' ? 'right' : 'left'};}h3{color:${cfg.accentColor};}</style></head><body>${previewRef.current.innerHTML}</body></html>`;
    const blob = new Blob(['\uFEFF', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MDCP-${reportType}-${selectedPatient?.patient_code || 'report'}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const p = selectedPatient;
  const anth = p
    ? calculateAnthropometry({
        gender: p.gender,
        ageYears: p.age_years,
        heightCm: p.height_cm,
        weightKg: p.current_weight_kg,
        waistCm: p.waist_cm ?? undefined,
        hipCm: p.hip_cm ?? undefined,
        neckCm: p.neck_cm ?? undefined,
      })
    : null;
  const extAnth = p
    ? calculateExtendedAnthropometry({
        gender: p.gender,
        ageYears: p.age_years,
        heightCm: p.height_cm,
        weightKg: p.current_weight_kg,
        waistCm: p.waist_cm ?? undefined,
        hipCm: p.hip_cm ?? undefined,
        neckCm: p.neck_cm ?? undefined,
      })
    : [];
  const energy = p
    ? compareAllEnergyEquations({
        gender: p.gender,
        ageYears: p.age_years,
        weightKg: p.current_weight_kg,
        heightCm: p.height_cm,
        activityKey: p.activity_level,
        goal: p.target_weight_kg && p.target_weight_kg < p.current_weight_kg ? 'loss' : 'maintain',
      })
    : [];
  const primaryEnergy = energy.find((e) => e.id === (p && p.age_years < 18 ? 'schofield' : 'mifflin_st_jeor')) ?? energy[0];
  const macros = p && primaryEnergy?.targetKcal
    ? calculateMacronutrients({
        targetKcal: primaryEnergy.targetKcal,
        weightKg: p.current_weight_kg,
        ageYears: p.age_years,
        gender: p.gender,
        proteinMode: 'g_per_kg',
        proteinPerKg: 1.2,
        carbsPct: 45,
        fatPct: 30,
      })
    : null;
  const fullNutrients = p && primaryEnergy?.targetKcal && macros
    ? calculateFullNutrientProfile({
        targetKcal: primaryEnergy.targetKcal,
        weightKg: p.current_weight_kg,
        ageYears: p.age_years,
        gender: p.gender,
        carbsG: macros.carbs.grams,
        fiberG: macros.fiberGrams,
        fatG: macros.fat.grams,
      })
    : [];

  const activeSpec = REPORT_TYPES.find((r) => r.id === reportType) ?? REPORT_TYPES[0];
  const printedNow = new Date().toLocaleString(reportLang === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const renderClinicHeader = () => {
    const logoEl = clinic.logoDataUrl ? (
      <img
        src={clinic.logoDataUrl}
        alt={clinic.clinicName}
        style={{ height: `${cfg.logoSizePx}px`, maxWidth: `${cfg.logoSizePx * 2.2}px` }}
        className="object-contain shrink-0"
      />
    ) : null;

    const contactLine = cfg.showClinicContact
      ? [
          clinic.phone && `☎ ${clinic.phone}`,
          clinic.email && `✉ ${clinic.email}`,
          clinic.website && `🌐 ${clinic.website}`,
          clinic.licenseNo && `${reportLang === 'ar' ? 'ترخيص:' : 'License:'} ${clinic.licenseNo}`,
          clinic.taxNo && `${reportLang === 'ar' ? 'سجل/ضريبي:' : 'Tax:'} ${clinic.taxNo}`,
        ].filter(Boolean).join('  ·  ')
      : '';

    const isBand = cfg.headerStyle === 'band';
    const isCentered = cfg.headerStyle === 'centered';
    const isMinimal = cfg.headerStyle === 'minimal';
    const isBoxed = cfg.headerStyle === 'boxed';

    const headerStyleObj: React.CSSProperties = isBand
      ? { backgroundColor: cfg.accentColor, color: '#ffffff' }
      : isBoxed
        ? { borderColor: cfg.accentColor }
        : { borderBottomColor: isMinimal ? '#cbd5e1' : cfg.accentColor };

    return (
      <div
        style={headerStyleObj}
        className={`${
          isBand
            ? 'print-white-band p-5 rounded-lg'
            : isBoxed
              ? 'p-4 rounded-lg border-2'
              : isMinimal
                ? 'pb-3 border-b'
                : 'pb-4 border-b-2'
        }`}
      >
        <div
          className={`flex gap-4 ${
            isCentered
              ? 'flex-col items-center text-center'
              : cfg.logoPosition === 'end'
                ? 'flex-row-reverse items-start justify-between'
                : cfg.logoPosition === 'center'
                  ? 'flex-col items-center text-center'
                  : 'items-start justify-between'
          }`}
        >
          <div className={`flex items-center gap-3 ${isCentered || cfg.logoPosition === 'center' ? 'flex-col text-center' : ''}`}>
            {logoEl}
            <div>
              <div className={`text-xl font-bold ${isBand ? 'text-white' : 'text-slate-900'}`} style={!isBand ? { color: cfg.accentColor } : undefined}>
                {clinic.clinicName}
              </div>
              {clinic.subtitle && (
                <div className={`text-xs ${isBand ? 'text-white/90' : 'text-slate-600'}`}>{clinic.subtitle}</div>
              )}
              <div className={`text-[11px] mt-0.5 ${isBand ? 'text-white/85' : 'text-slate-600'}`}>
                {user.fullName}{user.qualifications ? ` · ${user.qualifications}` : ''}
              </div>
            </div>
          </div>

          <div className={`${isCentered || cfg.logoPosition === 'center' ? 'text-center' : 'text-end'} text-xs ${isBand ? 'text-white' : 'text-slate-700'}`}>
            <div className="font-bold">{reportLang === 'ar' ? activeSpec.ar : activeSpec.en}</div>
            {cfg.showTimestamp && (
              <div className={`font-mono-num text-[11px] mt-0.5 ${isBand ? 'text-white/85' : 'text-slate-500'}`}>
                {printedNow}
              </div>
            )}
            {cfg.customHeaderNote && (
              <div className={`text-[11px] mt-1 ${isBand ? 'text-white/90' : 'text-slate-600'}`}>
                {cfg.customHeaderNote}
              </div>
            )}
          </div>
        </div>

        {(contactLine || (cfg.showClinicContact && clinic.address)) && (
          <div className={`mt-3 pt-2 border-t text-[10.5px] flex flex-wrap items-center justify-between gap-2 ${isBand ? 'border-white/25 text-white/90' : 'border-slate-200 text-slate-500'}`}>
            <span>{contactLine}</span>
            {clinic.address && <span>📍 {clinic.address}</span>}
          </div>
        )}
      </div>
    );
  };

  const renderSection = (sec: SectionDef) => {
    if (!sec.visible) return null;
    if (!p && sec.id !== 'exchanges' && sec.id !== 'references' && sec.id !== 'recommendations') return null;

    const headingStyle = { color: cfg.accentColor, borderColor: `${cfg.accentColor}40` };
    const tableClass = `w-full ${cfg.showBorders ? 'border border-slate-300' : ''}`;
    const cellClass = `p-2 ${cfg.showBorders ? 'border border-slate-300' : 'border-b border-slate-200'}`;

    switch (sec.id) {
      case 'patient_summary':
        if (!p) return null;
        return (
          <div key={sec.id} className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded border border-slate-200">
            <div><span className="text-slate-500 block">{reportLang === 'ar' ? 'كود المريض' : 'Code'}</span><strong className="font-mono-num">{p.patient_code}</strong></div>
            <div><span className="text-slate-500 block">{reportLang === 'ar' ? 'الاسم الكامل' : 'Patient'}</span><strong>{p.full_name}</strong></div>
            <div><span className="text-slate-500 block">{reportLang === 'ar' ? 'النوع / العمر' : 'Sex / Age'}</span><strong>{p.gender === 'male' ? (reportLang === 'ar' ? 'ذكر' : 'Male') : (reportLang === 'ar' ? 'أنثى' : 'Female')} · {p.age_years}</strong></div>
            <div><span className="text-slate-500 block">{reportLang === 'ar' ? 'الطول / الوزن' : 'Height / Weight'}</span><strong className="font-mono-num">{p.height_cm} cm · {p.current_weight_kg} kg</strong></div>
            {p.current_diseases && (
              <div className="col-span-2"><span className="text-slate-500 block">{reportLang === 'ar' ? 'التشخيص / الأمراض' : 'Diagnosis / Diseases'}</span><strong>{p.current_diseases}</strong></div>
            )}
            {p.food_allergies && (
              <div className="col-span-2"><span className="text-slate-500 block">{reportLang === 'ar' ? 'الحساسية الغذائية' : 'Allergies'}</span><strong className="text-rose-700">{p.food_allergies}</strong></div>
            )}
          </div>
        );

      case 'anthropometry':
        if (!anth) return null;
        return (
          <div key={sec.id} className="space-y-2 text-xs">
            <h3 className="text-sm font-bold border-b pb-1" style={headingStyle}>
              {reportLang === 'ar' ? sec.ar : sec.en}
            </h3>
            <table className={tableClass}>
              <thead className="bg-slate-100">
                <tr>
                  <th className={`${cellClass} text-start`}>{reportLang === 'ar' ? 'المؤشر' : 'Metric'}</th>
                  <th className={`${cellClass} text-end`}>{reportLang === 'ar' ? 'القيمة' : 'Value'}</th>
                  <th className={`${cellClass} text-start`}>{reportLang === 'ar' ? 'التصنيف' : 'Classification'}</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['BMI', anth.bmi],
                  ['IBW (Devine)', anth.ibwDevine],
                  ['IBW (Robinson)', anth.ibwRobinson],
                  ['ABW', anth.abw],
                  ['WHR', anth.whr],
                  ['WHtR', anth.whtr],
                  ['BSA (Mosteller)', anth.bsaMosteller],
                  ['Body Fat (US Navy)', anth.estimatedBodyFatUsNavy],
                ].map(([lbl, m]) => {
                  const metric = m as typeof anth.bmi;
                  return (
                    <tr key={lbl as string}>
                      <td className={`${cellClass} font-medium`}>{lbl as string}</td>
                      <td className={`${cellClass} text-end font-mono-num`} dir="ltr">{metric.value !== null ? `${metric.value} ${metric.unit}` : '—'}</td>
                      <td className={cellClass}>{metric.classification[reportLang]}</td>
                    </tr>
                  );
                })}
                {extAnth.slice(0, 8).map((m) => (
                  <tr key={m.id}>
                    <td className={`${cellClass} font-medium`}>{m.title[reportLang]}</td>
                    <td className={`${cellClass} text-end font-mono-num`} dir="ltr">{m.value !== null ? `${m.value} ${m.unit}` : '—'}</td>
                    <td className={cellClass}>{m.classification[reportLang]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'energy':
        if (!primaryEnergy) return null;
        return (
          <div key={sec.id} className="space-y-2 text-xs">
            <h3 className="text-sm font-bold border-b pb-1" style={headingStyle}>
              {reportLang === 'ar' ? sec.ar : sec.en}
            </h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="border border-slate-300 p-3 rounded">
                <div className="text-[10px] text-slate-500">{primaryEnergy.name}</div>
                <div className="text-lg font-bold font-mono-num" style={{ color: cfg.accentColor }}>{primaryEnergy.bmr} kcal</div>
                <div className="text-[10px] text-slate-500">BMR / REE</div>
              </div>
              <div className="border border-slate-300 p-3 rounded">
                <div className="text-[10px] text-slate-500">TDEE</div>
                <div className="text-lg font-bold font-mono-num">{primaryEnergy.tdee} kcal</div>
                <div className="text-[10px] text-slate-500">{reportLang === 'ar' ? 'الاحتياج الكلي' : 'Total Daily'}</div>
              </div>
              <div className="border-2 p-3 rounded" style={{ borderColor: cfg.accentColor }}>
                <div className="text-[10px] font-medium" style={{ color: cfg.accentColor }}>{reportLang === 'ar' ? 'الهدف اليومي' : 'Daily Target'}</div>
                <div className="text-lg font-bold font-mono-num" style={{ color: cfg.accentColor }}>{primaryEnergy.targetKcal} kcal</div>
                <div className="text-[10px] text-slate-500">{primaryEnergy.targetKj} kJ</div>
              </div>
            </div>
          </div>
        );

      case 'macros':
        if (!macros) return null;
        return (
          <div key={sec.id} className="space-y-2 text-xs">
            <h3 className="text-sm font-bold border-b pb-1" style={headingStyle}>
              {reportLang === 'ar' ? sec.ar : sec.en}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
              <div className="border border-slate-300 p-2 rounded"><strong>{reportLang === 'ar' ? 'البروتين:' : 'Protein:'}</strong> <span className="font-mono-num">{macros.protein.grams}g ({macros.protein.gPerKg} g/kg)</span></div>
              <div className="border border-slate-300 p-2 rounded"><strong>{reportLang === 'ar' ? 'الكارب:' : 'Carbs:'}</strong> <span className="font-mono-num">{macros.carbs.grams}g ({macros.carbs.percent}%)</span></div>
              <div className="border border-slate-300 p-2 rounded"><strong>{reportLang === 'ar' ? 'الدهون:' : 'Fat:'}</strong> <span className="font-mono-num">{macros.fat.grams}g ({macros.fat.percent}%)</span></div>
              <div className="border border-slate-300 p-2 rounded"><strong>{reportLang === 'ar' ? 'الألياف/الماء:' : 'Fiber/Water:'}</strong> <span className="font-mono-num">{macros.fiberGrams}g / {macros.waterMl}mL</span></div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1 text-[10.5px] bg-slate-50 p-3 rounded border border-slate-200">
              {fullNutrients.slice(0, 20).map((n) => (
                <div key={n.key} className="flex items-center justify-between border-b border-slate-200/70 py-0.5">
                  <span className="text-slate-600">{reportLang === 'ar' ? n.labelAr : n.labelEn}</span>
                  <strong className="font-mono-num" dir="ltr">{n.value} {n.unit}</strong>
                </div>
              ))}
            </div>
          </div>
        );

      case 'meal_plan':
        if (!latestPlan) return null;
        return (
          <div key={sec.id} className="space-y-2 text-xs">
            <h3 className="text-sm font-bold border-b pb-1" style={headingStyle}>
              {reportLang === 'ar' ? sec.ar : sec.en}: {String(latestPlan.title || '')}
            </h3>
            <div className="text-[11px] text-slate-600">
              {reportLang === 'ar' ? 'الهدف:' : 'Target:'} <strong className="font-mono-num">{String(latestPlan.target_kcal)} kcal</strong>
            </div>
            <table className={tableClass}>
              <thead className="bg-slate-100">
                <tr>
                  <th className={`${cellClass} text-start`}>{reportLang === 'ar' ? 'الوجبة' : 'Meal'}</th>
                  <th className={`${cellClass} text-start`}>{reportLang === 'ar' ? 'الأصناف والكميات' : 'Items & Portions'}</th>
                </tr>
              </thead>
              <tbody>
                {((latestPlan.meals as Array<Record<string, unknown>>) || []).slice(0, 12).map((m, idx) => (
                  <tr key={idx}>
                    <td className={`${cellClass} font-medium whitespace-nowrap`}>{String(m.meal_name || m.slot)}</td>
                    <td className={cellClass}>
                      {((m.items as Array<Record<string, unknown>>) || []).map((it) =>
                        `${reportLang === 'ar' ? it.food_name_ar || it.food_name_en : it.food_name_en || it.food_name_ar} (${it.quantity_g}${it.unit || 'g'})`,
                      ).join(' · ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'labs':
        if (patientLabs.length === 0) return null;
        return (
          <div key={sec.id} className="space-y-2 text-xs">
            <h3 className="text-sm font-bold border-b pb-1" style={headingStyle}>
              {reportLang === 'ar' ? sec.ar : sec.en}
            </h3>
            <table className={tableClass}>
              <thead className="bg-slate-100">
                <tr>
                  <th className={`${cellClass} text-start`}>{reportLang === 'ar' ? 'التاريخ' : 'Date'}</th>
                  <th className={`${cellClass} text-start`}>{reportLang === 'ar' ? 'التحليل' : 'Test'}</th>
                  <th className={`${cellClass} text-end`}>{reportLang === 'ar' ? 'النتيجة' : 'Value'}</th>
                  <th className={`${cellClass} text-center`}>{reportLang === 'ar' ? 'المدى' : 'Ref'}</th>
                  <th className={`${cellClass} text-center`}>{reportLang === 'ar' ? 'الحالة' : 'Flag'}</th>
                </tr>
              </thead>
              <tbody>
                {patientLabs.slice(0, 15).map((l, idx) => (
                  <tr key={idx}>
                    <td className={`${cellClass} font-mono-num`}>{String(l.test_date || '')}</td>
                    <td className={`${cellClass} font-medium`}>{String(l.test_name || '')}</td>
                    <td className={`${cellClass} text-end font-mono-num font-bold`} dir="ltr">{String(l.value)} {String(l.unit || '')}</td>
                    <td className={`${cellClass} text-center font-mono-num text-[11px]`} dir="ltr">{l.ref_low !== null && l.ref_low !== undefined ? String(l.ref_low) : '—'} – {l.ref_high !== null && l.ref_high !== undefined ? String(l.ref_high) : '—'}</td>
                    <td className={`${cellClass} text-center font-semibold uppercase ${l.flag === 'high' || l.flag === 'low' ? 'text-rose-700' : 'text-emerald-700'}`}>{String(l.flag || 'normal')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'medications':
        if (patientMeds.medications.length === 0 && patientMeds.supplements.length === 0) return null;
        return (
          <div key={sec.id} className="space-y-2 text-xs">
            <h3 className="text-sm font-bold border-b pb-1" style={headingStyle}>
              {reportLang === 'ar' ? sec.ar : sec.en}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="border border-slate-200 rounded p-2.5">
                <div className="font-semibold mb-1">{reportLang === 'ar' ? 'الأدوية الحالية' : 'Medications'}</div>
                {patientMeds.medications.length === 0 ? '—' : (
                  <ul className="space-y-0.5 text-[11px]">
                    {patientMeds.medications.map((m, i) => (
                      <li key={i}>• <strong>{String(m.product_name)}</strong> {String(m.dose || '')} {String(m.frequency || '')}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="border border-slate-200 rounded p-2.5">
                <div className="font-semibold mb-1">{reportLang === 'ar' ? 'المكملات الغذائية' : 'Supplements'}</div>
                {patientMeds.supplements.length === 0 ? '—' : (
                  <ul className="space-y-0.5 text-[11px]">
                    {patientMeds.supplements.map((s, i) => (
                      <li key={i}>• <strong>{String(s.product_name)}</strong> {String(s.dose || '')} {String(s.frequency || '')}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            {patientMeds.interactions.length > 0 && (
              <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                <strong>{reportLang === 'ar' ? 'تنبيهات تداخل دوائي-غذائي:' : 'Drug-Nutrient Alerts:'}</strong>{' '}
                {patientMeds.interactions.map((x) => `${x.medication || ''} (${reportLang === 'ar' ? x.summaryAr || '' : x.summaryEn || ''})`).join(' · ')}
              </div>
            )}
          </div>
        );

      case 'clinical_assessments': {
        if (patientAssessments.length === 0) return null;
        const adimeNotes = patientAssessments.filter((a) => a.assessmentType === 'adime');
        const sevLabel = (sev: SavedAssessmentDto['severity']) => {
          if (sev === 'rose') return 'text-rose-700';
          if (sev === 'amber') return 'text-amber-700';
          if (sev === 'emerald') return 'text-emerald-700';
          if (sev === 'sky') return 'text-sky-700';
          return 'text-slate-700';
        };
        return (
          <div key={sec.id} className="space-y-3 text-xs">
            <h3 className="text-sm font-bold border-b pb-1" style={headingStyle}>
              {reportLang === 'ar' ? sec.ar : sec.en}
            </h3>
            <table className={tableClass}>
              <thead className="bg-slate-100">
                <tr>
                  <th className={`${cellClass} text-start whitespace-nowrap`}>{reportLang === 'ar' ? 'التاريخ' : 'Date'}</th>
                  <th className={`${cellClass} text-start`}>{reportLang === 'ar' ? 'التقييم' : 'Assessment'}</th>
                  <th className={`${cellClass} text-center whitespace-nowrap`}>{reportLang === 'ar' ? 'الدرجة / المؤشر' : 'Score / Metric'}</th>
                  <th className={`${cellClass} text-start`}>{reportLang === 'ar' ? 'الملخص' : 'Summary'}</th>
                </tr>
              </thead>
              <tbody>
                {patientAssessments.map((a) => (
                  <tr key={a.id}>
                    <td className={`${cellClass} font-mono-num whitespace-nowrap`}>{a.assessedDate}</td>
                    <td className={`${cellClass} font-medium`}>{reportLang === 'ar' ? a.titleAr : a.titleEn}</td>
                    <td className={`${cellClass} text-center font-mono-num font-bold whitespace-nowrap ${sevLabel(a.severity)}`}>
                      {a.scoreLabel || '—'}
                    </td>
                    <td className={cellClass}>
                      {a.assessmentType === 'adime'
                        ? (reportLang === 'ar' ? 'مرفق أدناه بالكامل' : 'Full note attached below')
                        : (reportLang === 'ar' ? a.summaryAr : a.summaryEn) || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {adimeNotes.map((note) => {
              const fullText = (reportLang === 'ar' ? note.summaryAr : note.summaryEn) || note.summaryAr || note.summaryEn;
              if (!fullText) return null;
              return (
                <div key={`adime-${note.id}`} className="border border-slate-300 rounded p-3 bg-white">
                  <div className="font-bold text-[11px] mb-1.5 flex items-center justify-between border-b border-slate-200 pb-1">
                    <span>{reportLang === 'ar' ? note.titleAr : note.titleEn}</span>
                    <span className="font-mono-num font-normal text-slate-500">{note.assessedDate}</span>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-slate-800 m-0">
                    {fullText}
                  </pre>
                </div>
              );
            })}
          </div>
        );
      }

      case 'exchanges':
        return (
          <div key={sec.id} className="text-xs space-y-2">
            <h3 className="text-sm font-bold border-b pb-1" style={headingStyle}>
              {reportLang === 'ar' ? sec.ar : sec.en}
            </h3>
            <table className={tableClass}>
              <thead className="bg-slate-100">
                <tr>
                  <th className={`${cellClass} text-start`}>{reportLang === 'ar' ? 'المجموعة' : 'Group'}</th>
                  <th className={`${cellClass} text-end`}>Carbs</th>
                  <th className={`${cellClass} text-end`}>Protein</th>
                  <th className={`${cellClass} text-end`}>Fat</th>
                  <th className={`${cellClass} text-end`}>kcal</th>
                </tr>
              </thead>
              <tbody>
                {EXCHANGE_GROUPS.map((g) => (
                  <tr key={g.id}>
                    <td className={cellClass}>{reportLang === 'ar' ? g.nameAr : g.nameEn}</td>
                    <td className={`${cellClass} text-end font-mono-num`}>{g.carbsG}g</td>
                    <td className={`${cellClass} text-end font-mono-num`}>{g.proteinG}g</td>
                    <td className={`${cellClass} text-end font-mono-num`}>{g.fatG}g</td>
                    <td className={`${cellClass} text-end font-mono-num font-semibold`}>{g.calories}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'recommendations':
        if (!recommendations.trim()) return null;
        return (
          <div key={sec.id} className="text-xs space-y-1">
            <h3 className="text-sm font-bold border-b pb-1" style={headingStyle}>
              {reportLang === 'ar' ? sec.ar : sec.en}
            </h3>
            <p className="leading-relaxed whitespace-pre-wrap">{recommendations}</p>
          </div>
        );

      case 'references':
        return (
          <div key={sec.id} className="pt-3 border-t border-slate-200 text-[10.5px] text-slate-500">
            <strong>{reportLang === 'ar' ? 'المراجع العلمية:' : 'Scientific References:'}</strong> Mifflin-St Jeor (1990) · WHO Growth Reference (2007) · ADA Standards of Care (2024/2025) · KDIGO CKD (2024) · ESPEN Guidelines · AND/ADA Choose Your Foods (2023) · NASEM DRI · USDA FoodData Central.
          </div>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="no-print skin-bg-surface border skin-border rounded-lg p-4 flex flex-wrap items-end gap-3 text-xs">
        <div className="flex-1 min-w-[230px]">
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'نوع التقرير (10 تقارير معتمدة)' : 'Report Type (10 presets)'}</label>
          <select value={reportType} onChange={(e) => applyPresetForReportType(e.target.value)} className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text">
            {REPORT_TYPES.map((r) => (
              <option key={r.id} value={r.id}>{lang === 'ar' ? r.ar : r.en}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'لغة التقرير' : 'Report Language'}</label>
          <select value={reportLang} onChange={(e) => setReportLang(e.target.value as Lang)} className="px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text">
            <option value="ar">العربية (RTL)</option>
            <option value="en">English (LTR)</option>
          </select>
        </div>
        <button type="button" onClick={exportWord} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text font-medium cursor-pointer">
          <FileText className="w-3.5 h-3.5" /> {lang === 'ar' ? 'تصدير Word' : 'Export Word'}
        </button>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded skin-accent-bg font-medium cursor-pointer">
          <Printer className="w-3.5 h-3.5" /> {lang === 'ar' ? 'طباعة / PDF (A4)' : 'Print / PDF (A4)'}
        </button>
      </div>

      {/* Report Designer Studio Panel */}
      <div className="no-print skin-bg-surface border skin-border rounded-lg overflow-hidden text-xs">
        <div className="px-4 py-2.5 skin-bg-surface-alt border-b skin-border flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button type="button" onClick={() => setDesignerTab('design')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium cursor-pointer ${designerTab === 'design' ? 'skin-accent-bg' : 'skin-text-muted'}`}>
              <Palette className="w-3.5 h-3.5" /> {lang === 'ar' ? 'التصميم والشكل' : 'Design & Layout'}
            </button>
            <button type="button" onClick={() => setDesignerTab('sections')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium cursor-pointer ${designerTab === 'sections' ? 'skin-accent-bg' : 'skin-text-muted'}`}>
              <ListOrdered className="w-3.5 h-3.5" /> {lang === 'ar' ? 'الأقسام والترتيب' : 'Sections & Order'}
            </button>
            <button type="button" onClick={() => setDesignerTab('templates')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium cursor-pointer ${designerTab === 'templates' ? 'skin-accent-bg' : 'skin-text-muted'}`}>
              <LayoutTemplate className="w-3.5 h-3.5" /> {lang === 'ar' ? `القوالب ومعلومات المركز (${templates.length})` : `Templates & Clinic (${templates.length})`}
            </button>
          </div>
          <button type="button" onClick={() => setCfg(DEFAULT_CONFIG)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border skin-border skin-text-subtle hover:opacity-80 cursor-pointer">
            <RotateCcw className="w-3 h-3" /> {lang === 'ar' ? 'إعادة ضبط' : 'Reset'}
          </button>
        </div>

        <div className="p-4 space-y-4">
          {designerTab === 'design' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'نمط الترويسة' : 'Header Style'}</label>
                <select value={cfg.headerStyle} onChange={(e) => setCfg({ ...cfg, headerStyle: e.target.value as HeaderStyle })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  <option value="split">{lang === 'ar' ? 'مقسوم يمين/يسار' : 'Split'}</option>
                  <option value="centered">{lang === 'ar' ? 'مركزي كلاسيكي' : 'Centered'}</option>
                  <option value="band">{lang === 'ar' ? 'شريط لوني ممتلئ' : 'Solid Color Band'}</option>
                  <option value="boxed">{lang === 'ar' ? 'داخل إطار' : 'Boxed'}</option>
                  <option value="minimal">{lang === 'ar' ? 'بسيط' : 'Minimal'}</option>
                </select>
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'موضع الشعار' : 'Logo Position'}</label>
                <select value={cfg.logoPosition} onChange={(e) => setCfg({ ...cfg, logoPosition: e.target.value as LogoPosition })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  <option value="start">{lang === 'ar' ? 'بداية السطر' : 'Start'}</option>
                  <option value="center">{lang === 'ar' ? 'منتصف' : 'Center'}</option>
                  <option value="end">{lang === 'ar' ? 'نهاية السطر' : 'End'}</option>
                </select>
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? `حجم الشعار (${cfg.logoSizePx}px)` : `Logo Size (${cfg.logoSizePx}px)`}</label>
                <input type="range" min={36} max={110} value={cfg.logoSizePx} onChange={(e) => setCfg({ ...cfg, logoSizePx: Number(e.target.value) })} className="w-full mt-1" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'اتجاه الصفحة' : 'Orientation'}</label>
                <select value={cfg.orientation} onChange={(e) => setCfg({ ...cfg, orientation: e.target.value as 'portrait' | 'landscape' })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  <option value="portrait">{lang === 'ar' ? 'عمودي (Portrait)' : 'Portrait'}</option>
                  <option value="landscape">{lang === 'ar' ? 'أفقي (Landscape)' : 'Landscape'}</option>
                </select>
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الهوامش' : 'Margins'}</label>
                <select value={cfg.marginMode} onChange={(e) => setCfg({ ...cfg, marginMode: e.target.value as DesignerConfig['marginMode'] })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  <option value="compact">{lang === 'ar' ? 'مضغوطة' : 'Compact'}</option>
                  <option value="normal">{lang === 'ar' ? 'عادية' : 'Normal'}</option>
                  <option value="wide">{lang === 'ar' ? 'واسعة' : 'Wide'}</option>
                </select>
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? `حجم الخط (${cfg.fontScalePct}%)` : `Font Scale (${cfg.fontScalePct}%)`}</label>
                <input type="range" min={80} max={130} value={cfg.fontScalePct} onChange={(e) => setCfg({ ...cfg, fontScalePct: Number(e.target.value) })} className="w-full mt-1" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'نوع الخط' : 'Font Family'}</label>
                <select value={cfg.fontFamily} onChange={(e) => setCfg({ ...cfg, fontFamily: e.target.value })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  <option value="Cairo, Arial, sans-serif">Cairo (Modern AR/EN)</option>
                  <option value="Tajawal, Arial, sans-serif">Tajawal</option>
                  <option value="Arial, Helvetica, sans-serif">Arial / Clean</option>
                  <option value="Georgia, serif">Georgia (Classic Serif)</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'اللون الأساسي للتقرير' : 'Accent Color'}</label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <input type="color" value={cfg.accentColor} onChange={(e) => setCfg({ ...cfg, accentColor: e.target.value })} className="w-7 h-7 rounded cursor-pointer border skin-border" />
                  {ACCENT_PRESETS.map((c) => (
                    <button key={c} type="button" onClick={() => setCfg({ ...cfg, accentColor: c })} style={{ backgroundColor: c }} className={`w-6 h-6 rounded-full cursor-pointer border-2 ${cfg.accentColor === c ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'}`} />
                  ))}
                </div>
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'علامة مائية (Watermark)' : 'Watermark'}</label>
                <input value={cfg.watermark} onChange={(e) => setCfg({ ...cfg, watermark: e.target.value })} placeholder={lang === 'ar' ? 'مثال: سري / نسخة مريض' : 'e.g. CONFIDENTIAL'} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'ملاحظة الترويسة' : 'Custom Header Note'}</label>
                <input value={cfg.customHeaderNote} onChange={(e) => setCfg({ ...cfg, customHeaderNote: e.target.value })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'تذييل التقرير المخصص' : 'Custom Footer Note'}</label>
                <input value={cfg.customFooterNote} onChange={(e) => setCfg({ ...cfg, customFooterNote: e.target.value })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>

              <div className="col-span-2 sm:col-span-4 lg:col-span-6 flex flex-wrap items-center gap-4 pt-2 border-t skin-border">
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={cfg.showBorders} onChange={(e) => setCfg({ ...cfg, showBorders: e.target.checked })} /> {lang === 'ar' ? 'إظهار حدود الجداول' : 'Table Borders'}</label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={cfg.showClinicContact} onChange={(e) => setCfg({ ...cfg, showClinicContact: e.target.checked })} /> {lang === 'ar' ? 'إظهار بيانات التواصل والترخيص' : 'Clinic Contact & License'}</label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={cfg.showTimestamp} onChange={(e) => setCfg({ ...cfg, showTimestamp: e.target.checked })} /> {lang === 'ar' ? 'التاريخ والوقت' : 'Timestamp'}</label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={cfg.showDoctorSig} onChange={(e) => setCfg({ ...cfg, showDoctorSig: e.target.checked })} /> {lang === 'ar' ? 'توقيع الأخصائي' : 'Clinician Signature'}</label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={cfg.showSecondSig} onChange={(e) => setCfg({ ...cfg, showSecondSig: e.target.checked })} /> {lang === 'ar' ? 'توقيع ثانٍ / ختم المركز' : 'Second Signature / Stamp'}</label>
              </div>
            </div>
          )}

          {designerTab === 'sections' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {cfg.sections.map((s, idx) => (
                <div key={s.id} className="flex items-center justify-between gap-2 p-2.5 rounded border skin-border skin-bg-surface-alt">
                  <label className="flex items-center gap-2 cursor-pointer flex-1">
                    <input type="checkbox" checked={s.visible} onChange={() => toggleSection(s.id)} />
                    <span className={s.visible ? 'font-medium skin-text' : 'skin-text-subtle line-through'}>
                      {lang === 'ar' ? s.ar : s.en}
                    </span>
                  </label>
                  <div className="flex items-center gap-1">
                    <button type="button" disabled={idx === 0} onClick={() => moveSection(idx, -1)} className="p-1 rounded border skin-border disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" disabled={idx === cfg.sections.length - 1} onClick={() => moveSection(idx, 1)} className="p-1 rounded border skin-border disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {designerTab === 'templates' && (
            <div className="space-y-4">
              <div className="p-3 rounded skin-bg-surface-alt border skin-border flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 skin-accent-text" />
                  <span>
                    <strong>{clinic.clinicName}</strong> {clinic.phone ? `· ${clinic.phone}` : ''} {clinic.licenseNo ? `· ${clinic.licenseNo}` : ''}
                  </span>
                </div>
                <span className="skin-text-subtle">
                  {lang === 'ar' ? 'يُحدَّث من شاشة الإدارة ← بيانات المركز الطبي والشعار' : 'Managed in Admin → Clinic Profile & Logo'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم قالب التقرير (مثال: تقرير عيادة فاخر)' : 'Template name (e.g. Clinic Branded A4)'}
                  className="flex-1 min-w-[220px] px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text"
                />
                <button type="button" onClick={() => saveTemplate(false)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded skin-accent-bg font-medium cursor-pointer">
                  <Save className="w-3.5 h-3.5" /> {lang === 'ar' ? 'حفظ كقالب جديد' : 'Save New'}
                </button>
                <button type="button" onClick={() => saveTemplate(true)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded border skin-border skin-bg-surface font-medium cursor-pointer">
                  <Check className="w-3.5 h-3.5" /> {lang === 'ar' ? 'حفظ كافتراضي' : 'Save as Default'}
                </button>
                {activeTemplateId && (
                  <button type="button" onClick={() => updateActiveTemplate()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded border skin-accent-border skin-accent-text font-medium cursor-pointer">
                    {lang === 'ar' ? 'تحديث القالب الحالي' : 'Update Active'}
                  </button>
                )}
              </div>
              {tplMsg && <div className="text-emerald-700 dark:text-emerald-400 font-medium">{tplMsg}</div>}

              {templates.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {templates.map((t) => (
                    <div key={t.id} className={`p-3 rounded border flex items-center justify-between gap-2 ${activeTemplateId === t.id ? 'skin-accent-border skin-accent-soft' : 'skin-border skin-bg-surface-alt'}`}>
                      <button type="button" onClick={() => loadTemplate(t)} className="text-start flex-1 cursor-pointer">
                        <div className="font-semibold skin-text">
                          {t.name} {t.isDefault && <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 ms-1">{lang === 'ar' ? 'افتراضي' : 'Default'}</span>}
                        </div>
                        <div className="text-[10px] skin-text-subtle">{t.reportType}</div>
                      </button>
                      <button type="button" onClick={() => deleteTemplate(t.id)} className="p-1 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'توصيات الأخصائي المخصصة بالتقرير' : 'Clinician Recommendations'}</label>
            <textarea rows={2} value={recommendations} onChange={(e) => setRecommendations(e.target.value)} placeholder={lang === 'ar' ? 'أضف التوصيات الغذائية والزيارة القادمة...' : 'Enter personalized clinical recommendations and follow-up instructions...'} className="w-full p-2 rounded border skin-border skin-bg-surface skin-text" />
          </div>
        </div>
      </div>

      {/* Live Printable A4 Sheet Preview */}
      <div
        ref={previewRef}
        dir={reportLang === 'ar' ? 'rtl' : 'ltr'}
        style={{
          fontFamily: cfg.fontFamily,
          fontSize: `${cfg.fontScalePct}%`,
        }}
        className={`print-area ${cfg.orientation === 'landscape' ? 'print-landscape max-w-6xl' : 'max-w-4xl'} relative overflow-hidden bg-white text-slate-900 border skin-border rounded-lg mx-auto shadow-sm space-y-5 ${MARGIN_CLASSES[cfg.marginMode]}`}
      >
        {/* Optional Watermark */}
        {cfg.watermark.trim() && (
          <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.06] -rotate-30 text-6xl font-black tracking-widest text-slate-900 z-0">
            {cfg.watermark}
          </div>
        )}

        <div className="relative z-10 space-y-5">
          {renderClinicHeader()}

          {!p && reportType !== 'exchanges' ? (
            <div className="py-10 text-center text-sm text-slate-500">
              {reportLang === 'ar' ? 'يرجى اختيار مريض من الشريط العلوي لتوليد التقرير الكامل.' : 'Please select a patient from the top toolbar to populate this report.'}
            </div>
          ) : (
            cfg.sections.map(renderSection)
          )}

          {/* Signatures & Footer */}
          <div className="pt-5 border-t border-slate-300 space-y-3 text-[11px] text-slate-600">
            {(cfg.showDoctorSig || cfg.showSecondSig) && (
              <div className="grid grid-cols-2 gap-8 pt-2">
                {cfg.showDoctorSig ? (
                  <div>
                    <div className="font-semibold text-slate-800">{reportLang === 'ar' ? 'توقيع أخصائي التغذية' : 'Clinician Signature'}</div>
                    <div className="mt-6 border-b border-slate-400 w-48" />
                    <div className="text-[10px] mt-1">{user.fullName}</div>
                  </div>
                ) : <div />}
                {cfg.showSecondSig && (
                  <div className="text-end">
                    <div className="font-semibold text-slate-800">{reportLang === 'ar' ? cfg.secondSigLabelAr : cfg.secondSigLabelEn}</div>
                    <div className="mt-6 border-b border-slate-400 w-48 ms-auto" />
                  </div>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 text-[10px] text-slate-500">
              <span>{cfg.customFooterNote || clinic.footerNote || (reportLang === 'ar' ? 'أداة دعم قرار للأخصائي — لا تغني عن الفحص الطبي.' : 'Decision-support report — not a substitute for physician diagnosis.')}</span>
              <span>{clinic.clinicName}{clinic.phone ? ` · ${clinic.phone}` : ''}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
