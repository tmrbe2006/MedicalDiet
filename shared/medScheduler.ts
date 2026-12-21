/**
 * Phase 2: Daily Medication & Supplement Timing Scheduler
 * Auto-slots medications & supplements to prevent clinically important absorption conflicts.
 */

export type TimingSlot = 'fasting' | 'breakfast' | 'lunch' | 'dinner' | 'bedtime';

export interface SchedulableItem {
  name: string;
  dose?: string;
  kind: 'medication' | 'supplement';
}

export interface ScheduledEntry extends SchedulableItem {
  slot: TimingSlot;
  reasonAr: string;
  reasonEn: string;
}

export interface TimingConflictAlert {
  severity: 'high' | 'moderate';
  messageAr: string;
  messageEn: string;
}

export function buildDailyMedSchedule(items: SchedulableItem[]): {
  schedule: ScheduledEntry[];
  conflicts: TimingConflictAlert[];
} {
  const schedule: ScheduledEntry[] = [];
  const lowerNames = items.map((i) => i.name.toLowerCase());

  const hasIron = lowerNames.some((n) => n.includes('iron') || n.includes('حديد') || n.includes('ferrous') || n.includes('ferritin'));
  const hasCalcium = lowerNames.some((n) => n.includes('calcium') || n.includes('كالسيوم') || n.includes('calc'));
  const hasThyroid = lowerNames.some((n) => n.includes('levothyroxine') || n.includes('thyrox') || n.includes('eltroxin') || n.includes('euthyrox') || n.includes('غدة'));

  for (const item of items) {
    const n = item.name.toLowerCase();
    if (n.includes('levothyroxine') || n.includes('thyrox') || n.includes('eltroxin') || n.includes('euthyrox') || n.includes('غدة')) {
      schedule.push({
        ...item,
        slot: 'fasting',
        reasonAr: 'على الريق قبل الإفطار بـ 30–60 دقيقة وبعيداً عن الحديد والكالسيوم 4 ساعات',
        reasonEn: 'Empty stomach 30–60 min pre-breakfast; separate 4h from iron/calcium',
      });
    } else if (n.includes('omeprazole') || n.includes('pantoprazole') || n.includes('esomeprazole') || n.includes('ppi') || n.includes('معدة')) {
      schedule.push({
        ...item,
        slot: 'fasting',
        reasonAr: 'قبل الأكل بـ 30 دقيقة لأفضل فعالية',
        reasonEn: '30 min before first meal for optimal efficacy',
      });
    } else if (n.includes('iron') || n.includes('حديد') || n.includes('ferrous')) {
      schedule.push({
        ...item,
        slot: 'breakfast',
        reasonAr: 'يُفضل مع مصدر فيتامين C وبعيداً عن الحليب والقهوة والشاي والكالسيوم بساعتين',
        reasonEn: 'Take with vitamin C; separate 2h from dairy, coffee, tea, or calcium',
      });
    } else if (n.includes('magnesium') || n.includes('مغنيسيوم') || n.includes('melatonin') || n.includes('ميلاتونين')) {
      schedule.push({
        ...item,
        slot: 'bedtime',
        reasonAr: 'يدعم الاسترخاء وجودة النوم ويقلل الانزعاج الهضمي',
        reasonEn: 'Supports relaxation and sleep quality',
      });
    } else if (n.includes('statin') || n.includes('simvastatin') || n.includes('atorvastatin') || n.includes('rosuvastatin') || n.includes('كوليسترول')) {
      schedule.push({
        ...item,
        slot: 'dinner',
        reasonAr: 'يُفضل مساءً/مع العشاء لدعم فعالية خفض الكوليسترول الليلي',
        reasonEn: 'Evening dosing aligns with peak hepatic cholesterol synthesis',
      });
    } else if (n.includes('calcium') || n.includes('كالسيوم')) {
      schedule.push({
        ...item,
        slot: hasIron ? 'dinner' : 'lunch',
        reasonAr: hasIron ? 'مفصول عن الحديد لمنع تنافس الامتصاص' : 'مع وجبة لتحسين الامتصاص (كربونات)',
        reasonEn: hasIron ? 'Separated from iron to prevent absorption competition' : 'Take with meals to enhance absorption',
      });
    } else if (
      n.includes('vitamin d') || n.includes('vit d') || n.includes('فيتامين د') ||
      n.includes('omega') || n.includes('أوميجا') || n.includes('fish oil') ||
      n.includes('vitamin e') || n.includes('vitamin a') || n.includes('vitamin k') ||
      n.includes('coq10')
    ) {
      schedule.push({
        ...item,
        slot: 'lunch',
        reasonAr: 'ذائب في الدهون — يُؤخذ مع أكبر وجبة تحتوي على دهون صحية',
        reasonEn: 'Fat-soluble — take with a main meal containing healthy fats',
      });
    } else if (n.includes('metformin') || n.includes('ميتفورمين') || n.includes('glucophage') || n.includes('سيدوفاج')) {
      schedule.push({
        ...item,
        slot: 'dinner',
        reasonAr: 'مع الطعام لتقليل اضطرابات المعدة وتابِع فيتامين B12 دورياً',
        reasonEn: 'Take with food to minimize GI upset; monitor B12 periodically',
      });
    } else if (n.includes('b12') || n.includes('ب12') || n.includes('vitamin c') || n.includes('فيتامين c') || n.includes('multivit') || n.includes('ملتي')) {
      schedule.push({
        ...item,
        slot: 'breakfast',
        reasonAr: 'في الصباح لدعم الطاقة وتجنب الأرق',
        reasonEn: 'Morning dosing supports energy and avoids sleep disruption',
      });
    } else if (n.includes('zinc') || n.includes('زنك')) {
      schedule.push({
        ...item,
        slot: 'dinner',
        reasonAr: 'مع وجبة خفيفة لتقليل الغثيان وبعيداً عن الحديد والكالسيوم',
        reasonEn: 'Take with food to prevent nausea; separate from iron/calcium',
      });
    } else {
      schedule.push({
        ...item,
        slot: 'lunch',
        reasonAr: 'موعد افتراضي مع الوجبة — اتبع إرشاد الطبيب أو الصيدلي',
        reasonEn: 'Default meal-time slot — follow prescriber directions',
      });
    }
  }

  const conflicts: TimingConflictAlert[] = [];
  if (hasThyroid && (hasIron || hasCalcium)) {
    conflicts.push({
      severity: 'high',
      messageAr: 'تنبيه مهم: افصل دواء الغدة الدرقية عن الحديد والكالسيوم بـ 4 ساعات على الأقل.',
      messageEn: 'Important: Separate thyroid medication from iron and calcium by at least 4 hours.',
    });
  }
  if (hasIron && hasCalcium) {
    conflicts.push({
      severity: 'moderate',
      messageAr: 'الحديد والكالسيوم يتنافسان على الامتصاص — تم فصلهما تلقائياً بين الإفطار والعشاء.',
      messageEn: 'Iron and calcium compete for absorption — separated automatically.',
    });
  }

  return { schedule, conflicts };
}
