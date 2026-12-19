/**
 * Extended Clinical Anthropometry, Medical Equations, Clinical Lab Indices,
 * and Comprehensive 30+ Macro/Micronutrient DRI Reference Calculator.
 * Pure TypeScript — zero DB or UI dependencies.
 */
import { round, type Gender, type BilingualText, type MacroInput } from './clinicalEngine.ts';

export interface ExtendedMetric {
  id: string;
  title: BilingualText;
  value: number | null;
  unit: string;
  classification: BilingualText;
  formula: string;
  reference: string;
  status: 'normal' | 'warning' | 'alert' | 'info';
}

// ---------- Extended Anthropometry ----------
export interface ExtendedAnthroInput {
  gender: Gender;
  ageYears: number;
  heightCm: number;
  weightKg: number;
  waistCm?: number;
  hipCm?: number;
  neckCm?: number;
  wristCm?: number;
  muacCm?: number; // Mid-Upper Arm Circumference
  tricepsSkinfoldMm?: number;
  bodyFatPct?: number;
}

export function calculateExtendedAnthropometry(input: ExtendedAnthroInput): ExtendedMetric[] {
  const { gender, ageYears, heightCm, weightKg, waistCm, hipCm, wristCm, muacCm, tricepsSkinfoldMm, bodyFatPct } = input;
  const hM = heightCm / 100;
  const hIn = heightCm / 2.54;
  const bmi = hM > 0 ? weightKg / (hM * hM) : 0;

  const list: ExtendedMetric[] = [];

  // 1. IBW Hamwi
  const hamwi = gender === 'male' ? 48.0 + 2.7 * (hIn - 60) : 45.5 + 2.2 * (hIn - 60);
  list.push({
    id: 'ibw_hamwi',
    title: { ar: 'الوزن المثالي (Hamwi 1964)', en: 'Ideal Body Weight (Hamwi 1964)' },
    value: heightCm >= 120 ? round(hamwi, 1) : null,
    unit: 'kg',
    classification: { ar: 'معيار غذائي سريري كلاسيكي', en: 'Classic clinical dietetics reference' },
    formula: gender === 'male' ? '48 + 2.7 × (height_in − 60)' : '45.5 + 2.2 × (height_in − 60)',
    reference: 'Hamwi GJ (1964)',
    status: 'info',
  });

  // 2. IBW Miller
  const miller = gender === 'male' ? 56.2 + 1.41 * (hIn - 60) : 53.1 + 1.36 * (hIn - 60);
  list.push({
    id: 'ibw_miller',
    title: { ar: 'الوزن المثالي (Miller 1983)', en: 'Ideal Body Weight (Miller 1983)' },
    value: heightCm >= 120 ? round(miller, 1) : null,
    unit: 'kg',
    classification: { ar: 'بديل حديث لحساب الوزن المثالي', en: 'Alternative modern IBW reference' },
    formula: gender === 'male' ? '56.2 + 1.41 × (height_in − 60)' : '53.1 + 1.36 × (height_in − 60)',
    reference: 'Miller DR et al. (1983)',
    status: 'info',
  });

  // 3. LBM Boer
  const lbmBoer = gender === 'male'
    ? 0.407 * weightKg + 0.267 * heightCm - 19.2
    : 0.252 * weightKg + 0.473 * heightCm - 48.3;
  list.push({
    id: 'lbm_boer',
    title: { ar: 'الكتلة الخالية من الدهون (Boer 1984)', en: 'Lean Body Mass (Boer 1984)' },
    value: ageYears >= 18 && lbmBoer > 0 ? round(lbmBoer, 1) : null,
    unit: 'kg',
    classification: { ar: 'الأدق للأجسام المرتفعة BMI', en: 'Preferred equation in higher BMI' },
    formula: gender === 'male' ? '0.407W + 0.267H − 19.2' : '0.252W + 0.473H − 48.3',
    reference: 'Boer P (1984) Am J Physiol',
    status: 'info',
  });

  // 4. LBM James
  const lbmJames = gender === 'male'
    ? 1.1 * weightKg - 128 * (weightKg / heightCm) ** 2
    : 1.07 * weightKg - 148 * (weightKg / heightCm) ** 2;
  list.push({
    id: 'lbm_james',
    title: { ar: 'الكتلة الخالية من الدهون (James 1976)', en: 'Lean Body Mass (James 1976)' },
    value: ageYears >= 18 && lbmJames > 0 ? round(lbmJames, 1) : null,
    unit: 'kg',
    classification: { ar: 'شائعة في جرعات الأدوية والتغذية', en: 'Used in clinical pharmacology & nutrition' },
    formula: gender === 'male' ? '1.1W − 128(W/H)²' : '1.07W − 148(W/H)²',
    reference: 'James WPT (1976)',
    status: 'info',
  });

  // 5. LBM Hume
  const lbmHume = gender === 'male'
    ? 0.3281 * weightKg + 0.33929 * heightCm - 29.5336
    : 0.29569 * weightKg + 0.41813 * heightCm - 43.2933;
  list.push({
    id: 'lbm_hume',
    title: { ar: 'الكتلة الخالية من الدهون (Hume 1966)', en: 'Lean Body Mass (Hume 1966)' },
    value: ageYears >= 18 && lbmHume > 0 ? round(lbmHume, 1) : null,
    unit: 'kg',
    classification: { ar: 'تقدير كلاسيكي للكتلة غير الدهنية', en: 'Classic fat-free mass estimator' },
    formula: gender === 'male' ? '0.3281W + 0.33929H − 29.5336' : '0.29569W + 0.41813H − 43.2933',
    reference: 'Hume R (1966) J Clin Pathol',
    status: 'info',
  });

  // 6. Fat-Free Mass Index (FFMI) & Fat Mass Index (FMI)
  const effectiveBf = bodyFatPct ?? (ageYears >= 18 && lbmBoer > 0 ? ((weightKg - lbmBoer) / weightKg) * 100 : null);
  if (effectiveBf !== null && hM > 0) {
    const ffm = weightKg * (1 - effectiveBf / 100);
    const fm = weightKg * (effectiveBf / 100);
    const ffmi = ffm / (hM * hM);
    const fmi = fm / (hM * hM);
    const lowFfmi = gender === 'male' ? 17 : 15;
    list.push({
      id: 'ffmi',
      title: { ar: 'مؤشر الكتلة العضلية (FFMI)', en: 'Fat-Free Mass Index (FFMI)' },
      value: round(ffmi, 2),
      unit: 'kg/m²',
      classification: ffmi < lowFfmi
        ? { ar: 'منخفض — فحص خطر فقدان العضلات (ساركوبينيا)', en: 'Low — screen for sarcopenia (ESPEN/GLIM)' }
        : ffmi > (gender === 'male' ? 22 : 19)
          ? { ar: 'كتلة عضلية مرتفعة / رياضية', en: 'High / athletic lean mass' }
          : { ar: 'طبيعي', en: 'Normal range' },
      formula: 'FFM / height_m²',
      reference: 'ESPEN / GLIM Criteria (2019)',
      status: ffmi < lowFfmi ? 'warning' : 'normal',
    });
    list.push({
      id: 'fmi',
      title: { ar: 'مؤشر كتلة الدهون (FMI)', en: 'Fat Mass Index (FMI)' },
      value: round(fmi, 2),
      unit: 'kg/m²',
      classification: fmi > (gender === 'male' ? 9 : 13)
        ? { ar: 'مرتفع (زيادة دهون الجسم)', en: 'Excess fat mass' }
        : { ar: 'ضمن النطاق المقبول', en: 'Acceptable fat mass' },
      formula: 'Fat Mass / height_m²',
      reference: 'Kelly et al. NHANES Body Composition',
      status: fmi > (gender === 'male' ? 9 : 13) ? 'warning' : 'normal',
    });
  }

  // 7. Ponderal Index (Rohrer)
  const ponderal = hM > 0 ? weightKg / (hM ** 3) : null;
  list.push({
    id: 'ponderal_index',
    title: { ar: 'مؤشر بونديرال (Ponderal / Rohrer)', en: 'Ponderal Index (Rohrer)' },
    value: ponderal ? round(ponderal, 2) : null,
    unit: 'kg/m³',
    classification: ponderal && ponderal >= 11 && ponderal <= 14
      ? { ar: 'طبيعي متناسب مع الطول', en: 'Normal proportionality' }
      : { ar: 'خارج النطاق المرجعي 11–14', en: 'Outside 11–14 reference band' },
    formula: 'Weight / height_m³',
    reference: 'Rohrer Index Clinical Reference',
    status: ponderal && ponderal >= 11 && ponderal <= 14 ? 'normal' : 'warning',
  });

  // 8. Body Adiposity Index (BAI)
  if (hipCm && hipCm > 0 && hM > 0) {
    const bai = hipCm / (hM ** 1.5) - 18;
    list.push({
      id: 'bai',
      title: { ar: 'مؤشر ترسّب الدهون (BAI)', en: 'Body Adiposity Index (BAI)' },
      value: round(bai, 1),
      unit: '%',
      classification: { ar: 'تقدير دهون الجسم بدون ميزان وزن', en: 'Weight-independent adiposity estimate' },
      formula: '(hip_cm / height_m^1.5) − 18',
      reference: 'Bergman RN et al. (2011) Obesity',
      status: 'info',
    });
  }

  // 9. Conicity Index & ABSI
  if (waistCm && waistCm > 0 && weightKg > 0 && hM > 0) {
    const wM = waistCm / 100;
    const ci = wM / (0.109 * Math.sqrt(weightKg / hM));
    list.push({
      id: 'conicity_index',
      title: { ar: 'مؤشر المخروطية للبطن (Conicity Index)', en: 'Conicity Index (CI)' },
      value: round(ci, 2),
      unit: '',
      classification: ci >= 1.25
        ? { ar: 'مخاطر قلبية أيضية مرتفعة (سمنة مركزية)', en: 'Elevated cardiometabolic risk' }
        : { ar: 'خطر منخفض', en: 'Lower central fat risk' },
      formula: 'WC(m) / [0.109 × √(W/H)]',
      reference: 'Valdez R (1991)',
      status: ci >= 1.25 ? 'warning' : 'normal',
    });

    if (bmi > 0) {
      const absi = wM / (Math.pow(bmi, 2 / 3) * Math.sqrt(hM));
      list.push({
        id: 'absi',
        title: { ar: 'مؤشر شكل الجسم (ABSI)', en: 'A Body Shape Index (ABSI)' },
        value: round(absi, 4),
        unit: '',
        classification: absi >= 0.083
          ? { ar: 'مؤشر خطورة مرتفع نسبياً', en: 'Higher relative mortality risk indicator' }
          : { ar: 'ضمن النطاق المعتاد', en: 'Typical range' },
        formula: 'WC(m) / (BMI^(2/3) × H^(1/2))',
        reference: 'Krakauer & Krakauer (2012) PLoS ONE',
        status: absi >= 0.083 ? 'warning' : 'normal',
      });
    }
  }

  // 10. Frame Size (Wrist r-value)
  if (wristCm && wristCm > 0) {
    const r = heightCm / wristCm;
    let frameAr = 'متوسط';
    let frameEn = 'Medium';
    if (gender === 'male') {
      if (r > 10.4) { frameAr = 'صغير'; frameEn = 'Small'; }
      else if (r < 9.6) { frameAr = 'كبير'; frameEn = 'Large'; }
    } else {
      if (r > 11.0) { frameAr = 'صغير'; frameEn = 'Small'; }
      else if (r < 10.1) { frameAr = 'كبير'; frameEn = 'Large'; }
    }
    list.push({
      id: 'frame_size',
      title: { ar: 'حجم الهيكل العظمي (من محيط المعصم)', en: 'Body Frame Size (Wrist r-ratio)' },
      value: round(r, 2),
      unit: 'r',
      classification: { ar: `هيكل ${frameAr}`, en: `${frameEn} Frame` },
      formula: 'Height(cm) / Wrist(cm)',
      reference: 'Metropolitan Life / Grant (1980)',
      status: 'info',
    });
  }

  // 11. MUAC & Corrected MAMA
  if (muacCm && muacCm > 0) {
    const lowMuac = ageYears >= 18 ? (gender === 'male' ? 23 : 22) : 12.5;
    list.push({
      id: 'muac',
      title: { ar: 'محيط منتصف العضد (MUAC)', en: 'Mid-Upper Arm Circumference (MUAC)' },
      value: round(muacCm, 1),
      unit: 'cm',
      classification: muacCm < lowMuac
        ? { ar: 'منخفض — اشتباه سوء تغذية / نقص عضلات', en: 'Low — screen for malnutrition / low muscle' }
        : { ar: 'ضمن النطاق المقبول', en: 'Adequate arm circumference' },
      formula: 'Direct tape measurement',
      reference: 'WHO / ESPEN Malnutrition Screen',
      status: muacCm < lowMuac ? 'alert' : 'normal',
    });
    if (tricepsSkinfoldMm && tricepsSkinfoldMm > 0) {
      const tsfCm = tricepsSkinfoldMm / 10;
      const amb = Math.pow(muacCm - Math.PI * tsfCm, 2) / (4 * Math.PI);
      const cmama = gender === 'male' ? amb - 10.0 : amb - 6.5;
      list.push({
        id: 'cmama',
        title: { ar: 'مساحة عضلة العضد المصححة (cMAMA)', en: 'Corrected Mid-Arm Muscle Area (cMAMA)' },
        value: cmama > 0 ? round(cmama, 1) : null,
        unit: 'cm²',
        classification: { ar: 'مؤشر مخزون البروتين العضلي', en: 'Somatic muscle protein reserve' },
        formula: '[(MUAC − π·TSF)² / 4π] − bone constant',
        reference: 'Heymsfield SB et al. (1982)',
        status: 'info',
      });
    }
  }

  return list;
}

// ---------- Additional Medical & Clinical Indices Calculator ----------
export interface ClinicalIndicesInput {
  gender: Gender;
  ageYears: number;
  weightKg: number;
  creatinineMgDl?: number;
  glucoseMgDl?: number;
  insulinUuMl?: number;
  albuminGDl?: number;
  calciumMgDl?: number;
  sodiumMeqL?: number;
  chlorideMeqL?: number;
  bicarbonateMeqL?: number;
  bunMgDl?: number;
  totalCholMgDl?: number;
  hdlMgDl?: number;
  triglyceridesMgDl?: number;
  tempC?: number;
  veLMin?: number;
}

export function calculateClinicalIndices(i: ClinicalIndicesInput): ExtendedMetric[] {
  const out: ExtendedMetric[] = [];

  // eGFR (CKD-EPI 2021 race-free)
  if (i.creatinineMgDl && i.creatinineMgDl > 0) {
    const k = i.gender === 'female' ? 0.7 : 0.9;
    const alpha = i.gender === 'female' ? -0.241 : -0.302;
    const sexMult = i.gender === 'female' ? 1.012 : 1.0;
    const scrK = i.creatinineMgDl / k;
    const egfr = 142 * Math.pow(Math.min(scrK, 1), alpha) * Math.pow(Math.max(scrK, 1), -1.2) * Math.pow(0.9938, i.ageYears) * sexMult;
    out.push({
      id: 'egfr_ckdepi',
      title: { ar: 'معدل الترشيح الكبيبي (eGFR CKD-EPI 2021)', en: 'eGFR (CKD-EPI 2021 Race-Free)' },
      value: round(egfr, 1),
      unit: 'mL/min/1.73m²',
      classification: egfr >= 90 ? { ar: 'G1 طبيعي أو مرتفع', en: 'G1 Normal/High' }
        : egfr >= 60 ? { ar: 'G2 انخفاض طفيف', en: 'G2 Mildly Decreased' }
        : egfr >= 45 ? { ar: 'G3a انخفاض خفيف-متوسط', en: 'G3a Mild-Moderate CKD' }
        : egfr >= 30 ? { ar: 'G3b انخفاض متوسط-شديد', en: 'G3b Moderate-Severe CKD' }
        : egfr >= 15 ? { ar: 'G4 انخفاض شديد', en: 'G4 Severely Decreased' }
        : { ar: 'G5 فشل كلوي', en: 'G5 Kidney Failure' },
      formula: '142 × min(Scr/k,1)^α × max(Scr/k,1)^−1.200 × 0.9938^Age × sex',
      reference: 'Inker LA et al. (2021) NEJM / KDIGO 2024',
      status: egfr >= 60 ? 'normal' : egfr >= 30 ? 'warning' : 'alert',
    });

    // Cockcroft-Gault CrCl
    const crcl = ((140 - i.ageYears) * i.weightKg / (72 * i.creatinineMgDl)) * (i.gender === 'female' ? 0.85 : 1);
    out.push({
      id: 'cockcroft_gault',
      title: { ar: 'تصفية الكرياتينين (Cockcroft-Gault)', en: 'Creatinine Clearance (Cockcroft-Gault)' },
      value: round(crcl, 1),
      unit: 'mL/min',
      classification: { ar: 'مؤشر تعديل جرعات الأدوية', en: 'Used for renal drug dosing' },
      formula: '[(140 − Age) × W / (72 × Scr)] × (0.85 if F)',
      reference: 'Cockcroft & Gault (1976)',
      status: crcl >= 60 ? 'normal' : 'warning',
    });
  }

  // HOMA-IR & QUICKI
  if (i.glucoseMgDl && i.glucoseMgDl > 0 && i.insulinUuMl && i.insulinUuMl > 0) {
    const homa = (i.glucoseMgDl * i.insulinUuMl) / 405;
    const quicki = 1 / (Math.log10(i.insulinUuMl) + Math.log10(i.glucoseMgDl));
    out.push({
      id: 'homa_ir',
      title: { ar: 'مؤشر مقاومة الأنسولين (HOMA-IR)', en: 'Insulin Resistance (HOMA-IR)' },
      value: round(homa, 2),
      unit: '',
      classification: homa < 1.9 ? { ar: 'حساسية طبيعية للأنسولين', en: 'Normal insulin sensitivity' }
        : homa < 2.9 ? { ar: 'مقاومة أنسولين مبكرة', en: 'Early insulin resistance' }
        : { ar: 'مقاومة أنسولين واضحة', en: 'Significant insulin resistance' },
      formula: '(Glucose[mg/dL] × Insulin[uU/mL]) / 405',
      reference: 'Matthews DR et al. (1985)',
      status: homa < 1.9 ? 'normal' : homa < 2.9 ? 'warning' : 'alert',
    });
    out.push({
      id: 'quicki',
      title: { ar: 'مؤشر QUICKI لحساسية الأنسولين', en: 'QUICKI Insulin Sensitivity Index' },
      value: round(quicki, 3),
      unit: '',
      classification: quicki >= 0.357 ? { ar: 'حساسية جيدة', en: 'Normal sensitivity' } : { ar: 'منخفضة (مقاومة محتملة)', en: 'Reduced sensitivity' },
      formula: '1 / (log10(Insulin) + log10(Glucose))',
      reference: 'Katz A et al. (2000) JCEM',
      status: quicki >= 0.357 ? 'normal' : 'warning',
    });
  }

  // Corrected Calcium
  if (i.calciumMgDl && i.albuminGDl) {
    const corrCa = i.calciumMgDl + 0.8 * (4.0 - i.albuminGDl);
    out.push({
      id: 'corrected_ca',
      title: { ar: 'الكالسيوم المصحح للألبومين', en: 'Albumin-Corrected Calcium' },
      value: round(corrCa, 2),
      unit: 'mg/dL',
      classification: corrCa >= 8.5 && corrCa <= 10.5 ? { ar: 'طبيعي', en: 'Normal (8.5–10.5)' } : { ar: 'خارج النطاق الطبيعي', en: 'Abnormal corrected Ca' },
      formula: 'Serum Ca + 0.8 × (4.0 − Albumin)',
      reference: 'Payne RB et al. (1973)',
      status: corrCa >= 8.5 && corrCa <= 10.5 ? 'normal' : 'warning',
    });
  }

  // Corrected Sodium for Hyperglycemia
  if (i.sodiumMeqL && i.glucoseMgDl) {
    const corrNa = i.sodiumMeqL + 0.016 * Math.max(0, i.glucoseMgDl - 100);
    out.push({
      id: 'corrected_na',
      title: { ar: 'الصوديوم المصحح لفرط السكر', en: 'Glucose-Corrected Sodium' },
      value: round(corrNa, 1),
      unit: 'mEq/L',
      classification: corrNa >= 135 && corrNa <= 145 ? { ar: 'ضمن الطبيعي', en: 'Normal (135–145)' } : { ar: 'اضطراب صوديوم', en: 'Dysnatremia alert' },
      formula: 'Na + 0.016 × (Glucose − 100)',
      reference: 'Katz MA (1973) NEJM',
      status: corrNa >= 135 && corrNa <= 145 ? 'normal' : 'warning',
    });
  }

  // Anion Gap
  if (i.sodiumMeqL && i.chlorideMeqL && i.bicarbonateMeqL) {
    const ag = i.sodiumMeqL - (i.chlorideMeqL + i.bicarbonateMeqL);
    out.push({
      id: 'anion_gap',
      title: { ar: 'الفجوة الأنيونية (Anion Gap)', en: 'Serum Anion Gap' },
      value: round(ag, 1),
      unit: 'mEq/L',
      classification: ag <= 12 ? { ar: 'طبيعي (8–12)', en: 'Normal (8–12)' } : { ar: 'مرتفع (تقييم حماض أيضي)', en: 'Elevated — assess metabolic acidosis' },
      formula: 'Na − (Cl + HCO3)',
      reference: 'Clinical Acid-Base Reference',
      status: ag <= 12 ? 'normal' : 'alert',
    });
  }

  // Serum Osmolarity
  if (i.sodiumMeqL && i.glucoseMgDl && i.bunMgDl) {
    const osm = 2 * i.sodiumMeqL + i.glucoseMgDl / 18 + i.bunMgDl / 2.8;
    out.push({
      id: 'serum_osm',
      title: { ar: 'أسمولارية الدم المقدرة', en: 'Calculated Serum Osmolarity' },
      value: round(osm, 1),
      unit: 'mOsm/kg',
      classification: osm >= 275 && osm <= 295 ? { ar: 'طبيعية', en: 'Normal (275–295)' } : osm > 295 ? { ar: 'ارتفاع — اشتباه جفاف', en: 'High — screen for dehydration' } : { ar: 'منخفضة', en: 'Low' },
      formula: '2×Na + Glucose/18 + BUN/2.8',
      reference: 'ESPEN Geriatric Hydration Guideline',
      status: osm >= 275 && osm <= 295 ? 'normal' : 'warning',
    });
  }

  // Lipid Derived Indices: Non-HDL, Friedewald LDL, AIP, TyG
  if (i.totalCholMgDl && i.hdlMgDl) {
    const nonHdl = i.totalCholMgDl - i.hdlMgDl;
    out.push({
      id: 'non_hdl',
      title: { ar: 'الكوليسترول غير الحميد (Non-HDL)', en: 'Non-HDL Cholesterol' },
      value: round(nonHdl, 0),
      unit: 'mg/dL',
      classification: nonHdl < 130 ? { ar: 'مرغوب (<130)', en: 'Desirable (<130)' } : { ar: 'مرتفع نسبياً', en: 'Elevated cardiovascular risk' },
      formula: 'Total Chol − HDL',
      reference: 'ACC/AHA Cholesterol Guideline',
      status: nonHdl < 130 ? 'normal' : 'warning',
    });

    if (i.triglyceridesMgDl && i.triglyceridesMgDl > 0) {
      if (i.triglyceridesMgDl < 400) {
        const ldl = i.totalCholMgDl - i.hdlMgDl - i.triglyceridesMgDl / 5;
        out.push({
          id: 'ldl_friedewald',
          title: { ar: 'LDL المحسوب (Friedewald)', en: 'Friedewald LDL-C' },
          value: round(ldl, 0),
          unit: 'mg/dL',
          classification: ldl < 100 ? { ar: 'مثالي (<100)', en: 'Optimal (<100)' } : ldl < 130 ? { ar: 'شبه مثالي', en: 'Near optimal' } : { ar: 'مرتفع', en: 'Elevated LDL' },
          formula: 'TC − HDL − (TG / 5)',
          reference: 'Friedewald WT (1972); valid TG <400',
          status: ldl < 100 ? 'normal' : ldl < 130 ? 'warning' : 'alert',
        });
      }
      const tgMmol = i.triglyceridesMgDl / 88.57;
      const hdlMmol = i.hdlMgDl / 38.67;
      const aip = Math.log10(tgMmol / hdlMmol);
      out.push({
        id: 'aip',
        title: { ar: 'مؤشر تصلب الشرايين (AIP)', en: 'Atherogenic Index of Plasma (AIP)' },
        value: round(aip, 3),
        unit: '',
        classification: aip < 0.11 ? { ar: 'خطر منخفض', en: 'Low CV risk' } : aip <= 0.21 ? { ar: 'خطر متوسط', en: 'Moderate CV risk' } : { ar: 'خطر مرتفع', en: 'High CV risk' },
        formula: 'log10(TG[mmol] / HDL[mmol])',
        reference: 'Dobiasova & Frohlich (2001)',
        status: aip < 0.11 ? 'normal' : aip <= 0.21 ? 'warning' : 'alert',
      });
    }
  }

  // TyG Index
  if (i.triglyceridesMgDl && i.glucoseMgDl && i.triglyceridesMgDl > 0 && i.glucoseMgDl > 0) {
    const tyg = Math.log((i.triglyceridesMgDl * i.glucoseMgDl) / 2);
    out.push({
      id: 'tyg_index',
      title: { ar: 'مؤشر الدهون الثلاثية والجلوكوز (TyG)', en: 'Triglyceride-Glucose (TyG) Index' },
      value: round(tyg, 2),
      unit: '',
      classification: tyg < 8.5 ? { ar: 'طبيعي', en: 'Low insulin resistance risk' } : { ar: 'مرتفع (مؤشر مقاومة أنسولين)', en: 'Elevated IR surrogate' },
      formula: 'ln[(TG × Glucose) / 2]',
      reference: 'Simental-Mendia et al. (2008)',
      status: tyg < 8.5 ? 'normal' : 'warning',
    });
  }

  // Holliday-Segar 4-2-1 Maintenance Fluids
  if (i.weightKg > 0) {
    let mlPerDay = 0;
    if (i.weightKg <= 10) mlPerDay = i.weightKg * 100;
    else if (i.weightKg <= 20) mlPerDay = 1000 + (i.weightKg - 10) * 50;
    else mlPerDay = 1500 + (i.weightKg - 20) * 20;
    out.push({
      id: 'holliday_segar',
      title: { ar: 'سوائل المداومة (Holliday-Segar 4-2-1)', en: 'Maintenance Fluids (Holliday-Segar)' },
      value: round(mlPerDay, 0),
      unit: 'mL/day',
      classification: { ar: `${round(mlPerDay / 24, 0)} مل/ساعة`, en: `${round(mlPerDay / 24, 0)} mL/hr` },
      formula: '100/kg (1st 10) + 50/kg (next 10) + 20/kg (>20)',
      reference: 'Holliday & Segar (1957) Pediatrics',
      status: 'info',
    });
  }

  // Free Water Deficit (Hypernatremia)
  if (i.sodiumMeqL && i.sodiumMeqL > 145 && i.weightKg > 0) {
    const tbwFactor = i.ageYears >= 65 ? (i.gender === 'male' ? 0.5 : 0.45) : (i.gender === 'male' ? 0.6 : 0.5);
    const fwd = tbwFactor * i.weightKg * (i.sodiumMeqL / 140 - 1);
    out.push({
      id: 'free_water_deficit',
      title: { ar: 'عجز الماء الحر (Free Water Deficit)', en: 'Free Water Deficit (Hypernatremia)' },
      value: round(fwd, 2),
      unit: 'L',
      classification: { ar: 'يُصحح تدريجياً بإشراف طبي', en: 'Correct gradually under MD supervision' },
      formula: 'TBW × (Na / 140 − 1)',
      reference: 'Adrogue & Madias (2000) NEJM',
      status: 'alert',
    });
  }

  // Penn State 2003b (ICU Ventilated Patient)
  if (i.tempC && i.veLMin && i.weightKg > 0) {
    // Mifflin baseline estimate for adult
    const msj = 10 * i.weightKg + 6.25 * 170 - 5 * i.ageYears + (i.gender === 'male' ? 5 : -161);
    const psu = msj * 0.96 + i.tempC * 167 + i.veLMin * 31 - 6212;
    out.push({
      id: 'penn_state_2003b',
      title: { ar: 'معادلة Penn State 2003b (عناية مركزة)', en: 'Penn State 2003b (ICU Ventilated)' },
      value: round(Math.max(0, psu), 0),
      unit: 'kcal/day',
      classification: { ar: 'للمرضى على جهاز التنفس الصناعي فقط', en: 'Mechanical ventilation ICU patients' },
      formula: 'Mifflin(0.96) + Tmax(167) + Ve(31) − 6212',
      reference: 'Frankenfield et al. (2003) JPEN',
      status: 'info',
    });
  }

  return out;
}

// ---------- Comprehensive 30+ Macro & Micronutrient Profile ----------
export interface NutrientLine {
  key: string;
  labelAr: string;
  labelEn: string;
  value: number;
  unit: string;
  ul?: string;
  noteAr: string;
  noteEn: string;
  group: 'macro_detail' | 'vitamin' | 'mineral';
}

export function calculateFullNutrientProfile(params: {
  targetKcal: number;
  weightKg: number;
  ageYears: number;
  gender: Gender;
  carbsG: number;
  fiberG: number;
  fatG: number;
  clinicalProfile?: MacroInput['clinicalProfile'];
}): NutrientLine[] {
  const { targetKcal, weightKg, ageYears, gender, carbsG, fiberG, fatG, clinicalProfile = 'general' } = params;
  const isPreg = clinicalProfile === 'pregnancy';
  const isCkd = clinicalProfile === 'ckd_non_dialysis' || clinicalProfile === 'dialysis';
  const isHtn = clinicalProfile === 'hypertension';
  const isMale = gender === 'male';
  const isOlder = ageYears >= 51;
  const isSenior = ageYears >= 70;

  const netCarbs = Math.max(0, round(carbsG - fiberG, 1));
  const addedSugarMax = round((targetKcal * 0.05) / 4, 1); // WHO conditional <5%
  const solubleFiber = round(fiberG * 0.3, 1);
  const insolubleFiber = round(fiberG * 0.7, 1);
  const sfaMaxG = round((targetKcal * (clinicalProfile === 'dyslipidemia' ? 0.07 : 0.09)) / 9, 1);
  const mufaG = round((targetKcal * 0.14) / 9, 1);
  const pufaG = round(Math.max(0, fatG - sfaMaxG - mufaG), 1);
  const omega6G = isMale ? (isOlder ? 14 : 17) : (isOlder ? 11 : 12);
  const omega3AlaG = isPreg ? 1.4 : isMale ? 1.6 : 1.1;
  const epaDhaMg = clinicalProfile === 'dyslipidemia' ? 1000 : isPreg ? 300 : 500;
  const cholesterolMaxMg = clinicalProfile === 'dyslipidemia' || clinicalProfile === 'diabetes' ? 200 : 300;
  const transFatMaxG = round((targetKcal * 0.01) / 9, 1);
  const waterMl = clinicalProfile === 'dialysis' ? round(weightKg * 15, 0) : round(weightKg * 32, 0);

  return [
    // Detailed Macro & Fatty Acid Fractions
    { key: 'net_carbs', labelAr: 'صافي الكربوهيدرات', labelEn: 'Net Carbs', value: netCarbs, unit: 'g', noteAr: 'إجمالي الكارب − الألياف', noteEn: 'Total carbs − fiber', group: 'macro_detail' },
    { key: 'added_sugar', labelAr: 'السكر المضاف (الحد الأقصى)', labelEn: 'Added Sugar (max)', value: addedSugarMax, unit: 'g', ul: '<5–10% kcal', noteAr: 'توصية WHO <5% مثالي', noteEn: 'WHO optimal <5%', group: 'macro_detail' },
    { key: 'soluble_fiber', labelAr: 'الألياف الذائبة', labelEn: 'Soluble Fiber', value: solubleFiber, unit: 'g', noteAr: 'لخفض الكوليسترول والسكري', noteEn: 'Cholesterol & glycemic control', group: 'macro_detail' },
    { key: 'insoluble_fiber', labelAr: 'الألياف غير الذائبة', labelEn: 'Insoluble Fiber', value: insolubleFiber, unit: 'g', noteAr: 'لدعم حركة القولون', noteEn: 'Bowel regularity', group: 'macro_detail' },
    { key: 'sfa', labelAr: 'الدهون المشبعة (الحد الأقصى)', labelEn: 'Saturated Fat (SFA max)', value: sfaMaxG, unit: 'g', ul: '<7–10%', noteAr: 'تخفض لـ <7% في القلب والدهون', noteEn: '<7% in dyslipidemia', group: 'macro_detail' },
    { key: 'mufa', labelAr: 'دهون أحادية غير مشبعة (MUFA)', labelEn: 'Monounsaturated Fat (MUFA)', value: mufaG, unit: 'g', noteAr: 'زيت زيتون، أفوكادو، لوز', noteEn: 'Olive oil, avocado, almonds', group: 'macro_detail' },
    { key: 'pufa', labelAr: 'دهون متعددة غير مشبعة (PUFA)', labelEn: 'Polyunsaturated Fat (PUFA)', value: pufaG, unit: 'g', noteAr: 'أسماك دهنية، جوز، بذور', noteEn: 'Fatty fish, walnuts, seeds', group: 'macro_detail' },
    { key: 'omega3_ala', labelAr: 'أوميجا 3 (ALA)', labelEn: 'Omega-3 (ALA)', value: omega3AlaG, unit: 'g', noteAr: 'بذور كتان وشيا وجوز', noteEn: 'Flax, chia, walnuts', group: 'macro_detail' },
    { key: 'epa_dha', labelAr: 'أوميجا 3 بحرية (EPA+DHA)', labelEn: 'Omega-3 (EPA+DHA)', value: epaDhaMg, unit: 'mg', noteAr: 'سلمون/ماكريل/مكمل موصى', noteEn: 'Fatty fish / clinical target', group: 'macro_detail' },
    { key: 'omega6', labelAr: 'أوميجا 6 (LA)', labelEn: 'Omega-6 (Linoleic Acid)', value: omega6G, unit: 'g', noteAr: 'توازن النسبة مع أوميجا 3', noteEn: 'AI (NASEM DRI)', group: 'macro_detail' },
    { key: 'trans_fat', labelAr: 'الدهون المتحولة (الحد الأقصى)', labelEn: 'Trans Fat (max)', value: transFatMaxG, unit: 'g', ul: '<1% kcal', noteAr: 'الأفضل التجنب التام', noteEn: 'WHO: keep <1% / avoid', group: 'macro_detail' },
    { key: 'cholesterol', labelAr: 'الكوليسترول الغذائي (حد أقصى)', labelEn: 'Dietary Cholesterol (cap)', value: cholesterolMaxMg, unit: 'mg', ul: '200–300 mg', noteAr: 'مخفض في السكري واضطراب الدهون', noteEn: 'Lowered in DM/CVD', group: 'macro_detail' },
    { key: 'water_cups', labelAr: 'الماء اليومي (أكواب 250 مل)', labelEn: 'Hydration (250 mL cups)', value: round(waterMl / 250, 1), unit: 'cups', noteAr: `${waterMl} مل/يوم`, noteEn: `${waterMl} mL/day`, group: 'macro_detail' },

    // 13 Essential Vitamins (NASEM DRI)
    { key: 'vit_a', labelAr: 'فيتامين A', labelEn: 'Vitamin A (RAE)', value: isPreg ? 770 : isMale ? 900 : 700, unit: 'mcg', ul: '3,000 mcg', noteAr: 'المناعة والرؤية', noteEn: 'Vision & immunity', group: 'vitamin' },
    { key: 'vit_d', labelAr: 'فيتامين D', labelEn: 'Vitamin D', value: isSenior ? 800 : 600, unit: 'IU', ul: '4,000 IU', noteAr: 'العظام والمناعة (15–20 mcg)', noteEn: 'Bone & immunity', group: 'vitamin' },
    { key: 'vit_e', labelAr: 'فيتامين E', labelEn: 'Vitamin E (α-tocopherol)', value: 15, unit: 'mg', ul: '1,000 mg', noteAr: 'مضاد أكسدة', noteEn: 'Antioxidant', group: 'vitamin' },
    { key: 'vit_k', labelAr: 'فيتامين K', labelEn: 'Vitamin K', value: isMale ? 120 : 90, unit: 'mcg', noteAr: 'يُثبّت مع دواء الوارفارين', noteEn: 'Stabilize on Warfarin', group: 'vitamin' },
    { key: 'vit_c', labelAr: 'فيتامين C', labelEn: 'Vitamin C', value: isPreg ? 85 : isMale ? 90 : 75, unit: 'mg', ul: '2,000 mg', noteAr: 'امتصاص الحديد والكولاجين', noteEn: 'Iron absorption & collagen', group: 'vitamin' },
    { key: 'vit_b1', labelAr: 'فيتامين B1 (ثيامين)', labelEn: 'Thiamin (B1)', value: isPreg ? 1.4 : isMale ? 1.2 : 1.1, unit: 'mg', noteAr: 'هام في سوء التغذية وإعادة التغذية', noteEn: 'Critical in refeeding', group: 'vitamin' },
    { key: 'vit_b2', labelAr: 'فيتامين B2 (ريبوفلافين)', labelEn: 'Riboflavin (B2)', value: isPreg ? 1.4 : isMale ? 1.3 : 1.1, unit: 'mg', noteAr: 'استقلاب الطاقة', noteEn: 'Energy metabolism', group: 'vitamin' },
    { key: 'vit_b3', labelAr: 'فيتامين B3 (نياسين)', labelEn: 'Niacin (B3)', value: isPreg ? 18 : isMale ? 16 : 14, unit: 'mg', ul: '35 mg', noteAr: 'صحة الأعصاب والجلد', noteEn: 'NE (DRI)', group: 'vitamin' },
    { key: 'vit_b5', labelAr: 'فيتامين B5 (بانتوثينيك)', labelEn: 'Pantothenic Acid (B5)', value: isPreg ? 6 : 5, unit: 'mg', noteAr: 'AI (NASEM)', noteEn: 'AI (NASEM)', group: 'vitamin' },
    { key: 'vit_b6', labelAr: 'فيتامين B6 (بيريدوكسين)', labelEn: 'Vitamin B6', value: isPreg ? 1.9 : isOlder ? (isMale ? 1.7 : 1.5) : 1.3, unit: 'mg', ul: '100 mg', noteAr: 'تمثيل البروتين', noteEn: 'Amino acid metabolism', group: 'vitamin' },
    { key: 'vit_b7', labelAr: 'فيتامين B7 (بيوتين)', labelEn: 'Biotin (B7)', value: 30, unit: 'mcg', noteAr: 'الشعر والجلد (AI)', noteEn: 'AI (NASEM)', group: 'vitamin' },
    { key: 'vit_b9', labelAr: 'حمض الفوليك (B9)', labelEn: 'Folate (B9 DFE)', value: isPreg ? 600 : 400, unit: 'mcg', ul: '1,000 mcg', noteAr: 'أساسي في الحمل والأنيميا', noteEn: 'Pregnancy & RBCs', group: 'vitamin' },
    { key: 'vit_b12', labelAr: 'فيتامين B12 (كوبالامين)', labelEn: 'Vitamin B12', value: isPreg ? 2.6 : 2.4, unit: 'mcg', noteAr: 'يُراقب مع ميتفورمين وPPI', noteEn: 'Monitor on Metformin/PPI', group: 'vitamin' },

    // 12 Essential Minerals & Electrolytes
    { key: 'ca', labelAr: 'الكالسيوم', labelEn: 'Calcium', value: isSenior || (isOlder && !isMale) ? 1200 : 1000, unit: 'mg', ul: '2,500 mg', noteAr: 'صحة العظام', noteEn: 'Bone mineral density', group: 'mineral' },
    { key: 'fe', labelAr: 'الحديد', labelEn: 'Iron', value: isPreg ? 27 : !isMale && ageYears < 51 ? 18 : 8, unit: 'mg', ul: '45 mg', noteAr: 'يُعزز مع فيتامين C', noteEn: 'Pair with Vitamin C', group: 'mineral' },
    { key: 'mg', labelAr: 'المغنيسيوم', labelEn: 'Magnesium', value: isMale ? (ageYears >= 31 ? 420 : 400) : isPreg ? 350 : (ageYears >= 31 ? 320 : 310), unit: 'mg', ul: '350 mg supp', noteAr: 'العضلات والنوم والضغط', noteEn: 'BP, muscle & glycemic health', group: 'mineral' },
    { key: 'p', labelAr: 'الفوسفور', labelEn: 'Phosphorus', value: isCkd ? 800 : 700, unit: 'mg', ul: '4,000 mg', noteAr: isCkd ? 'يُقيد حسب تحاليل الكلى' : 'صحة العظام والطاقة', noteEn: isCkd ? 'CKD: check serum PO4' : 'RDA', group: 'mineral' },
    { key: 'k', labelAr: 'البوتاسيوم', labelEn: 'Potassium', value: isCkd ? 2000 : isHtn ? 4700 : (isMale ? 3400 : 2600), unit: 'mg', noteAr: isCkd ? 'يُضبط حسب K+ بالدم' : 'يدعم خفض ضغط الدم', noteEn: isCkd ? 'Adjust to serum K+' : 'DASH / DRI', group: 'mineral' },
    { key: 'na', labelAr: 'الصوديوم (حد أقصى)', labelEn: 'Sodium (max)', value: isHtn ? 1500 : isCkd ? 2000 : 2300, unit: 'mg', ul: '2,300 mg', noteAr: isHtn ? 'موصى لخفض الضغط' : 'WHO/AHA الحد اليومي', noteEn: 'AHA/WHO/KDIGO', group: 'mineral' },
    { key: 'zn', labelAr: 'الزنك', labelEn: 'Zinc', value: isPreg ? 11 : isMale ? 11 : 8, unit: 'mg', ul: '40 mg', noteAr: 'التئام الجروح والمناعة', noteEn: 'Immunity & wound healing', group: 'mineral' },
    { key: 'cu', labelAr: 'النحاس', labelEn: 'Copper', value: isPreg ? 1000 : 900, unit: 'mcg', ul: '10,000 mcg', noteAr: 'هام مع مكملات الزنك العالية', noteEn: 'Watch high-dose Zn', group: 'mineral' },
    { key: 'mn', labelAr: 'المنجنيز', labelEn: 'Manganese', value: isMale ? 2.3 : 1.8, unit: 'mg', ul: '11 mg', noteAr: 'AI (NASEM)', noteEn: 'AI (NASEM)', group: 'mineral' },
    { key: 'se', labelAr: 'السيلينيوم', labelEn: 'Selenium', value: isPreg ? 60 : 55, unit: 'mcg', ul: '400 mcg', noteAr: 'الغدة الدرقية والأكسدة', noteEn: 'Thyroid & antioxidant', group: 'mineral' },
    { key: 'iodine', labelAr: 'اليود', labelEn: 'Iodine', value: isPreg ? 220 : 150, unit: 'mcg', ul: '1,100 mcg', noteAr: 'وظيفة الغدة الدرقية', noteEn: 'Thyroid synthesis', group: 'mineral' },
    { key: 'cr', labelAr: 'الكروميوم', labelEn: 'Chromium', value: isMale ? (isOlder ? 30 : 35) : (isOlder ? 20 : 25), unit: 'mcg', noteAr: 'AI (NASEM)', noteEn: 'AI (NASEM)', group: 'mineral' },
  ];
}
