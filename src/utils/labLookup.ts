import { apiFetch } from '../api.ts';

export interface PatientLabRow {
  id: string;
  test_date: string;
  panel_name: string;
  test_name: string;
  value: number;
  unit: string;
  ref_low: number | null;
  ref_high: number | null;
  flag: string;
}

export interface LabSnapshot {
  latest: Partial<Record<
    | 'ast'
    | 'alt'
    | 'platelets'
    | 'bilirubin'
    | 'albumin'
    | 'inr'
    | 'creatinine'
    | 'sodium'
    | 'potassium'
    | 'phosphorus'
    | 'calcium'
    | 'magnesium'
    | 'tc'
    | 'hdl'
    | 'ldl'
    | 'tg'
    | 'hb'
    | 'hba1c'
    | 'fbg',
    number
  >>;
  earliest: Partial<Record<'hba1c' | 'ldl' | 'tg' | 'fbg', number>>;
  matchedCount: number;
  lastDate: string | null;
}

const MATCHERS: Array<{ key: keyof LabSnapshot['latest']; patterns: RegExp[] }> = [
  { key: 'ast', patterns: [/\bast\b/i, /\bsgot\b/i, /aspartate/i] },
  { key: 'alt', patterns: [/\balt\b/i, /\bsgpt\b/i, /alanine/i] },
  { key: 'platelets', patterns: [/platelet/i, /\bplt\b/i, /صفائح/i] },
  { key: 'bilirubin', patterns: [/bilirubin/i, /\bt\.?bili\b/i, /بيليروبين/i] },
  { key: 'albumin', patterns: [/albumin/i, /ألبومين|البيومين/i] },
  { key: 'inr', patterns: [/\binr\b/i] },
  { key: 'creatinine', patterns: [/creatinine/i, /\bcreat\b/i, /كرياتينين/i] },
  { key: 'sodium', patterns: [/\bsodium\b/i, /\bna\+?\b/i, /صوديوم/i] },
  { key: 'potassium', patterns: [/\bpotassium\b/i, /\bk\+?\b/i, /بوتاسيوم/i] },
  { key: 'phosphorus', patterns: [/phosph/i, /\bpo4\b/i, /فوسفور/i] },
  { key: 'calcium', patterns: [/calcium/i, /\bca2?\+?\b/i, /كالسيوم/i] },
  { key: 'magnesium', patterns: [/magnesium/i, /\bmg2?\+?\b/i, /مغنيسيوم/i] },
  { key: 'tc', patterns: [/total\s*cholesterol/i, /\btc\b/i, /كوليسترول كلي/i] },
  { key: 'hdl', patterns: [/\bhdl\b/i] },
  { key: 'ldl', patterns: [/\bldl\b/i] },
  { key: 'tg', patterns: [/triglyceride/i, /\btg\b/i, /دهون ثلاثية/i] },
  { key: 'hb', patterns: [/\bhemoglobin\b/i, /\bhgb\b/i, /\bhb\b/i, /هيموجلوبين/i] },
  { key: 'hba1c', patterns: [/hba1c/i, /\ba1c\b/i, /تراكمي/i] },
  { key: 'fbg', patterns: [/fasting.*glucose/i, /\bfbg\b/i, /\bfbs\b/i, /سكر صائم/i] },
];

export async function fetchPatientLabSnapshot(patientId: string): Promise<LabSnapshot> {
  const rows = await apiFetch<PatientLabRow[]>(`/api/labs/${patientId}`);
  const sorted = [...rows].sort((a, b) => String(b.test_date).localeCompare(String(a.test_date)));

  const latest: LabSnapshot['latest'] = {};
  const earliest: LabSnapshot['earliest'] = {};
  let lastDate: string | null = null;

  for (const r of sorted) {
    const val = Number(r.value);
    if (!Number.isFinite(val)) continue;
    const name = `${r.test_name || ''} ${r.panel_name || ''}`;
    for (const m of MATCHERS) {
      if (m.patterns.some((p) => p.test(name))) {
        if (latest[m.key] === undefined) {
          latest[m.key] = val;
          if (!lastDate || r.test_date > lastDate) lastDate = r.test_date;
        }
        if (m.key === 'hba1c' || m.key === 'ldl' || m.key === 'tg' || m.key === 'fbg') {
          earliest[m.key] = val; // because sorted newest->oldest, last assignment is oldest
        }
        break;
      }
    }
  }

  return {
    latest,
    earliest,
    matchedCount: Object.keys(latest).length,
    lastDate,
  };
}
