import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus, Pencil, Trash2, X, FlaskConical, CheckCircle2, AlertTriangle, Sigma, Save,
} from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import {
  evaluateSafeFormula,
  extractFormulaVariables,
  type FormulaVariable,
} from '../../shared/safeFormula.ts';
import { apiFetch } from '../api.ts';

export interface EqBackendRange {
  labelAr: string;
  labelEn: string;
  min: number | null;
  max: number | null;
  color: 'emerald' | 'amber' | 'rose' | 'sky';
}

export interface SavedCustomEquation {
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
  ranges: EqBackendRange[];
  createdAt?: string;
}

interface CustomEquationsPanelProps {
  lang: Lang;
  presetValues?: Record<string, number | undefined>;
  defaultCategory?: string;
  openCreateSignal?: number;
  compactTable?: boolean;
}

function matchRange(value: number | null, ranges: EqBackendRange[]): EqBackendRange | null {
  if (value === null || !Array.isArray(ranges)) return null;
  for (const r of ranges) {
    const minOk = r.min === null || r.min === undefined || value >= r.min;
    const maxOk = r.max === null || r.max === undefined || value <= r.max;
    if (minOk && maxOk) return r;
  }
  return null;
}

const RANGE_COLORS: Record<EqBackendRange['color'], string> = {
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  rose: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  sky: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
};

const RANGE_TEXT_CLASS: Record<EqBackendRange['color'], string> = {
  emerald: 'text-emerald-700 dark:text-emerald-400',
  amber: 'text-amber-700 dark:text-amber-400',
  rose: 'text-red-700 dark:text-red-400',
  sky: 'skin-text-muted',
};

function guessPresetValue(key: string, presetValues: Record<string, number | undefined>): number | undefined {
  const k = key.toLowerCase();
  if (presetValues[k] !== undefined && Number.isFinite(presetValues[k])) return presetValues[k];
  if (k.includes('weight') || k === 'w' || k === 'wt') return presetValues.weight;
  if (k.includes('height') || k === 'h' || k === 'ht') return presetValues.height;
  if (k.includes('age')) return presetValues.age;
  if (k.includes('waist') || k === 'wc') return presetValues.waist;
  if (k.includes('hip')) return presetValues.hip;
  if (k.includes('neck')) return presetValues.neck;
  if (k.includes('wrist')) return presetValues.wrist;
  if (k.includes('muac')) return presetValues.muac;
  if (k.includes('tsf') || k.includes('triceps')) return presetValues.tsf;
  if (k.includes('bodyfat') || k === 'bf') return presetValues.bodyfat;
  return undefined;
}

const KNOWN_LABELS: Record<string, { ar: string; en: string; unit: string }> = {
  weight: { ar: 'الوزن', en: 'Weight', unit: 'kg' },
  height: { ar: 'الطول', en: 'Height', unit: 'cm' },
  age: { ar: 'العمر', en: 'Age', unit: 'yrs' },
  waist: { ar: 'محيط الخصر', en: 'Waist', unit: 'cm' },
  hip: { ar: 'محيط الورك', en: 'Hip', unit: 'cm' },
  neck: { ar: 'محيط الرقبة', en: 'Neck', unit: 'cm' },
  wrist: { ar: 'محيط المعصم', en: 'Wrist', unit: 'cm' },
  muac: { ar: 'محيط منتصف العضد', en: 'MUAC', unit: 'cm' },
  tsf: { ar: 'طية العضلة ثلاثية الرؤوس', en: 'TSF', unit: 'mm' },
  bodyfat: { ar: 'نسبة الدهون', en: 'Body Fat', unit: '%' },
};

const EMPTY_FORM = {
  nameAr: '',
  nameEn: '',
  category: 'معادلات بواسطتي',
  descriptionAr: '',
  descriptionEn: '',
  formula: 'weight / ((height / 100) ^ 2)',
  unit: 'kg/m²',
  reference: '',
  variables: [] as FormulaVariable[],
  ranges: [] as EqBackendRange[],
};

export const CustomEquationsPanel: React.FC<CustomEquationsPanelProps> = ({
  lang,
  presetValues = {},
  defaultCategory,
  openCreateSignal = 0,
  compactTable = true,
}) => {
  const [equations, setEquations] = useState<SavedCustomEquation[]>([]);
  const [calcOverrides, setCalcOverrides] = useState<Record<string, Record<string, number>>>({});
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [testValues, setTestValues] = useState<Record<string, number>>({});
  const [testResult, setTestResult] = useState<{ ran: boolean; value: number | null; error: string | null; range: EqBackendRange | null }>({
    ran: false,
    value: null,
    error: null,
    range: null,
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const stablePresets = useMemo(() => presetValues, [
    presetValues.weight,
    presetValues.height,
    presetValues.age,
    presetValues.waist,
    presetValues.hip,
    presetValues.neck,
    presetValues.wrist,
    presetValues.muac,
    presetValues.tsf,
    presetValues.bodyfat,
  ]);

  const loadEquations = useCallback(async () => {
    try {
      const list = await apiFetch<SavedCustomEquation[]>('/api/custom-equations');
      setEquations(list);
    } catch {
      // ignore unauthorized
    }
  }, []);

  useEffect(() => {
    loadEquations();
  }, [loadEquations]);

  const syncVarsFromFormula = useCallback((formulaStr: string) => {
    const keys = extractFormulaVariables(formulaStr);
    setForm((prev) => {
      const byKey = new Map(prev.variables.map((v) => [v.key, v]));
      const nextVars: FormulaVariable[] = keys.map((k) => {
        const existing = byKey.get(k);
        if (existing) return existing;
        const known = KNOWN_LABELS[k.toLowerCase()];
        const preset = guessPresetValue(k, stablePresets);
        return {
          key: k,
          labelAr: known?.ar || k,
          labelEn: known?.en || k,
          unit: known?.unit || '',
          defaultValue: preset !== undefined ? preset : 10,
        };
      });
      return { ...prev, formula: formulaStr, variables: nextVars };
    });
    setTestValues((prev) => {
      const next: Record<string, number> = {};
      for (const k of keys) {
        if (prev[k] !== undefined && Number.isFinite(prev[k])) {
          next[k] = prev[k];
        } else {
          const preset = guessPresetValue(k, stablePresets);
          next[k] = preset !== undefined ? preset : 10;
        }
      }
      return next;
    });
    setTestResult((prev) => ({ ...prev, ran: false }));
  }, [stablePresets]);

  const openNewEquation = useCallback(() => {
    setEditingId(null);
    const defaultFormula = 'weight / ((height / 100) ^ 2)';
    const w = stablePresets.weight ?? 75;
    const h = stablePresets.height ?? 172;
    setForm({
      ...EMPTY_FORM,
      category: defaultCategory || (lang === 'ar' ? 'معادلات بواسطتي' : 'Equations by Me'),
      formula: defaultFormula,
      variables: [
        { key: 'weight', labelAr: 'الوزن', labelEn: 'Weight', unit: 'kg', defaultValue: w },
        { key: 'height', labelAr: 'الطول', labelEn: 'Height', unit: 'cm', defaultValue: h },
      ],
      ranges: [
        { labelAr: 'منخفض', labelEn: 'Low', min: null, max: 18.49, color: 'sky' },
        { labelAr: 'طبيعي', labelEn: 'Normal', min: 18.5, max: 24.99, color: 'emerald' },
        { labelAr: 'مرتفع', labelEn: 'High', min: 25, max: null, color: 'amber' },
      ],
    });
    setTestValues({ weight: w, height: h });
    setTestResult({ ran: false, value: null, error: null, range: null });
    setErr('');
    setMsg('');
    setShowBuilder(true);
  }, [defaultCategory, lang, stablePresets]);

  useEffect(() => {
    if (openCreateSignal > 0) {
      openNewEquation();
    }
  }, [openCreateSignal, openNewEquation]);

  const openEditEquation = (eq: SavedCustomEquation) => {
    setEditingId(eq.id);
    setForm({
      nameAr: eq.nameAr,
      nameEn: eq.nameEn,
      category: eq.category || (lang === 'ar' ? 'معادلات بواسطتي' : 'Equations by Me'),
      descriptionAr: eq.descriptionAr || '',
      descriptionEn: eq.descriptionEn || '',
      formula: eq.formula,
      unit: eq.unit || '',
      reference: eq.reference || '',
      variables: eq.variables || [],
      ranges: eq.ranges || [],
    });
    const tv: Record<string, number> = {};
    for (const v of eq.variables || []) {
      const preset = guessPresetValue(v.key, stablePresets);
      tv[v.key] = preset !== undefined ? preset : (v.defaultValue ?? 1);
    }
    setTestValues(tv);
    setTestResult({ ran: false, value: null, error: null, range: null });
    setErr('');
    setMsg('');
    setShowBuilder(true);
  };

  const runFormulaTest = () => {
    const vars: Record<string, number> = {};
    for (const v of form.variables) {
      vars[v.key] = testValues[v.key] !== undefined ? Number(testValues[v.key]) : Number(v.defaultValue ?? 0);
    }
    const evaluated = evaluateSafeFormula(form.formula, vars);
    const range = matchRange(evaluated.value, form.ranges);
    setTestResult({
      ran: true,
      value: evaluated.value,
      error: evaluated.error,
      range,
    });
  };

  const saveEquation = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    const testMap: Record<string, number> = {};
    for (const v of form.variables) {
      testMap[v.key] = Number(testValues[v.key] ?? v.defaultValue ?? 1);
    }
    const check = evaluateSafeFormula(form.formula, testMap);
    if (check.error && !check.error.includes('Division by zero')) {
      setErr(check.error);
      return;
    }
    const payload = {
      ...form,
      nameEn: form.nameEn.trim() || form.nameAr.trim(),
      category: form.category.trim() || 'معادلات بواسطتي',
      reference: form.reference.trim() || (lang === 'ar' ? 'معادلات بواسطتي' : 'Equations by Me'),
    };
    try {
      if (editingId) {
        await apiFetch(`/api/custom-equations/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        setMsg(lang === 'ar' ? 'تم تحديث المعادلة وحفظها ضمن "معادلات بواسطتي".' : 'Equation updated in Equations by Me.');
      } else {
        await apiFetch('/api/custom-equations', { method: 'POST', body: JSON.stringify(payload) });
        setMsg(lang === 'ar' ? 'تم حفظ المعادلة الطبية بنجاح تحت قسم "معادلات بواسطتي".' : 'Medical equation saved under Equations by Me.');
      }
      setShowBuilder(false);
      await loadEquations();
    } catch (error) {
      setErr((error as Error).message);
    }
  };

  const deleteEquation = async (id: string) => {
    await apiFetch(`/api/custom-equations/${id}`, { method: 'DELETE' });
    setEquations((prev) => prev.filter((x) => x.id !== id));
    setMsg(lang === 'ar' ? 'تم حذف المعادلة من معادلات بواسطتي.' : 'Equation removed.');
  };

  const getEffectiveInputs = (eq: SavedCustomEquation): Record<string, number> => {
    const ov = calcOverrides[eq.id] || {};
    const out: Record<string, number> = {};
    for (const v of eq.variables) {
      if (ov[v.key] !== undefined && Number.isFinite(ov[v.key])) {
        out[v.key] = ov[v.key];
      } else {
        const preset = guessPresetValue(v.key, stablePresets);
        out[v.key] = preset !== undefined ? preset : (v.defaultValue ?? 0);
      }
    }
    return out;
  };

  const livePreviewVars: Record<string, number> = {};
  for (const v of form.variables) {
    livePreviewVars[v.key] = Number(testValues[v.key] ?? v.defaultValue ?? 0);
  }
  const livePreview = evaluateSafeFormula(form.formula, livePreviewVars);

  return (
    <div className="space-y-4">
      {/* Header / Table Container */}
      <div className="skin-bg-surface border skin-border rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b skin-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold skin-text flex items-center gap-2">
              <Sigma className="w-4 h-4 skin-accent-text" />
              {lang === 'ar' ? `معادلات بواسطتي (${equations.length})` : `Equations by Me (${equations.length})`}
            </h3>
            <p className="text-xs skin-text-subtle mt-0.5">
              {lang === 'ar'
                ? 'أنشئ معادلاتك الطبية الخاصة واختبرها بقيم تجريبية ثم احفظها لتظهر هنا وتُحسب تلقائياً مع قياسات المريض.'
                : 'Create custom medical formulas, test them with sample values, and save them here to auto-calculate with patient data.'}
            </p>
          </div>
          <button
            type="button"
            onClick={openNewEquation}
            className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md skin-accent-bg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {lang === 'ar' ? 'إضافة معادلة جديدة' : 'New Medical Equation'}
          </button>
        </div>

        {msg && (
          <div className="no-print mx-4 mt-3 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{msg}</span>
          </div>
        )}
        {err && !showBuilder && (
          <div className="no-print mx-4 mt-3 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{err}</span>
          </div>
        )}

        {/* Inline Builder & Tester Form */}
        {showBuilder && (
          <form onSubmit={saveEquation} className="no-print m-4 p-4 rounded-lg skin-bg-surface-alt border skin-accent-border space-y-4 text-xs">
            <div className="flex items-center justify-between border-b skin-border pb-2">
              <div className="font-bold text-sm skin-text">
                {editingId
                  ? (lang === 'ar' ? 'تعديل واختبار معادلة طبية' : 'Edit & Test Medical Equation')
                  : (lang === 'ar' ? 'إنشاء واختبار معادلة طبية جديدة' : 'Create & Test New Medical Equation')}
              </div>
              <button type="button" onClick={() => setShowBuilder(false)} className="p-1 rounded hover:opacity-70 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {err && (
              <div className="p-2.5 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
                {err}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'اسم المعادلة (عربي) *' : 'Equation Name (Arabic) *'}</label>
                <input
                  required
                  value={form.nameAr}
                  onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                  placeholder="مثال: مؤشر الخطر الخاص بي"
                  className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text"
                />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'اسم المعادلة (إنجليزي)' : 'Equation Name (English)'}</label>
                <input
                  value={form.nameEn}
                  onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                  placeholder="e.g. Custom Clinical Index"
                  className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text"
                />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'وحدة النتيجة' : 'Result Unit'}</label>
                <input
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  placeholder="kg/m², %, kcal, mg/dL"
                  className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text"
                />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{lang === 'ar' ? 'المرجع / الملاحظة' : 'Reference / Note'}</label>
                <input
                  value={form.reference}
                  onChange={(e) => setForm({ ...form, reference: e.target.value })}
                  placeholder={lang === 'ar' ? 'معادلات بواسطتي / مرجع علمي' : 'Author (Year) / Clinic'}
                  className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text"
                />
              </div>
            </div>

            <div>
              <label className="block skin-text-subtle mb-1">
                {lang === 'ar'
                  ? 'الصيغة الرياضية * — يدعم: + - * / ^ ( ) sqrt() pow() abs() round() min() max() log() log10() ln() exp()'
                  : 'Mathematical Formula * — Supports: + - * / ^ ( ) sqrt() pow() abs() round() min() max() log() log10() ln() exp()'}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  required
                  dir="ltr"
                  value={form.formula}
                  onChange={(e) => syncVarsFromFormula(e.target.value)}
                  placeholder="weight / ((height / 100) ^ 2)"
                  className="flex-1 min-w-[240px] px-3 py-2 rounded border skin-border skin-bg-surface skin-text font-mono"
                />
                <div className="flex flex-wrap gap-1 text-[10px]">
                  {['weight', 'height', 'age', 'waist', 'hip', 'neck', 'wrist', 'muac'].map((token) => (
                    <button
                      key={token}
                      type="button"
                      onClick={() => syncVarsFromFormula(`${form.formula}${form.formula && !form.formula.endsWith(' ') ? ' ' : ''}${token}`)}
                      className="px-1.5 py-1 rounded border skin-border skin-bg-surface skin-text-muted hover:opacity-80 cursor-pointer font-mono"
                    >
                      +{token}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Detected Variables Editor */}
            <div className="space-y-2">
              <div className="font-semibold skin-text">
                {lang === 'ar' ? `المتغيرات المكتشفة تلقائياً (${form.variables.length})` : `Detected Variables (${form.variables.length})`}
              </div>
              {form.variables.length === 0 ? (
                <div className="skin-text-subtle">
                  {lang === 'ar' ? 'اكتب أسماء المتغيرات بالإنجليزية مثل weight و height داخل الصيغة لتوليد الحقول.' : 'Use English variable names like weight or height inside the formula.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {form.variables.map((v, idx) => (
                    <div key={v.key} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center p-2 rounded skin-bg-surface border skin-border">
                      <div className="font-mono font-semibold skin-accent-text" dir="ltr">{v.key}</div>
                      <input
                        placeholder={lang === 'ar' ? 'التسمية بالعربي' : 'Label AR'}
                        value={v.labelAr}
                        onChange={(e) => {
                          const next = [...form.variables];
                          next[idx] = { ...v, labelAr: e.target.value };
                          setForm({ ...form, variables: next });
                        }}
                        className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text"
                      />
                      <input
                        placeholder="Label EN"
                        value={v.labelEn}
                        onChange={(e) => {
                          const next = [...form.variables];
                          next[idx] = { ...v, labelEn: e.target.value };
                          setForm({ ...form, variables: next });
                        }}
                        className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text"
                      />
                      <input
                        placeholder={lang === 'ar' ? 'الوحدة' : 'Unit'}
                        value={v.unit}
                        onChange={(e) => {
                          const next = [...form.variables];
                          next[idx] = { ...v, unit: e.target.value };
                          setForm({ ...form, variables: next });
                        }}
                        className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text"
                      />
                      <input
                        type="number"
                        step="any"
                        placeholder={lang === 'ar' ? 'القيمة الافتراضية' : 'Default'}
                        value={v.defaultValue}
                        onChange={(e) => {
                          const num = Number(e.target.value);
                          const next = [...form.variables];
                          next[idx] = { ...v, defaultValue: num };
                          setForm({ ...form, variables: next });
                        }}
                        className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text font-mono-num"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Dedicated Interactive Formula Test Sandbox */}
            <div className="p-3.5 rounded-lg skin-bg-surface border skin-border space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold skin-text flex items-center gap-1.5">
                  <FlaskConical className="w-4 h-4 skin-accent-text" />
                  {lang === 'ar' ? 'اختبار المعادلة قبل الحفظ' : 'Test Formula Before Saving'}
                </div>
                <button
                  type="button"
                  onClick={runFormulaTest}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border skin-accent-border skin-accent-text font-semibold cursor-pointer hover:opacity-80"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  {lang === 'ar' ? 'اختبار المعادلة' : 'Test Equation'}
                </button>
              </div>
              {form.variables.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {form.variables.map((v) => (
                    <div key={`test_${v.key}`}>
                      <label className="block text-[11px] skin-text-subtle mb-0.5">
                        {lang === 'ar' ? v.labelAr || v.key : v.labelEn || v.key}
                        {v.unit ? ` (${v.unit})` : ''}
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={testValues[v.key] ?? v.defaultValue ?? 0}
                        onChange={(e) => {
                          const num = Number(e.target.value);
                          setTestValues((prev) => ({ ...prev, [v.key]: num }));
                          setTestResult((prev) => ({ ...prev, ran: false }));
                        }}
                        className="w-full px-2 py-1 rounded border skin-border skin-bg-surface skin-text font-mono-num"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Live + Explicit Test Output */}
              <div className={`p-2.5 rounded border flex flex-wrap items-center justify-between gap-2 ${
                (testResult.ran ? testResult.error : livePreview.error)
                  ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              }`}>
                <div className="font-mono-num font-bold" dir="ltr">
                  {testResult.ran
                    ? (testResult.error ? `Error: ${testResult.error}` : `Test Result = ${testResult.value} ${form.unit}`)
                    : (livePreview.error ? `Syntax Error: ${livePreview.error}` : `Live Preview = ${livePreview.value} ${form.unit}`)}
                </div>
                {testResult.ran && !testResult.error && testResult.range && (
                  <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${RANGE_COLORS[testResult.range.color]}`}>
                    {lang === 'ar' ? testResult.range.labelAr : testResult.range.labelEn}
                  </span>
                )}
              </div>
            </div>

            {/* Interpretation Ranges */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="font-semibold skin-text">
                  {lang === 'ar' ? 'نطاقات التفسير السريري (اختياري)' : 'Interpretation Ranges (Optional)'}
                </div>
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({
                    ...prev,
                    ranges: [...prev.ranges, { labelAr: 'طبيعي', labelEn: 'Normal', min: 0, max: 100, color: 'emerald' }],
                  }))}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border skin-border skin-bg-surface cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> {lang === 'ar' ? 'إضافة نطاق' : 'Add Range'}
                </button>
              </div>
              {form.ranges.map((r, idx) => (
                <div key={idx} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center p-2 rounded skin-bg-surface border skin-border">
                  <input
                    placeholder="التسمية عربي"
                    value={r.labelAr}
                    onChange={(e) => {
                      const next = [...form.ranges];
                      next[idx] = { ...r, labelAr: e.target.value };
                      setForm({ ...form, ranges: next });
                    }}
                    className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text"
                  />
                  <input
                    placeholder="Label EN"
                    value={r.labelEn}
                    onChange={(e) => {
                      const next = [...form.ranges];
                      next[idx] = { ...r, labelEn: e.target.value };
                      setForm({ ...form, ranges: next });
                    }}
                    className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text"
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder="Min"
                    value={r.min ?? ''}
                    onChange={(e) => {
                      const next = [...form.ranges];
                      next[idx] = { ...r, min: e.target.value === '' ? null : Number(e.target.value) };
                      setForm({ ...form, ranges: next });
                    }}
                    className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text font-mono-num"
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder="Max"
                    value={r.max ?? ''}
                    onChange={(e) => {
                      const next = [...form.ranges];
                      next[idx] = { ...r, max: e.target.value === '' ? null : Number(e.target.value) };
                      setForm({ ...form, ranges: next });
                    }}
                    className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text font-mono-num"
                  />
                  <select
                    value={r.color}
                    onChange={(e) => {
                      const next = [...form.ranges];
                      next[idx] = { ...r, color: e.target.value as EqBackendRange['color'] };
                      setForm({ ...form, ranges: next });
                    }}
                    className="px-2 py-1 rounded border skin-border skin-bg-surface skin-text"
                  >
                    <option value="emerald">{lang === 'ar' ? 'طبيعي' : 'Normal'}</option>
                    <option value="amber">{lang === 'ar' ? 'تحذير' : 'Warning'}</option>
                    <option value="rose">{lang === 'ar' ? 'مرتفع / خطر' : 'Alert'}</option>
                    <option value="sky">{lang === 'ar' ? 'معلومة' : 'Info'}</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, ranges: prev.ranges.filter((_, i) => i !== idx) }))}
                    className="text-rose-600 inline-flex items-center justify-center p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t skin-border">
              <button type="button" onClick={() => setShowBuilder(false)} className="px-3 py-1.5 rounded border skin-border skin-bg-surface cursor-pointer">
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded skin-accent-bg font-semibold cursor-pointer">
                <Save className="w-3.5 h-3.5" />
                {lang === 'ar' ? 'حفظ في معادلات بواسطتي' : 'Save to Equations by Me'}
              </button>
            </div>
          </form>
        )}

        {/* Saved Equations Table matching Screenshot 1 */}
        {equations.length === 0 ? (
          <div className="p-6 text-center text-xs skin-text-subtle">
            {lang === 'ar'
              ? 'لا توجد معادلات محفوظة بعد. اضغط على "إضافة معادلة جديدة" لإنشاء معادلتك الطبية واختبارها وحفظها تحت مسمى معادلات بواسطتي.'
              : 'No saved custom equations yet. Click "New Medical Equation" to create, test, and save one under Equations by Me.'}
          </div>
        ) : compactTable ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                  <th className="py-2.5 px-4 text-start font-medium">{lang === 'ar' ? 'المعادلة (بواسطتي)' : 'Equation (By Me)'}</th>
                  <th className="py-2.5 px-4 text-end font-medium">{lang === 'ar' ? 'النتيجة' : 'Value'}</th>
                  <th className="py-2.5 px-4 text-start font-medium">{lang === 'ar' ? 'التصنيف السريري' : 'Classification'}</th>
                  <th className="py-2.5 px-4 text-start font-medium">{lang === 'ar' ? 'المعادلة والمصدر' : 'Formula & Reference'}</th>
                  <th className="py-2.5 px-3 text-center font-medium no-print print-hide-col">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {equations.map((eq, idx) => {
                  const vals = getEffectiveInputs(eq);
                  const res = evaluateSafeFormula(eq.formula, vals);
                  const hit = matchRange(res.value, eq.ranges);
                  return (
                    <tr key={eq.id} className="border-b skin-border last:border-b-0">
                      <td className="py-2.5 px-4 font-medium skin-text">
                        <div>{idx + 1}. {lang === 'ar' ? eq.nameAr : eq.nameEn}</div>
                        <div className="no-print flex flex-wrap gap-2 mt-1.5">
                          {eq.variables.map((v) => (
                            <label key={v.key} className="inline-flex items-center gap-1 text-[10.5px] skin-text-subtle">
                              <span>{lang === 'ar' ? v.labelAr || v.key : v.labelEn || v.key}:</span>
                              <input
                                type="number"
                                step="any"
                                value={vals[v.key]}
                                onChange={(e) => {
                                  const num = Number(e.target.value);
                                  setCalcOverrides((prev) => ({
                                    ...prev,
                                    [eq.id]: { ...vals, [v.key]: num },
                                  }));
                                }}
                                className="w-16 px-1.5 py-0.5 rounded border skin-border skin-bg-surface skin-text font-mono-num"
                              />
                            </label>
                          ))}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-end font-mono-num font-semibold skin-text whitespace-nowrap align-top" dir="ltr">
                        {res.error ? '—' : `${res.value} ${eq.unit}`}
                      </td>
                      <td className={`py-2.5 px-4 font-medium align-top ${hit ? RANGE_TEXT_CLASS[hit.color] : 'skin-text-muted'}`}>
                        {res.error ? res.error : (hit ? (lang === 'ar' ? hit.labelAr : hit.labelEn) : (lang === 'ar' ? 'معادلات بواسطتي' : 'Equations by Me'))}
                      </td>
                      <td className="py-2.5 px-4 skin-text-subtle align-top">
                        <div className="font-mono text-[11px]" dir="ltr">{eq.formula}</div>
                        <div className="text-[11px]">{eq.reference || (lang === 'ar' ? 'معادلات بواسطتي' : 'Equations by Me')}</div>
                      </td>
                      <td className="py-2.5 px-3 text-center align-top no-print print-hide-col">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => openEditEquation(eq)} title={lang === 'ar' ? 'تعديل' : 'Edit'} className="p-1.5 rounded border skin-border hover:opacity-80 cursor-pointer">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => deleteEquation(eq.id)} title={lang === 'ar' ? 'حذف' : 'Delete'} className="p-1.5 rounded border border-rose-200 text-rose-600 hover:opacity-80 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
            {equations.map((eq) => {
              const vals = getEffectiveInputs(eq);
              const res = evaluateSafeFormula(eq.formula, vals);
              const hit = matchRange(res.value, eq.ranges);
              return (
                <div key={eq.id} className="skin-bg-surface border skin-border rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b skin-border pb-2">
                    <div>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded skin-bg-surface-alt border skin-border skin-text-subtle">
                        {lang === 'ar' ? 'معادلات بواسطتي' : 'Equations by Me'}
                      </span>
                      <h4 className="text-sm font-bold skin-text mt-1">{lang === 'ar' ? eq.nameAr : eq.nameEn}</h4>
                      <div className="font-mono text-[11px] skin-accent-text mt-0.5" dir="ltr">{eq.formula}</div>
                    </div>
                    <div className="no-print flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => openEditEquation(eq)} title={lang === 'ar' ? 'تعديل' : 'Edit'} className="p-1.5 rounded border skin-border cursor-pointer">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => deleteEquation(eq.id)} title={lang === 'ar' ? 'حذف' : 'Delete'} className="p-1.5 rounded border border-rose-200 text-rose-600 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    {eq.variables.map((v) => (
                      <div key={v.key}>
                        <label className="block skin-text-subtle mb-1">
                          {lang === 'ar' ? v.labelAr || v.key : v.labelEn || v.key}
                          {v.unit ? ` (${v.unit})` : ''}
                        </label>
                        <input
                          type="number"
                          step="any"
                          value={vals[v.key]}
                          onChange={(e) => {
                            const num = Number(e.target.value);
                            setCalcOverrides((prev) => ({
                              ...prev,
                              [eq.id]: { ...vals, [v.key]: num },
                            }));
                          }}
                          className="w-full px-2 py-1 rounded border skin-border skin-bg-surface skin-text font-mono-num"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="p-2.5 rounded skin-bg-surface-alt border skin-border flex flex-wrap items-center justify-between gap-2">
                    <div className="text-lg font-bold font-mono-num skin-accent-text" dir="ltr">
                      {res.error ? `Error: ${res.error}` : `${res.value} ${eq.unit}`}
                    </div>
                    {hit && (
                      <span className={`px-2 py-0.5 rounded border text-xs font-semibold ${RANGE_COLORS[hit.color]}`}>
                        {lang === 'ar' ? hit.labelAr : hit.labelEn}
                      </span>
                    )}
                  </div>
                  {eq.reference && <div className="text-[10px] skin-text-subtle">{eq.reference}</div>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
