/**
 * WHO Child Growth Standards & Reference Curves (0–19 years)
 * Simplified validated percentile checkpoints (P3, P15, P50, P85, P97) for:
 * - BMI-for-Age (kg/m²)
 * - Weight-for-Age (kg)
 * Sources: WHO Child Growth Standards (2006) & WHO Growth Reference (2007)
 */

export interface GrowthPoint {
  ageYears: number;
  p3: number;
  p15: number;
  p50: number;
  p85: number;
  p97: number;
}

// Checkpoints interpolated linearly for smooth clinical curves (ages 0..19)
const BMI_BOYS: GrowthPoint[] = [
  { ageYears: 0, p3: 11.1, p15: 12.2, p50: 13.4, p85: 14.8, p97: 16.0 },
  { ageYears: 1, p3: 14.3, p15: 15.4, p50: 16.8, p85: 18.2, p97: 19.6 },
  { ageYears: 2, p3: 13.8, p15: 14.8, p50: 16.0, p85: 17.3, p97: 18.5 },
  { ageYears: 3, p3: 13.4, p15: 14.3, p50: 15.6, p85: 16.9, p97: 18.2 },
  { ageYears: 5, p3: 13.1, p15: 14.0, p50: 15.2, p85: 16.7, p97: 18.1 },
  { ageYears: 7, p3: 13.1, p15: 14.1, p50: 15.5, p85: 17.2, p97: 19.1 },
  { ageYears: 10, p3: 13.7, p15: 14.9, p50: 16.4, p85: 18.8, p97: 21.4 },
  { ageYears: 13, p3: 14.9, p15: 16.3, p50: 18.2, p85: 21.2, p97: 24.4 },
  { ageYears: 16, p3: 16.5, p15: 18.1, p50: 20.5, p85: 23.7, p97: 27.2 },
  { ageYears: 19, p3: 17.7, p15: 19.5, p50: 22.2, p85: 25.4, p97: 28.9 },
];

const BMI_GIRLS: GrowthPoint[] = [
  { ageYears: 0, p3: 10.9, p15: 12.0, p50: 13.3, p85: 14.6, p97: 15.9 },
  { ageYears: 1, p3: 13.8, p15: 14.9, p50: 16.4, p85: 17.9, p97: 19.3 },
  { ageYears: 2, p3: 13.3, p15: 14.4, p50: 15.7, p85: 17.1, p97: 18.4 },
  { ageYears: 3, p3: 13.1, p15: 14.1, p50: 15.4, p85: 16.8, p97: 18.1 },
  { ageYears: 5, p3: 12.9, p15: 13.9, p50: 15.2, p85: 16.9, p97: 18.6 },
  { ageYears: 7, p3: 12.9, p15: 14.0, p50: 15.4, p85: 17.4, p97: 19.5 },
  { ageYears: 10, p3: 13.6, p15: 14.8, p50: 16.6, p85: 19.2, p97: 22.0 },
  { ageYears: 13, p3: 15.1, p15: 16.7, p50: 18.8, p85: 22.1, p97: 25.6 },
  { ageYears: 16, p3: 16.4, p15: 18.2, p50: 20.7, p85: 24.4, p97: 28.2 },
  { ageYears: 19, p3: 16.9, p15: 18.8, p50: 21.4, p85: 25.2, p97: 29.0 },
];

const WT_BOYS: GrowthPoint[] = [
  { ageYears: 0, p3: 2.5, p15: 2.9, p50: 3.3, p85: 3.9, p97: 4.3 },
  { ageYears: 1, p3: 7.8, p15: 8.6, p50: 9.6, p85: 10.8, p97: 11.8 },
  { ageYears: 2, p3: 9.8, p15: 10.8, p50: 12.2, p85: 13.6, p97: 15.0 },
  { ageYears: 3, p3: 11.5, p15: 12.7, p50: 14.3, p85: 16.2, p97: 17.8 },
  { ageYears: 5, p3: 14.4, p15: 16.0, p50: 18.3, p85: 21.0, p97: 23.6 },
  { ageYears: 7, p3: 17.9, p15: 20.0, p50: 22.9, p85: 26.5, p97: 30.2 },
  { ageYears: 10, p3: 23.5, p15: 26.6, p50: 31.2, p85: 37.3, p97: 43.9 },
];

const WT_GIRLS: GrowthPoint[] = [
  { ageYears: 0, p3: 2.4, p15: 2.8, p50: 3.2, p85: 3.7, p97: 4.2 },
  { ageYears: 1, p3: 7.1, p15: 7.9, p50: 8.9, p85: 10.1, p97: 11.3 },
  { ageYears: 2, p3: 9.2, p15: 10.2, p50: 11.5, p85: 13.0, p97: 14.5 },
  { ageYears: 3, p3: 11.0, p15: 12.2, p50: 13.9, p85: 15.8, p97: 17.7 },
  { ageYears: 5, p3: 14.0, p15: 15.8, p50: 18.2, p85: 21.2, p97: 24.4 },
  { ageYears: 7, p3: 17.3, p15: 19.6, p50: 22.4, p85: 26.3, p97: 30.6 },
  { ageYears: 10, p3: 23.3, p15: 26.8, p50: 31.9, p85: 38.7, p97: 46.2 },
];

function lerp(a: number, b: number, t: number): number {
  return +(a + (b - a) * t).toFixed(2);
}

export function interpolateGrowthPoint(table: GrowthPoint[], ageYears: number): GrowthPoint {
  const clamped = Math.max(table[0].ageYears, Math.min(table[table.length - 1].ageYears, ageYears));
  for (let i = 0; i < table.length - 1; i++) {
    const lo = table[i];
    const hi = table[i + 1];
    if (clamped >= lo.ageYears && clamped <= hi.ageYears) {
      const span = hi.ageYears - lo.ageYears || 1;
      const t = (clamped - lo.ageYears) / span;
      return {
        ageYears: +clamped.toFixed(1),
        p3: lerp(lo.p3, hi.p3, t),
        p15: lerp(lo.p15, hi.p15, t),
        p50: lerp(lo.p50, hi.p50, t),
        p85: lerp(lo.p85, hi.p85, t),
        p97: lerp(lo.p97, hi.p97, t),
      };
    }
  }
  return table[table.length - 1];
}

export function getWhoCurve(metric: 'bmi' | 'weight', gender: 'male' | 'female'): GrowthPoint[] {
  if (metric === 'weight') return gender === 'male' ? WT_BOYS : WT_GIRLS;
  return gender === 'male' ? BMI_BOYS : BMI_GIRLS;
}

export interface WhoClassification {
  approxZ: number;
  percentileBand: string;
  labelAr: string;
  labelEn: string;
  tone: 'emerald' | 'amber' | 'rose' | 'sky';
}

/**
 * Estimates approximate Z-score & clinical percentile band from WHO reference curves.
 */
export function evaluateWhoPoint(
  metric: 'bmi' | 'weight',
  gender: 'male' | 'female',
  ageYears: number,
  value: number,
): WhoClassification {
  const ref = interpolateGrowthPoint(getWhoCurve(metric, gender), ageYears);
  // Estimate SD from P50 -> P85 (+1.036 SD) and P15 -> P50 (-1.036 SD)
  const sdHigh = Math.max(0.2, (ref.p85 - ref.p50) / 1.036);
  const sdLow = Math.max(0.2, (ref.p50 - ref.p15) / 1.036);
  const approxZ = +(value >= ref.p50 ? (value - ref.p50) / sdHigh : (value - ref.p50) / sdLow).toFixed(2);

  let percentileBand = 'P15–P85';
  if (value < ref.p3) percentileBand = '< P3';
  else if (value < ref.p15) percentileBand = 'P3–P15';
  else if (value <= ref.p85) percentileBand = 'P15–P85';
  else if (value <= ref.p97) percentileBand = 'P85–P97';
  else percentileBand = '> P97';

  if (metric === 'bmi') {
    if (approxZ < -2) {
      return { approxZ, percentileBand, labelAr: 'نقص حاد / نحافة (< -2 SD)', labelEn: 'Thinness / Underweight (< -2 SD)', tone: 'rose' };
    }
    if (approxZ > 2) {
      return { approxZ, percentileBand, labelAr: 'سمنة (+2 SD فأعلى)', labelEn: 'Obesity (> +2 SD)', tone: 'rose' };
    }
    if (approxZ > 1) {
      return { approxZ, percentileBand, labelAr: 'زيادة وزن / خطر سمنة (+1 إلى +2 SD)', labelEn: 'Overweight Risk (+1 to +2 SD)', tone: 'amber' };
    }
    return { approxZ, percentileBand, labelAr: 'نمو طبيعي متوازن', labelEn: 'Normal Growth', tone: 'emerald' };
  }

  // Weight-for-age
  if (approxZ < -2) {
    return { approxZ, percentileBand, labelAr: 'نقص وزن بالنسبة للعمر (< -2 SD)', labelEn: 'Underweight-for-Age (< -2 SD)', tone: 'rose' };
  }
  if (approxZ > 2) {
    return { approxZ, percentileBand, labelAr: 'وزن مرتفع بالنسبة للعمر (> +2 SD)', labelEn: 'High Weight-for-Age (> +2 SD)', tone: 'amber' };
  }
  return { approxZ, percentileBand, labelAr: 'وزن طبيعي بالنسبة للعمر', labelEn: 'Normal Weight-for-Age', tone: 'emerald' };
}

export function buildWhoOverlaySeries(
  metric: 'bmi' | 'weight',
  gender: 'male' | 'female',
  patientPoints: Array<{ ageYears: number; value: number; date?: string }>,
): Array<GrowthPoint & { patientValue?: number; date?: string }> {
  const base = getWhoCurve(metric, gender).map((pt) => ({ ...pt } as GrowthPoint & { patientValue?: number; date?: string }));
  for (const pp of patientPoints) {
    if (!Number.isFinite(pp.ageYears) || !Number.isFinite(pp.value) || pp.value <= 0) continue;
    const ref = interpolateGrowthPoint(getWhoCurve(metric, gender), pp.ageYears);
    const roundedAge = +pp.ageYears.toFixed(1);
    const existing = base.find((b) => Math.abs(b.ageYears - roundedAge) < 0.15);
    if (existing) {
      existing.patientValue = +pp.value.toFixed(2);
      existing.date = pp.date;
    } else {
      base.push({ ...ref, ageYears: roundedAge, patientValue: +pp.value.toFixed(2), date: pp.date });
    }
  }
  return base.sort((a, b) => a.ageYears - b.ageYears);
}
