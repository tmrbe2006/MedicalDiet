import React, { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { AlertTriangle, CheckCircle2, ArrowRight, Calculator, Plus, Pencil, Trash2, Stethoscope, Sigma, X } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord, NavSection } from '../types.ts';
import {
  ACTIVITY_FACTORS,
  compareAllEnergyEquations,
  type ActivityKey,
  type WeightGoal,
  type EnergyEquationId,
} from '../../shared/clinicalEngine.ts';
import { calculateClinicalIndices, type ExtendedMetric } from '../../shared/clinicalExtras.ts';
import {
  evaluateSafeFormula,
  extractFormulaVariables,
  type FormulaVariable,
} from '../../shared/safeFormula.ts';
import { apiFetch } from '../api.ts';

interface BackendRange {
  labelAr: string;
  labelEn: string;
  min: number | null;
  max: number | null;
  color: 'emerald' | 'amber' | 'rose' | 'sky';
}

interface SavedCustomEquation {
  id: string;
  nameAr: string;
  nameEn: string;
  category: string;
  descriptionAr: string;
  descriptionEn: string;
  formula: string;
  unit: string;
  reference: string;
  variables: FormulaVariable[];
  ranges: BackendRange[];
  createdAt?: string;
}

interface EnergyCalcViewProps {
  lang: Lang;
  selectedPatient: PatientRecord | null;
  onApplyTargetKcal: (kcal: number, nextNav: NavSection) => void;
}

function matchRange(value: number | null, ranges: BackendRange[]): BackendRange | null {
  if (value === null || !Array.isArray(ranges)) return null;
  for (const r of ranges) {
    const minOk = r.min === null || r.min === undefined || value >= r.min;
    const maxOk = r.max === null || r.max === undefined || value <= r.max;
    if (minOk && maxOk) return r;
  }
  return null;
}

const RANGE_COLORS: Record<BackendRange['color'], string> = {
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  rose: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  sky: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
};

const EMPTY_EQ_FORM = {
  nameAr: '',
  nameEn: '',
  category: 'Clinical Nutrition',
  descriptionAr: '',
  descriptionEn: '',
  formula: 'weight / ((height / 100) ^ 2)',
  unit: 'kg/m²',
  reference: '',
  variables: [] as FormulaVariable[],
  ranges: [] as BackendRange[],
};

export const EnergyCalcView: React.FC<EnergyCalcViewProps> = ({
  lang,
  selectedPatient,
  onApplyTargetKcal,
}) => {
  const [subTab, setSubTab] = useState<'equations' | 'clinical' | 'custom'>('equations');

  // Energy tab state
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [ageYears, setAgeYears] = useState(35);
  const [weightKg, setWeightKg] = useState(94.5);
  const [heightCm, setHeightCm] = useState(176);
  const [activityKey, setActivityKey] = useState<ActivityKey>('light');
  const [goal, setGoal] = useState<WeightGoal>('loss');
  const [deltaKcal, setDeltaKcal] = useState(500);
  const [lbmKg, setLbmKg] = useState<string>('');
  const [isPregnant, setIsPregnant] = useState(false);
  const [trimester, setTrimester] = useState<1 | 2 | 3>(2);
  const [isLactating, setIsLactating] = useState(false);
  const [isCriticallyIll, setIsCriticallyIll] = useState(false);
  const [selectedEq, setSelectedEq] = useState<EnergyEquationId>('mifflin_st_jeor');

  // Clinical indices state
  const [creatinine, setCreatinine] = useState<string>('1.0');
  const [glucose, setGlucose] = useState<string>('105');
  const [insulin, setInsulin] = useState<string>('12');
  const [albumin, setAlbumin] = useState<string>('4.0');
  const [calcium, setCalcium] = useState<string>('9.4');
  const [sodium, setSodium] = useState<string>('140');
  const [chloride, setChloride] = useState<string>('102');
  const [bicarbonate, setBicarbonate] = useState<string>('24');
  const [bun, setBun] = useState<string>('14');
  const [totalChol, setTotalChol] = useState<string>('195');
  const [hdl, setHdl] = useState<string>('46');
  const [tg, setTg] = useState<string>('145');
  const [tempC, setTempC] = useState<string>('');
  const [veLMin, setVeLMin] = useState<string>('');

  // Custom Equations Builder state
  const [customEqs, setCustomEqs] = useState<SavedCustomEquation[]>([]);
  const [calcInputs, setCalcInputs] = useState<Record<string, Record<string, number>>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [eqForm, setEqForm] = useState(EMPTY_EQ_FORM);
  const [eqMsg, setEqMsg] = useState('');
  const [eqErr, setEqErr] = useState('');

  useEffect(() => {
    if (selectedPatient) {
      setGender(selectedPatient.gender);
      setAgeYears(selectedPatient.age_years);
      setWeightKg(selectedPatient.current_weight_kg);
      setHeightCm(selectedPatient.height_cm);
      setActivityKey(selectedPatient.activity_level);
      setIsPregnant(selectedPatient.is_pregnant === 1);
      setIsLactating(selectedPatient.is_lactating === 1);
      setIsCriticallyIll(selectedPatient.is_critically_ill === 1);
      if (selectedPatient.target_weight_kg) {
        setGoal(
          selectedPatient.target_weight_kg < selectedPatient.current_weight_kg
            ? 'loss'
            : selectedPatient.target_weight_kg > selectedPatient.current_weight_kg
              ? 'gain'
              : 'maintain',
        );
      }
      if (selectedPatient.age_years < 18) setSelectedEq('schofield');
    }
  }, [selectedPatient]);

  const loadCustomEquations = useCallback(async () => {
    try {
      const list = await apiFetch<SavedCustomEquation[]>('/api/custom-equations');
      setCustomEqs(list);
      setCalcInputs((prev) => {
        const next = { ...prev };
        for (const eq of list) {
          if (!next[eq.id]) {
            const vals: Record<string, number> = {};
            for (const v of eq.variables) vals[v.key] = v.defaultValue ?? 1;
            next[eq.id] = vals;
          }
        }
        return next;
      });
    } catch {
      // ignore if unauthorized
    }
  }, []);

  useEffect(() => {
    loadCustomEquations();
  }, [loadCustomEquations]);

  // Auto-sync variables list when formula changes in builder
  const syncVarsFromFormula = (formulaStr: string) => {
    const keys = extractFormulaVariables(formulaStr);
    setEqForm((prev) => {
      const byKey = new Map(prev.variables.map((v) => [v.key, v]));
      const nextVars: FormulaVariable[] = keys.map((k) => byKey.get(k) || {
        key: k,
        labelAr: k,
        labelEn: k,
        unit: '',
        defaultValue: k.toLowerCase().includes('weight') ? Number(weightKg) : k.toLowerCase().includes('height') ? Number(heightCm) : 10,
      });
      return { ...prev, formula: formulaStr, variables: nextVars };
    });
  };

  const openNewEquation = () => {
    setEditingId(null);
    const defaultFormula = 'weight / ((height / 100) ^ 2)';
    setEqForm({
      ...EMPTY_EQ_FORM,
      formula: defaultFormula,
      variables: [
        { key: 'weight', labelAr: 'الوزن', labelEn: 'Weight', unit: 'kg', defaultValue: Number(weightKg) || 70 },
        { key: 'height', labelAr: 'الطول', labelEn: 'Height', unit: 'cm', defaultValue: Number(heightCm) || 170 },
      ],
      ranges: [
        { labelAr: 'منخفض', labelEn: 'Low', min: null, max: 18.49, color: 'sky' },
        { labelAr: 'طبيعي', labelEn: 'Normal', min: 18.5, max: 24.99, color: 'emerald' },
        { labelAr: 'مرتفع', labelEn: 'High', min: 25, max: null, color: 'amber' },
      ],
    });
    setEqErr('');
    setEqMsg('');
    setShowBuilder(true);
  };

  const openEditEquation = (eq: SavedCustomEquation) => {
    setEditingId(eq.id);
    setEqForm({
      nameAr: eq.nameAr,
      nameEn: eq.nameEn,
      category: eq.category,
      descriptionAr: eq.descriptionAr || '',
      descriptionEn: eq.descriptionEn || '',
      formula: eq.formula,
      unit: eq.unit || '',
      reference: eq.reference || '',
      variables: eq.variables || [],
      ranges: eq.ranges || [],
    });
    setEqErr('');
    setEqMsg('');
    setShowBuilder(true);
  };

  const saveEquation = async (e: React.FormEvent) => {
    e.preventDefault();
    setEqErr('');
    setEqMsg('');
    const testMap: Record<string, number> = {};
    for (const v of eqForm.variables) testMap[v.key] = Number(v.defaultValue || 1);
    const preview = evaluateSafeFormula(eqForm.formula, testMap);
    if (preview.error && !preview.error.includes('Division by zero')) {
      setEqErr(preview.error);
      return;
    }
    try {
      if (editingId) {
        await apiFetch(`/api/custom-equations/${editingId}`, { method: 'PUT', body: JSON.stringify(eqForm) });
        setEqMsg(lang === 'ar' ? 'تم تحديث المعادلة الطبية بنجاح.' : 'Custom equation updated.');
      } else {
        await apiFetch('/api/custom-equations', { method: 'POST', body: JSON.stringify(eqForm) });
        setEqMsg(lang === 'ar' ? 'تم حفظ المعادلة وتوليد نموذج الحساب تلقائياً.' : 'Equation saved and calculator form generated.');
      }
      setShowBuilder(false);
      await loadCustomEquations();
    } catch (err) {
      setEqErr((err as Error).message);
    }
  };

  const deleteEquation = async (id: string) => {
    await apiFetch(`/api/custom-equations/${id}`, { method: 'DELETE' });
    setCustomEqs((prev) => prev.filter((x) => x.id !== id));
    setEqMsg(lang === 'ar' ? 'تم حذف المعادلة.' : 'Equation deleted.');
  };

  // Preview evaluation inside builder
  const builderPreviewVars: Record<string, number> = {};
  for (const v of eqForm.variables) builderPreviewVars[v.key] = Number(v.defaultValue || 0);
  const builderPreview = evaluateSafeFormula(eqForm.formula, builderPreviewVars);

  // Energy Calculations
  const results = compareAllEnergyEquations({
    gender,
    ageYears: Number(ageYears),
    weightKg: Number(weightKg),
    heightCm: Number(heightCm),
    activityKey,
    goal,
    dailyDeltaKcal: Number(deltaKcal),
    leanBodyMassKg: lbmKg ? Number(lbmKg) : undefined,
    isPregnant,
    pregnancyTrimester: trimester,
    isLactating,
    isCriticallyIll,
  });

  const active = results.find((r) => r.id === selectedEq) ?? results[0];
  const chartData = results.filter((r) => r.bmr !== null).map((r) => ({
    id: r.id,
    name: r.name.replace(' (Roza & Shizgal)', '').replace(' (Original)', ' Orig.').replace(' (Weight-based)', ''),
    bmr: r.bmr,
    tdee: r.tdee,
  }));

  // Clinical Indices Calculation
  const clinicalResults: ExtendedMetric[] = calculateClinicalIndices({
    gender,
    ageYears: Number(ageYears),
    weightKg: Number(weightKg),
    creatinineMgDl: creatinine ? Number(creatinine) : undefined,
    glucoseMgDl: glucose ? Number(glucose) : undefined,
    insulinUuMl: insulin ? Number(insulin) : undefined,
    albuminGDl: albumin ? Number(albumin) : undefined,
    calciumMgDl: calcium ? Number(calcium) : undefined,
    sodiumMeqL: sodium ? Number(sodium) : undefined,
    chlorideMeqL: chloride ? Number(chloride) : undefined,
    bicarbonateMeqL: bicarbonate ? Number(bicarbonate) : undefined,
    bunMgDl: bun ? Number(bun) : undefined,
    totalCholMgDl: totalChol ? Number(totalChol) : undefined,
    hdlMgDl: hdl ? Number(hdl) : undefined,
    triglyceridesMgDl: tg ? Number(tg) : undefined,
    tempC: tempC ? Number(tempC) : undefined,
    veLMin: veLMin ? Number(veLMin) : undefined,
  });

  const statusTextClass = (s: ExtendedMetric['status']) =>
    s === 'alert'
      ? 'text-red-700 dark:text-red-400'
      : s === 'warning'
        ? 'text-amber-700 dark:text-amber-400'
        : s === 'normal'
          ? 'text-emerald-700 dark:text-emerald-400'
          : 'skin-text-muted';

  return (
    <div className="space-y-5">
      {/* Sub-Navigation Tabs */}
      <div className="no-print flex flex-wrap items-center gap-1 p-1 skin-bg-surface border skin-border rounded-lg w-fit text-xs">
        <button
          type="button"
          onClick={() => setSubTab('equations')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium cursor-pointer ${subTab === 'equations' ? 'skin-accent-bg' : 'skin-text-muted hover:opacity-80'}`}
        >
          <Calculator className="w-3.5 h-3.5" />
          {lang === 'ar' ? 'معادلات الطاقة (8 معادلات)' : 'Energy Equations (8)'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('clinical')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium cursor-pointer ${subTab === 'clinical' ? 'skin-accent-bg' : 'skin-text-muted hover:opacity-80'}`}
        >
          <Stethoscope className="w-3.5 h-3.5" />
          {lang === 'ar' ? `المعادلات الطبية والسريرية (${clinicalResults.length})` : `Clinical Medical Equations (${clinicalResults.length})`}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('custom')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium cursor-pointer ${subTab === 'custom' ? 'skin-accent-bg' : 'skin-text-muted hover:opacity-80'}`}
        >
          <Sigma className="w-3.5 h-3.5" />
          {lang === 'ar' ? `منشئ المعادلات المخصصة (${customEqs.length})` : `Custom Equation Builder (${customEqs.length})`}
        </button>
      </div>

      {/* TAB 1: Energy Equations */}
      {subTab === 'equations' && (
        <>
          <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold skin-text">
                  {lang === 'ar' ? 'حاسبة الطاقة ومقارنة المعادلات الثمانية (BMR / REE / TDEE)' : 'Energy Requirements & 8-Equation Comparator'}
                </h2>
                <p className="text-xs skin-text-subtle">
                  {selectedPatient ? `${selectedPatient.full_name} · ${selectedPatient.patient_code}` : lang === 'ar' ? 'إدخال يدوي أو اختر مريضاً' : 'Manual input or select patient'}
                </p>
              </div>
              {active.targetKcal !== null && (
                <div className="no-print flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onApplyTargetKcal(active.targetKcal!, 'macros')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border skin-border skin-bg-surface skin-text hover:opacity-80 cursor-pointer"
                  >
                    {lang === 'ar' ? 'إرسال إلى المغذيات' : 'Send to Macros'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyTargetKcal(active.targetKcal!, 'mealPlans')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md skin-accent-bg cursor-pointer"
                  >
                    {lang === 'ar' ? 'إنشاء خطة غذائية' : 'Build Meal Plan'}
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-xs">
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'النوع' : 'Sex'}</label>
                <select value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female')} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  <option value="male">{lang === 'ar' ? 'ذكر' : 'Male'}</option>
                  <option value="female">{lang === 'ar' ? 'أنثى' : 'Female'}</option>
                </select>
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'العمر' : 'Age'}</label>
                <input type="number" min={1} max={120} value={ageYears} onChange={(e) => setAgeYears(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'}</label>
                <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الطول (سم)' : 'Height (cm)'}</label>
                <input type="number" step="0.1" value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'LBM (اختياري)' : 'LBM (kg opt.)'}</label>
                <input type="number" step="0.1" value={lbmKg} onChange={(e) => setLbmKg(e.target.value)} placeholder="e.g. 56" className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'معامل النشاط' : 'Activity'}</label>
                <select value={activityKey} onChange={(e) => setActivityKey(e.target.value as ActivityKey)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  {ACTIVITY_FACTORS.map((a) => (
                    <option key={a.key} value={a.key}>{a.label[lang]} ({a.factor})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الهدف' : 'Goal'}</label>
                <select value={goal} onChange={(e) => setGoal(e.target.value as WeightGoal)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  <option value="loss">{lang === 'ar' ? 'إنقاص الوزن' : 'Weight Loss'}</option>
                  <option value="maintain">{lang === 'ar' ? 'تثبيت الوزن' : 'Maintenance'}</option>
                  <option value="gain">{lang === 'ar' ? 'زيادة الوزن' : 'Weight Gain'}</option>
                </select>
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'عجز/فائض (سعرة)' : 'Deficit/Surplus'}</label>
                <input type="number" step="50" min={0} max={1500} value={goal === 'maintain' ? 0 : deltaKcal} disabled={goal === 'maintain'} onChange={(e) => setDeltaKcal(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num disabled:opacity-50" />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 border-t skin-border text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={isPregnant} onChange={(e) => setIsPregnant(e.target.checked)} />
                <span>{lang === 'ar' ? 'حمل' : 'Pregnant'}</span>
              </label>
              {isPregnant && (
                <select value={trimester} onChange={(e) => setTrimester(Number(e.target.value) as 1 | 2 | 3)} className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text text-xs">
                  <option value={1}>{lang === 'ar' ? 'الثلث الأول (+0)' : '1st Trimester (+0)'}</option>
                  <option value={2}>{lang === 'ar' ? 'الثلث الثاني (+340)' : '2nd Trimester (+340)'}</option>
                  <option value={3}>{lang === 'ar' ? 'الثلث الثالث (+452)' : '3rd Trimester (+452)'}</option>
                </select>
              )}
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={isLactating} onChange={(e) => setIsLactating(e.target.checked)} />
                <span>{lang === 'ar' ? 'رضاعة طبيعية (+330 kcal)' : 'Lactation (+330 kcal)'}</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-red-700 dark:text-red-400 font-medium">
                <input type="checkbox" checked={isCriticallyIll} onChange={(e) => setIsCriticallyIll(e.target.checked)} />
                <span>{lang === 'ar' ? 'حالة حرجة (ICU)' : 'Critically Ill (ICU)'}</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
              <h3 className="text-sm font-semibold skin-text">
                {lang === 'ar' ? 'مقارنة BMR / REE بين المعادلات' : 'BMR / REE Equation Comparison'}
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" width={135} tick={{ fontSize: 10.5 }} />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--skin-surface)', borderColor: 'var(--skin-border)', fontSize: '12px' }} />
                    <Bar dataKey="bmr" name="BMR / REE (kcal)" radius={[0, 4, 4, 0]}>
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.id}
                          fill={entry.id === selectedEq ? 'var(--skin-accent)' : '#94a3b8'}
                          className="cursor-pointer"
                          onClick={() => setSelectedEq(entry.id as EnergyEquationId)}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b skin-border skin-text-subtle">
                      <th className="py-2 text-start font-medium">{lang === 'ar' ? 'المعادلة' : 'Equation'}</th>
                      <th className="py-2 text-end font-medium">BMR/REE</th>
                      <th className="py-2 text-end font-medium">TDEE</th>
                      <th className="py-2 text-end font-medium">{lang === 'ar' ? 'الهدف' : 'Target'}</th>
                      <th className="py-2 text-center font-medium">{lang === 'ar' ? 'الملاءمة' : 'Suitability'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r) => (
                      <tr
                        key={r.id}
                        onClick={() => setSelectedEq(r.id)}
                        className={`border-b skin-border last:border-b-0 cursor-pointer transition ${
                          r.id === selectedEq ? 'skin-accent-soft' : 'hover:skin-bg-surface-alt'
                        }`}
                      >
                        <td className="py-2 font-medium skin-text">
                          {r.name} <span className="skin-text-subtle font-normal">({r.metricType})</span>
                        </td>
                        <td className="py-2 text-end font-mono-num">{r.bmr ?? '—'}</td>
                        <td className="py-2 text-end font-mono-num">{r.tdee ?? '—'}</td>
                        <td className="py-2 text-end font-mono-num font-semibold skin-accent-text">{r.targetKcal ?? '—'}</td>
                        <td className="py-2 text-center">
                          {r.suitable ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-amber-600 inline" />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
              <div className="border-b skin-border pb-3">
                <div className="text-xs skin-text-subtle">{active.citation} ({active.year})</div>
                <h3 className="text-base font-bold skin-text mt-0.5">{active.name}</h3>
                <div className="font-mono text-xs skin-accent-text mt-1" dir="ltr">{active.formulaText}</div>
              </div>

              {!active.suitable && active.unsuitableReason && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{active.unsuitableReason[lang]}</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-lg skin-bg-surface-alt border skin-border">
                  <div className="text-[11px] skin-text-subtle">{active.metricType}</div>
                  <div className="text-lg font-bold font-mono-num skin-text">{active.bmr ?? '—'}</div>
                  <div className="text-[10px] skin-text-subtle">kcal</div>
                </div>
                <div className="p-3 rounded-lg skin-bg-surface-alt border skin-border">
                  <div className="text-[11px] skin-text-subtle">TDEE</div>
                  <div className="text-lg font-bold font-mono-num skin-text">{active.tdee ?? '—'}</div>
                  <div className="text-[10px] skin-text-subtle">kcal</div>
                </div>
                <div className="p-3 rounded-lg skin-bg-surface-alt border skin-accent-border">
                  <div className="text-[11px] skin-accent-text font-medium">{lang === 'ar' ? 'الاحتياج اليومي' : 'Daily Target'}</div>
                  <div className="text-lg font-bold font-mono-num skin-accent-text">{active.targetKcal ?? '—'}</div>
                  <div className="text-[10px] skin-text-subtle">{active.targetKj ?? '—'} kJ</div>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold skin-text mb-2">
                  {lang === 'ar' ? 'خطوات الحساب التفصيلية' : 'Step-by-Step Calculation'}
                </div>
                <ol className="space-y-1.5 text-xs font-mono skin-text-muted bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg border skin-border" dir="ltr">
                  {active.steps.map((s, idx) => (
                    <li key={idx}>{idx + 1}. {s}</li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: Clinical & Medical Equations */}
      {subTab === 'clinical' && (
        <div className="space-y-5">
          <div className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold skin-text">
                {lang === 'ar' ? 'المعادلات الطبية والسريرية المتقدمة (الكلى، السكري، الشوارد، الدهون، السوائل، ICU)' : 'Advanced Clinical & Medical Equations'}
              </h2>
              <p className="text-xs skin-text-subtle mt-0.5">
                {lang === 'ar'
                  ? 'أدخل نتائج التحاليل المطلوبة لحساب eGFR (CKD-EPI 2021)، تصفية الكرياتينين، HOMA-IR، QUICKI، الكالسيوم/الصوديوم المصحح، الفجوة الأنيونية، الأسمولارية، AIP، TyG، Holliday-Segar، وPenn State 2003b.'
                  : 'Enter lab values to calculate eGFR, Cockcroft-Gault, HOMA-IR, QUICKI, corrected Ca/Na, Anion Gap, Serum Osmolarity, LDL/AIP/TyG, Holliday-Segar fluids, Free Water Deficit, and Penn State 2003b.'}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
              <div><label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'النوع' : 'Sex'}</label>
                <select value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female')} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  <option value="male">{lang === 'ar' ? 'ذكر' : 'Male'}</option>
                  <option value="female">{lang === 'ar' ? 'أنثى' : 'Female'}</option>
                </select>
              </div>
              <div><label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'العمر' : 'Age'}</label>
                <input type="number" value={ageYears} onChange={(e) => setAgeYears(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'}</label>
                <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(Number(e.target.value))} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">Creatinine (mg/dL)</label>
                <input type="number" step="0.01" value={creatinine} onChange={(e) => setCreatinine(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">Glucose (mg/dL)</label>
                <input type="number" step="1" value={glucose} onChange={(e) => setGlucose(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">Insulin (uU/mL)</label>
                <input type="number" step="0.1" value={insulin} onChange={(e) => setInsulin(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">Albumin (g/dL)</label>
                <input type="number" step="0.1" value={albumin} onChange={(e) => setAlbumin(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">Calcium (mg/dL)</label>
                <input type="number" step="0.1" value={calcium} onChange={(e) => setCalcium(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">Sodium Na+ (mEq/L)</label>
                <input type="number" step="1" value={sodium} onChange={(e) => setSodium(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">Chloride Cl- (mEq/L)</label>
                <input type="number" step="1" value={chloride} onChange={(e) => setChloride(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">HCO3- (mEq/L)</label>
                <input type="number" step="1" value={bicarbonate} onChange={(e) => setBicarbonate(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">BUN (mg/dL)</label>
                <input type="number" step="1" value={bun} onChange={(e) => setBun(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">Total Chol (mg/dL)</label>
                <input type="number" step="1" value={totalChol} onChange={(e) => setTotalChol(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">HDL / TG (mg/dL)</label>
                <div className="grid grid-cols-2 gap-1">
                  <input type="number" placeholder="HDL" value={hdl} onChange={(e) => setHdl(e.target.value)} className="w-full px-1.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
                  <input type="number" placeholder="TG" value={tg} onChange={(e) => setTg(e.target.value)} className="w-full px-1.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
                </div>
              </div>
              <div><label className="block skin-text-subtle mb-1">ICU Tmax (°C)</label>
                <input type="number" step="0.1" placeholder="e.g. 38.2" value={tempC} onChange={(e) => setTempC(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div><label className="block skin-text-subtle mb-1">ICU Ve (L/min)</label>
                <input type="number" step="0.1" placeholder="e.g. 9.5" value={veLMin} onChange={(e) => setVeLMin(e.target.value)} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {clinicalResults.map((m) => (
              <div key={m.id} className="skin-bg-surface border skin-border rounded-lg p-4 flex flex-col justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold skin-text">{m.title[lang]}</div>
                  <div className="text-2xl font-bold font-mono-num skin-accent-text mt-1" dir="ltr">
                    {m.value !== null ? `${m.value} ${m.unit}` : '—'}
                  </div>
                  <div className={`text-xs font-medium mt-1 ${statusTextClass(m.status)}`}>
                    {m.classification[lang]}
                  </div>
                </div>
                <div className="pt-2 border-t skin-border text-[11px] skin-text-subtle">
                  <div className="font-mono" dir="ltr">{m.formula}</div>
                  <div className="mt-0.5">{m.reference}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Custom Equation Builder + Auto-Generated Calculator Forms */}
      {subTab === 'custom' && (
        <div className="space-y-5">
          <div className="skin-bg-surface border skin-border rounded-lg p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold skin-text">
                {lang === 'ar' ? 'منشئ المعادلات الطبية المخصصة (مع توليد نموذج حساب تلقائي)' : 'Custom Medical Equation Builder (Auto-Generates Calculator Forms)'}
              </h2>
              <p className="text-xs skin-text-subtle mt-0.5">
                {lang === 'ar'
                  ? 'أنشئ معادلتك الخاصة (مثل + - * / ^ () sqrt log log10 ln exp abs round min max) وسيظهر لها فورم حساب فوري داخل العيادة بدون أي كود برمجي.'
                  : 'Create safe mathematical formulas (supports + - * / ^ () sqrt log log10 ln exp abs round min max). Each saved equation renders an interactive calculator card automatically.'}
              </p>
            </div>
            <button
              type="button"
              onClick={openNewEquation}
              className="no-print inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md skin-accent-bg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {lang === 'ar' ? 'إضافة معادلة جديدة' : 'New Custom Equation'}
            </button>
          </div>

          {eqMsg && <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">{eqMsg}</div>}
          {eqErr && !showBuilder && <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-300">{eqErr}</div>}

          {/* Builder Modal / Inline Form */}
          {showBuilder && (
            <form onSubmit={saveEquation} className="skin-bg-surface border skin-accent-border rounded-lg p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b skin-border pb-2">
                <h3 className="text-sm font-bold skin-text">
                  {editingId
                    ? (lang === 'ar' ? 'تعديل معادلة طبية' : 'Edit Custom Equation')
                    : (lang === 'ar' ? 'تصميم معادلة طبية جديدة' : 'Create Custom Medical Equation')}
                </h3>
                <button type="button" onClick={() => setShowBuilder(false)} className="p-1 rounded hover:opacity-70 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              {eqErr && <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-700">{eqErr}</div>}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'اسم المعادلة (عربي)' : 'Name (Arabic)'} *</label>
                  <input required value={eqForm.nameAr} onChange={(e) => setEqForm({ ...eqForm, nameAr: e.target.value })} placeholder="مثال: مؤشر كتلة الجسم المعدل" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
                </div>
                <div>
                  <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'اسم المعادلة (إنجليزي)' : 'Name (English)'} *</label>
                  <input required value={eqForm.nameEn} onChange={(e) => setEqForm({ ...eqForm, nameEn: e.target.value })} placeholder="e.g. Custom BMI Index" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
                </div>
                <div>
                  <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'التصنيف' : 'Category'}</label>
                  <input value={eqForm.category} onChange={(e) => setEqForm({ ...eqForm, category: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
                </div>
                <div>
                  <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'وحدة النتيجة' : 'Result Unit'}</label>
                  <input value={eqForm.unit} onChange={(e) => setEqForm({ ...eqForm, unit: e.target.value })} placeholder="kg/m², mL/min, %" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
                </div>
              </div>

              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'الصيغة الرياضية (Formula) — اكتب أسماء المتغيرات بالإنجليزية' : 'Mathematical Formula (English variable names)'} *</label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    required
                    dir="ltr"
                    value={eqForm.formula}
                    onChange={(e) => syncVarsFromFormula(e.target.value)}
                    placeholder="weight / ((height / 100) ^ 2)"
                    className="flex-1 min-w-[260px] px-3 py-2 rounded border skin-border skin-bg-surface skin-text font-mono"
                  />
                  <div className={`px-3 py-2 rounded border font-mono-num font-semibold whitespace-nowrap ${builderPreview.error ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`} dir="ltr">
                    {builderPreview.error ? builderPreview.error : `Preview = ${builderPreview.value} ${eqForm.unit}`}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'وصف / إرشاد (عربي)' : 'Description (AR)'}</label>
                  <input value={eqForm.descriptionAr} onChange={(e) => setEqForm({ ...eqForm, descriptionAr: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
                </div>
                <div>
                  <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'المرجع العلمي' : 'Scientific Reference'}</label>
                  <input value={eqForm.reference} onChange={(e) => setEqForm({ ...eqForm, reference: e.target.value })} placeholder="Author (Year)" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
                </div>
              </div>

              {/* Variables Editor */}
              <div className="space-y-2">
                <div className="font-semibold skin-text">
                  {lang === 'ar' ? `المتغيرات المكتشفة تلقائياً (${eqForm.variables.length})` : `Detected Input Variables (${eqForm.variables.length})`}
                </div>
                {eqForm.variables.length === 0 ? (
                  <div className="skin-text-subtle">{lang === 'ar' ? 'اكتب متغيرات مثل weight و height داخل الصيغة لتظهر هنا.' : 'Use identifiers like weight and height in the formula to generate fields.'}</div>
                ) : (
                  <div className="space-y-2">
                    {eqForm.variables.map((v, idx) => (
                      <div key={v.key} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center p-2 rounded skin-bg-surface-alt border skin-border">
                        <div className="font-mono font-semibold skin-accent-text" dir="ltr">{v.key}</div>
                        <input
                          placeholder="Arabic label"
                          value={v.labelAr}
                          onChange={(e) => {
                            const next = [...eqForm.variables];
                            next[idx] = { ...v, labelAr: e.target.value };
                            setEqForm({ ...eqForm, variables: next });
                          }}
                          className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text"
                        />
                        <input
                          placeholder="English label"
                          value={v.labelEn}
                          onChange={(e) => {
                            const next = [...eqForm.variables];
                            next[idx] = { ...v, labelEn: e.target.value };
                            setEqForm({ ...eqForm, variables: next });
                          }}
                          className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text"
                        />
                        <input
                          placeholder="Unit"
                          value={v.unit}
                          onChange={(e) => {
                            const next = [...eqForm.variables];
                            next[idx] = { ...v, unit: e.target.value };
                            setEqForm({ ...eqForm, variables: next });
                          }}
                          className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text"
                        />
                        <input
                          type="number"
                          step="any"
                          placeholder="Default"
                          value={v.defaultValue}
                          onChange={(e) => {
                            const next = [...eqForm.variables];
                            next[idx] = { ...v, defaultValue: Number(e.target.value) };
                            setEqForm({ ...eqForm, variables: next });
                          }}
                          className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text font-mono-num"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Interpretation Ranges */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-semibold skin-text">
                    {lang === 'ar' ? 'نطاقات التفسير اللوني للنتيجة' : 'Interpretation Ranges'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setEqForm((prev) => ({
                      ...prev,
                      ranges: [...prev.ranges, { labelAr: 'طبيعي', labelEn: 'Normal', min: 0, max: 100, color: 'emerald' }],
                    }))}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border skin-border skin-bg-surface-alt cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> {lang === 'ar' ? 'إضافة نطاق' : 'Add Range'}
                  </button>
                </div>
                {eqForm.ranges.map((r, idx) => (
                  <div key={idx} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center p-2 rounded skin-bg-surface-alt border skin-border">
                    <input
                      placeholder="Label AR"
                      value={r.labelAr}
                      onChange={(e) => {
                        const next = [...eqForm.ranges];
                        next[idx] = { ...r, labelAr: e.target.value };
                        setEqForm({ ...eqForm, ranges: next });
                      }}
                      className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text"
                    />
                    <input
                      placeholder="Label EN"
                      value={r.labelEn}
                      onChange={(e) => {
                        const next = [...eqForm.ranges];
                        next[idx] = { ...r, labelEn: e.target.value };
                        setEqForm({ ...eqForm, ranges: next });
                      }}
                      className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text"
                    />
                    <input
                      type="number"
                      step="any"
                      placeholder="Min"
                      value={r.min ?? ''}
                      onChange={(e) => {
                        const next = [...eqForm.ranges];
                        next[idx] = { ...r, min: e.target.value === '' ? null : Number(e.target.value) };
                        setEqForm({ ...eqForm, ranges: next });
                      }}
                      className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text font-mono-num"
                    />
                    <input
                      type="number"
                      step="any"
                      placeholder="Max"
                      value={r.max ?? ''}
                      onChange={(e) => {
                        const next = [...eqForm.ranges];
                        next[idx] = { ...r, max: e.target.value === '' ? null : Number(e.target.value) };
                        setEqForm({ ...eqForm, ranges: next });
                      }}
                      className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text font-mono-num"
                    />
                    <select
                      value={r.color}
                      onChange={(e) => {
                        const next = [...eqForm.ranges];
                        next[idx] = { ...r, color: e.target.value as BackendRange['color'] };
                        setEqForm({ ...eqForm, ranges: next });
                      }}
                      className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text"
                    >
                      <option value="emerald">{lang === 'ar' ? 'أخضر (طبيعي)' : 'Emerald (Normal)'}</option>
                      <option value="amber">{lang === 'ar' ? 'كهرماني (تحذير)' : 'Amber (Warning)'}</option>
                      <option value="rose">{lang === 'ar' ? 'أحمر (خطر)' : 'Rose (Alert)'}</option>
                      <option value="sky">{lang === 'ar' ? 'أزرق (معلومة)' : 'Sky (Info)'}</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setEqForm((prev) => ({ ...prev, ranges: prev.ranges.filter((_, i) => i !== idx) }))}
                      className="text-rose-600 inline-flex items-center justify-center p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t skin-border">
                <button type="button" onClick={() => setShowBuilder(false)} className="px-3 py-1.5 rounded border skin-border cursor-pointer">
                  {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button type="submit" className="px-4 py-1.5 rounded skin-accent-bg font-semibold cursor-pointer">
                  {lang === 'ar' ? 'حفظ وتوليد نموذج الحساب' : 'Save & Generate Calculator'}
                </button>
              </div>
            </form>
          )}

          {/* Auto-Generated Interactive Calculator Form Cards */}
          {customEqs.length === 0 ? (
            <div className="skin-bg-surface border skin-border rounded-lg p-10 text-center text-xs skin-text-subtle">
              {lang === 'ar'
                ? 'لا توجد معادلات مخصصة بعد. اضغط على "إضافة معادلة جديدة" لتصميم معادلة طبية وسيتم توليد فورم الحساب الخاص بها تلقائياً.'
                : 'No custom equations yet. Click "New Custom Equation" to build a formula and generate its interactive calculator form.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {customEqs.map((eq) => {
                const inputs = calcInputs[eq.id] || {};
                const filledVars: Record<string, number> = {};
                for (const v of eq.variables) filledVars[v.key] = inputs[v.key] ?? v.defaultValue ?? 0;
                const evalRes = evaluateSafeFormula(eq.formula, filledVars);
                const rangeHit = matchRange(evalRes.value, eq.ranges);
                return (
                  <div key={eq.id} className="skin-bg-surface border skin-border rounded-lg p-5 space-y-4">
                    <div className="flex items-start justify-between gap-2 border-b skin-border pb-3">
                      <div>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded skin-bg-surface-alt border skin-border skin-text-subtle">
                          {eq.category}
                        </span>
                        <h3 className="text-sm font-bold skin-text mt-1">
                          {lang === 'ar' ? eq.nameAr : eq.nameEn}
                        </h3>
                        {(eq.descriptionAr || eq.descriptionEn) && (
                          <p className="text-xs skin-text-subtle mt-0.5">
                            {lang === 'ar' ? eq.descriptionAr || eq.descriptionEn : eq.descriptionEn || eq.descriptionAr}
                          </p>
                        )}
                        <div className="font-mono text-[11px] skin-accent-text mt-1" dir="ltr">{eq.formula}</div>
                      </div>
                      <div className="no-print flex items-center gap-1 shrink-0">
                        <button type="button" onClick={() => openEditEquation(eq)} title={lang === 'ar' ? 'تعديل' : 'Edit'} className="p-1.5 rounded border skin-border hover:opacity-80 cursor-pointer">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => deleteEquation(eq.id)} title={lang === 'ar' ? 'حذف' : 'Delete'} className="p-1.5 rounded border border-rose-200 text-rose-600 hover:opacity-80 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Auto-Generated Input Fields */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                      {eq.variables.map((v) => (
                        <div key={v.key}>
                          <label className="block skin-text-subtle mb-1">
                            {lang === 'ar' ? v.labelAr || v.key : v.labelEn || v.key}
                            {v.unit ? <span className="opacity-75"> ({v.unit})</span> : null}
                          </label>
                          <input
                            type="number"
                            step="any"
                            value={filledVars[v.key]}
                            onChange={(e) => {
                              const num = Number(e.target.value);
                              setCalcInputs((prev) => ({
                                ...prev,
                                [eq.id]: { ...(prev[eq.id] || filledVars), [v.key]: num },
                              }));
                            }}
                            className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Result Banner */}
                    <div className="p-3 rounded-lg skin-bg-surface-alt border skin-border flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] skin-text-subtle">{lang === 'ar' ? 'النتيجة المحسوبة' : 'Computed Result'}</div>
                        <div className="text-xl font-bold font-mono-num skin-accent-text" dir="ltr">
                          {evalRes.error ? 'Error' : `${evalRes.value} ${eq.unit}`}
                        </div>
                        {evalRes.error && <div className="text-[11px] text-rose-600">{evalRes.error}</div>}
                      </div>
                      {rangeHit && (
                        <span className={`px-2.5 py-1 rounded border text-xs font-semibold ${RANGE_COLORS[rangeHit.color] || RANGE_COLORS.sky}`}>
                          {lang === 'ar' ? rangeHit.labelAr : rangeHit.labelEn}
                        </span>
                      )}
                    </div>
                    {eq.reference && (
                      <div className="text-[10px] skin-text-subtle">
                        {lang === 'ar' ? 'المرجع:' : 'Ref:'} {eq.reference}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
