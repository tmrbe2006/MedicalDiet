import React, { useEffect, useState } from 'react';
import { Search, AlertTriangle, Save } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { MntProtocol } from '../../shared/mntProtocols.ts';
import { apiFetch } from '../api.ts';

interface ProtocolDto extends MntProtocol {
  customNotes?: string;
  customUpdatedAt?: string | null;
}

interface ProtocolsViewProps {
  lang: Lang;
}

export const ProtocolsView: React.FC<ProtocolsViewProps> = ({ lang }) => {
  const [protocols, setProtocols] = useState<ProtocolDto[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [highRiskOnly, setHighRiskOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string>('obesity');
  const [customNotes, setCustomNotes] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    apiFetch<ProtocolDto[]>('/api/protocols').then((data) => {
      setProtocols(data);
      const first = data.find((p) => p.id === selectedId) || data[0];
      if (first) {
        setSelectedId(first.id);
        setCustomNotes(first.customNotes || '');
      }
    });
  }, []);

  const categories = Array.from(new Set(protocols.map((p) => p.category))).sort();

  const filtered = protocols.filter((p) => {
    if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
    if (highRiskOnly && !p.highRisk) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.nameEn.toLowerCase().includes(q) || p.nameAr.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
  });

  const active = protocols.find((p) => p.id === selectedId) || filtered[0];

  const selectProtocol = (p: ProtocolDto) => {
    setSelectedId(p.id);
    setCustomNotes(p.customNotes || '');
    setSavedMsg('');
  };

  const saveNotes = async () => {
    if (!active) return;
    await apiFetch(`/api/protocols/${active.id}/customize`, {
      method: 'PUT',
      body: JSON.stringify({ customNotes }),
    });
    setProtocols((prev) => prev.map((p) => (p.id === active.id ? { ...p, customNotes } : p)));
    setSavedMsg(lang === 'ar' ? 'تم حفظ تخصيصات العيادة بنجاح.' : 'Clinic protocol customization saved.');
  };

  const sections = active
    ? [
        { title: lang === 'ar' ? 'النظرة السريرية العامة' : 'Clinical Overview', text: lang === 'ar' ? active.overviewAr : active.overviewEn },
        { title: lang === 'ar' ? 'التقييم الغذائي المطلوب' : 'Nutrition Assessment', text: lang === 'ar' ? active.assessmentAr : active.assessmentEn },
        { title: lang === 'ar' ? 'الأهداف الغذائية' : 'Nutritional Goals', text: lang === 'ar' ? active.goalsAr : active.goalsEn },
        { title: lang === 'ar' ? 'احتياجات الطاقة' : 'Energy Requirements', text: lang === 'ar' ? active.energyAr : active.energyEn },
        { title: lang === 'ar' ? 'احتياجات البروتين' : 'Protein Requirements', text: lang === 'ar' ? active.proteinAr : active.proteinEn },
        { title: lang === 'ar' ? 'توصيات المغذيات الكبرى' : 'Macronutrient Recommendations', text: lang === 'ar' ? active.macrosAr : active.macrosEn },
        { title: lang === 'ar' ? 'اعتبارات المغذيات الدقيقة' : 'Micronutrient Considerations', text: lang === 'ar' ? active.micronutrientsAr : active.micronutrientsEn },
        { title: lang === 'ar' ? 'الأطعمة الموصى بها' : 'Foods Recommended', text: lang === 'ar' ? active.foodsRecommendedAr : active.foodsRecommendedEn },
        { title: lang === 'ar' ? 'الأطعمة التي يجب تقليلها' : 'Foods to Limit', text: lang === 'ar' ? active.foodsLimitAr : active.foodsLimitEn },
        { title: lang === 'ar' ? 'الأطعمة التي يجب تجنبها سريرياً' : 'Foods to Avoid When Clinically Indicated', text: lang === 'ar' ? active.foodsAvoidAr : active.foodsAvoidEn },
        { title: lang === 'ar' ? 'اعتبارات تخطيط الوجبات' : 'Meal Planning Considerations', text: lang === 'ar' ? active.mealPlanningAr : active.mealPlanningEn },
        { title: lang === 'ar' ? 'معايير المتابعة والمراقبة' : 'Monitoring Parameters', text: lang === 'ar' ? active.monitoringAr : active.monitoringEn },
        { title: lang === 'ar' ? 'جدول المتابعة' : 'Follow-up Schedule', text: lang === 'ar' ? active.followUpAr : active.followUpEn },
        { title: lang === 'ar' ? 'موانع الاستعمال والاحتياطات' : 'Contraindications & Precautions', text: lang === 'ar' ? active.precautionsAr : active.precautionsEn },
      ]
    : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Protocol List (43+ Conditions) */}
      <div className="lg:col-span-4 skin-bg-surface border skin-border rounded-lg flex flex-col max-h-[760px] no-print">
        <div className="p-3 border-b skin-border space-y-2">
          <div className="text-xs font-semibold skin-text flex items-center justify-between">
            <span>{lang === 'ar' ? `بروتوكولات التغذية العلاجية (${filtered.length}/${protocols.length})` : `MNT Library (${filtered.length}/${protocols.length})`}</span>
            <label className="inline-flex items-center gap-1 text-[11px] font-normal skin-text-muted cursor-pointer">
              <input type="checkbox" checked={highRiskOnly} onChange={(e) => setHighRiskOnly(e.target.checked)} />
              <span>{lang === 'ar' ? 'عالية الخطورة' : 'High Risk'}</span>
            </label>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 skin-text-subtle absolute top-1/2 -translate-y-1/2 start-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'ar' ? 'بحث في البروتوكولات...' : 'Filter conditions...'}
              className="w-full ps-8 pe-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface skin-text"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface skin-text"
          >
            <option value="all">{lang === 'ar' ? `جميع التخصصات (${categories.length})` : `All Specialties (${categories.length})`}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
        <div className="overflow-y-auto divide-y skin-border">
          {filtered.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectProtocol(p)}
              className={`w-full text-start px-3.5 py-2.5 transition cursor-pointer ${
                active?.id === p.id ? 'skin-accent-soft' : 'hover:skin-bg-surface-alt'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold skin-text">{lang === 'ar' ? p.nameAr : p.nameEn}</span>
                {p.highRisk && <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
              </div>
              <div className="text-[11px] skin-text-subtle mt-0.5">
                {lang === 'ar' ? p.nameEn : p.nameAr} · {p.category}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Right Protocol Details */}
      <div className="lg:col-span-8 skin-bg-surface border skin-border rounded-lg p-5 space-y-5">
        {!active ? (
          <div className="text-xs skin-text-subtle py-12 text-center">{lang === 'ar' ? 'اختر بروتوكولاً' : 'Select a protocol'}</div>
        ) : (
          <>
            <div className="border-b skin-border pb-3">
              <div className="text-xs skin-text-subtle">{active.category}</div>
              <h2 className="text-xl font-bold skin-text mt-0.5">{lang === 'ar' ? active.nameAr : active.nameEn}</h2>
              <div className="text-xs skin-text-muted">{lang === 'ar' ? active.nameEn : active.nameAr}</div>
              {active.highRisk && (
                <div className="mt-3 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'حالة عالية الخطورة: يجب مراعاة التحاليل ووظائف الكلى والكبد والأدوية وعدم استخدام خطة موحدة آلية.'
                      : 'High-risk clinical condition: Individualize using labs, organ function, and medications. Never apply generic auto-plans.'}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {sections.map((s, idx) => (
                <div key={idx} className="p-3 rounded-lg skin-bg-surface-alt border skin-border space-y-1">
                  <div className="font-semibold skin-text">{s.title}</div>
                  <div className="leading-relaxed skin-text-muted">{s.text}</div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t skin-border text-xs space-y-1">
              <div className="font-semibold skin-text">{lang === 'ar' ? 'المراجع العلمية المعتمدة' : 'Scientific References'}</div>
              <ul className="list-disc list-inside skin-text-muted space-y-0.5">
                {active.references.map((ref, idx) => <li key={idx}>{ref}</li>)}
              </ul>
            </div>

            {/* Clinic Customization Notes */}
            <div className="pt-3 border-t skin-border space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <label className="font-semibold skin-text">
                  {lang === 'ar' ? 'ملاحظات وتخصيصات العيادة لهذا البروتوكول' : 'Clinic Custom Protocol Notes'}
                </label>
                {savedMsg && <span className="text-emerald-600 dark:text-emerald-400 font-medium">{savedMsg}</span>}
              </div>
              <textarea
                rows={3}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder={lang === 'ar' ? 'أضف إرشادات عيادتك المحلية أو تعديلات البروتوكول المعتمدة...' : 'Add clinic-specific modifications, local dietary guidelines, or hand-out tips...'}
                className="w-full p-2.5 rounded-lg border skin-border skin-bg-surface skin-text"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={saveNotes}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md skin-accent-bg font-medium cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {lang === 'ar' ? 'حفظ التخصيص' : 'Save Customization'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
