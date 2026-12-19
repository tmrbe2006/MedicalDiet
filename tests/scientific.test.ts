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

  return cases;
}

// Execute directly from CLI if run via tsx tests/scientific.test.ts
if (import.meta.url === `file://${process.argv[1]}`) {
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
