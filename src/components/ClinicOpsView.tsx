import React, { useEffect, useState, useCallback } from 'react';
import { CalendarDays, Package, Receipt, Plus, Trash2, Printer, CheckCircle2, X } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord, SessionUser } from '../types.ts';
import { useClinic } from '../contexts/ClinicContext.tsx';
import { apiFetch } from '../api.ts';

interface ApptRow {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_code: string;
  appt_date: string;
  appt_time: string;
  duration_min: number;
  visit_type: string;
  status: string;
  notes: string;
}

interface PackageRow {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_code: string;
  package_name: string;
  total_sessions: number;
  used_sessions: number;
  price: number;
  currency: string;
  start_date: string;
  expiry_date: string | null;
  status: string;
  notes: string;
}

interface ReceiptRow {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_code: string;
  package_id: string | null;
  package_name: string | null;
  receipt_no: string;
  amount: number;
  currency: string;
  payment_method: string;
  issued_date: string;
  description: string;
  issued_by: string;
}

interface Props {
  lang: Lang;
  user: SessionUser;
  patients: PatientRecord[];
  selectedPatient: PatientRecord | null;
}

export const ClinicOpsView: React.FC<Props> = ({ lang, user, patients, selectedPatient }) => {
  const isAr = lang === 'ar';
  const { clinic } = useClinic();
  const [tab, setTab] = useState<'appointments' | 'packages' | 'receipts'>('appointments');
  const [appts, setAppts] = useState<ApptRow[]>([]);
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [receipts, setReceipts] = useState<ReceiptRow[]>([]);
  const [printReceipt, setPrintReceipt] = useState<ReceiptRow | null>(null);

  const [aptForm, setAptForm] = useState({
    patientId: selectedPatient?.id || patients[0]?.id || '',
    apptDate: new Date().toISOString().slice(0, 10),
    apptTime: '11:00',
    durationMin: 30,
    visitType: 'followup',
    notes: '',
  });

  const [pkgForm, setPkgForm] = useState({
    patientId: selectedPatient?.id || patients[0]?.id || '',
    packageName: isAr ? 'باقة متابعة 8 جلسات' : '8-Session Follow-up Package',
    totalSessions: 8,
    price: 1600,
    currency: 'EGP',
    notes: '',
  });

  const [rcpForm, setRcpForm] = useState({
    patientId: selectedPatient?.id || patients[0]?.id || '',
    packageId: '',
    amount: 400,
    currency: 'EGP',
    paymentMethod: 'cash',
    description: isAr ? 'جلسة تغذية علاجية' : 'Clinical Nutrition Consultation',
  });

  useEffect(() => {
    const pid = selectedPatient?.id || patients[0]?.id || '';
    if (!pid) return;
    setAptForm((f) => ({ ...f, patientId: f.patientId || pid }));
    setPkgForm((f) => ({ ...f, patientId: f.patientId || pid }));
    setRcpForm((f) => ({ ...f, patientId: f.patientId || pid }));
  }, [selectedPatient?.id, patients]);

  const loadAll = useCallback(async () => {
    const [a, p, r] = await Promise.all([
      apiFetch<ApptRow[]>('/api/appointments').catch(() => []),
      apiFetch<PackageRow[]>('/api/packages').catch(() => []),
      apiFetch<ReceiptRow[]>('/api/receipts').catch(() => []),
    ]);
    setAppts(a);
    setPackages(p);
    setReceipts(r);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const addAppt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aptForm.patientId) return;
    await apiFetch('/api/appointments', { method: 'POST', body: JSON.stringify(aptForm) });
    setAptForm((f) => ({ ...f, notes: '' }));
    loadAll();
  };

  const setApptStatus = async (id: string, status: string) => {
    await apiFetch(`/api/appointments/${id}`, { method: 'PUT', body: JSON.stringify({ status }) });
    loadAll();
  };

  const addPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgForm.patientId) return;
    await apiFetch('/api/packages', { method: 'POST', body: JSON.stringify(pkgForm) });
    loadAll();
  };

  const adjustSession = async (id: string, delta: 1 | -1) => {
    await apiFetch(`/api/packages/${id}/use-session`, { method: 'PUT', body: JSON.stringify({ delta }) });
    loadAll();
  };

  const addReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rcpForm.patientId) return;
    await apiFetch('/api/receipts', {
      method: 'POST',
      body: JSON.stringify({
        ...rcpForm,
        packageId: rcpForm.packageId || null,
      }),
    });
    loadAll();
  };

  const statusBadge = (s: string) => {
    if (s === 'completed') return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
    if (s === 'cancelled' || s === 'no_show') return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800';
    return 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800';
  };

  const statusLabel = (s: string) => {
    const map: Record<string, { ar: string; en: string }> = {
      scheduled: { ar: 'مجدول', en: 'Scheduled' },
      completed: { ar: 'مكتمل', en: 'Completed' },
      cancelled: { ar: 'ملغي', en: 'Cancelled' },
      no_show: { ar: 'لم يحضر', en: 'No Show' },
      active: { ar: 'نشط', en: 'Active' },
    };
    return (map[s]?.[lang]) || s;
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold skin-text">{isAr ? 'إدارة العيادة اليومية (المواعيد · الباقات · الإيصالات)' : 'Clinic Operations (Schedule, Packages & Receipts)'}</h1>
          <p className="text-xs skin-text-subtle mt-0.5">{isAr ? 'جدول مواعيد المتابعة، تتبع الجلسات المتبقية لكل باقة، وإصدار إيصالات بيضاء جاهزة للطباعة.' : 'Daily appointments, package session counters, and crisp white-paper receipts.'}</p>
        </div>
        <div className="inline-flex rounded-xl border skin-border p-1 skin-bg-surface text-xs gap-1">
          <button type="button" onClick={() => setTab('appointments')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium cursor-pointer ${tab === 'appointments' ? 'skin-accent-bg' : 'skin-text-muted'}`}>
            <CalendarDays className="w-3.5 h-3.5" /> {isAr ? `المواعيد (${appts.length})` : `Schedule (${appts.length})`}
          </button>
          <button type="button" onClick={() => setTab('packages')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium cursor-pointer ${tab === 'packages' ? 'skin-accent-bg' : 'skin-text-muted'}`}>
            <Package className="w-3.5 h-3.5" /> {isAr ? `الباقات (${packages.length})` : `Packages (${packages.length})`}
          </button>
          <button type="button" onClick={() => setTab('receipts')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium cursor-pointer ${tab === 'receipts' ? 'skin-accent-bg' : 'skin-text-muted'}`}>
            <Receipt className="w-3.5 h-3.5" /> {isAr ? `الإيصالات (${receipts.length})` : `Receipts (${receipts.length})`}
          </button>
        </div>
      </div>

      {/* ================= TAB 1: APPOINTMENTS ================= */}
      {tab === 'appointments' && (
        <div className="space-y-4">
          <form onSubmit={addAppt} className="no-print skin-bg-surface border skin-border rounded-xl p-4 grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs items-end">
            <div className="col-span-2">
              <label className="block skin-text-subtle mb-1">{isAr ? 'المريض' : 'Patient'}</label>
              <select required value={aptForm.patientId} onChange={(e) => setAptForm({ ...aptForm, patientId: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                {patients.map((p) => <option key={p.id} value={p.id}>{p.patient_code} · {p.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'التاريخ' : 'Date'}</label>
              <input type="date" required value={aptForm.apptDate} onChange={(e) => setAptForm({ ...aptForm, apptDate: e.target.value })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'الوقت' : 'Time'}</label>
              <input type="time" required value={aptForm.apptTime} onChange={(e) => setAptForm({ ...aptForm, apptTime: e.target.value })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'النوع' : 'Type'}</label>
              <select value={aptForm.visitType} onChange={(e) => setAptForm({ ...aptForm, visitType: e.target.value })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                <option value="initial">{isAr ? 'كشف جديد' : 'Initial'}</option>
                <option value="followup">{isAr ? 'متابعة' : 'Follow-up'}</option>
                <option value="inbody">InBody</option>
                <option value="online">{isAr ? 'أونلاين' : 'Online'}</option>
              </select>
            </div>
            <button type="submit" className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded skin-accent-bg font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> {isAr ? 'حجز' : 'Book'}
            </button>
          </form>

          <div className="skin-bg-surface border skin-border rounded-xl overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                <tr>
                  <th className="py-2.5 px-3 text-start">{isAr ? 'التاريخ والوقت' : 'Date & Time'}</th>
                  <th className="py-2.5 px-3 text-start">{isAr ? 'المريض' : 'Patient'}</th>
                  <th className="py-2.5 px-3 text-start">{isAr ? 'نوع الزيارة' : 'Type'}</th>
                  <th className="py-2.5 px-3 text-center">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2.5 px-3 text-end no-print">{isAr ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {appts.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center skin-text-subtle">{isAr ? 'لا توجد مواعيد مجدولة بعد.' : 'No appointments yet.'}</td></tr>
                ) : (
                  appts.map((a) => (
                    <tr key={a.id} className="border-b skin-border last:border-b-0">
                      <td className="py-2 px-3 font-mono-num font-semibold">{a.appt_date} · {a.appt_time}</td>
                      <td className="py-2 px-3 font-medium skin-text">{a.patient_name}</td>
                      <td className="py-2 px-3 skin-text-muted">{a.visit_type}</td>
                      <td className="py-2 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${statusBadge(a.status)}`}>{statusLabel(a.status)}</span>
                      </td>
                      <td className="py-2 px-3 text-end whitespace-nowrap no-print space-x-1 rtl:space-x-reverse">
                        <button type="button" onClick={() => setApptStatus(a.id, 'completed')} className="px-2 py-1 rounded border skin-border text-emerald-700 cursor-pointer" title={isAr ? 'إكمال' : 'Complete'}><CheckCircle2 className="w-3.5 h-3.5 inline" /></button>
                        <button type="button" onClick={() => setApptStatus(a.id, 'cancelled')} className="px-2 py-1 rounded border skin-border text-amber-700 cursor-pointer" title={isAr ? 'إلغاء' : 'Cancel'}><X className="w-3.5 h-3.5 inline" /></button>
                        <button type="button" onClick={async () => { await apiFetch(`/api/appointments/${a.id}`, { method: 'DELETE' }); loadAll(); }} className="p-1 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5 inline" /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= TAB 2: PACKAGES ================= */}
      {tab === 'packages' && (
        <div className="space-y-4">
          <form onSubmit={addPackage} className="no-print skin-bg-surface border skin-border rounded-xl p-4 grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs items-end">
            <div className="col-span-2">
              <label className="block skin-text-subtle mb-1">{isAr ? 'المريض' : 'Patient'}</label>
              <select required value={pkgForm.patientId} onChange={(e) => setPkgForm({ ...pkgForm, patientId: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                {patients.map((p) => <option key={p.id} value={p.id}>{p.patient_code} · {p.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'اسم الباقة' : 'Package'}</label>
              <input required value={pkgForm.packageName} onChange={(e) => setPkgForm({ ...pkgForm, packageName: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'الجلسات' : 'Sessions'}</label>
              <input type="number" min={1} max={100} value={pkgForm.totalSessions} onChange={(e) => setPkgForm({ ...pkgForm, totalSessions: Number(e.target.value) || 4 })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface font-mono-num" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'السعر' : 'Price'}</label>
              <input type="number" min={0} value={pkgForm.price} onChange={(e) => setPkgForm({ ...pkgForm, price: Number(e.target.value) || 0 })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface font-mono-num" />
            </div>
            <button type="submit" className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded skin-accent-bg font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> {isAr ? 'إضافة باقة' : 'Add'}
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {packages.map((pk) => {
              const rem = Math.max(0, pk.total_sessions - pk.used_sessions);
              const pct = Math.min(100, Math.round((pk.used_sessions / Math.max(1, pk.total_sessions)) * 100));
              return (
                <div key={pk.id} className="skin-bg-surface border skin-border rounded-xl p-4 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold skin-text">{pk.package_name}</div>
                      <div className="skin-text-subtle">{pk.patient_name}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${statusBadge(pk.status)}`}>{statusLabel(pk.status)}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between font-mono-num">
                      <span>{isAr ? `مستخدم: ${pk.used_sessions} / ${pk.total_sessions}` : `Used: ${pk.used_sessions} / ${pk.total_sessions}`}</span>
                      <span className="font-bold skin-accent-text">{isAr ? `المتبقي: ${rem}` : `Left: ${rem}`}</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-sky-600 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t skin-border">
                    <span className="font-mono-num font-semibold">{pk.price} {pk.currency}</span>
                    <div className="no-print flex items-center gap-1.5">
                      <button type="button" onClick={() => adjustSession(pk.id, -1)} className="px-2 py-1 rounded border skin-border cursor-pointer">-1</button>
                      <button type="button" onClick={() => adjustSession(pk.id, 1)} className="px-2.5 py-1 rounded skin-accent-bg font-semibold cursor-pointer">{isAr ? '+1 جلسة' : '+1 Used'}</button>
                      <button type="button" onClick={async () => { await apiFetch(`/api/packages/${pk.id}`, { method: 'DELETE' }); loadAll(); }} className="p-1 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= TAB 3: RECEIPTS ================= */}
      {tab === 'receipts' && (
        <div className="space-y-4">
          <form onSubmit={addReceipt} className="no-print skin-bg-surface border skin-border rounded-xl p-4 grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs items-end">
            <div className="col-span-2">
              <label className="block skin-text-subtle mb-1">{isAr ? 'المريض' : 'Patient'}</label>
              <select required value={rcpForm.patientId} onChange={(e) => setRcpForm({ ...rcpForm, patientId: e.target.value })} className="w-full px-2.5 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                {patients.map((p) => <option key={p.id} value={p.id}>{p.patient_code} · {p.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'المبلغ' : 'Amount'}</label>
              <input type="number" min={0} required value={rcpForm.amount} onChange={(e) => setRcpForm({ ...rcpForm, amount: Number(e.target.value) || 0 })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface font-mono-num" />
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'طريقة الدفع' : 'Method'}</label>
              <select value={rcpForm.paymentMethod} onChange={(e) => setRcpForm({ ...rcpForm, paymentMethod: e.target.value })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text">
                <option value="cash">{isAr ? 'نقدي' : 'Cash'}</option>
                <option value="card">{isAr ? 'بطاقة' : 'Card'}</option>
                <option value="transfer">{isAr ? 'تحويل بنكي' : 'Transfer'}</option>
                <option value="insurance">{isAr ? 'تأمين' : 'Insurance'}</option>
              </select>
            </div>
            <div>
              <label className="block skin-text-subtle mb-1">{isAr ? 'البيان' : 'Description'}</label>
              <input value={rcpForm.description} onChange={(e) => setRcpForm({ ...rcpForm, description: e.target.value })} className="w-full px-2 py-1.5 rounded border skin-border skin-bg-surface skin-text" />
            </div>
            <button type="submit" className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded skin-accent-bg font-semibold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> {isAr ? 'إصدار إيصال' : 'Issue'}
            </button>
          </form>

          <div className="skin-bg-surface border skin-border rounded-xl overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="skin-bg-surface-alt border-b skin-border skin-text-subtle">
                <tr>
                  <th className="py-2.5 px-3 text-start">{isAr ? 'رقم الإيصال' : 'Receipt #'}</th>
                  <th className="py-2.5 px-3 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                  <th className="py-2.5 px-3 text-start">{isAr ? 'المريض' : 'Patient'}</th>
                  <th className="py-2.5 px-3 text-start">{isAr ? 'البيان' : 'Description'}</th>
                  <th className="py-2.5 px-3 text-end">{isAr ? 'المبلغ' : 'Amount'}</th>
                  <th className="py-2.5 px-3 text-end no-print">{isAr ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {receipts.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center skin-text-subtle">{isAr ? 'لا توجد إيصالات صادرة بعد.' : 'No receipts issued yet.'}</td></tr>
                ) : (
                  receipts.map((r) => (
                    <tr key={r.id} className="border-b skin-border last:border-b-0">
                      <td className="py-2 px-3 font-mono-num font-bold">{r.receipt_no}</td>
                      <td className="py-2 px-3 font-mono-num">{r.issued_date}</td>
                      <td className="py-2 px-3 font-medium skin-text">{r.patient_name}</td>
                      <td className="py-2 px-3 skin-text-muted">{r.description}</td>
                      <td className="py-2 px-3 text-end font-mono-num font-bold">{r.amount} {r.currency}</td>
                      <td className="py-2 px-3 text-end whitespace-nowrap no-print">
                        <button type="button" onClick={() => setPrintReceipt(r)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border skin-border skin-accent-text me-1 cursor-pointer">
                          <Printer className="w-3 h-3" /> {isAr ? 'معاينة وطباعة' : 'Print'}
                        </button>
                        <button type="button" onClick={async () => { await apiFetch(`/api/receipts/${r.id}`, { method: 'DELETE' }); loadAll(); }} className="p-1 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5 inline" /></button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* White-paper Printable Receipt Modal */}
      {printReceipt && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-xl border border-slate-300 w-full max-w-lg p-6 space-y-5">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3">
              <div className="flex items-center gap-3">
                {clinic.logoDataUrl && <img src={clinic.logoDataUrl} alt="" className="h-12 object-contain" />}
                <div>
                  <div className="text-lg font-bold">{clinic.clinicName || 'Medical Diet Calculator Pro'}</div>
                  <div className="text-[11px] text-slate-600">{clinic.address || clinic.phone}</div>
                </div>
              </div>
              <div className="text-end text-xs">
                <div className="font-bold">{isAr ? 'إيصال استلام نقدية' : 'PAYMENT RECEIPT'}</div>
                <div className="font-mono-num text-slate-600">{printReceipt.receipt_no}</div>
                <div className="font-mono-num text-slate-500">{printReceipt.issued_date}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs border border-slate-300 rounded-lg p-3">
              <div><span className="text-slate-500 block">{isAr ? 'استلمنا من السيد/ة:' : 'Received From:'}</span><strong>{printReceipt.patient_name}</strong></div>
              <div><span className="text-slate-500 block">{isAr ? 'طريقة الدفع:' : 'Payment Method:'}</span><strong className="uppercase">{printReceipt.payment_method}</strong></div>
              <div className="col-span-2"><span className="text-slate-500 block">{isAr ? 'وذلك مقابل:' : 'Description:'}</span><strong>{printReceipt.description || '—'}</strong></div>
            </div>

            <div className="flex items-center justify-between border-2 border-slate-900 rounded-lg p-3">
              <span className="text-sm font-bold">{isAr ? 'المبلغ الإجمالي المدفوع' : 'Total Paid Amount'}</span>
              <span className="text-xl font-extrabold font-mono-num">{printReceipt.amount} {printReceipt.currency}</span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-600 pt-4 border-t border-slate-200">
              <span>{isAr ? `المحصل: ${printReceipt.issued_by || user.fullName}` : `Issued by: ${printReceipt.issued_by || user.fullName}`}</span>
              <span>{isAr ? 'التوقيع والختم: ______________' : 'Signature / Stamp: ______________'}</span>
            </div>

            <div className="no-print flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button type="button" onClick={() => setPrintReceipt(null)} className="px-3 py-1.5 rounded border border-slate-300 text-xs cursor-pointer">{isAr ? 'إغلاق' : 'Close'}</button>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-slate-900 text-white text-xs font-semibold cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> {isAr ? 'طباعة الإيصال' : 'Print Receipt'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
