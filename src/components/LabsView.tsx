import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Info, Pencil, FlaskConical, ListChecks, X, Save, Upload, Download } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { parseCsvRows, buildCsvDocument } from '../../shared/csvHelper.ts';
import { apiFetch } from '../api.ts';

interface LabRow {
  id: string;
  test_date: string;
  panel_name: string;
  test_name: string;
  value: number;
  unit: string;
  ref_low: number | null;
  ref_high: number | null;
  flag: 'low' | 'normal' | 'high';
  notes: string;
}

interface LabCatalogItem {
  id: string;
  panelName: string;
  nameEn: string;
  nameAr: string;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  clinicalNote: string;
  isCustom: boolean;
}

interface LabsViewProps {
  lang: Lang;
  selectedPatient: PatientRecord | null;
}

export const LabsView: React.FC<LabsViewProps> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<'results' | 'catalog'>('results');
  const [labs, setLabs] = useState<LabRow[]>([]);
  const [catalog, setCatalog] = useState<LabCatalogItem[]>([]);

  // Add patient result form
  const [catalogId, setCatalogId] = useState('');
  const [testDate, setTestDate] = useState(new Date().toISOString().slice(0, 10));
  const [value, setValue] = useState('');
  const [notes, setNotes] = useState('');

  // Edit existing lab result modal
  const [editingResult, setEditingResult] = useState<LabRow | null>(null);
  const [editForm, setEditForm] = useState({
    testDate: '',
    panelName: '',
    testName: '',
    value: '',
    unit: '',
    refLow: '',
    refHigh: '',
    notes: '',
  });

  // Lab Catalog CRUD form
  const [catFormId, setCatFormId] = useState<string | null>(null);
  const [catForm, setCatForm] = useState({
    panelName: 'Glycemic',
    nameAr: '',
    nameEn: '',
    unit: 'mg/dL',
    refLow: '',
    refHigh: '',
    clinicalNote: '',
  });
  const [catMsg, setCatMsg] = useState('');
  const [catSearch, setCatSearch] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importMsg, setImportMsg] = useState('');

  const loadCatalog = useCallback(async () => {
    const items = await apiFetch<LabCatalogItem[]>('/api/lab-catalog');
    setCatalog(items);
    setCatalogId((prev) => (prev && items.some((x) => x.id === prev) ? prev : items[0]?.id || ''));
  }, []);

  const loadLabs = useCallback(() => {
    if (!selectedPatient) return;
    apiFetch<LabRow[]>(`/api/labs/${selectedPatient.id}`).then(setLabs);
  }, [selectedPatient]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    loadLabs();
  }, [loadLabs]);

  const addLab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    const t = catalog.find((x) => x.id === catalogId) || catalog[0];
    if (!t) return;
    await apiFetch('/api/labs', {
      method: 'POST',
      body: JSON.stringify({
        patientId: selectedPatient.id,
        testDate,
        panelName: t.panelName,
        testName: isAr ? `${t.nameAr} (${t.nameEn})` : t.nameEn,
        value: Number(value),
        unit: t.unit,
        refLow: t.refLow,
        refHigh: t.refHigh,
        notes,
      }),
    });
    setValue('');
    setNotes('');
    loadLabs();
  };

  const openEditResult = (l: LabRow) => {
    setEditingResult(l);
    setEditForm({
      testDate: l.test_date,
      panelName: l.panel_name,
      testName: l.test_name,
      value: String(l.value),
      unit: l.unit,
      refLow: l.ref_low === null || l.ref_low === undefined ? '' : String(l.ref_low),
      refHigh: l.ref_high === null || l.ref_high === undefined ? '' : String(l.ref_high),
      notes: l.notes || '',
    });
  };

  const saveEditResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingResult) return;
    await apiFetch(`/api/labs/${editingResult.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        testDate: editForm.testDate,
        panelName: editForm.panelName,
        testName: editForm.testName,
        value: Number(editForm.value),
        unit: editForm.unit,
        refLow: editForm.refLow === '' ? null : Number(editForm.refLow),
        refHigh: editForm.refHigh === '' ? null : Number(editForm.refHigh),
        notes: editForm.notes,
      }),
    });
    setEditingResult(null);
    loadLabs();
  };

  const delLab = async (id: string) => {
    await apiFetch(`/api/labs/${id}`, { method: 'DELETE' });
    loadLabs();
  };

  const resetCatForm = () => {
    setCatFormId(null);
    setCatForm({ panelName: 'Glycemic', nameAr: '', nameEn: '', unit: 'mg/dL', refLow: '', refHigh: '', clinicalNote: '' });
  };

  const saveCatItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatMsg('');
    const payload = {
      panelName: catForm.panelName.trim() || 'General',
      nameAr: catForm.nameAr.trim(),
      nameEn: catForm.nameEn.trim(),
      unit: catForm.unit.trim(),
      refLow: catForm.refLow === '' ? null : Number(catForm.refLow),
      refHigh: catForm.refHigh === '' ? null : Number(catForm.refHigh),
      clinicalNote: catForm.clinicalNote.trim(),
    };
    if (catFormId) {
      await apiFetch(`/api/lab-catalog/${catFormId}`, { method: 'PUT', body: JSON.stringify(payload) });
      setCatMsg(isAr ? 'تم تحديث التحليل في الدليل.' : 'Lab test updated in catalog.');
    } else {
      await apiFetch('/api/lab-catalog', { method: 'POST', body: JSON.stringify(payload) });
      setCatMsg(isAr ? 'تمت إضافة التحليل الجديد للدليل.' : 'New lab test added to catalog.');
    }
    resetCatForm();
    loadCatalog();
  };

  const startEditCat = (item: LabCatalogItem) => {
    setCatFormId(item.id);
    setCatForm({
      panelName: item.panelName,
      nameAr: item.nameAr,
      nameEn: item.nameEn,
      unit: item.unit,
      refLow: item.refLow === null ? '' : String(item.refLow),
      refHigh: item.refHigh === null ? '' : String(item.refHigh),
      clinicalNote: item.clinicalNote || '',
    });
    setCatMsg('');
  };

  const deleteCatItem = async (id: string) => {
    await apiFetch(`/api/lab-catalog/${id}`, { method: 'DELETE' });
    setCatMsg(isAr ? 'تم حذف التحليل المخصص.' : 'Custom lab test deleted.');
    loadCatalog();
  };

  const filteredCatalog = catalog.filter((c) => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return true;
    return c.nameAr.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q) || c.panelName.toLowerCase().includes(q);
  });

  const panelOptions = Array.from(new Set(catalog.map((c) => c.panelName))).sort();

  return (
    <div className="space-y-4">
      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="inline-flex rounded-lg border skin-border skin-bg-surface p-1 gap-1 text-xs">
          <button
            type="button"
            onClick={() => setTab('results')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium cursor-pointer ${tab === 'results' ? 'skin-accent-bg' : 'skin-text-muted hover:skin-bg-surface-alt'}`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            {isAr ? 'نتائج تحاليل المريض' : 'Patient Lab Results'}
          </button>
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium cursor-pointer ${tab === 'catalog' ? 'skin-accent-bg' : 'skin-text-muted hover:skin-bg-surface-alt'}`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            {isAr ? `دليل التحاليل (${catalog.length})` : `Lab Catalog Manager (${catalog.length})`}
          </button>
        </div>

        {tab === 'results' && selectedPatient && (
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                const doc = buildCsvDocument(
                  ['test_date', 'panel_name', 'test_name', 'value', 'unit', 'ref_low', 'ref_high', 'flag', 'notes'],
                  labs.map((l) => [l.test_date, l.panel_name, l.test_name, l.value, l.unit, l.ref_low ?? '', l.ref_high ?? '', l.flag, l.notes || '']),
                );
                const blob = new Blob([doc], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `labs-${selectedPatient.patient_code}.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border skin-border skin-bg-surface skin-text font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> {isAr ? 'تصدير CSV' : 'Export CSV'}
            </button>
            <button
              type="button"
              onClick={() => { setImportMsg(''); setImportOpen(true); }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg skin-accent-bg font-medium cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> {isAr ? 'استيراد تحاليل CSV' : 'Import CSV'}
            </button>
          </div>
        )}
      </div>

      {tab === 'results' && (
        <>
          {!selectedPatient ? (
            <div className="skin-bg-surface border skin-border rounded-lg p-10 text-center text-sm skin-text-subtle">
              {isAr ? 'اختر مريضاً من الشريط العلوي لعرض وتعديل التحاليل المعملية، أو انتقل لتبويب دليل التحاليل.' : 'Select a patient from the top bar to manage results, or switch to Lab Catalog Manager.'}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3 rounded-lg skin-bg-surface border skin-border flex items-start gap-2 text-xs skin-text-muted">
                <Info className="w-4 h-4 shrink-0 skin-accent-text mt-0.5" />
                <span>
                  {isAr
                    ? 'ملاحظة طبية: القيم خارج النطاق المرجعي تُستخدم كتنبيهات لدعم التقييم الغذائي بالتنسيق مع الطبيب المعالج.'
                    : 'Clinical Notice: Out-of-range lab values are reference flags for nutrition assessment only and not a medical diagnosis.'}
                </span>
              </div>

              <form onSubmit={addLab} className="skin-bg-surface border skin-border rounded-lg p-4 grid grid-cols-1 sm:grid-cols-6 gap-3 text-xs items-end no-print">
                <div className="sm:col-span-2">
                  <label className="block skin-text-subtle mb-1">{isAr ? 'التحليل المخبري (من الدليل)' : 'Lab Test (from Catalog)'}</label>
                  <select value={catalogId} onChange={(e) => setCatalogId(e.target.value)} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                    {catalog.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.panelName} — {isAr ? t.nameAr : t.nameEn} ({t.unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block skin-text-subtle mb-1">{isAr ? 'القيمة' : 'Value'}</label>
                  <input required type="number" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
                </div>
                <div>
                  <label className="block skin-text-subtle mb-1">{isAr ? 'التاريخ' : 'Date'}</label>
                  <input required type="date" value={testDate} onChange={(e) => setTestDate(e.target.value)} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
                </div>
                <div>
                  <label className="block skin-text-subtle mb-1">{isAr ? 'ملاحظة' : 'Notes'}</label>
                  <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
                </div>
                <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded skin-accent-bg font-medium cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> {isAr ? 'إضافة نتيجة' : 'Add Result'}
                </button>
              </form>

              <div className="skin-bg-surface border skin-border rounded-lg overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                      <th className="py-2.5 px-3 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'المجموعة' : 'Panel'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'التحليل' : 'Test'}</th>
                      <th className="py-2.5 px-3 text-end">{isAr ? 'القيمة' : 'Result'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'المدى المرجعي' : 'Reference Range'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'الحالة' : 'Flag'}</th>
                      <th className="py-2.5 px-3 text-start">{isAr ? 'ملاحظات' : 'Notes'}</th>
                      <th className="py-2.5 px-3 text-end no-print">{isAr ? 'إجراءات' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {labs.length === 0 ? (
                      <tr><td colSpan={8} className="py-8 text-center skin-text-subtle">{isAr ? 'لا توجد تحاليل مسجلة.' : 'No lab results recorded.'}</td></tr>
                    ) : (
                      labs.map((l) => (
                        <tr key={l.id} className="border-b skin-border last:border-b-0 hover:skin-bg-surface-alt">
                          <td className="py-2 px-3 font-mono-num">{l.test_date}</td>
                          <td className="py-2 px-3 skin-text-muted">{l.panel_name}</td>
                          <td className="py-2 px-3 font-medium skin-text">{l.test_name}</td>
                          <td className="py-2 px-3 text-end font-mono-num font-bold skin-text" dir="ltr">{l.value} {l.unit}</td>
                          <td className="py-2 px-3 font-mono-num skin-text-subtle" dir="ltr">{l.ref_low ?? '—'} – {l.ref_high ?? '—'}</td>
                          <td className={`py-2 px-3 font-semibold ${l.flag === 'high' ? 'text-red-700 dark:text-red-400' : l.flag === 'low' ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                            {l.flag === 'high' ? (isAr ? 'مرتفع' : 'Above ref') : l.flag === 'low' ? (isAr ? 'منخفض' : 'Below ref') : (isAr ? 'طبيعي' : 'Within ref')}
                          </td>
                          <td className="py-2 px-3 skin-text-muted">{l.notes || '—'}</td>
                          <td className="py-2 px-3 text-end whitespace-nowrap no-print">
                            <button
                              type="button"
                              onClick={() => openEditResult(l)}
                              title={isAr ? 'تعديل التحليل' : 'Edit lab result'}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border skin-border skin-text hover:skin-accent-text me-1 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>{isAr ? 'تعديل' : 'Edit'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => delLab(l.id)}
                              title={isAr ? 'حذف التحليل' : 'Delete lab result'}
                              className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded cursor-pointer align-middle"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Lab Catalog Manager (Full Add / Edit / Delete form) */}
      {tab === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form onSubmit={saveCatItem} className="lg:col-span-4 skin-bg-surface border skin-border rounded-lg p-4 space-y-3 text-xs h-fit no-print">
            <div className="flex items-center justify-between border-b skin-border pb-2">
              <h3 className="text-sm font-semibold skin-text">
                {catFormId
                  ? (isAr ? 'تعديل تعريف تحليل' : 'Edit Lab Definition')
                  : (isAr ? 'إضافة تحليل جديد للدليل' : 'Add New Lab Test Definition')}
              </h3>
              {catFormId && (
                <button type="button" onClick={resetCatForm} className="skin-text-subtle hover:skin-text cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {catMsg && <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">{catMsg}</div>}
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'المجموعة / اللوحة (Panel)' : 'Panel / Category'}</label>
              <input
                required
                list="lab-panels-list"
                value={catForm.panelName}
                onChange={(e) => setCatForm({ ...catForm, panelName: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text"
              />
              <datalist id="lab-panels-list">
                {panelOptions.map((p) => <option key={p} value={p} />)}
              </datalist>
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'اسم التحليل بالعربية *' : 'Arabic Test Name *'}</label>
              <input required value={catForm.nameAr} onChange={(e) => setCatForm({ ...catForm, nameAr: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'اسم التحليل بالإنجليزية *' : 'English Test Name *'}</label>
              <input required value={catForm.nameEn} onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block skin-text-subtle mb-1">{isAr ? 'الوحدة *' : 'Unit *'}</label>
                <input required value={catForm.unit} onChange={(e) => setCatForm({ ...catForm, unit: e.target.value })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text" dir="ltr" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{isAr ? 'الحد الأدنى' : 'Ref Low'}</label>
                <input type="number" step="0.01" value={catForm.refLow} onChange={(e) => setCatForm({ ...catForm, refLow: e.target.value })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{isAr ? 'الحد الأعلى' : 'Ref High'}</label>
                <input type="number" step="0.01" value={catForm.refHigh} onChange={(e) => setCatForm({ ...catForm, refHigh: e.target.value })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'ملاحظات سريرية / إرشاد' : 'Clinical Note'}</label>
              <textarea rows={2} value={catForm.clinicalNote} onChange={(e) => setCatForm({ ...catForm, clinicalNote: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded skin-accent-bg font-medium cursor-pointer">
              <Save className="w-3.5 h-3.5" />
              {catFormId ? (isAr ? 'حفظ التعديل' : 'Save Changes') : (isAr ? 'إضافة التحليل للدليل' : 'Add Test to Catalog')}
            </button>
          </form>

          <div className="lg:col-span-8 skin-bg-surface border skin-border rounded-lg overflow-hidden">
            <div className="p-3 border-b skin-border flex items-center justify-between gap-2 no-print">
              <input
                value={catSearch}
                onChange={(e) => setCatSearch(e.target.value)}
                placeholder={isAr ? 'بحث في دليل التحاليل...' : 'Search lab catalog...'}
                className="px-3 py-1.5 text-xs rounded border skin-border skin-bg-surface skin-text w-full max-w-xs"
              />
              <span className="text-[11px] skin-text-subtle">{filteredCatalog.length} {isAr ? 'تحليل' : 'tests'}</span>
            </div>
            <div className="overflow-x-auto max-h-[560px]">
              <table className="w-full text-xs">
                <thead className="sticky top-0 skin-bg-surface-alt border-b skin-border skin-text-subtle">
                  <tr>
                    <th className="py-2 px-3 text-start">{isAr ? 'المجموعة' : 'Panel'}</th>
                    <th className="py-2 px-3 text-start">{isAr ? 'التحليل' : 'Test Name'}</th>
                    <th className="py-2 px-2 text-start">{isAr ? 'الوحدة' : 'Unit'}</th>
                    <th className="py-2 px-2 text-start">{isAr ? 'المدى' : 'Ref Range'}</th>
                    <th className="py-2 px-2 text-end no-print">{isAr ? 'إجراءات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCatalog.map((item) => (
                    <tr key={item.id} className="border-b skin-border last:border-b-0 hover:skin-bg-surface-alt">
                      <td className="py-2 px-3 skin-text-muted whitespace-nowrap">{item.panelName}</td>
                      <td className="py-2 px-3">
                        <div className="font-medium skin-text">
                          {isAr ? item.nameAr : item.nameEn}
                          {item.isCustom && <span className="ms-1.5 text-[10px] px-1.5 py-0.5 rounded skin-accent-soft skin-accent-text">{isAr ? 'مخصص' : 'Custom'}</span>}
                        </div>
                        <div className="text-[11px] skin-text-subtle">{isAr ? item.nameEn : item.nameAr}</div>
                      </td>
                      <td className="py-2 px-2 font-mono-num" dir="ltr">{item.unit}</td>
                      <td className="py-2 px-2 font-mono-num skin-text-subtle whitespace-nowrap" dir="ltr">{item.refLow ?? '—'} – {item.refHigh ?? '—'}</td>
                      <td className="py-2 px-2 text-end whitespace-nowrap no-print">
                        <button type="button" onClick={() => startEditCat(item)} className="inline-flex items-center gap-1 px-2 py-1 rounded border skin-border skin-text hover:skin-accent-text me-1 cursor-pointer">
                          <Pencil className="w-3 h-3" />
                        </button>
                        {item.isCustom && (
                          <button type="button" onClick={() => deleteCatItem(item.id)} className="p-1 text-red-600 rounded cursor-pointer align-middle">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Edit Lab Result Modal */}
      {editingResult && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 no-print">
          <div className="skin-bg-surface border skin-border rounded-xl w-full max-w-lg p-5 space-y-4">
            <div className="flex items-center justify-between border-b skin-border pb-2.5">
              <h3 className="text-sm font-semibold skin-text">{isAr ? 'تعديل نتيجة التحليل' : 'Edit Lab Result'}</h3>
              <button type="button" onClick={() => setEditingResult(null)} className="skin-text-muted cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={saveEditResult} className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="block skin-text-subtle mb-1">{isAr ? 'اسم التحليل' : 'Test Name'}</label>
                <input required value={editForm.testName} onChange={(e) => setEditForm({ ...editForm, testName: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{isAr ? 'المجموعة' : 'Panel'}</label>
                <input required value={editForm.panelName} onChange={(e) => setEditForm({ ...editForm, panelName: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{isAr ? 'تاريخ التحليل' : 'Test Date'}</label>
                <input required type="date" value={editForm.testDate} onChange={(e) => setEditForm({ ...editForm, testDate: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{isAr ? 'القيمة' : 'Value'}</label>
                <input required type="number" step="0.01" value={editForm.value} onChange={(e) => setEditForm({ ...editForm, value: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{isAr ? 'الوحدة' : 'Unit'}</label>
                <input required value={editForm.unit} onChange={(e) => setEditForm({ ...editForm, unit: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" dir="ltr" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{isAr ? 'المدى الأدنى' : 'Ref Low'}</label>
                <input type="number" step="0.01" value={editForm.refLow} onChange={(e) => setEditForm({ ...editForm, refLow: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div>
                <label className="block skin-text-subtle mb-1">{isAr ? 'المدى الأعلى' : 'Ref High'}</label>
                <input type="number" step="0.01" value={editForm.refHigh} onChange={(e) => setEditForm({ ...editForm, refHigh: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div className="col-span-2">
                <label className="block skin-text-subtle mb-1">{isAr ? 'ملاحظات' : 'Notes'}</label>
                <textarea rows={2} value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div className="col-span-2 flex justify-end gap-2 pt-2 border-t skin-border">
                <button type="button" onClick={() => setEditingResult(null)} className="px-4 py-1.5 rounded border skin-border cursor-pointer">{isAr ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="px-4 py-1.5 rounded skin-accent-bg font-medium cursor-pointer">{isAr ? 'حفظ التعديل' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk CSV Lab Import Modal */}
      {importOpen && selectedPatient && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 no-print">
          <div className="skin-bg-surface border skin-border rounded-xl w-full max-w-xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b skin-border pb-2">
              <h3 className="text-sm font-bold skin-text">{isAr ? 'استيراد نتائج التحاليل من CSV / Excel' : 'Bulk Import Lab Results (CSV)'}</h3>
              <button type="button" onClick={() => setImportOpen(false)} className="skin-text-muted cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="skin-text-muted">
              {isAr
                ? 'الأعمدة المطلوبة: test_date, panel_name, test_name, value, unit, ref_low, ref_high, notes'
                : 'Columns: test_date, panel_name, test_name, value, unit, ref_low, ref_high, notes'}
            </p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                file.text().then(setCsvText).catch(() => {});
              }}
              className="block w-full text-xs"
            />
            <textarea
              rows={6}
              dir="ltr"
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={`test_date,panel_name,test_name,value,unit,ref_low,ref_high,notes\n2026-12-19,Glycemic,HbA1c,6.8,%,4.0,5.6,Follow-up\n2026-12-19,Lipid Profile,LDL Cholesterol,135,mg/dL,0,99,Fasting`}
              className="w-full p-2.5 rounded border skin-border skin-bg-surface font-mono text-[11px]"
            />
            {importMsg && <div className="text-xs font-medium skin-accent-text">{importMsg}</div>}
            <div className="flex justify-end gap-2 pt-2 border-t skin-border">
              <button type="button" onClick={() => setImportOpen(false)} className="px-3 py-1.5 rounded border skin-border cursor-pointer">{isAr ? 'إغلاق' : 'Close'}</button>
              <button
                type="button"
                onClick={async () => {
                  const { rows } = parseCsvRows(csvText);
                  const mapped = rows
                    .map((r) => ({
                      testDate: /^\d{4}-\d{2}-\d{2}$/.test(r.test_date || '') ? r.test_date : undefined,
                      panelName: r.panel_name || 'General',
                      testName: r.test_name || r.test || '',
                      value: Number(r.value),
                      unit: r.unit || '',
                      refLow: r.ref_low ? Number(r.ref_low) : null,
                      refHigh: r.ref_high ? Number(r.ref_high) : null,
                      notes: r.notes || '',
                    }))
                    .filter((r) => r.testName && Number.isFinite(r.value));
                  if (mapped.length === 0) {
                    setImportMsg(isAr ? 'لم يتم العثور على صفوف صالحة.' : 'No valid rows found.');
                    return;
                  }
                  try {
                    const res = await apiFetch<{ inserted: number }>('/api/labs/import', {
                      method: 'POST',
                      body: JSON.stringify({ patientId: selectedPatient.id, rows: mapped }),
                    });
                    setImportMsg(isAr ? `تم استيراد ${res.inserted} تحليل بنجاح ✓` : `Imported ${res.inserted} lab rows ✓`);
                    loadLabs();
                    setTimeout(() => setImportOpen(false), 1200);
                  } catch (err) {
                    setImportMsg((err as Error).message);
                  }
                }}
                className="px-4 py-1.5 rounded skin-accent-bg font-semibold cursor-pointer"
              >
                {isAr ? 'استيراد الآن' : 'Import Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
