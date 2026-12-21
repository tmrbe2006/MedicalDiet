/**
 * Phase 5: Sleep Quality & PSS-4 Perceived Stress Scoring Engine
 * Links sleep debt and chronic stress to cortisol, hunger hormones (ghrelin/leptin), and weight plateaus.
 */

export interface SleepStressResult {
  pss4Score: number; // 0..16
  stressLevel: 'low' | 'moderate' | 'high';
  stressLabelAr: string;
  stressLabelEn: string;
  sleepScore: number; // 0..100
  sleepStatusAr: string;
  sleepStatusEn: string;
  riskTagAr: string;
  riskTagEn: string;
  recommendationsAr: string[];
  recommendationsEn: string[];
}

export function evaluateSleepAndStress(params: {
  sleepHours: number;
  sleepQuality1To5: number;
  wakeUpsPerNight: number;
  /** PSS-4 items (0=never .. 4=very often). Items 2 & 3 are reverse-scored per Cohen et al. */
  pssQ1UnableControl: number;
  pssQ2ConfidentHandle: number;
  pssQ3ThingsGoingWay: number;
  pssQ4DifficultiesPiling: number;
}): SleepStressResult {
  const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n)));
  const q1 = clamp(params.pssQ1UnableControl, 0, 4);
  const q2Rev = 4 - clamp(params.pssQ2ConfidentHandle, 0, 4);
  const q3Rev = 4 - clamp(params.pssQ3ThingsGoingWay, 0, 4);
  const q4 = clamp(params.pssQ4DifficultiesPiling, 0, 4);
  const pss4Score = q1 + q2Rev + q3Rev + q4;

  const stressLevel: 'low' | 'moderate' | 'high' =
    pss4Score >= 9 ? 'high' : pss4Score >= 5 ? 'moderate' : 'low';
  const stressLabelAr = stressLevel === 'high' ? 'توتر مرتفع' : stressLevel === 'moderate' ? 'توتر متوسط' : 'توتر منخفض';
  const stressLabelEn = stressLevel === 'high' ? 'High Stress' : stressLevel === 'moderate' ? 'Moderate Stress' : 'Low Stress';

  const hours = Math.max(2, Math.min(14, Number(params.sleepHours || 7)));
  const quality = clamp(params.sleepQuality1To5, 1, 5);
  const wakes = Math.max(0, Math.min(10, Math.round(params.wakeUpsPerNight || 0)));

  let sleepScore = 40;
  if (hours >= 7 && hours <= 9) sleepScore += 30;
  else if (hours >= 6 && hours < 7) sleepScore += 18;
  else if (hours > 9) sleepScore += 20;
  else sleepScore += 5;

  sleepScore += (quality - 1) * 7.5;
  sleepScore -= Math.min(20, wakes * 6);
  sleepScore = Math.max(0, Math.min(100, Math.round(sleepScore)));

  const sleepStatusAr = sleepScore >= 75 ? 'جودة نوم ممتازة' : sleepScore >= 50 ? 'نوم يحتاج تحسيناً' : 'حرمان نوم واضح';
  const sleepStatusEn = sleepScore >= 75 ? 'Restorative Sleep' : sleepScore >= 50 ? 'Suboptimal Sleep' : 'Clear Sleep Debt';

  const highRisk = sleepScore < 55 || stressLevel === 'high';
  const riskTagAr = highRisk
    ? 'تأثير مرتفع محتمل على الكورتيزول والشهية وثبات الوزن'
    : sleepScore < 75 || stressLevel === 'moderate'
      ? 'تأثير متوسط — قد يرفع الرغبة في السكريات ليلاً'
      : 'دعم ممتاز لحرق الدهون والحفاظ على الكتلة العضلية';
  const riskTagEn = highRisk
    ? 'High risk of cortisol-driven cravings, fluid retention & weight plateau'
    : sleepScore < 75 || stressLevel === 'moderate'
      ? 'Moderate risk — may increase evening sweet cravings'
      : 'Optimal recovery supporting fat loss and lean mass retention';

  const recommendationsAr: string[] = [];
  const recommendationsEn: string[] = [];
  if (hours < 7) {
    recommendationsAr.push('ارفع مدة النوم تدريجياً إلى 7–8 ساعات؛ قلة النوم ترفع الجريلين (هرمون الجوع) وتقلل الليبتين.');
    recommendationsEn.push('Extend sleep toward 7–8h; short sleep elevates ghrelin (hunger) and suppresses leptin (satiety).');
  }
  if (stressLevel !== 'low') {
    recommendationsAr.push('مارس تنفساً بطيئاً 4-7-8 أو مشياً خفيفاً 20 دقيقة يومياً وتجنب العجز الحاد في السعرات وقت التوتر.');
    recommendationsEn.push('Add 4-7-8 breathing or a 20-min walk daily; avoid aggressive calorie deficits during peak stress.');
  }
  if (wakes >= 2) {
    recommendationsAr.push('خفف السوائل الثقيلة والكافيين بعد الساعة 2 ظهراً، وفكّر في تقييم انقطاع التنفس النومي عند الشخير.');
    recommendationsEn.push('Taper evening fluids & caffeine after 2 PM; screen for sleep apnea if snoring is present.');
  }
  if (recommendationsAr.length === 0) {
    recommendationsAr.push('حافظ على موعد النوم والاستيقاظ الثابت وتناول وجبة العشاء قبل النوم بـ 2–3 ساعات.');
    recommendationsEn.push('Maintain consistent bed/wake times and finish dinner 2–3 hours before sleep.');
  }

  return {
    pss4Score,
    stressLevel,
    stressLabelAr,
    stressLabelEn,
    sleepScore,
    sleepStatusAr,
    sleepStatusEn,
    riskTagAr,
    riskTagEn,
    recommendationsAr,
    recommendationsEn,
  };
}
