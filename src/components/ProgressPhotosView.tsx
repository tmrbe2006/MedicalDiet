import React, { useEffect, useState, useCallback } from 'react';
import { Camera, Trash2, Upload, ArrowLeftRight } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import type { PatientRecord } from '../types.ts';
import { apiFetch } from '../api.ts';

interface PhotoRow {
  id: string;
  photo_date: string;
  weight_kg: number | null;
  label: 'before' | 'progress' | 'after' | 'side';
  image_data_url: string;
  notes: string;
}

function resizeImageToJpegDataUrl(file: File, maxWidth = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const ProgressPhotosView: React.FC<{
  lang: Lang;
  selectedPatient: PatientRecord | null;
}> = ({ lang, selectedPatient }) => {
  const isAr = lang === 'ar';
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [photoDate, setPhotoDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [weightKg, setWeightKg] = useState('');
  const [label, setLabel] = useState<'before' | 'progress' | 'after' | 'side'>('progress');
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const [leftId, setLeftId] = useState('');
  const [rightId, setRightId] = useState('');

  const loadPhotos = useCallback(async () => {
    if (!selectedPatient) {
      setPhotos([]);
      return;
    }
    try {
      const list = await apiFetch<PhotoRow[]>(`/api/progress-photos/${selectedPatient.id}`);
      const arr = Array.isArray(list) ? list : [];
      setPhotos(arr);
      if (arr.length >= 1 && !leftId) setLeftId(arr[0].id);
      if (arr.length >= 2 && !rightId) setRightId(arr[arr.length - 1].id);
    } catch {
      setPhotos([]);
    }
  }, [selectedPatient, leftId, rightId]);

  useEffect(() => {
    setLeftId('');
    setRightId('');
    if (selectedPatient?.current_weight_kg) {
      setWeightKg(String(selectedPatient.current_weight_kg));
    }
    loadPhotos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatient?.id]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedPatient) return;
    if (!file.type.startsWith('image/')) {
      setErr(isAr ? 'يرجى اختيار ملف صورة صالح فقط.' : 'Please choose a valid image file.');
      return;
    }
    setErr('');
    setUploading(true);
    try {
      const dataUrl = await resizeImageToJpegDataUrl(file);
      await apiFetch('/api/progress-photos', {
        method: 'POST',
        body: JSON.stringify({
          patientId: selectedPatient.id,
          photoDate,
          weightKg: weightKg ? Number(weightKg) : null,
          label,
          imageDataUrl: dataUrl,
          notes,
        }),
      });
      setNotes('');
      await loadPhotos();
    } catch {
      setErr(isAr ? 'تعذّر حفظ الصورة — تأكد من حجم ونوع الملف.' : 'Failed to upload image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/progress-photos/${id}`, { method: 'DELETE' });
    if (leftId === id) setLeftId('');
    if (rightId === id) setRightId('');
    loadPhotos();
  };

  if (!selectedPatient) {
    return (
      <div className="skin-bg-surface border skin-border rounded-lg p-8 text-center text-sm skin-text-subtle">
        {isAr ? 'اختر مريضاً أولاً من الشريط العلوي لعرض ورفع صور التقدم (قبل/بعد).' : 'Select a patient first to manage before/after progress photos.'}
      </div>
    );
  }

  const labelText = (l: string) =>
    ({
      before: isAr ? 'قبل' : 'Before',
      progress: isAr ? 'متابعة' : 'Progress',
      after: isAr ? 'بعد' : 'After',
      side: isAr ? 'جانبية' : 'Side',
    }[l] || l);

  const leftPhoto = photos.find((p) => p.id === leftId) || photos[0] || null;
  const rightPhoto = photos.find((p) => p.id === rightId) || (photos.length >= 2 ? photos[photos.length - 1] : null);

  return (
    <div className="space-y-4">
      {/* Upload Bar */}
      <div className="no-print skin-bg-surface border skin-border rounded-lg p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold skin-text">
          <Camera className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'رفع صورة متابعة جديدة (يتم ضغطها تلقائياً داخل ملف المريض)' : 'Upload Progress Photo'}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs items-end">
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'التاريخ' : 'Date'}</label>
            <input type="date" value={photoDate} onChange={(e) => setPhotoDate(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'الوزن (كجم)' : 'Weight (kg)'}</label>
            <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'التصنيف' : 'Tag'}</label>
            <select value={label} onChange={(e) => setLabel(e.target.value as 'before' | 'progress' | 'after' | 'side')} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
              <option value="before">{isAr ? 'قبل' : 'Before'}</option>
              <option value="progress">{isAr ? 'متابعة' : 'Progress'}</option>
              <option value="after">{isAr ? 'بعد' : 'After'}</option>
              <option value="side">{isAr ? 'جانبية' : 'Side'}</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] skin-text-subtle">{isAr ? 'ملاحظة' : 'Note'}</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full mt-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
          </div>
          <label className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-md skin-accent-bg font-semibold cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? (isAr ? 'جاري الرفع...' : 'Uploading...') : (isAr ? 'اختيار ورفع صورة' : 'Choose Photo')}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="hidden" disabled={uploading} />
          </label>
        </div>
        {err && <div className="text-xs text-rose-600">{err}</div>}
      </div>

      {/* Side-by-side comparison */}
      {photos.length >= 2 && leftPhoto && rightPhoto && (
        <div className="skin-bg-surface border skin-border rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold skin-text">
            <ArrowLeftRight className="w-4 h-4 skin-accent-text" />
            <span>{isAr ? 'مقارنة جنباً إلى جنب (قبل / بعد)' : 'Side-by-Side Comparison'}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { photo: leftPhoto, id: leftId, setId: setLeftId },
              { photo: rightPhoto, id: rightId, setId: setRightId },
            ].map((side, idx) => (
              <div key={idx} className="border skin-border rounded-lg p-2.5 space-y-2">
                <select
                  value={side.id}
                  onChange={(e) => side.setId(e.target.value)}
                  className="no-print w-full px-2 py-1 text-xs rounded border skin-border skin-bg-surface-alt skin-text"
                >
                  {photos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.photo_date} — {labelText(p.label)} {p.weight_kg ? `(${p.weight_kg} kg)` : ''}
                    </option>
                  ))}
                </select>
                <div className="aspect-[3/4] bg-slate-100 dark:bg-slate-900 rounded overflow-hidden flex items-center justify-center">
                  <img src={side.photo.image_data_url} alt={labelText(side.photo.label)} className="w-full h-full object-contain" />
                </div>
                <div className="flex items-center justify-between text-xs skin-text">
                  <span className="font-bold">{labelText(side.photo.label)} · {side.photo.photo_date}</span>
                  <span className="font-mono-num skin-accent-text font-semibold">
                    {side.photo.weight_kg ? `${side.photo.weight_kg} kg` : '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Gallery */}
      <div className="skin-bg-surface border skin-border rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-bold skin-text">
          {isAr ? `أرشيف صور المريض (${photos.length})` : `Photo Timeline (${photos.length})`}
        </h3>
        {photos.length === 0 ? (
          <div className="py-10 text-center text-xs skin-text-subtle">
            {isAr ? 'لا توجد صور مرفوعة لهذا المريض حتى الآن.' : 'No progress photos uploaded yet.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {photos.map((p) => (
              <div key={p.id} className="border skin-border rounded-lg overflow-hidden">
                <div className="aspect-[3/4] bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
                  <img src={p.image_data_url} alt={labelText(p.label)} className="w-full h-full object-cover" />
                </div>
                <div className="p-2 text-[11px] flex items-center justify-between gap-1">
                  <div className="min-w-0">
                    <div className="font-bold skin-text truncate">{labelText(p.label)} · {p.photo_date}</div>
                    <div className="skin-text-subtle font-mono-num">{p.weight_kg ? `${p.weight_kg} kg` : '—'}</div>
                  </div>
                  <button type="button" onClick={() => handleDelete(p.id)} className="text-rose-500 cursor-pointer p-1 no-print">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
