/**
 * 20 Commercial Clinical Skins (DevExpress-inspired precision palettes)
 * Each skin works seamlessly in both Light Mode and Dark Mode.
 */

export interface ClinicalSkin {
  id: string;
  nameEn: string;
  nameAr: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentSoftDark: string;
}

export const CLINICAL_SKINS: ClinicalSkin[] = [
  { id: 'slate-teal', nameEn: 'Clinical Teal', nameAr: 'تيل سريري', accent: '#0f766e', accentHover: '#115e59', accentSoft: '#f0fdfa', accentSoftDark: '#134e4a' },
  { id: 'medical-blue', nameEn: 'Medical Blue', nameAr: 'أزرق طبي', accent: '#0369a1', accentHover: '#075985', accentSoft: '#f0f9ff', accentSoftDark: '#0c4a6e' },
  { id: 'cobalt-pro', nameEn: 'Cobalt Pro', nameAr: 'كوبالت احترافي', accent: '#1d4ed8', accentHover: '#1e40af', accentSoft: '#eff6ff', accentSoftDark: '#1e3a8a' },
  { id: 'nordic-slate', nameEn: 'Nordic Slate', nameAr: 'سليت اسكندنافي', accent: '#334155', accentHover: '#1e293b', accentSoft: '#f1f5f9', accentSoftDark: '#334155' },
  { id: 'emerald-clinic', nameEn: 'Emerald Clinic', nameAr: 'زمردي العيادات', accent: '#047857', accentHover: '#065f46', accentSoft: '#ecfdf5', accentSoftDark: '#064e3b' },
  { id: 'forest-health', nameEn: 'Forest Health', nameAr: 'أخضر الغابات', accent: '#15803d', accentHover: '#166534', accentSoft: '#f0fdf4', accentSoftDark: '#14532d' },
  { id: 'cyan-lab', nameEn: 'Cyan Laboratory', nameAr: 'سيان المختبر', accent: '#0e7490', accentHover: '#155e75', accentSoft: '#ecfeff', accentSoftDark: '#164e63' },
  { id: 'indigo-med', nameEn: 'Indigo Diagnostics', nameAr: 'نيلي تشخيصي', accent: '#4338ca', accentHover: '#3730a3', accentSoft: '#eef2ff', accentSoftDark: '#312e81' },
  { id: 'sapphire-care', nameEn: 'Sapphire Care', nameAr: 'ياقوتي أزرق', accent: '#2563eb', accentHover: '#1d4ed8', accentSoft: '#eff6ff', accentSoftDark: '#1e3a8a' },
  { id: 'steel-office', nameEn: 'Steel Office', nameAr: 'فولاذي مكتبي', accent: '#475569', accentHover: '#334155', accentSoft: '#f8fafc', accentSoftDark: '#334155' },
  { id: 'deep-ocean', nameEn: 'Deep Ocean', nameAr: 'أزرق المحيط', accent: '#0f4c81', accentHover: '#0c3b64', accentSoft: '#edf5fb', accentSoftDark: '#0c3b64' },
  { id: 'mint-wellness', nameEn: 'Mint Wellness', nameAr: 'نعناعي صحي', accent: '#059669', accentHover: '#047857', accentSoft: '#ecfdf5', accentSoftDark: '#064e3b' },
  { id: 'burgundy-care', nameEn: 'Burgundy Reserve', nameAr: 'عنابي كلاسيكي', accent: '#9f1239', accentHover: '#881337', accentSoft: '#fff1f2', accentSoftDark: '#881337' },
  { id: 'crimson-vital', nameEn: 'Vital Crimson', nameAr: 'قرمزي حيوي', accent: '#be123c', accentHover: '#9f1239', accentSoft: '#fff1f2', accentSoftDark: '#881337' },
  { id: 'amber-warm', nameEn: 'Clinical Amber', nameAr: 'كهرماني دافئ', accent: '#b45309', accentHover: '#92400e', accentSoft: '#fffbeb', accentSoftDark: '#78350f' },
  { id: 'copper-stone', nameEn: 'Copper Stone', nameAr: 'نحاسي حجري', accent: '#9a3412', accentHover: '#7c2d12', accentSoft: '#fff7ed', accentSoftDark: '#7c2d12' },
  { id: 'plum-executive', nameEn: 'Plum Executive', nameAr: 'برقوقي تنفيذي', accent: '#6d28d9', accentHover: '#5b21b6', accentSoft: '#f5f3ff', accentSoftDark: '#4c1d95' },
  { id: 'olive-natural', nameEn: 'Olive Nutrition', nameAr: 'زيتوني طبيعي', accent: '#4d7c0f', accentHover: '#3f6212', accentSoft: '#f7fee7', accentSoftDark: '#365314' },
  { id: 'graphite-pro', nameEn: 'Graphite Pro', nameAr: 'جرافيت احترافي', accent: '#27272a', accentHover: '#18181b', accentSoft: '#f4f4f5', accentSoftDark: '#3f3f46' },
  { id: 'spruce-hospital', nameEn: 'Spruce Hospital', nameAr: 'صنوبر المستشفيات', accent: '#115e59', accentHover: '#134e4a', accentSoft: '#f0fdfa', accentSoftDark: '#134e4a' },
];

export function applySkinToDocument(skinId: string, isDark: boolean) {
  const skin = CLINICAL_SKINS.find((s) => s.id === skinId) ?? CLINICAL_SKINS[0];
  const root = document.documentElement;
  root.style.setProperty('--skin-accent', skin.accent);
  root.style.setProperty('--skin-accent-hover', skin.accentHover);
  root.style.setProperty('--skin-accent-soft', isDark ? skin.accentSoftDark : skin.accentSoft);
  root.style.setProperty('--skin-ring', skin.accent);
  if (isDark) root.classList.add('dark');
  else root.classList.remove('dark');
}
