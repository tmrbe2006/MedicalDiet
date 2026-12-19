import React, { useState } from 'react';
import { Plus, Search, Archive, RotateCcw, Edit3, Eye, Download, Printer, X, AlertTriangle } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface PatientsViewProps {
  lang: Lang;
  patients: PatientRecord[];
  onRefresh: () => void;
  onSelectPatient: (id: string) => void;
}

const EMPTY_FORM = {
  patientCode: '',
  fullName: '',
  gender: 'male' as 'male' | 'female',
  dob: '1990-01-01',
  heightCm: 170,
  currentWeightKg: 75,
  targetWeightKg: '' as number | '',
  waistCm: '' as number | '',
  hipCm: '' as number | '',
  neckCm: '' as number | '',
  medicalHistory: '',
  currentDiseases: '',
  medicationsSummary: '',
  foodAllergies: '',
  foodIntolerances: '',
  dietaryPreferences: '',
  activityLevel: 'sedentary' as PatientRecord['activity_level'],
  occupation: '',
  sleepPattern: '',
  smokingStatus: 'non_smoker',
  previousDiets: '',
  isPregnant: false,
  isLactating: false,
  isCriticallyIll: false,
  hasEatingDisorder: false,
  nextAppointment: '',
};

export const PatientsView: React.FC<PatientsViewProps> = ({ lang, patients, onRefresh, onSelectPatient }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'archived'>('active');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [detailData, setDetailData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const filtered = patients.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.full_name.toLowerCase().includes(q) ||
      p.patient_code.toLowerCase().includes(q) ||
      (p.current_diseases || '').toLowerCase().includes(q)
    );
  });

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (p: PatientRecord) => {
    setEditingId(p.id);
    setForm({
      patientCode: p.patient_code,
      fullName: p.full_name,
      gender: p.gender,
      dob: p.dob,
      heightCm: p.height_cm,
      currentWeightKg: p.current_weight_kg,
      targetWeightKg: p.target_weight_kg ?? '',
      waistCm: p.waist_cm ?? '',
      hipCm: p.hip_cm ?? '',
      neckCm: p.neck_cm ?? '',
      medicalHistory: p.medical_history || '',
      currentDiseases: p.current_diseases || '',
      medicationsSummary: p.medications_summary || '',
      foodAllergies: p.food_allergies || '',
      foodIntolerances: p.food_intolerances || '',
      dietaryPreferences: p.dietary_preferences || '',
      activityLevel: p.activity_level,
      occupation: p.occupation || '',
      sleepPattern: p.sleep_pattern || '',
      smokingStatus: p.smoking_status || 'non_smoker',
      previousDiets: p.previous_diets || '',
      isPregnant: p.is_pregnant === 1,
      isLactating: p.is_lactating === 1,
      isCriticallyIll: p.is_critically_ill === 1,
      hasEatingDisorder: p.has_eating_disorder === 1,
      nextAppointment: p.next_appointment || '',
    });
    setError('');
    setModalOpen(true);
  };

  const savePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        ...form,
        patientCode: form.patientCode || undefined,
        heightCm: Number(form.heightCm),
        currentWeightKg: Number(form.currentWeightKg),
        targetWeightKg: form.targetWeightKg === '' ? null : Number(form.targetWeightKg),
        waistCm: form.waistCm === '' ? null : Number(form.waistCm),
        hipCm: form.hipCm === '' ? null : Number(form.hipCm),
        neckCm: form.neckCm === '' ? null : Number(form.neckCm),
        nextAppointment: form.nextAppointment || null,
      };
      if (editingId) {
        await apiFetch(`/api/patients/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiFetch('/api/patients', { method: 'POST', body: JSON.stringify(payload) });
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const toggleArchive = async (p: PatientRecord) => {
    await apiFetch(`/api/patients/${p.id}/archive`, {
      method: 'PATCH',
      body: JSON.stringify({ status: p.status === 'active' ? 'archived' : 'active' }),
    });
    onRefresh();
  };

  const viewFullChart = async (p: PatientRecord) => {
    onSelectPatient(p.id);
    const data = await apiFetch<Record<string, unknown>>(`/api/patients/${p.id}`);
    setDetailData(data);
  };

  const exportCsv = () => {
    const header = ['Code', 'Name', 'Gender', 'DOB', 'Age', 'Height_cm', 'Weight_kg', 'Target_kg', 'BMI', 'Conditions', 'Allergies', 'Status'];
    const rows = filtered.map((p) => [
      p.patient_code,
      `"${p.full_name.replace(/"/g, '""')}"`,
      p.gender,
      p.dob,
      p.age_years,
      p.height_cm,
      p.current_weight_kg,
      p.target_weight_kg ?? '',
      p.bmi ?? '',
      `"${(p.current_diseases || '').replace(/"/g, '""')}"`,
      `"${(p.food_allergies || '').replace(/"/g, '""')}"`,
      p.status,
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'patients-export.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 skin-bg-surface border skin-border rounded-lg p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 skin-text-subtle absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'ar' ? 'بحث بالاسم أو الكود أو المرض...' : 'Search name, code, condition...'}
              className="ps-8 pe-3 py-1.5 text-xs rounded-md border skin-border skin-bg-surface skin-text w-64"
            />
          </div>
          <div className="flex items-center gap-1 p-0.5 rounded-md skin-bg-surface-alt border skin-border">
            {(['active', 'archived', 'all'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition ${
                  statusFilter === st ? 'skin-accent-bg' : 'skin-text-muted'
                }`}
              >
                {st === 'active' ? (lang === 'ar' ? 'النشطون' : 'Active') : st === 'archived' ? (lang === 'ar' ? 'المؤرشفون' : 'Archived') : (lang === 'ar' ? 'الكل' : 'All')}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border skin-border skin-bg-surface skin-text hover:opacity-80 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md skin-accent-bg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {lang === 'ar' ? 'إضافة مريض' : 'Add Patient'}
          </button>
        </div>
      </div>

      {/* DevExpress-style High-Density Data Grid */}
      <div className="skin-bg-surface border skin-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                <th className="py-2.5 px-3 text-start font-medium">{lang === 'ar' ? 'الكود' : 'Code'}</th>
                <th className="py-2.5 px-3 text-start font-medium">{lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}</th>
                <th className="py-2.5 px-3 text-start font-medium">{lang === 'ar' ? 'النوع / العمر' : 'Sex / Age'}</th>
                <th className="py-2.5 px-3 text-end font-medium">{lang === 'ar' ? 'الطول (سم)' : 'Height (cm)'}</th>
                <th className="py-2.5 px-3 text-end font-medium">{lang === 'ar' ? 'الوزن (كجم)' : 'Weight (kg)'}</th>
                <th className="py-2.5 px-3 text-end font-medium">BMI</th>
                <th className="py-2.5 px-3 text-start font-medium">{lang === 'ar' ? 'الحالة السريرية' : 'Conditions & Safety'}</th>
                <th className="py-2.5 px-3 text-end font-medium">{lang === 'ar' ? 'الإجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center skin-text-subtle">
                    {lang === 'ar' ? 'لا يوجد مرضى مطابقون للبحث.' : 'No patients match the current filter.'}
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="border-b skin-border last:border-b-0 hover:skin-bg-surface-alt transition">
                    <td className="py-2.5 px-3 font-mono-num skin-text-muted">{p.patient_code}</td>
                    <td className="py-2.5 px-3 font-medium skin-text">
                      <button type="button" onClick={() => viewFullChart(p)} className="hover:underline cursor-pointer">
                        {p.full_name}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 skin-text-muted">
                      {p.gender === 'male' ? (lang === 'ar' ? 'ذكر' : 'M') : (lang === 'ar' ? 'أنثى' : 'F')} · <span className="font-mono-num">{p.age_years}</span> {lang === 'ar' ? 'سنة' : 'y'}
                    </td>
                    <td className="py-2.5 px-3 text-end font-mono-num skin-text">{p.height_cm}</td>
                    <td className="py-2.5 px-3 text-end font-mono-num skin-text">{p.current_weight_kg}</td>
                    <td className="py-2.5 px-3 text-end font-mono-num skin-text">{p.bmi ?? '—'}</td>
                    <td className="py-2.5 px-3 skin-text-muted">
                      <span>{p.current_diseases || '—'}</span>
                      {(p.safety_alerts?.length ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-1 ms-2 text-amber-700 dark:text-amber-400 font-medium">
                          <AlertTriangle className="w-3 h-3" />
                          {lang === 'ar' ? 'يتطلب عناية خاصة' : 'Safety flag'}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => viewFullChart(p)} title={lang === 'ar' ? 'عرض الملف' : 'View chart'} className="p-1.5 rounded hover:opacity-75 skin-text-muted cursor-pointer">
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => openEdit(p)} title={lang === 'ar' ? 'تعديل' : 'Edit'} className="p-1.5 rounded hover:opacity-75 skin-text-muted cursor-pointer">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => toggleArchive(p)} title={p.status === 'active' ? (lang === 'ar' ? 'أرشفة' : 'Archive') : (lang === 'ar' ? 'استعادة' : 'Restore')} className="p-1.5 rounded hover:opacity-75 skin-text-muted cursor-pointer">
                          {p.status === 'active' ? <Archive className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="skin-bg-surface border skin-border rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-3 mb-4 border-b skin-border">
              <h3 className="text-base font-semibold skin-text">
                {editingId ? (lang === 'ar' ? 'تعديل ملف المريض' : 'Edit Patient Profile') : (lang === 'ar' ? 'إضافة مريض جديد' : 'Add New Patient')}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 skin-text-muted cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {error && <div className="mb-3 p-2.5 text-xs bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 rounded">{error}</div>}
            <form onSubmit={savePatient} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'كود المريض (اختياري)' : 'Patient Code'}</label>
                <input value={form.patientCode} onChange={(e) => setForm({ ...form, patientCode: e.target.value })} placeholder="Auto" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div className="sm:col-span-2">
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'الاسم الكامل *' : 'Full Name *'}</label>
                <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'النوع *' : 'Gender *'}</label>
                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'male' | 'female' })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  <option value="male">{lang === 'ar' ? 'ذكر' : 'Male'}</option>
                  <option value="female">{lang === 'ar' ? 'أنثى' : 'Female'}</option>
                </select>
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'تاريخ الميلاد *' : 'Date of Birth *'}</label>
                <input required type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'مستوى النشاط' : 'Activity Level'}</label>
                <select value={form.activityLevel} onChange={(e) => setForm({ ...form, activityLevel: e.target.value as PatientRecord['activity_level'] })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  <option value="sedentary">{lang === 'ar' ? 'خامل' : 'Sedentary'}</option>
                  <option value="light">{lang === 'ar' ? 'خفيف' : 'Light'}</option>
                  <option value="moderate">{lang === 'ar' ? 'متوسط' : 'Moderate'}</option>
                  <option value="very_active">{lang === 'ar' ? 'مرتفع' : 'Very Active'}</option>
                  <option value="extra_active">{lang === 'ar' ? 'فائق' : 'Extra Active'}</option>
                </select>
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'الطول (سم) *' : 'Height (cm) *'}</label>
                <input required type="number" step="0.1" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'الوزن الحالي (كجم) *' : 'Current Weight (kg) *'}</label>
                <input required type="number" step="0.1" value={form.currentWeightKg} onChange={(e) => setForm({ ...form, currentWeightKg: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'الوزن المستهدف (كجم)' : 'Target Weight (kg)'}</label>
                <input type="number" step="0.1" value={form.targetWeightKg} onChange={(e) => setForm({ ...form, targetWeightKg: e.target.value === '' ? '' : Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'محيط الخصر (سم)' : 'Waist (cm)'}</label>
                <input type="number" step="0.1" value={form.waistCm} onChange={(e) => setForm({ ...form, waistCm: e.target.value === '' ? '' : Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'محيط الورك (سم)' : 'Hip (cm)'}</label>
                <input type="number" step="0.1" value={form.hipCm} onChange={(e) => setForm({ ...form, hipCm: e.target.value === '' ? '' : Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'محيط الرقبة (سم)' : 'Neck (cm)'}</label>
                <input type="number" step="0.1" value={form.neckCm} onChange={(e) => setForm({ ...form, neckCm: e.target.value === '' ? '' : Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text font-mono-num" />
              </div>
              <div className="sm:col-span-2">
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'الأمراض الحالية (مفصولة بفاصلة)' : 'Current Diseases (comma-separated)'}</label>
                <input value={form.currentDiseases} onChange={(e) => setForm({ ...form, currentDiseases: e.target.value })} placeholder="Type 2 Diabetes, Hypertension" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'الموعد القادم' : 'Next Appointment'}</label>
                <input type="date" value={form.nextAppointment} onChange={(e) => setForm({ ...form, nextAppointment: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'الحساسية الغذائية' : 'Food Allergies'}</label>
                <input value={form.foodAllergies} onChange={(e) => setForm({ ...form, foodAllergies: e.target.value })} placeholder="peanuts, gluten, milk" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'عدم التحمل الغذائي' : 'Food Intolerances'}</label>
                <input value={form.foodIntolerances} onChange={(e) => setForm({ ...form, foodIntolerances: e.target.value })} placeholder="lactose, FODMAP" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'التفضيلات الغذائية' : 'Dietary Preferences'}</label>
                <input value={form.dietaryPreferences} onChange={(e) => setForm({ ...form, dietaryPreferences: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'المهنة' : 'Occupation'}</label>
                <input value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'نمط النوم' : 'Sleep Pattern'}</label>
                <input value={form.sleepPattern} onChange={(e) => setForm({ ...form, sleepPattern: e.target.value })} placeholder="7 hrs" className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'حالة التدخين' : 'Smoking Status'}</label>
                <select value={form.smokingStatus} onChange={(e) => setForm({ ...form, smokingStatus: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                  <option value="non_smoker">{lang === 'ar' ? 'غير مدخن' : 'Non-smoker'}</option>
                  <option value="former">{lang === 'ar' ? 'مدخن سابق' : 'Former smoker'}</option>
                  <option value="current">{lang === 'ar' ? 'مدخن حالي' : 'Current smoker'}</option>
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'الأدوية الحالية' : 'Current Medications Summary'}</label>
                <input value={form.medicationsSummary} onChange={(e) => setForm({ ...form, medicationsSummary: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div className="sm:col-span-2">
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'التاريخ الطبي' : 'Medical History'}</label>
                <textarea rows={2} value={form.medicalHistory} onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>
              <div>
                <label className="block skin-text-muted mb-1">{lang === 'ar' ? 'الأنظمة الغذائية السابقة' : 'Previous Diet Programs'}</label>
                <textarea rows={2} value={form.previousDiets} onChange={(e) => setForm({ ...form, previousDiets: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
              </div>

              <div className="sm:col-span-3 flex flex-wrap gap-4 pt-2 border-t skin-border">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={form.isPregnant} onChange={(e) => setForm({ ...form, isPregnant: e.target.checked })} />
                  <span>{lang === 'ar' ? 'حمل' : 'Pregnant'}</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={form.isLactating} onChange={(e) => setForm({ ...form, isLactating: e.target.checked })} />
                  <span>{lang === 'ar' ? 'رضاعة طبيعية' : 'Lactating'}</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={form.isCriticallyIll} onChange={(e) => setForm({ ...form, isCriticallyIll: e.target.checked })} />
                  <span>{lang === 'ar' ? 'حالة حرجة (ICU)' : 'Critically Ill'}</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={form.hasEatingDisorder} onChange={(e) => setForm({ ...form, hasEatingDisorder: e.target.checked })} />
                  <span>{lang === 'ar' ? 'اضطراب أكل' : 'Eating Disorder Flag'}</span>
                </label>
              </div>

              <div className="sm:col-span-3 flex justify-end gap-2 pt-3 border-t skin-border">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-1.5 rounded border skin-border skin-text cursor-pointer">{lang === 'ar' ? 'إلغاء' : 'Cancel'}</button>
                <button type="submit" className="px-4 py-1.5 rounded skin-accent-bg font-medium cursor-pointer">{lang === 'ar' ? 'حفظ ملف المريض' : 'Save Patient'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Patient Medical Chart Drawer / Modal */}
      {detailData && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="print-area skin-bg-surface border skin-border rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            {(() => {
              const p = detailData.patient as PatientRecord;
              const visits = (detailData.visits as Array<Record<string, unknown>>) || [];
              const labs = (detailData.labs as Array<Record<string, unknown>>) || [];
              const interactions = (detailData.interactions as Array<{ drugClassEn: string; drugClassAr: string; recommendationEn: string; recommendationAr: string }>) || [];
              return (
                <>
                  <div className="flex items-center justify-between border-b skin-border pb-3">
                    <div>
                      <div className="text-xs skin-text-subtle font-mono-num">{p.patient_code}</div>
                      <h3 className="text-lg font-bold skin-text">{p.full_name}</h3>
                      <div className="text-xs skin-text-muted">
                        {p.gender === 'male' ? (lang === 'ar' ? 'ذكر' : 'Male') : (lang === 'ar' ? 'أنثى' : 'Female')} · {p.age_years} {lang === 'ar' ? 'سنة' : 'yrs'} · {p.height_cm} cm · {p.current_weight_kg} kg
                      </div>
                    </div>
                    <div className="flex items-center gap-2 no-print">
                      <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border skin-border skin-text cursor-pointer">
                        <Printer className="w-3.5 h-3.5" /> {lang === 'ar' ? 'طباعة الملف' : 'Print Chart'}
                      </button>
                      <button type="button" onClick={() => setDetailData(null)} className="p-1.5 skin-text-muted cursor-pointer"><X className="w-4 h-4" /></button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-3 rounded-lg skin-bg-surface-alt border skin-border space-y-1.5">
                      <div className="font-semibold skin-text">{lang === 'ar' ? 'التاريخ المرضي والغذائي' : 'Medical & Dietary History'}</div>
                      <div><span className="skin-text-subtle">{lang === 'ar' ? 'الأمراض:' : 'Diseases:'}</span> {p.current_diseases || '—'}</div>
                      <div><span className="skin-text-subtle">{lang === 'ar' ? 'التاريخ:' : 'History:'}</span> {p.medical_history || '—'}</div>
                      <div><span className="skin-text-subtle">{lang === 'ar' ? 'الحساسية:' : 'Allergies:'}</span> {p.food_allergies || '—'}</div>
                      <div><span className="skin-text-subtle">{lang === 'ar' ? 'التفضيلات:' : 'Preferences:'}</span> {p.dietary_preferences || '—'}</div>
                      <div><span className="skin-text-subtle">{lang === 'ar' ? 'الأنظمة السابقة:' : 'Previous Diets:'}</span> {p.previous_diets || '—'}</div>
                    </div>
                    <div className="p-3 rounded-lg skin-bg-surface-alt border skin-border space-y-1.5">
                      <div className="font-semibold skin-text">{lang === 'ar' ? 'التداخلات الدوائية الغذائية' : 'Drug-Nutrient Considerations'}</div>
                      {interactions.length === 0 ? (
                        <div className="skin-text-subtle">{lang === 'ar' ? 'لا توجد تنبيهات مسجلة للأدوية الحالية.' : 'No known interaction alerts triggered.'}</div>
                      ) : (
                        interactions.map((it, idx) => (
                          <div key={idx} className="pb-1.5 border-b skin-border last:border-b-0">
                            <div className="font-medium text-amber-700 dark:text-amber-400">{lang === 'ar' ? it.drugClassAr : it.drugClassEn}</div>
                            <div className="skin-text-muted">{lang === 'ar' ? it.recommendationAr : it.recommendationEn}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  <div className="text-xs">
                    <div className="font-semibold skin-text mb-2">{lang === 'ar' ? `سجل الزيارات (${visits.length})` : `Visit History (${visits.length})`}</div>
                    <table className="w-full border skin-border">
                      <thead className="skin-bg-surface-alt border-b skin-border">
                        <tr>
                          <th className="p-2 text-start">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                          <th className="p-2 text-end">{lang === 'ar' ? 'الوزن' : 'Weight'}</th>
                          <th className="p-2 text-end">BMI</th>
                          <th className="p-2 text-end">{lang === 'ar' ? 'الالتزام' : 'Compliance'}</th>
                          <th className="p-2 text-start">{lang === 'ar' ? 'ملاحظات' : 'Notes'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visits.map((v, i) => (
                          <tr key={i} className="border-b skin-border last:border-b-0">
                            <td className="p-2 font-mono-num">{String(v.visit_date)}</td>
                            <td className="p-2 text-end font-mono-num">{String(v.weight_kg)} kg</td>
                            <td className="p-2 text-end font-mono-num">{String(v.bmi ?? '—')}</td>
                            <td className="p-2 text-end font-mono-num">{String(v.compliance_pct ?? '—')}%</td>
                            <td className="p-2 skin-text-muted">{String(v.clinical_notes || '')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {labs.length > 0 && (
                    <div className="text-xs">
                      <div className="font-semibold skin-text mb-2">{lang === 'ar' ? 'أحدث التحاليل المعملية' : 'Latest Laboratory Results'}</div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {labs.slice(0, 8).map((l, i) => (
                          <div key={i} className="p-2 rounded border skin-border">
                            <div className="skin-text-subtle">{String(l.test_name)}</div>
                            <div className="font-bold font-mono-num skin-text">{String(l.value)} {String(l.unit)}</div>
                            <div className="text-[11px] skin-text-subtle">{String(l.test_date)} · {String(l.flag)}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
