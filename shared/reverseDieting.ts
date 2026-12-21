/**
 * Phase 1: Progressive Reverse Dieting & Weight Maintenance Planner
 * Steps calories up gradually (50–150 kcal/week) from deficit to target maintenance.
 */

export interface ReverseDietWeek {
  week: number;
  targetKcal: number;
  addedKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  phaseAr: string;
  phaseEn: string;
}

export function buildReverseDietPlan(params: {
  startKcal: number;
  maintenanceKcal: number;
  weeklyStepKcal: number;
  weightKg: number;
  maxWeeks?: number;
}): ReverseDietWeek[] {
  const start = Math.max(1000, Math.round(params.startKcal || 1400));
  const target = Math.max(start, Math.round(params.maintenanceKcal || 2000));
  const step = Math.max(25, Math.min(250, Math.round(params.weeklyStepKcal || 100)));
  const weight = Math.max(30, Number(params.weightKg || 70));
  const maxW = Math.max(4, Math.min(16, Math.round(params.maxWeeks || 12)));

  // Keep protein high during reverse diet to protect lean mass (~1.8 g/kg, capped 25-35% kcal)
  const rawProtG = Math.round(weight * 1.8);
  const rows: ReverseDietWeek[] = [];
  let current = start;

  for (let w = 1; w <= maxW; w++) {
    const next = w === 1 ? start : Math.min(target, current + step);
    const added = next - start;
    current = next;

    const proteinG = Math.max(60, Math.min(Math.round((current * 0.32) / 4), rawProtG));
    const fatG = Math.max(35, Math.round((current * 0.28) / 9));
    const remKcal = Math.max(0, current - proteinG * 4 - fatG * 9);
    const carbsG = Math.round(remKcal / 4);

    const atMaint = current >= target;
    rows.push({
      week: w,
      targetKcal: current,
      addedKcal: added,
      proteinG,
      carbsG,
      fatG,
      phaseAr: atMaint ? 'تثبيت كامل' : w === 1 ? 'بداية الانتقال' : 'رفع تدريجي',
      phaseEn: atMaint ? 'Full Maintenance' : w === 1 ? 'Transition Start' : 'Gradual Ramp',
    });

    if (atMaint && w >= Math.min(8, maxW)) break;
  }

  return rows;
}
