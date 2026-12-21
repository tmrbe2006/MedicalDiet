import React, { useEffect, useState, useCallback } from 'react';
import { BellRing, MessageCircle, RefreshCw, CheckCircle2 } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { WHATSAPP_TEMPLATES, renderWhatsAppMessage, buildWhatsAppUrl } from '../../shared/whatsappTemplates.ts';
import { apiFetch } from '../api.ts';
import { useClinic } from '../contexts/ClinicContext.tsx';

interface RecallItem {
  patientId: string;
  patientCode: string;
  fullName: string;
  taskType: 'inactive_visit' | 'overdue_labs' | 'low_package';
  reasonDate: string | null;
  daysAgo: number | null;
  remainingSessions: number | null;
  status: 'pending' | 'contacted' | 'booked' | 'snoozed';
  note: string;
}

export const RecallQueueView: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isAr = lang === 'ar';
  const { clinic } = useClinic();
  const [items, setItems] = useState<RecallItem[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [toast, setToast] = useState('');

  const loadQueue = useCallback(async () => {
    try {
      const list = await apiFetch<RecallItem[]>('/api/recall-queue');
      setItems(Array.isArray(list) ? list : []);
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const updateStatus = async (item: RecallItem, status: RecallItem['status']) => {
    await apiFetch('/api/recall-queue', {
      method: 'PUT',
      body: JSON.stringify({
        patientId: item.patientId,
        taskType: item.taskType,
        status,
        note: item.note || '',
      }),
    });
    setItems((prev) =>
      prev.map((x) =>
        x.patientId === item.patientId && x.taskType === item.taskType ? { ...x, status } : x,
      ),
    );
    setToast(isAr ? 'تم تحديث حالة التواصل' : 'Status updated');
    setTimeout(() => setToast(''), 1800);
  };

  const typeLabel = (t: RecallItem['taskType']) => {
    if (t === 'inactive_visit') return isAr ? 'منقطع عن الزيارة (≥30 يوم)' : 'Inactive Visit (≥30d)';
    if (t === 'overdue_labs') return isAr ? 'تحاليل متأخرة (≥90 يوم)' : 'Overdue Labs (≥90d)';
    return isAr ? 'باقة قاربت الانتهاء (≤2)' : 'Low Package (≤2)';
  };

  const statusLabel = (s: RecallItem['status']) =>
    ({
      pending: isAr ? 'قيد المتابعة' : 'Pending',
      contacted: isAr ? 'تم التواصل' : 'Contacted',
      booked: isAr ? 'تم حجز موعد' : 'Booked',
      snoozed: isAr ? 'مؤجّل' : 'Snoozed',
    }[s]);

  const buildWa = (it: RecallItem) => {
    const tplId = it.taskType === 'overdue_labs' ? 'lab_reminder' : it.taskType === 'low_package' ? 'package_renewal' : 'inactive_recall';
    const tpl = WHATSAPP_TEMPLATES.find((t) => t.id === tplId) || WHATSAPP_TEMPLATES[0];
    const msg = renderWhatsAppMessage(isAr ? tpl.bodyAr : tpl.bodyEn, {
      name: it.fullName,
      clinic: clinic.clinicName || 'Medical Diet Clinic',
      remaining: it.remainingSessions ?? 1,
    });
    return buildWhatsAppUrl('', msg);
  };

  const filtered = items.filter(
    (it) =>
      (filterStatus === 'all' || it.status === filterStatus) &&
      (filterType === 'all' || it.taskType === filterType),
  );

  const pendingCount = items.filter((i) => i.status === 'pending').length;

  return (
    <div className="space-y-4">
      <div className="skin-bg-surface border skin-border rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <BellRing className="w-4 h-4 skin-accent-text" />
          <span>
            {isAr
              ? `قائمة إعادة استدعاء المنقطعين (${pendingCount} قيد المتابعة)`
              : `Inactive Patient Recall Queue (${pendingCount} pending)`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {toast && (
            <span className="text-emerald-600 flex items-center gap-1 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> {toast}
            </span>
          )}
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
            <option value="all">{isAr ? 'كل التنبيهات' : 'All Types'}</option>
            <option value="inactive_visit">{isAr ? 'انقطاع ≥30 يوم' : 'Inactive ≥30d'}</option>
            <option value="overdue_labs">{isAr ? 'تحاليل ≥90 يوم' : 'Labs ≥90d'}</option>
            <option value="low_package">{isAr ? 'باقات ≤2 جلسة' : 'Packages ≤2'}</option>
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
            <option value="all">{isAr ? 'كل الحالات' : 'All Statuses'}</option>
            <option value="pending">{isAr ? 'قيد المتابعة' : 'Pending'}</option>
            <option value="contacted">{isAr ? 'تم التواصل' : 'Contacted'}</option>
            <option value="booked">{isAr ? 'تم حجز موعد' : 'Booked'}</option>
            <option value="snoozed">{isAr ? 'مؤجّل' : 'Snoozed'}</option>
          </select>
          <button type="button" onClick={loadQueue} className="p-1.5 rounded border skin-border skin-text cursor-pointer" title={isAr ? 'تحديث' : 'Refresh'}>
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="skin-bg-surface border skin-border rounded-lg p-4 overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs skin-text-subtle">
            {isAr ? 'ممتاز! لا توجد حالات منقطعة أو مهام متابعة معلّقة ضمن هذا الفلتر.' : 'No recall tasks match the selected filter.'}
          </div>
        ) : (
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b skin-border skin-text-subtle">
                <th className="py-2 px-2 text-start">{isAr ? 'المريض' : 'Patient'}</th>
                <th className="py-2 px-2 text-start">{isAr ? 'السبب' : 'Reason'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'المدة / المتبقي' : 'Days / Left'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'حالة المتابعة' : 'Status'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'إجراء' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y skin-border">
              {filtered.map((it) => (
                <tr key={`${it.patientId}_${it.taskType}`}>
                  <td className="py-2.5 px-2">
                    <div className="font-semibold skin-text">{it.fullName}</div>
                    <div className="text-[10px] skin-text-subtle font-mono-num">{it.patientCode}</div>
                  </td>
                  <td className="py-2.5 px-2 skin-text-muted">{typeLabel(it.taskType)}</td>
                  <td className="py-2.5 px-2 text-center font-mono-num font-bold skin-text">
                    {it.daysAgo != null ? `${it.daysAgo} ${isAr ? 'يوم' : 'd'}` : `${it.remainingSessions ?? 0} ${isAr ? 'جلسة' : 'left'}`}
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <select
                      value={it.status}
                      onChange={(e) => updateStatus(it, e.target.value as RecallItem['status'])}
                      className="px-2 py-1 text-[11px] rounded border skin-border skin-bg-surface-alt skin-text"
                    >
                      {(['pending', 'contacted', 'booked', 'snoozed'] as const).map((s) => (
                        <option key={s} value={s}>{statusLabel(s)}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <a
                      href={buildWa(it)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
