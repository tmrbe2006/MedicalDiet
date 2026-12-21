/**
 * Independent Scientific Validation Test Suite
 * Verifies exact unit conversions, anthropometry, all 8 energy equations,
 * macronutrient reconciliation, and clinical safety gates against manually derived reference values.
 * Run: npm run test:science
 */
import {
  kgToLb, lbToKg, cmToIn, inToCm, kcalToKj, kjToKcal,
  calculateAnthropometry,
  calculateEnergyEquation,
  calculateMacronutrients,
  evaluateClinicalSafety,
  round,
} from '../shared/clinicalEngine.ts';
import { calculateExchangeTotals } from '../shared/exchangeSystem.ts';
import { detectDrugNutrientInteractions } from '../shared/medications.ts';
import { buildReverseDietPlan } from '../shared/reverseDieting.ts';
import { buildDailyMedSchedule } from '../shared/medScheduler.ts';
import { buildFastingSchedule } from '../shared/fastingPlanner.ts';
import { calculateHydrationNeeds } from '../shared/hydrationEngine.ts';
import { DINING_OUT_SWAPS } from '../shared/diningOutGuide.ts';
import { buildTravelNutritionPlan } from '../shared/travelGuide.ts';
import { ALLERGY_SWAPS, ALLERGEN_LABELS } from '../shared/allergySwaps.ts';
import { buildShiftNutritionPlan } from '../shared/shiftWorkPlanner.ts';
import { evaluateSleepAndStress } from '../shared/sleepStress.ts';
import { scaleRecipe } from '../shared/recipeScaler.ts';
import { buildWorkoutFuelingPlan } from '../shared/workoutFueling.ts';
import {
  calculateNrs2002,
  calculateMust,
  calculateMnaSf,
  evaluateGlim,
  assessRefeedingRisk,
  calculateEnteralRegimen,
  calculateParenteralNutrition,
} from '../shared/clinicalCare.ts';
import {
  calculateInsulinPlan,
  calculateGlycemicLoad,
  analyzeBloodGlucoseReadings,
  calculateFib4,
  calculateChildPugh,
  calculateMeld,
  calculateSampsonLdl,
  calculateGanzoniIronDeficit,
  calculateDialysisTargets,
} from '../shared/clinicalPhase2.ts';
import {
  calculateAmputationAdjustedWeight,
  calculateDryWeight,
  calculatePregnancyGainTarget,
  estimateHeightChumlea,
  calculateBurnsTargets,
  calculateNitrogenBalance,
  simulateWeightTrajectory,
  CLINICAL_FOOD_FLAGS,
} from '../shared/clinicalPhase3.ts';
import {
  calculateEnergyAvailability,
  calculateSweatRate,
  calculateJacksonPollock3Site,
  calculateCatchUpGrowth,
  evaluatePediatricMuac,
  calculatePediatricFluid,
  calculateInfantFormula,
} from '../shared/clinicalPhase4.ts';
import {
  calculateCardioMetabolic,
  MEDAS_QUESTIONS,
  scoreMedas,
  calculateBariatricOutcomes,
  calculatePgSgaShort,
  splitFastingDay,
  buildWeeklyGroceryList,
} from '../shared/clinicalPhase5.ts';
import { evaluateWhoPoint, buildWhoOverlaySeries } from '../shared/whoGrowth.ts';
import { EDUCATION_HANDOUTS } from '../shared/educationHandouts.ts';
import { convertLabValue, convertHba1c, checkSupplementUl } from '../shared/labConverters.ts';
import {
  generateAutoWeeklyPlan,
  extractGroceryFromWeeklyPlan,
  BUILTIN_DIET_TEMPLATES,
} from '../shared/weeklyAutoGen.ts';
import { WHATSAPP_TEMPLATES, renderWhatsAppMessage, buildWhatsAppUrl } from '../shared/whatsappTemplates.ts';
import { sumRecallItems, calculateRecallGaps, evaluateFfq } from '../shared/dietaryRecall.ts';
import { checkFoodSafety } from '../shared/mealSafety.ts';
import { parseCsvRows, sanitizeCsvCell } from '../shared/csvHelper.ts';

export interface ScientificTestCase {
  id: string;
  category: string;
  name: string;
  equation: string;
  expected: string;
  actual: string;
  passed: boolean;
  tolerance: string;
}

function approx(actual: number | null, expected: number, tol: number): boolean {
  if (actual === null) return false;
  return Math.abs(actual - expected) <= tol;
}

export function runAllScientificTests(): ScientificTestCase[] {
  const cases: ScientificTestCase[] = [];

  // 1. Unit Conversions
  const lb = round(kgToLb(70), 2);
  cases.push({
    id: 'CONV-01', category: 'Unit Conversion', name: '70 kg to lb',
    equation: '70 × 2.2046226218', expected: '154.32 lb', actual: `${lb} lb`,
    passed: approx(lb, 154.32, 0.05), tolerance: '±0.05',
  });
  const backKg = round(lbToKg(154.3236), 2);
  cases.push({
    id: 'CONV-02', category: 'Unit Conversion', name: '154.3236 lb to kg',
    equation: '154.3236 / 2.2046226218', expected: '70.00 kg', actual: `${backKg} kg`,
    passed: approx(backKg, 70, 0.05), tolerance: '±0.05',
  });
  const inches = round(cmToIn(180), 2);
  cases.push({
    id: 'CONV-03', category: 'Unit Conversion', name: '180 cm to inches',
    equation: '180 / 2.54', expected: '70.87 in', actual: `${inches} in`,
    passed: approx(inches, 70.87, 0.05), tolerance: '±0.05',
  });
  const cm = round(inToCm(70), 2);
  cases.push({
    id: 'CONV-04', category: 'Unit Conversion', name: '70 in to cm',
    equation: '70 × 2.54', expected: '177.80 cm', actual: `${cm} cm`,
    passed: approx(cm, 177.8, 0.02), tolerance: '±0.02',
  });
  const kj = round(kcalToKj(2000), 0);
  cases.push({
    id: 'CONV-05', category: 'Unit Conversion', name: '2000 kcal to kJ',
    equation: '2000 × 4.184', expected: '8368 kJ', actual: `${kj} kJ`,
    passed: approx(kj, 8368, 1), tolerance: '±1',
  });
  const kcal = round(kjToKcal(8368), 0);
  cases.push({
    id: 'CONV-06', category: 'Unit Conversion', name: '8368 kJ to kcal',
    equation: '8368 / 4.184', expected: '2000 kcal', actual: `${kcal} kcal`,
    passed: approx(kcal, 2000, 1), tolerance: '±1',
  });

  // 2. Anthropometry (Adult Male: 35y, 180cm, 81kg, waist 90, hip 100, neck 38)
  const anth = calculateAnthropometry({
    gender: 'male', ageYears: 35, heightCm: 180, weightKg: 81,
    waistCm: 90, hipCm: 100, neckCm: 38, previousWeightKg: 90, daysSincePrevious: 63,
  });
  // BMI = 81 / (1.8)^2 = 81 / 3.24 = 25.00
  cases.push({
    id: 'ANT-01', category: 'Anthropometry', name: 'Adult BMI (81 kg, 180 cm)',
    equation: '81 / 1.80²', expected: '25.00 kg/m²', actual: `${anth.bmi.value} kg/m²`,
    passed: approx(anth.bmi.value, 25.0, 0.01), tolerance: '±0.01',
  });
  // IBW Devine male 180cm (70.866 in): 50 + 2.3*(10.866) = 74.99
  cases.push({
    id: 'ANT-02', category: 'Anthropometry', name: 'IBW Devine (Male, 180 cm)',
    equation: '50 + 2.3 × (70.866 − 60)', expected: '74.99 kg', actual: `${anth.ibwDevine.value} kg`,
    passed: approx(anth.ibwDevine.value, 74.99, 0.1), tolerance: '±0.1',
  });
  // WHR = 90 / 100 = 0.90
  cases.push({
    id: 'ANT-03', category: 'Anthropometry', name: 'Waist-to-Hip Ratio',
    equation: '90 / 100', expected: '0.90', actual: `${anth.whr.value}`,
    passed: approx(anth.whr.value, 0.90, 0.01), tolerance: '±0.01',
  });
  // WHtR = 90 / 180 = 0.50
  cases.push({
    id: 'ANT-04', category: 'Anthropometry', name: 'Waist-to-Height Ratio',
    equation: '90 / 180', expected: '0.50', actual: `${anth.whtr.value}`,
    passed: approx(anth.whtr.value, 0.50, 0.01), tolerance: '±0.01',
  });
  // BSA Mosteller = sqrt(180 * 81 / 3600) = sqrt(4.05) = 2.0125
  cases.push({
    id: 'ANT-05', category: 'Anthropometry', name: 'BSA Mosteller (180 cm, 81 kg)',
    equation: '√[(180 × 81)/3600]', expected: '2.01 m²', actual: `${anth.bsaMosteller.value} m²`,
    passed: approx(anth.bsaMosteller.value, 2.01, 0.02), tolerance: '±0.02',
  });
  // Weight change % = (81-90)/90 * 100 = -10.00%
  cases.push({
    id: 'ANT-06', category: 'Anthropometry', name: 'Percent Weight Change',
    equation: '((81−90)/90) × 100', expected: '-10.00%', actual: `${anth.percentWeightChange.value}%`,
    passed: approx(anth.percentWeightChange.value, -10.0, 0.01), tolerance: '±0.01',
  });
  // Weekly rate = (-9 / 63) * 7 = -1.00 kg/week
  cases.push({
    id: 'ANT-07', category: 'Anthropometry', name: 'Weekly Weight Loss Rate',
    equation: '(-9 / 63) × 7', expected: '-1.00 kg/week', actual: `${anth.weightChangeRateWeekly.value} kg/week`,
    passed: approx(anth.weightChangeRateWeekly.value, -1.0, 0.01), tolerance: '±0.01',
  });

  // Pediatric safety check (11 yr old boy must NOT use adult cutoffs)
  const pedAnth = calculateAnthropometry({ gender: 'male', ageYears: 11, heightCm: 145, weightKg: 35.6 });
  cases.push({
    id: 'ANT-08', category: 'Pediatric Safety', name: 'WHO BMI-for-Age Used for Child',
    equation: 'WHO 2007 LMS (Age 11 Boy)', expected: 'isPediatric=true & WHO z-score',
    actual: `isPediatric=${pedAnth.isPediatric}, z=${pedAnth.pediatricGrowth?.zScore}`,
    passed: pedAnth.isPediatric && pedAnth.pediatricGrowth !== null && Math.abs(pedAnth.pediatricGrowth.zScore) < 0.5,
    tolerance: 'Exact flag',
  });

  // 3. Energy Equations (Male 30y, 70kg, 175cm, moderate 1.55, maintain, LBM=56kg)
  const baseEnergy = { gender: 'male' as const, ageYears: 30, weightKg: 70, heightCm: 175, activityKey: 'moderate' as const, goal: 'maintain' as const, leanBodyMassKg: 56 };
  // Mifflin male: 10(70)+6.25(175)-5(30)+5 = 700+1093.75-150+5 = 1648.75
  const mifflin = calculateEnergyEquation('mifflin_st_jeor', baseEnergy);
  cases.push({
    id: 'ENG-01', category: 'Energy', name: 'Mifflin-St Jeor (Male 30y, 70kg, 175cm)',
    equation: '10(70)+6.25(175)−5(30)+5', expected: '1648.8 kcal', actual: `${mifflin.bmr} kcal`,
    passed: approx(mifflin.bmr, 1648.75, 0.2), tolerance: '±0.2',
  });
  // TDEE = 1648.75 * 1.55 = 2555.56
  cases.push({
    id: 'ENG-02', category: 'Energy', name: 'TDEE Moderate Activity (1.55)',
    equation: '1648.75 × 1.55', expected: '2556 kcal', actual: `${mifflin.tdee} kcal`,
    passed: approx(mifflin.tdee, 2556, 2), tolerance: '±2',
  });
  // Mifflin female: 10(60)+6.25(165)-5(30)-161 = 600+1031.25-150-161 = 1320.25
  const mifflinF = calculateEnergyEquation('mifflin_st_jeor', { ...baseEnergy, gender: 'female', weightKg: 60, heightCm: 165 });
  cases.push({
    id: 'ENG-03', category: 'Energy', name: 'Mifflin-St Jeor (Female 30y, 60kg, 165cm)',
    equation: '10(60)+6.25(165)−5(30)−161', expected: '1320.3 kcal', actual: `${mifflinF.bmr} kcal`,
    passed: approx(mifflinF.bmr, 1320.25, 0.2), tolerance: '±0.2',
  });
  // Harris-Benedict Original male: 66.473 + 13.7516(70) + 5.0033(175) - 6.755(30) = 1702.01
  const hbOrig = calculateEnergyEquation('harris_benedict_original', baseEnergy);
  cases.push({
    id: 'ENG-04', category: 'Energy', name: 'Harris-Benedict Original (Male)',
    equation: '66.473+13.7516(70)+5.0033(175)−6.755(30)', expected: '1702.0 kcal', actual: `${hbOrig.bmr} kcal`,
    passed: approx(hbOrig.bmr, 1702.01, 0.5), tolerance: '±0.5',
  });
  // Harris-Benedict Revised male: 88.362 + 13.397(70) + 4.799(175) - 5.677(30) = 1695.67
  const hbRev = calculateEnergyEquation('harris_benedict_revised', baseEnergy);
  cases.push({
    id: 'ENG-05', category: 'Energy', name: 'Revised Harris-Benedict (Male)',
    equation: '88.362+13.397(70)+4.799(175)−5.677(30)', expected: '1695.7 kcal', actual: `${hbRev.bmr} kcal`,
    passed: approx(hbRev.bmr, 1695.67, 0.5), tolerance: '±0.5',
  });
  // WHO/FAO/UNU male age 30 (30-60 bracket): 11.6*70 + 879 = 1691
  const who = calculateEnergyEquation('who_fao_unu', baseEnergy);
  cases.push({
    id: 'ENG-06', category: 'Energy', name: 'WHO/FAO/UNU (Male 30y, 70kg)',
    equation: '11.6(70) + 879', expected: '1691.0 kcal', actual: `${who.bmr} kcal`,
    passed: approx(who.bmr, 1691.0, 0.2), tolerance: '±0.2',
  });
  // Schofield male age 30: 11.472*70 + 873.1 = 1676.14
  const schof = calculateEnergyEquation('schofield', baseEnergy);
  cases.push({
    id: 'ENG-07', category: 'Energy', name: 'Schofield (Male 30y, 70kg)',
    equation: '11.472(70) + 873.1', expected: '1676.1 kcal', actual: `${schof.bmr} kcal`,
    passed: approx(schof.bmr, 1676.14, 0.2), tolerance: '±0.2',
  });
  // Owen male: 879 + 10.2*70 = 1593
  const owen = calculateEnergyEquation('owen', baseEnergy);
  cases.push({
    id: 'ENG-08', category: 'Energy', name: 'Owen Equation (Male 70kg)',
    equation: '879 + 10.2(70)', expected: '1593.0 kcal', actual: `${owen.bmr} kcal`,
    passed: approx(owen.bmr, 1593.0, 0.2), tolerance: '±0.2',
  });
  // Katch-McArdle LBM=56: 370 + 21.6*56 = 1579.6
  const katch = calculateEnergyEquation('katch_mcardle', baseEnergy);
  cases.push({
    id: 'ENG-09', category: 'Energy', name: 'Katch-McArdle (LBM 56 kg)',
    equation: '370 + 21.6(56)', expected: '1579.6 kcal', actual: `${katch.bmr} kcal`,
    passed: approx(katch.bmr, 1579.6, 0.2), tolerance: '±0.2',
  });
  // Cunningham LBM=56: 500 + 22*56 = 1732
  const cunn = calculateEnergyEquation('cunningham', baseEnergy);
  cases.push({
    id: 'ENG-10', category: 'Energy', name: 'Cunningham (LBM 56 kg)',
    equation: '500 + 22(56)', expected: '1732.0 kcal', actual: `${cunn.bmr} kcal`,
    passed: approx(cunn.bmr, 1732.0, 0.2), tolerance: '±0.2',
  });

  // 4. Macronutrients Reconciliation (2000 kcal: 20%P / 50%C / 30%F)
  const mac = calculateMacronutrients({
    targetKcal: 2000, weightKg: 70, ageYears: 30, gender: 'male',
    proteinMode: 'percent', proteinPct: 20, carbsPct: 50, fatPct: 30,
  });
  cases.push({
    id: 'MAC-01', category: 'Macronutrients', name: '2000 kcal Macro Reconciliation',
    equation: 'P(100g×4)+C(250g×4)+F(66.7g×9)', expected: '2000 kcal', actual: `${mac.reconciledKcal} kcal`,
    passed: mac.isReconciled && approx(mac.protein.grams, 100, 0.1) && approx(mac.carbs.grams, 250, 0.1),
    tolerance: '±15 kcal',
  });

  // 5. Food Exchange Totals (2 starch + 2 veg + 1 fruit + 2 lean meat + 1 fat = 160+50+60+110+45 = 425 kcal)
  const ex = calculateExchangeTotals({ starch: 2, vegetable: 2, fruit: 1, meat_lean: 2, fat: 1 });
  cases.push({
    id: 'EXC-01', category: 'Food Exchange', name: 'Exchange Sum Verification',
    equation: '2×80 + 2×25 + 1×60 + 2×55 + 1×45', expected: '425 kcal', actual: `${ex.calories} kcal`,
    passed: ex.calories === 425, tolerance: 'Exact',
  });

  // 6. Safety Gates & Drug-Nutrient Interactions
  const safety = evaluateClinicalSafety({ ageYears: 14, conditions: ['pregnancy'], egfr: 20 });
  cases.push({
    id: 'SAF-01', category: 'Clinical Safety', name: 'High-Risk Auto-Plan Blocker',
    equation: 'Pediatric + Pregnancy + eGFR <30', expected: '≥3 high-risk blockers',
    actual: `${safety.filter((a) => a.blocksAutoPlan).length} blockers`,
    passed: safety.filter((a) => a.blocksAutoPlan).length >= 3, tolerance: 'Exact',
  });
  const ddi = detectDrugNutrientInteractions(['Metformin 1000mg', 'Warfarin 5mg']);
  cases.push({
    id: 'DDI-01', category: 'Drug-Nutrient', name: 'Metformin & Warfarin Alerts',
    equation: 'Keyword match against FDA/ADA table', expected: '2 alerts',
    actual: `${ddi.length} alerts`,
    passed: ddi.length === 2, tolerance: 'Exact',
  });

  // 7. Phase 1 — Screening, GLIM, Refeeding, EN & TPN
  const nrs = calculateNrs2002({
    ageYears: 75, bmi: 19.2, weightLossOver3Mo: true,
    reducedIntakeLastWeek: true, severelyIll: false,
    nutritionScore: 2, diseaseSeverityScore: 2,
  });
  cases.push({
    id: 'NRS-01', category: 'Screening', name: 'NRS-2002 Age≥70 Bonus',
    equation: '2 (Nut) + 2 (Disease) + 1 (Age≥70)', expected: '5 (At Risk)',
    actual: `${nrs.totalScore} (${nrs.atRisk ? 'At Risk' : 'Low'})`,
    passed: nrs.totalScore === 5 && nrs.atRisk, tolerance: 'Exact',
  });

  const must = calculateMust({ bmi: 19.5, unplannedWeightLossPct: 7, acuteDiseaseNoIntake5Days: true });
  cases.push({
    id: 'MUST-01', category: 'Screening', name: 'MUST Total Risk Score',
    equation: '1 (BMI 18.5-20) + 1 (WL 5-10%) + 2 (Acute)', expected: '4 (high)',
    actual: `${must.totalScore} (${must.riskLevel})`,
    passed: must.totalScore === 4 && must.riskLevel === 'high', tolerance: 'Exact',
  });

  const mna = calculateMnaSf({ foodIntake: 1, weightLoss: 2, mobility: 2, stressOrDisease: 2, neuropsych: 2, bmiOrCc: 2 });
  cases.push({
    id: 'MNA-01', category: 'Screening', name: 'MNA-SF Short Form',
    equation: '1+2+2+2+2+2', expected: '11 (at_risk)',
    actual: `${mna.totalScore} (${mna.status})`,
    passed: mna.totalScore === 11 && mna.status === 'at_risk', tolerance: 'Exact',
  });

  const glim = evaluateGlim({
    ageYears: 60, bmi: 18.0, weightLossPct: 6, weightLossWindow: 'within_6m',
    reducedMuscleMass: 'none', reducedIntakeOrAssimilation: true, inflammationBurden: false,
  });
  cases.push({
    id: 'GLIM-01', category: 'Screening', name: 'GLIM Stage 2 Severe',
    equation: 'BMI 18.0 (<18.5) + Reduced Intake', expected: 'stage_2_severe',
    actual: glim.stage,
    passed: glim.diagnosed && glim.stage === 'stage_2_severe', tolerance: 'Exact',
  });

  const refeed = assessRefeedingRisk({
    weightKg: 60, bmi: 15.5, weightLossPct3to6m: 12,
    minimalIntakeDays: 6, lowBaselineElectrolytes: false, alcoholOrMedRisk: false,
  });
  cases.push({
    id: 'REF-01', category: 'Screening', name: 'NICE Refeeding High Risk',
    equation: 'BMI <16 → 10 kcal/kg × 60 kg', expected: 'high (600 kcal/d)',
    actual: `${refeed.riskLevel} (${refeed.day1to2KcalRange[0]} kcal/d)`,
    passed: refeed.riskLevel === 'high' && refeed.day1to2KcalRange[0] === 600, tolerance: 'Exact',
  });

  const en = calculateEnteralRegimen({
    formulaId: 'std_1_0', targetKcal: 1800, targetProteinG: 72,
    targetFluidMl: 2100, mode: 'continuous', hoursPerDay: 24, bolusFeedsPerDay: 5,
  });
  cases.push({
    id: 'EN-01', category: 'EN/PN', name: 'Enteral Water Flush & Protein',
    equation: '1800 mL std 1.0 → 72g P, 1512 mL H2O, 588 mL flush',
    expected: '72 g / 588 mL',
    actual: `${en.deliveredProteinG} g / ${en.recommendedWaterFlushMl} mL`,
    passed: en.deliveredProteinG === 72 && en.recommendedWaterFlushMl === 588, tolerance: 'Exact',
  });

  const pn = calculateParenteralNutrition({
    weightKg: 70, totalVolumeL: 2, dextroseG: 200,
    aminoAcidG: 100, lipidG: 50, infusionHours: 24,
  });
  cases.push({
    id: 'PN-01', category: 'EN/PN', name: 'TPN Total kcal, GIR & Central Route',
    equation: '200×3.4 + 100×4 + 50×10 = 1580; GIR=1.98; Osm=1038',
    expected: '1580 kcal / 1.98 / central',
    actual: `${pn.totalKcal} kcal / ${pn.girMgKgMin} / ${pn.accessRoute}`,
    passed: pn.totalKcal === 1580 && approx(pn.girMgKgMin, 1.98, 0.02) && pn.accessRoute === 'central',
    tolerance: '±0.02 GIR',
  });

  // 8. Phase 2 — Diabetes/Insulin, Liver, Lipids, Iron & Dialysis
  const ins = calculateInsulinPlan({
    weightKg: 70, tddOverride: 50, insulinType: 'rapid',
    mealCarbsG: 60, currentBgMgDl: 220, targetBgMgDl: 120,
  });
  cases.push({
    id: 'INS-01', category: 'Diabetes', name: 'ICR / ISF / Bolus Calculation',
    equation: 'TDD=50 → ICR=10, ISF=36, meal=6U, corr=2.8U',
    expected: '10 / 36 / 8.8 U',
    actual: `${ins.icr} / ${ins.isf} / ${ins.totalSuggestedBolus} U`,
    passed: ins.icr === 10 && ins.isf === 36 && approx(ins.totalSuggestedBolus, 8.8, 0.1), tolerance: '±0.1 U',
  });

  const gl = calculateGlycemicLoad(70, 30);
  cases.push({
    id: 'GL-01', category: 'Diabetes', name: 'Glycemic Load Classification',
    equation: '(70 × 30) / 100', expected: '21 (high)',
    actual: `${gl.gl} (${gl.level})`,
    passed: gl.gl === 21 && gl.level === 'high', tolerance: 'Exact',
  });

  const tir = analyzeBloodGlucoseReadings('60, 100, 150, 200');
  cases.push({
    id: 'TIR-01', category: 'Diabetes', name: 'TIR, TBR, TAR & GMI',
    equation: 'mean=127.5 → TIR=50%, GMI=6.36%',
    expected: '50% / 6.36%',
    actual: `${tir?.tirPct}% / ${tir?.gmiPct}%`,
    passed: Boolean(tir && tir.tirPct === 50 && approx(tir.gmiPct, 6.36, 0.05)), tolerance: '±0.05%',
  });

  const fib4 = calculateFib4(50, 40, 25, 200);
  cases.push({
    id: 'FIB4-01', category: 'Liver', name: 'FIB-4 Fibrosis Index',
    equation: '(50 × 40) / (200 × √25)', expected: '2.00 (indeterminate)',
    actual: `${fib4.score} (${fib4.risk})`,
    passed: approx(fib4.score, 2.0, 0.01) && fib4.risk === 'indeterminate', tolerance: '±0.01',
  });

  const cp = calculateChildPugh({ bilirubinMgDl: 2.5, albuminGDl: 3.0, inr: 1.8, ascites: 'mild', encephalopathy: 'none' });
  cases.push({
    id: 'CP-01', category: 'Liver', name: 'Child-Pugh Class B',
    equation: '2+2+2+2+1', expected: '9 (B)',
    actual: `${cp.score} (${cp.childClass})`,
    passed: cp.score === 9 && cp.childClass === 'B', tolerance: 'Exact',
  });

  const meld = calculateMeld(1.0, 1.0, 1.0, 138, false);
  cases.push({
    id: 'MELD-01', category: 'Liver', name: 'MELD Baseline Floor',
    equation: 'bili=1, INR=1, Cr=1 → 6.43', expected: '6',
    actual: `${meld.meld}`,
    passed: meld.meld === 6, tolerance: 'Exact',
  });

  const samp = calculateSampsonLdl(200, 50, 450);
  cases.push({
    id: 'LIP-01', category: 'Lipids', name: 'Sampson-NIH LDL When TG≥400',
    equation: 'Friedewald=null, Sampson valid >0', expected: 'Friedewald=null, Sampson>0',
    actual: `F=${samp.friedewaldLdl}, S=${samp.sampsonLdl}`,
    passed: samp.friedewaldLdl === null && samp.sampsonLdl > 50 && samp.sampsonLdl < 150, tolerance: 'Range',
  });

  const iron = calculateGanzoniIronDeficit(60, 8, 13);
  cases.push({
    id: 'GAN-01', category: 'Hematology', name: 'Ganzoni Iron Deficit',
    equation: '60 × (13−8) × 2.4 + 500', expected: '1220 mg',
    actual: `${iron.ironDeficitMg} mg`,
    passed: iron.ironDeficitMg === 1220, tolerance: 'Exact',
  });

  const dial = calculateDialysisTargets({ modality: 'hd', weightKg: 70, urineOutputMl: 500, urineUreaNitrogenG24h: 10 });
  cases.push({
    id: 'DIAL-01', category: 'Renal', name: 'HD Targets & nPNA',
    equation: 'fluid=500+750, nPNA=6.25×(10+2.17)/70',
    expected: '1250 mL / 1.09 g/kg',
    actual: `${dial.fluidCapMl} mL / ${dial.nPnaGPerKg} g/kg`,
    passed: dial.fluidCapMl === 1250 && approx(dial.nPnaGPerKg, 1.09, 0.02), tolerance: '±0.02',
  });

  // 9. Phase 3 — Special Cases, Hall Dynamic Model & Clinical Food Flags
  const amp = calculateAmputationAdjustedWeight(84, 170, {
    hand: 0, forearmHand: 0, upperArm: 0, entireArm: 0, foot: 0, belowKnee: 0, entireLeg: 1,
  });
  cases.push({
    id: 'AMP-01', category: 'Special Cases', name: 'Osterkamp Amputation Weight',
    equation: '84 / (1 − 0.16)', expected: '100.0 kg',
    actual: `${amp.adjustedWeightKg} kg`,
    passed: amp.adjustedWeightKg === 100.0, tolerance: 'Exact',
  });

  const dry = calculateDryWeight(80, 'moderate', 'severe');
  cases.push({
    id: 'DRY-01', category: 'Special Cases', name: 'Ascites/Edema Dry Weight',
    equation: '80 − (6.0 + 10.0)', expected: '64.0 kg',
    actual: `${dry.dryWeightKg} kg`,
    passed: dry.dryWeightKg === 64.0, tolerance: 'Exact',
  });

  const preg = calculatePregnancyGainTarget(22, 20, false);
  cases.push({
    id: 'PREG-01', category: 'Special Cases', name: 'IOM Pregnancy Gain (Normal BMI)',
    equation: 'Total 11.5–16.0 kg, T2 +340 kcal', expected: '11.5–16 / +340 kcal',
    actual: `${preg.totalRangeKg[0]}–${preg.totalRangeKg[1]} / +${preg.extraKcalPerDay} kcal`,
    passed: preg.totalRangeKg[0] === 11.5 && preg.totalRangeKg[1] === 16.0 && preg.extraKcalPerDay === 340,
    tolerance: 'Exact',
  });

  const chum = estimateHeightChumlea('male', 70, 50);
  cases.push({
    id: 'CHUM-01', category: 'Special Cases', name: 'Chumlea Knee-Height (Male 70y)',
    equation: '64.19 − 0.04×70 + 2.02×50', expected: '162.4 cm',
    actual: `${chum.heightCm} cm`,
    passed: approx(chum.heightCm, 162.4, 0.1), tolerance: '±0.1 cm',
  });

  const burn = calculateBurnsTargets(70, 30);
  cases.push({
    id: 'BURN-01', category: 'Special Cases', name: 'Parkland & Curreri Burns',
    equation: '4×70×30 = 8400 mL; 25×70 + 40×30 = 2950 kcal', expected: '8400 mL / 2950 kcal',
    actual: `${burn.parklandTotalMl} mL / ${burn.curreriKcal} kcal`,
    passed: burn.parklandTotalMl === 8400 && burn.curreriKcal === 2950, tolerance: 'Exact',
  });

  const nb = calculateNitrogenBalance(100, 10, 4);
  cases.push({
    id: 'NB-01', category: 'Special Cases', name: 'Nitrogen Balance',
    equation: '100/6.25 − (10 + 4)', expected: '2.00 g (equilibrium)',
    actual: `${nb.balance} g (${nb.status})`,
    passed: nb.balance === 2 && nb.status === 'equilibrium', tolerance: 'Exact',
  });

  const hall = simulateWeightTrajectory(90, -500, 52);
  const w52 = hall[hall.length - 1];
  cases.push({
    id: 'HALL-01', category: 'Modeling', name: 'Hall Dynamic vs Linear 3500',
    equation: 'Metabolic adaptation yields smaller loss than linear',
    expected: 'dynamic > linear & dynamic < 90',
    actual: `dyn=${w52.dynamicKg} kg, lin=${w52.naiveLinearKg} kg`,
    passed: w52.dynamicKg < 90 && w52.dynamicKg > w52.naiveLinearKg, tolerance: 'Directional',
  });

  const spin = CLINICAL_FOOD_FLAGS.find((f) => f.id === 'spinach');
  cases.push({
    id: 'FOOD-01', category: 'Food Flags', name: 'PRAL/FODMAP/Oxalate/Purine Table',
    equation: '≥30 foods, spinach alkalizing & high oxalate',
    expected: '≥30, PRAL<0, Ox=high',
    actual: `${CLINICAL_FOOD_FLAGS.length}, PRAL=${spin?.pralMEq100g}, Ox=${spin?.oxalate}`,
    passed: CLINICAL_FOOD_FLAGS.length >= 30 && Boolean(spin && spin.pralMEq100g < 0 && spin.oxalate === 'high'),
    tolerance: 'Exact',
  });

  // 10. Phase 4 — Sports Nutrition, Skinfolds & Pediatrics
  const ea = calculateEnergyAvailability(2000, 600, 50);
  cases.push({
    id: 'EA-01', category: 'Sports', name: 'RED-S Energy Availability',
    equation: '(2000 − 600) / 50', expected: '28.0 (low_reds)',
    actual: `${ea.eaKcalPerKgFfm} (${ea.status})`,
    passed: ea.eaKcalPerKgFfm === 28 && ea.status === 'low_reds', tolerance: 'Exact',
  });

  const sw = calculateSweatRate({
    preWeightKg: 72, postWeightKg: 70.5, fluidConsumedL: 0.5,
    urineOutputL: 0, durationHr: 2, sodiumConcMgPerL: 1000,
  });
  cases.push({
    id: 'SW-01', category: 'Sports', name: 'Sweat Rate & 150% Rehydration',
    equation: 'loss=2L, rate=1 L/hr, 150%=3L, Na=2000mg',
    expected: '1.0 / 3.0 / 2000',
    actual: `${sw.sweatRateLPerHr} / ${sw.rehydration150L} / ${sw.sodiumLossMg}`,
    passed: sw.sweatRateLPerHr === 1 && sw.rehydration150L === 3 && sw.sodiumLossMg === 2000, tolerance: 'Exact',
  });

  const jp = calculateJacksonPollock3Site({
    gender: 'male', ageYears: 30, weightKg: 80, site1Mm: 12, site2Mm: 18, site3Mm: 15,
  });
  cases.push({
    id: 'JP3-01', category: 'Sports', name: 'Jackson-Pollock 3-Site %BF',
    equation: 'Male 30y, sum=45mm → Siri %BF', expected: '10–18% & FM+LBM=80',
    actual: `${jp.bodyFatPct}% (${jp.fatMassKg}+${jp.leanMassKg})`,
    passed: jp.bodyFatPct >= 10 && jp.bodyFatPct <= 18 && approx(jp.fatMassKg + jp.leanMassKg, 80, 0.2), tolerance: '±0.2 kg',
  });

  const cu = calculateCatchUpGrowth({
    actualWeightKg: 10, idealWeightForHeightAgeKg: 12,
    driKcalForHeightAge: 90, driProteinForHeightAgeGKg: 1.2,
  });
  cases.push({
    id: 'CU-01', category: 'Pediatrics', name: 'Catch-Up Growth kcal',
    equation: '(90 × 12) / 10', expected: '108 kcal/kg (1080)',
    actual: `${cu.kcalPerKg} kcal/kg (${cu.totalKcal})`,
    passed: cu.kcalPerKg === 108 && cu.totalKcal === 1080, tolerance: 'Exact',
  });

  cases.push({
    id: 'MUAC-01', category: 'Pediatrics', name: 'WHO MUAC Classification',
    equation: '11.0=SAM, 12.0=MAM, 13.5=normal', expected: 'sam / mam / normal',
    actual: `${evaluatePediatricMuac(11.0).status} / ${evaluatePediatricMuac(12.0).status} / ${evaluatePediatricMuac(13.5).status}`,
    passed:
      evaluatePediatricMuac(11.0).status === 'sam' &&
      evaluatePediatricMuac(12.0).status === 'mam' &&
      evaluatePediatricMuac(13.5).status === 'normal',
    tolerance: 'Exact',
  });

  const pfl = calculatePediatricFluid(15, 5);
  cases.push({
    id: 'PFL-01', category: 'Pediatrics', name: 'Holliday-Segar + 5% Dehydration',
    equation: '1250 maint + 750 deficit = 2000 mL', expected: '2000 mL',
    actual: `${pfl.total24hMl} mL`,
    passed: pfl.maintenanceMl === 1250 && pfl.deficitMl === 750 && pfl.total24hMl === 2000, tolerance: 'Exact',
  });

  const inf = calculateInfantFormula({
    weightKg: 5, targetKcalPerKg: 100, concentrationKcalPerOz: 20, feedsPerDay: 8,
  });
  cases.push({
    id: 'INF-01', category: 'Pediatrics', name: 'Infant Formula Volume',
    equation: '500 kcal / 0.676 kcal/mL ≈ 739 mL/d', expected: '739 mL (adequate)',
    actual: `${inf.totalVolumeMl} mL (${inf.fluidAdequate})`,
    passed: approx(inf.totalVolumeMl, 739, 5) && inf.fluidAdequate, tolerance: '±5 mL',
  });

  // 11. Phase 5 — Cardio, MEDAS-14, Bariatrics, Oncology, Fasting & Grocery
  const cardio = calculateCardioMetabolic({
    gender: 'male', waistCm: 100, bmi: 30, tgMgDl: 177.14, hdlMgDl: 38.67,
    astUL: 20, altUL: 40, hasDiabetes: true,
  });
  cases.push({
    id: 'CM-01', category: 'Cardio', name: 'LAP, HSI & De Ritis Indices',
    equation: 'LAP=(100−65)×2=70; HSI=8×2+30+2=48; DeRitis=0.5',
    expected: '70 / 48 / 0.5',
    actual: `${cardio.lap} / ${cardio.hsi} / ${cardio.deRitis}`,
    passed: approx(cardio.lap, 70, 0.5) && approx(cardio.hsi, 48, 0.5) && approx(cardio.deRitis, 0.5, 0.01),
    tolerance: '±0.5',
  });

  const medAns: Record<string, boolean> = {};
  MEDAS_QUESTIONS.slice(0, 10).forEach((q) => { medAns[q.id] = true; });
  const medas = scoreMedas(medAns);
  cases.push({
    id: 'MED-01', category: 'Cardio', name: 'MEDAS-14 High Adherence',
    equation: '10/14 positive items', expected: '10 (high)',
    actual: `${medas.score} (${medas.level})`,
    passed: medas.score === 10 && medas.level === 'high', tolerance: 'Exact',
  });

  const bar = calculateBariatricOutcomes(120, 84, 60);
  cases.push({
    id: 'BAR-01', category: 'Bariatrics', name: '%TWL & %EWL Outcomes',
    equation: '36/120=30% TWL; 36/60=60% EWL', expected: '30% / 60%',
    actual: `${bar.twlPct}% / ${bar.ewlPct}%`,
    passed: bar.twlPct === 30 && bar.ewlPct === 60 && bar.success, tolerance: 'Exact',
  });

  const pg = calculatePgSgaShort({ weightLossScore: 3, intakeScore: 2, symptomCount: 3, activityScore: 2, weightKg: 70 });
  cases.push({
    id: 'ONC-01', category: 'Oncology', name: 'PG-SGA Critical Triage',
    equation: '3+2+3+2=10 → critical; 25–30 kcal/kg', expected: '10 (critical) / 1750–2100',
    actual: `${pg.total} (${pg.triage}) / ${pg.kcalTarget[0]}–${pg.kcalTarget[1]}`,
    passed: pg.total === 10 && pg.triage === 'critical' && pg.kcalTarget[0] === 1750, tolerance: 'Exact',
  });

  const fast = splitFastingDay({ mode: 'ramadan', targetKcal: 2000, targetProteinG: 100, targetFluidMl: 2400 });
  const fastSum = fast.meals.reduce((s, m) => s + m.kcal, 0);
  cases.push({
    id: 'FAST-01', category: 'Practice', name: 'Ramadan Calorie Reconciliation',
    equation: '10% + 40% + 20% + 30% = 2000 kcal', expected: '2000 kcal',
    actual: `${fastSum} kcal`,
    passed: fastSum === 2000, tolerance: 'Exact',
  });

  const groc = buildWeeklyGroceryList(1800, 7);
  cases.push({
    id: 'GROC-01', category: 'Practice', name: 'Weekly Grocery Generator',
    equation: 'Categorized departments ≥10 items', expected: '≥10 items',
    actual: `${groc.length} items`,
    passed: groc.length >= 10, tolerance: 'Exact',
  });

  // 12. Phases A–E Extended Modules (WHO Curves, Recall/FFQ, Meal Safety, CSV Safety)
  const whoNorm = evaluateWhoPoint('bmi', 'male', 5, 15.2);
  const whoSeries = buildWhoOverlaySeries('bmi', 'male', [{ ageYears: 5, value: 15.2 }]);
  cases.push({
    id: 'WHO-01', category: 'Pediatrics', name: 'WHO BMI-for-Age P50 Curve',
    equation: 'Boy age 5y, BMI 15.2 ≈ Z=0 (normal)', expected: 'Z≈0 & overlay≥10',
    actual: `Z=${whoNorm.approxZ} / pts=${whoSeries.length}`,
    passed: approx(whoNorm.approxZ, 0, 0.1) && whoSeries.length >= 10, tolerance: '±0.1 SD',
  });

  const recTotals = sumRecallItems([
    { uid: '1', mealSlot: 'breakfast', foodCode: 'F1', nameAr: 'بيض', nameEn: 'Egg', quantityG: 100, calories: 155, protein: 13, carbs: 1.1, fat: 11, fiber: 0, sodium: 124, potassium: 126, calcium: 50, iron: 1.2 },
    { uid: '2', mealSlot: 'lunch', foodCode: 'F2', nameAr: 'دجاج', nameEn: 'Chicken', quantityG: 200, calories: 330, protein: 62, carbs: 0, fat: 7.2, fiber: 0, sodium: 148, potassium: 512, calcium: 30, iron: 2.0 },
  ]);
  const recGaps = calculateRecallGaps(recTotals, { calories: 1800, proteinG: 75, carbsG: 200, fatG: 60, fiberG: 28, sodiumMg: 2300, potassiumMg: 3400, calciumMg: 1000, ironMg: 14 });
  cases.push({
    id: 'REC-01', category: 'DietaryRecall', name: '24h Recall Sum & Protein Gap',
    equation: '155+330=485 kcal; 13+62=75g (100%)', expected: '485 kcal / 100% P',
    actual: `${recTotals.calories} kcal / ${recGaps.find((g) => g.key === 'proteinG')?.pctOfTarget}% P`,
    passed: recTotals.calories === 485 && recGaps.find((g) => g.key === 'proteinG')?.pctOfTarget === 100, tolerance: 'Exact',
  });

  const ffqHigh = evaluateFfq({
    vegetables: 'multi_daily', fruits: 'daily', legumes: 'daily', whole_grains: 'daily',
    fish: 'weekly_3_5', olive_nuts: 'daily', dairy: 'daily',
    red_processed_meat: 'never', sugary_drinks: 'never', ultra_processed: 'never',
  });
  cases.push({
    id: 'FFQ-01', category: 'DietaryRecall', name: 'FFQ Diet Quality Scoring',
    equation: 'High protective + zero ultra-processed', expected: '≥72% (emerald)',
    actual: `${ffqHigh.score}% (${ffqHigh.tone})`,
    passed: ffqHigh.score >= 72 && ffqHigh.tone === 'emerald', tolerance: 'Exact',
  });

  const safetyWarn = checkFoodSafety(
    { nameAr: 'سبانخ مطبوخة', nameEn: 'Cooked Spinach', allergens: [], sodium: 70, potassium: 466 },
    { allergiesText: 'peanut', diseasesText: 'CKD, renal stones', medicationNames: ['Warfarin 5mg'] },
  );
  cases.push({
    id: 'SAFE-01', category: 'MealSafety', name: 'Multi-Rule Drug/CKD/Oxalate Scan',
    equation: 'Spinach + Warfarin + CKD + Stones', expected: '≥3 warnings',
    actual: `${safetyWarn.length} warnings`,
    passed: safetyWarn.length >= 3, tolerance: 'Exact',
  });

  const safeCell = sanitizeCsvCell('=CMD("calc")');
  const parsedCsv = parseCsvRows('name,val\n"Test, Item",42.5\n');
  cases.push({
    id: 'CSV-01', category: 'ImportExport', name: 'CSV Parsing & Formula Sanitization',
    equation: 'Leading = neutralized with quote; quoted comma parsed', expected: `"'=CMD... & 1 row`,
    actual: `${safeCell.slice(0, 3)} & rows=${parsedCsv.rows.length}`,
    passed: (safeCell.startsWith("'") || safeCell.startsWith('"\'')) && parsedCsv.rows.length === 1 && parsedCsv.rows[0].name === 'Test, Item', tolerance: 'Exact',
  });

  // 13. Phases 1–7 New Modules (Education Leaflets, Lab Converters, HbA1c, Supplement UL)
  cases.push({
    id: 'EDU-01', category: 'Education', name: '8 Clinical Education Handouts Completeness',
    equation: '8 bilingual condition leaflets with tips & red flags', expected: '8 leaflets',
    actual: `${EDUCATION_HANDOUTS.length} leaflets`,
    passed:
      EDUCATION_HANDOUTS.length === 8 &&
      EDUCATION_HANDOUTS.every((h) => h.eatFreelyAr.length > 0 && h.limitAvoidAr.length > 0 && h.redFlagsAr.length > 0),
    tolerance: 'Exact',
  });

  const glucMmol = convertLabValue('glucose', 126, 'toSi');
  const glucBack = convertLabValue('glucose', glucMmol, 'toConv');
  cases.push({
    id: 'LAB-01', category: 'LabTools', name: 'Glucose mg/dL ↔ mmol/L Bidirectional',
    equation: '126 mg/dL × 0.0555 ≈ 7.0 mmol/L → 126 mg/dL', expected: '6.99 / 126',
    actual: `${glucMmol} / ${glucBack}`,
    passed: approx(glucMmol, 6.99, 0.05) && approx(glucBack, 126, 2),
    tolerance: '±0.05',
  });

  const a1cMmol = convertHba1c(6.5, 'pctToMmol');
  const a1cBack = convertHba1c(a1cMmol, 'mmolToPct');
  cases.push({
    id: 'A1C-01', category: 'LabTools', name: 'HbA1c NGSP % ↔ IFCC mmol/mol',
    equation: '6.5% → 48 mmol/mol → 6.5%', expected: '48 / 6.5%',
    actual: `${a1cMmol} / ${a1cBack}%`,
    passed: a1cMmol === 48 && approx(a1cBack, 6.5, 0.1),
    tolerance: '±0.1%',
  });

  const ulSafe = checkSupplementUl('vit_d', 2000);
  const ulExceed = checkSupplementUl('zinc', 60);
  cases.push({
    id: 'UL-01', category: 'LabTools', name: 'Supplement Tolerable Upper Limit (UL)',
    equation: 'Vit D 2000 IU = safe (50%); Zinc 60 mg = exceeds (150%)', expected: 'safe / exceeds',
    actual: `${ulSafe.status} (${ulSafe.pctOfUl}%) / ${ulExceed.status} (${ulExceed.pctOfUl}%)`,
    passed: ulSafe.status === 'safe' && ulSafe.pctOfUl === 50 && ulExceed.status === 'exceeds' && ulExceed.pctOfUl === 150,
    tolerance: 'Exact',
  });

  // 14. Auto-Weekly Plan, Grocery Aggregator, Templates & WhatsApp
  const autoWeek = generateAutoWeeklyPlan({ targetKcal: 1800, allergiesText: 'peanut, shellfish' });
  const day0Kcal = [...autoWeek[0].breakfast, ...autoWeek[0].lunch, ...autoWeek[0].dinner, ...autoWeek[0].snack].reduce((s, x) => s + x.kcal, 0);
  cases.push({
    id: 'WMP-01', category: 'WeeklyPlanner', name: '7-Day Auto-Generator Target Accuracy',
    equation: '7 days generated, day-1 kcal ≈ 1800 (±250)', expected: '7 days / ~1800 kcal',
    actual: `${autoWeek.length} days / ${day0Kcal} kcal`,
    passed: autoWeek.length === 7 && Math.abs(day0Kcal - 1800) <= 250,
    tolerance: '±250 kcal',
  });

  const aggGroc = extractGroceryFromWeeklyPlan(autoWeek, 'ar');
  cases.push({
    id: 'WMP-02', category: 'WeeklyPlanner', name: 'Grocery List Extracted from 7-Day Plan',
    equation: 'Unique aggregated items ≥ 8 with positive grams', expected: '≥8 items',
    actual: `${aggGroc.length} items`,
    passed: aggGroc.length >= 8 && aggGroc.every((g) => g.totalGrams > 0 && g.occurrences >= 1),
    tolerance: 'Exact',
  });

  cases.push({
    id: 'TPL-01', category: 'WeeklyPlanner', name: 'Built-In Clinical Diet Templates',
    equation: '4 reusable condition templates', expected: '4 templates',
    actual: `${BUILTIN_DIET_TEMPLATES.length} templates`,
    passed: BUILTIN_DIET_TEMPLATES.length === 4,
    tolerance: 'Exact',
  });

  const waMsg = renderWhatsAppMessage(WHATSAPP_TEMPLATES[0].bodyAr, { name: 'أحمد', clinic: 'عيادة النور', date: '2026-12-22', time: '12:00' });
  const waHref = buildWhatsAppUrl('+20 100 123 4567', waMsg);
  cases.push({
    id: 'WA-01', category: 'WhatsApp', name: 'WhatsApp Template Interpolation & URL',
    equation: 'Tokens replaced & clean wa.me/201001234567 URL', expected: 'No {token} left',
    actual: waHref.slice(0, 32),
    passed: !waMsg.includes('{name}') && waMsg.includes('أحمد') && waHref.startsWith('https://wa.me/201001234567?text='),
    tolerance: 'Exact',
  });

  // Reverse Dieting & Maintenance Planner
  const revPlan = buildReverseDietPlan({
    startKcal: 1400,
    maintenanceKcal: 2000,
    weeklyStepKcal: 100,
    weightKg: 70,
    maxWeeks: 12,
  });
  cases.push({
    id: 'REV-01', category: 'ReverseDiet', name: 'Progressive Calorie Ramp 1400 → 2000 kcal',
    equation: 'Week 1 = 1400, +100/wk, reaches 2000 kcal at Week 7', expected: '1400 -> 2000 at W7',
    actual: `${revPlan[0]?.targetKcal} -> ${revPlan[6]?.targetKcal} (${revPlan.length} wks)`,
    passed: revPlan.length >= 7 && revPlan[0].targetKcal === 1400 && revPlan[6].targetKcal === 2000 && revPlan[revPlan.length - 1].targetKcal === 2000,
    tolerance: 'Exact',
  });

  cases.push({
    id: 'REV-02', category: 'ReverseDiet', name: 'Reverse Diet Protein Floor & Macro Consistency',
    equation: 'Every week protein ≥ 60g, carbs ≥ 0g, fat ≥ 35g', expected: 'All weeks valid',
    actual: revPlan.every((w) => w.proteinG >= 60 && w.fatG >= 35 && w.carbsG >= 0) ? 'Valid' : 'Invalid',
    passed: revPlan.every((w) => w.proteinG >= 60 && w.fatG >= 35 && w.carbsG >= 0),
    tolerance: 'Exact',
  });

  // Daily Medication & Supplement Timing Scheduler
  const medSched = buildDailyMedSchedule([
    { name: 'Levothyroxine', dose: '50 mcg', kind: 'medication' },
    { name: 'Iron', dose: '65 mg', kind: 'supplement' },
    { name: 'Calcium', dose: '500 mg', kind: 'supplement' },
    { name: 'Magnesium', dose: '300 mg', kind: 'supplement' },
    { name: 'Vitamin D3', dose: '2000 IU', kind: 'supplement' },
  ]);
  const slotOf = (name: string) => medSched.schedule.find((s) => s.name === name)?.slot;
  cases.push({
    id: 'MED-01', category: 'MedScheduler', name: 'Thyroid Fasting & Iron/Calcium Auto-Separation',
    equation: 'Levothyroxine=fasting, Iron=breakfast, Calcium=dinner, Mg=bedtime', expected: 'Proper separation',
    actual: `T4=${slotOf('Levothyroxine')}, Fe=${slotOf('Iron')}, Ca=${slotOf('Calcium')}, Mg=${slotOf('Magnesium')}`,
    passed: slotOf('Levothyroxine') === 'fasting' && slotOf('Iron') === 'breakfast' && slotOf('Calcium') === 'dinner' && slotOf('Magnesium') === 'bedtime' && slotOf('Vitamin D3') === 'lunch',
    tolerance: 'Exact',
  });

  cases.push({
    id: 'MED-02', category: 'MedScheduler', name: 'Thyroid + Iron + Calcium Conflict Alerts',
    equation: '1 high (thyroid) + 1 moderate (iron/calcium) alert', expected: '2 alerts (high+moderate)',
    actual: `${medSched.conflicts.length} alerts (${medSched.conflicts.map((c) => c.severity).join(',')})`,
    passed: medSched.conflicts.length === 2 && medSched.conflicts.some((c) => c.severity === 'high') && medSched.conflicts.some((c) => c.severity === 'moderate'),
    tolerance: 'Exact',
  });

  // Hourly Fasting & Ramadan Planner
  const ramadanPlan = buildFastingSchedule({ protocol: 'ramadan', dailyKcal: 1800, hasDiabetes: true, weightKg: 75 });
  const ramadanKcalSum = ramadanPlan.items.reduce((s, i) => s + i.kcal, 0);
  cases.push({
    id: 'FST-01', category: 'Fasting', name: 'Ramadan Hourly Calorie Reconciliation & Safety Alert',
    equation: 'Sum of meals = 1800 kcal & diabetes alert emitted', expected: '1800 kcal + alert',
    actual: `${ramadanKcalSum} kcal / ${ramadanPlan.safetyAlerts.length} alert(s)`,
    passed: ramadanKcalSum === 1800 && ramadanPlan.safetyAlerts.length >= 1 && ramadanPlan.items.length === 7,
    tolerance: 'Exact',
  });

  // Hydration & Electrolyte Calculator
  const hydNorm = calculateHydrationNeeds({ weightKg: 70, exerciseMinutes: 60, climate: 'hot' });
  const hydCkd = calculateHydrationNeeds({ weightKg: 80, exerciseMinutes: 0, climate: 'warm', hasCkd: true });
  cases.push({
    id: 'HYD-01', category: 'Hydration', name: 'Hydration Scaling & CKD 1500 mL Cap',
    equation: 'Normal hot+60m > 3000 mL, CKD capped ≤ 1500 mL', expected: '>3000 / ≤1500 mL',
    actual: `${hydNorm.totalMl} / ${hydCkd.totalMl} mL`,
    passed: hydNorm.totalMl > 3000 && hydCkd.totalMl <= 1500 && hydCkd.warningsAr.length >= 1,
    tolerance: 'Exact',
  });

  // Dining-Out Swaps
  cases.push({
    id: 'DIN-01', category: 'DiningOut', name: 'Restaurant Swaps Lower Calories & Sodium',
    equation: 'Every swap has smartKcal < usualKcal & smartSodium < usualSodium', expected: '6 valid swaps',
    actual: `${DINING_OUT_SWAPS.length} swaps`,
    passed: DINING_OUT_SWAPS.length >= 6 && DINING_OUT_SWAPS.every((s) => s.smartKcal < s.usualKcal && s.smartSodium < s.usualSodium),
    tolerance: 'Exact',
  });

  // Travel Nutrition Plan
  const trv = buildTravelNutritionPlan({ days: 5, mode: 'flight', dailyKcal: 1800, timezoneShiftHours: 6, weightKg: 70 });
  cases.push({
    id: 'TRV-01', category: 'Travel', name: 'Travel Kit & Major Timezone Warning',
    equation: '6 snacks, flight hydration > 2800 mL, major shift warning', expected: 'Valid kit',
    actual: `${trv.portableSnacks.length} snacks / ${trv.hydrationTargetMl} mL`,
    passed: trv.portableSnacks.length === 6 && trv.hydrationTargetMl >= 2800 && trv.timezoneAdviceEn.includes('Major shift'),
    tolerance: 'Exact',
  });

  // Allergy Swap Matrix
  const coveredGroups = new Set(ALLERGY_SWAPS.map((s) => s.allergen));
  cases.push({
    id: 'ALG-01', category: 'Allergy', name: 'Allergy Matrix Covers All 6 Allergen Groups',
    equation: 'All 6 allergen groups covered (≥12 swaps)', expected: '6 groups',
    actual: `${coveredGroups.size} groups / ${ALLERGY_SWAPS.length} swaps`,
    passed: coveredGroups.size === Object.keys(ALLERGEN_LABELS).length && ALLERGY_SWAPS.length >= 12,
    tolerance: 'Exact',
  });

  // Shift-Work Planner
  const nightPlan = buildShiftNutritionPlan({ pattern: 'night', dailyKcal: 2000, weightKg: 75 });
  const nightKcal = nightPlan.entries.reduce((s, e) => s + e.kcal, 0);
  cases.push({
    id: 'SHF-01', category: 'ShiftWork', name: 'Night-Shift Calorie Reconciliation & Cutoff',
    equation: 'Sum of meals = 2000 kcal, cutoff = 02:00', expected: '2000 kcal / 02:00',
    actual: `${nightKcal} kcal / ${nightPlan.caffeineCutoff}`,
    passed: nightKcal === 2000 && nightPlan.caffeineCutoff === '02:00',
    tolerance: 'Exact',
  });

  // Sleep & PSS-4 Stress Scoring
  const slpHigh = evaluateSleepAndStress({
    sleepHours: 5, sleepQuality1To5: 2, wakeUpsPerNight: 3,
    pssQ1UnableControl: 4, pssQ2ConfidentHandle: 0, pssQ3ThingsGoingWay: 0, pssQ4DifficultiesPiling: 4,
  });
  cases.push({
    id: 'SLP-01', category: 'SleepStress', name: 'PSS-4 Reverse Scoring & High-Stress Detection',
    equation: 'Worst case PSS-4 = 16 (high), sleepScore < 50', expected: '16 (high) / <50',
    actual: `${slpHigh.pss4Score} (${slpHigh.stressLevel}) / ${slpHigh.sleepScore}`,
    passed: slpHigh.pss4Score === 16 && slpHigh.stressLevel === 'high' && slpHigh.sleepScore < 50,
    tolerance: 'Exact',
  });

  // Recipe Scaler
  const scaledRec = scaleRecipe(
    [{ id: '1', name: 'Oats', amount: 100, unit: 'g', kcal: 400, protein: 12, carbs: 68, fat: 8 }],
    2,
    5,
  );
  cases.push({
    id: 'RCP-01', category: 'RecipeScaler', name: 'Proportional Scaling 2 → 5 Servings',
    equation: 'Factor=2.5, scaledAmount=250g, kcal/serv=200', expected: '250g / 200 kcal',
    actual: `${scaledRec.scaledIngredients[0].scaledAmount}g / ${scaledRec.kcalPerServing} kcal`,
    passed: scaledRec.factor === 2.5 && scaledRec.scaledIngredients[0].scaledAmount === 250 && scaledRec.kcalPerServing === 200,
    tolerance: 'Exact',
  });

  // Workout Fueling Planner
  const wkfEndur = buildWorkoutFuelingPlan({ weightKg: 70, durationMinutes: 90, intensity: 'high' });
  const wkfShort = buildWorkoutFuelingPlan({ weightKg: 70, durationMinutes: 40, intensity: 'light' });
  cases.push({
    id: 'WKF-01', category: 'WorkoutFueling', name: 'Intra-Workout Carbs Triggered for Endurance',
    equation: '90m high > 0g intra carbs; 40m light = 0g intra carbs', expected: '>0g / 0g',
    actual: `${wkfEndur.windows[1].carbsG}g / ${wkfShort.windows[1].carbsG}g`,
    passed: wkfEndur.windows[1].carbsG > 0 && wkfShort.windows[1].carbsG === 0 && wkfEndur.totalFluidMl > wkfShort.totalFluidMl,
    tolerance: 'Exact',
  });

  return cases;
}

// Execute directly from CLI if run via tsx tests/scientific.test.ts (never when bundled into server.mjs)
const isDirectScientificCli =
  Boolean(process.argv[1]) &&
  process.argv[1].replace(/\\/g, '/').endsWith('/scientific.test.ts') &&
  import.meta.url.endsWith('/scientific.test.ts');
if (isDirectScientificCli) {
  const results = runAllScientificTests();
  let failed = 0;
  console.log('\n=== Medical Diet Calculator Professional — Scientific Validation ===\n');
  for (const r of results) {
    console.log(`[${r.passed ? 'PASS' : 'FAIL'}] ${r.id} ${r.name} | expected=${r.expected} | actual=${r.actual}`);
    if (!r.passed) failed++;
  }
  console.log(`\nTotal: ${results.length} | Passed: ${results.length - failed} | Failed: ${failed}\n`);
  if (failed > 0) process.exit(1);
}
