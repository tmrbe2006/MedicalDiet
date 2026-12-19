import React, { useState, useRef } from 'react';
import { Printer, FileText } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord, SessionUser } from '../types.ts';
import { calculateAnthropometry, compareAllEnergyEquations, calculateMacronutrients } from '../../shared/clinicalEngine.ts';
import { EXCHANGE_GROUPS } from '../../shared/exchangeSystem.ts';

const REPORT_TYPES = [
  { id: 'assessment', ar: '1. تقرير التقييم الغذائي للمريض', en: '1. Patient Nutrition Assessment' },
  { id: 'anthropometry', ar: '2. تقرير القياسات الجسمانية', en: '2. Anthropometric Report' },
  { id: 'energy', ar: '3. تقرير احتياجات الطاقة', en: '3. Energy Requirements Report' },
  { id: 'macros', ar: '4. تقرير المغذيات الكبرى والدقيقة', en: '4. Macronutrients Report' },
  { id: 'weekly_plan', ar: '5. تقرير الخطة الغذائية الأسبوعية', en: '5. Weekly Meal Plan' },
  { id: 'monthly_plan', ar: '6. تقرير الخطة الغذائية الشهرية', en: '6. Monthly Meal Plan' },
  { id: 'exchanges', ar: '7. تقرير نظام البدائل الغذائية', en: '7. Food Exchange Report' },
  { id: 'followup', ar: '8. تقرير متابعة المريض', en: '8. Patient Follow-up Report' },
  { id: 'progress', ar: '9. تقرير تقدم الوزن', en: '9. Weight Progress Report' },
  { id: 'clinical', ar: '10. التقرير السريري للتغذية العلاجية', en: '10. Clinical Nutrition Report' },
] as const;

interface ReportsViewProps {
  lang: Lang;
  user: SessionUser;
  selectedPatient: PatientRecord | null;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ lang, user, selectedPatient }) => {
  const [reportType, setReportType] = useState<string>('assessment');
  const [reportLang, setReportLang] = useState<Lang>(lang);
  const [recommendations, setRecommendations] = useState('');
  const [showRefs, setShowRefs] = useState(true);
  const previewRef = useRef<HTMLDivElement>(null);

  const exportWord = () => {
    if (!previewRef.current) return;
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" dir="${reportLang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>Report</title><style>body{font-family:Arial,sans-serif;padding:24px;}table{width:100%;border-collapse:collapse;margin:12px 0;}th,td{border:1px solid #ccc;padding:6px 8px;font-size:12px;text-align:${reportLang === 'ar' ? 'right' : 'left'};}</style></head><body>${previewRef.current.innerHTML}</body></html>`;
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

  const activeSpec = REPORT_TYPES.find((r) => r.id === reportType) ?? REPORT_TYPES[0];

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="no-print skin-bg-surface border skin-border rounded-lg p-4 flex flex-wrap items-end gap-3 text-xs">
        <div className="flex-1 min-w-[240px]">
          <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'نوع التقرير (10 تقارير معتمدة)' : 'Report Template (10 types)'}</label>
          <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="w-full px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text">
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
        <label className="flex items-center gap-1.5 pb-1.5 cursor-pointer">
          <input type="checkbox" checked={showRefs} onChange={(e) => setShowRefs(e.target.checked)} />
          <span>{lang === 'ar' ? 'إدراج المراجع' : 'Include References'}</span>
        </label>
        <button type="button" onClick={exportWord} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border skin-border skin-bg-surface skin-text font-medium cursor-pointer">
          <FileText className="w-3.5 h-3.5" /> {lang === 'ar' ? 'تصدير Word' : 'Export Word'}
        </button>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded skin-accent-bg font-medium cursor-pointer">
          <Printer className="w-3.5 h-3.5" /> {lang === 'ar' ? 'طباعة / PDF (A4)' : 'Print / PDF (A4)'}
        </button>
      </div>

      <div className="no-print skin-bg-surface border skin-border rounded-lg p-3 text-xs">
        <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'توصيات الأخصائي المخصصة بالتقرير' : 'Clinician Recommendations'}</label>
        <textarea rows={2} value={recommendations} onChange={(e) => setRecommendations(e.target.value)} placeholder={lang === 'ar' ? 'أضف التوصيات الغذائية والزيارة القادمة...' : 'Enter personalized clinical recommendations and follow-up instructions...'} className="w-full p-2 rounded border skin-border skin-bg-surface skin-text" />
      </div>

      {/* A4 Print Preview Sheet */}
      <div
        ref={previewRef}
        dir={reportLang === 'ar' ? 'rtl' : 'ltr'}
        className="print-area bg-white text-slate-900 border skin-border rounded-lg p-8 lg:p-12 max-w-4xl mx-auto shadow-sm space-y-6"
      >
        {/* Clinic Letterhead */}
        <div className="flex items-start justify-between border-b-2 border-slate-800 pb-4">
          <div>
            <div className="text-xl font-bold text-slate-900">{user.tenantName}</div>
            <div className="text-xs text-slate-600 mt-1">
              {user.fullName} {user.qualifications ? `· ${user.qualifications}` : ''}
            </div>
          </div>
          <div className="text-end text-xs text-slate-600">
            <div className="font-semibold text-slate-900">{reportLang === 'ar' ? activeSpec.ar : activeSpec.en}</div>
            <div className="font-mono-num mt-1">{new Date().toISOString().slice(0, 10)}</div>
          </div>
        </div>

        {/* Patient Metadata */}
        {!p ? (
          <div className="py-10 text-center text-sm text-slate-500">
            {reportLang === 'ar' ? 'يرجى اختيار مريض من الشريط العلوي لتوليد التقرير.' : 'Please select a patient from the top toolbar to populate this report.'}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded border border-slate-200">
              <div><span className="text-slate-500 block">{reportLang === 'ar' ? 'كود المريض' : 'Code'}</span><strong className="font-mono-num">{p.patient_code}</strong></div>
              <div><span className="text-slate-500 block">{reportLang === 'ar' ? 'الاسم الكامل' : 'Patient'}</span><strong>{p.full_name}</strong></div>
              <div><span className="text-slate-500 block">{reportLang === 'ar' ? 'النوع / العمر' : 'Sex / Age'}</span><strong>{p.gender === 'male' ? (reportLang === 'ar' ? 'ذكر' : 'Male') : (reportLang === 'ar' ? 'أنثى' : 'Female')} · {p.age_years}</strong></div>
              <div><span className="text-slate-500 block">{reportLang === 'ar' ? 'الطول / الوزن' : 'Height / Weight'}</span><strong className="font-mono-num">{p.height_cm} cm · {p.current_weight_kg} kg</strong></div>
            </div>

            {anth && (
              <div className="space-y-2 text-xs">
                <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-1">
                  {reportLang === 'ar' ? 'ملخص القياسات الجسمانية' : 'Anthropometric Summary'}
                </h3>
                <table className="w-full border border-slate-300">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="p-2 text-start border border-slate-300">{reportLang === 'ar' ? 'المؤشر' : 'Metric'}</th>
                      <th className="p-2 text-end border border-slate-300">{reportLang === 'ar' ? 'القيمة' : 'Value'}</th>
                      <th className="p-2 text-start border border-slate-300">{reportLang === 'ar' ? 'التصنيف' : 'Classification'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['BMI', anth.bmi],
                      ['IBW (Devine)', anth.ibwDevine],
                      ['ABW', anth.abw],
                      ['WHR', anth.whr],
                      ['WHtR', anth.whtr],
                      ['BSA (Mosteller)', anth.bsaMosteller],
                    ].map(([lbl, m]) => {
                      const metric = m as typeof anth.bmi;
                      return (
                        <tr key={lbl as string}>
                          <td className="p-2 border border-slate-300 font-medium">{lbl as string}</td>
                          <td className="p-2 border border-slate-300 text-end font-mono-num">{metric.value !== null ? `${metric.value} ${metric.unit}` : '—'}</td>
                          <td className="p-2 border border-slate-300">{metric.classification[reportLang]}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {primaryEnergy && macros && (
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="border border-slate-300 p-3 rounded">
                  <div className="font-bold mb-1">{reportLang === 'ar' ? 'الاحتياج من الطاقة' : 'Energy Prescription'} ({primaryEnergy.name})</div>
                  <div className="font-mono-num">BMR/REE: <strong>{primaryEnergy.bmr} kcal</strong></div>
                  <div className="font-mono-num">TDEE: <strong>{primaryEnergy.tdee} kcal</strong></div>
                  <div className="font-mono-num">{reportLang === 'ar' ? 'الهدف اليومي:' : 'Daily Target:'} <strong>{primaryEnergy.targetKcal} kcal ({primaryEnergy.targetKj} kJ)</strong></div>
                </div>
                <div className="border border-slate-300 p-3 rounded">
                  <div className="font-bold mb-1">{reportLang === 'ar' ? 'توزيع المغذيات اليومية' : 'Daily Macronutrients'}</div>
                  <div className="font-mono-num">Protein: <strong>{macros.protein.grams} g</strong> ({macros.protein.gPerKg} g/kg)</div>
                  <div className="font-mono-num">Carbohydrates: <strong>{macros.carbs.grams} g</strong> ({macros.carbs.percent}%)</div>
                  <div className="font-mono-num">Fat: <strong>{macros.fat.grams} g</strong> · Fiber: <strong>{macros.fiberGrams} g</strong></div>
                </div>
              </div>
            )}

            {reportType === 'exchanges' && (
              <div className="text-xs space-y-2">
                <h3 className="text-sm font-bold border-b border-slate-200 pb-1">
                  {reportLang === 'ar' ? 'الجدول المرجعي للبدائل الغذائية' : 'Food Exchange Reference Summary'}
                </h3>
                <table className="w-full border border-slate-300">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="p-2 text-start border border-slate-300">{reportLang === 'ar' ? 'المجموعة' : 'Group'}</th>
                      <th className="p-2 text-end border border-slate-300">Carbs</th>
                      <th className="p-2 text-end border border-slate-300">Protein</th>
                      <th className="p-2 text-end border border-slate-300">Fat</th>
                      <th className="p-2 text-end border border-slate-300">kcal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {EXCHANGE_GROUPS.map((g) => (
                      <tr key={g.id}>
                        <td className="p-2 border border-slate-300">{reportLang === 'ar' ? g.nameAr : g.nameEn}</td>
                        <td className="p-2 border border-slate-300 text-end font-mono-num">{g.carbsG}g</td>
                        <td className="p-2 border border-slate-300 text-end font-mono-num">{g.proteinG}g</td>
                        <td className="p-2 border border-slate-300 text-end font-mono-num">{g.fatG}g</td>
                        <td className="p-2 border border-slate-300 text-end font-mono-num">{g.calories}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {recommendations && (
              <div className="text-xs space-y-1">
                <h3 className="text-sm font-bold border-b border-slate-200 pb-1">
                  {reportLang === 'ar' ? 'توصيات الأخصائي' : 'Clinical Recommendations'}
                </h3>
                <p className="leading-relaxed whitespace-pre-wrap">{recommendations}</p>
              </div>
            )}

            {showRefs && (
              <div className="pt-4 border-t border-slate-200 text-[11px] text-slate-500">
                <strong>{reportLang === 'ar' ? 'المراجع العلمية:' : 'Scientific References:'}</strong> Mifflin-St Jeor (1990) · WHO Growth Reference (2007) · ADA Standards of Care (2024/2025) · KDIGO CKD (2024) · ESPEN Guidelines · AND/ADA Choose Your Foods (2023) · USDA FoodData Central.
              </div>
            )}

            <div className="pt-6 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
              <span>{reportLang === 'ar' ? 'أداة دعم قرار للأخصائي — لا تغني عن الفحص الطبي.' : 'Decision-support report — not a substitute for physician diagnosis.'}</span>
              <span>{reportLang === 'ar' ? 'توقيع الأخصائي:' : 'Signature:'} ___________________</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
