import type { NavSection } from '../src/types.ts';

export type ManualGroupId = 'overview' | 'clinical' | 'nutrition' | 'records' | 'system';

export interface Bilingual {
  ar: string;
  en: string;
}

export interface ManualEntry {
  id: NavSection;
  group: ManualGroupId;
  title: Bilingual;
  purpose: Bilingual;
  steps: { ar: string[]; en: string[] };
  caseTitle: Bilingual;
  caseExample: Bilingual;
}

export interface EndToEndCase {
  id: string;
  title: Bilingual;
  profile: Bilingual;
  steps: Array<{ screenId: NavSection; action: Bilingual }>;
}

export const MANUAL_GROUPS: Array<{ id: 'all' | ManualGroupId; label: Bilingual }> = [
  { id: 'all', label: { ar: 'كل الأقسام (59)', en: 'All Sections (59)' } },
  { id: 'overview', label: { ar: 'الرئيسية', en: 'Overview' } },
  { id: 'clinical', label: { ar: 'التقييم السريري', en: 'Clinical Assessment' } },
  { id: 'nutrition', label: { ar: 'التخطيط الغذائي', en: 'Nutrition Planning' } },
  { id: 'records', label: { ar: 'السجلات والمتابعة', en: 'Records & Monitoring' } },
  { id: 'system', label: { ar: 'التقارير والنظام', en: 'Reports & System' } },
];

export const MANUAL_ENTRIES: ManualEntry[] = [
  // ---------- Overview (4) ----------
  {
    id: 'dashboard',
    group: 'overview',
    title: { ar: 'لوحة التحكم', en: 'Dashboard' },
    purpose: {
      ar: 'نظرة سريعة على حالة العيادة: عدد المرضى النشطين، الحالات عالية الخطورة، مواعيد اليوم، وأحدث الزيارات والتنبيهات.',
      en: 'Instant overview of active patients, high-risk flags, today/upcoming appointments, recent visits, and alerts.',
    },
    steps: {
      ar: ['افتحها في بداية يوم العمل لمراجعة المواعيد.', 'راجع قائمة التنبيهات للحالات عالية الخطورة.', 'اضغط على أي مريض للانتقال مباشرة إلى ملفه.'],
      en: ['Open at the start of the day to review scheduled visits.', 'Check clinical risk alerts.', 'Click any patient row to jump into their chart.'],
    },
    caseTitle: { ar: 'صباح العيادة اليومي', en: 'Daily Morning Huddle' },
    caseExample: {
      ar: 'يظهر أن «الحاج محمود (CKD G3b)» لديه متابعة اليوم و«أ. سارة (حمل)» عليها تنبيه أمان يمنع الحميات القاسية، فيجهز الأخصائي ملفهما قبل الدخول.',
      en: 'Shows Mr. Mahmoud (CKD G3b) scheduled today and Mrs. Sara (pregnant) flagged for strict-deficit protection before clinic starts.',
    },
  },
  {
    id: 'patients',
    group: 'overview',
    title: { ar: 'إدارة المرضى', en: 'Patients' },
    purpose: {
      ar: 'السجل الطبي المركزي للمريض: البيانات الأساسية، الأمراض المزمنة، الأدوية، الحساسية، عدم التحمل، وعلامات الأمان الخاصة (حمل/رضاعة/حرج/اضطراب أكل).',
      en: 'Central patient registry covering demographics, chronic diseases, medications, allergies, lifestyle, and clinical safety flags.',
    },
    steps: {
      ar: ['اضغط «إضافة مريض جديد» وأدخل البيانات الأساسية.', 'دوّن الأمراض والأدوية والحساسية بدقة لتفعيل الفحص التلقائي.', 'اختر المريض من الشريط العلوي لتعبئة بياناته في باقي الشاشات.'],
      en: ['Click Add Patient and complete baseline details.', 'Record diseases, meds, and allergies to activate safety guards.', 'Select the active patient in the top bar for all modules.'],
    },
    caseTitle: { ar: 'أستاذ خالد (48 سنة — سكري نوع 2)', en: 'Mr. Khaled (48y — T2DM)' },
    caseExample: {
      ar: 'طول 175 سم، وزن 98 كجم، سكري نوع 2 + ضغط، يتناول Metformin و Lisinopril، حساسية من الفول السوداني. حفظ الملف يفعّل تنبيه B12 ويستبعد الفول السوداني تلقائياً.',
      en: '175 cm, 98 kg, T2DM + HTN on Metformin & Lisinopril, peanut allergy. Saving auto-enables B12 alerts and excludes peanuts from plans.',
    },
  },
  {
    id: 'patientTransfer',
    group: 'overview',
    title: { ar: 'نقل/تصدير ملف مريض', en: 'Patient Import/Export' },
    purpose: {
      ar: 'تصدير ملف مريض كامل بصيغة JSON (شامل الزيارات والتحاليل والخطط) ونقله لجهاز أو فرع آخر واستيراده دون فقدان أي سجل.',
      en: 'Export/import a full single-patient JSON bundle across branches or computers with zero data loss.',
    },
    steps: {
      ar: ['اختر المريض واضغط «تصدير ملف JSON».', 'انقل الملف بأمان للفرع/الجهاز الآخر.', 'افتح نفس الشاشة واختر الملف للاستيراد.'],
      en: ['Select the patient and export the JSON file.', 'Transfer securely to the destination clinic PC.', 'Import the file on the same screen.'],
    },
    caseTitle: { ar: 'انتقال مريض بين فرعين', en: 'Branch-to-Branch Transfer' },
    caseExample: {
      ar: 'مريضة انتقلت من فرع القاهرة للإسكندرية؛ تم تصدير 12 زيارة و4 تحاليل خلال ثانيتين واستكمال خطتها مباشرة دون إعادة الإدخال.',
      en: 'A patient moving cities transfers 12 visits and 4 lab panels in seconds without re-keying records.',
    },
  },
  {
    id: 'patientPortal',
    group: 'overview',
    title: { ar: 'بوابة المريض QR', en: 'Patient QR Portal' },
    purpose: {
      ar: 'إنشاء رابط ورمز QR مؤمّن للقراءة فقط يعرض للمريض خطته وأهدافه على هاتفه بدون إنشاء حساب أو كلمة مرور.',
      en: 'Generate a revocable read-only QR link so patients view their plan and goals on mobile without accounts.',
    },
    steps: {
      ar: ['اختر المريض واضبط مدة صلاحية الرابط.', 'اضغط «توليد رابط QR» ليمسحه المريض بكاميرا هاتفه.', 'يمكنك إلغاء الرابط في أي وقت.'],
      en: ['Pick a patient and expiry window.', 'Generate the QR code for mobile scanning.', 'Revoke the token anytime.'],
    },
    caseTitle: { ar: 'مراجعة الخطة على الهاتف', en: 'Mobile Plan Access' },
    caseExample: {
      ar: 'يمسح المريض الكود أثناء الخروج فتفتح له صفحته الشخصية بالقيم المسموحة فقط دون أي ملاحظات عيادة داخلية.',
      en: 'Patient scans the QR before leaving to open only their published goals and plan with zero internal notes exposed.',
    },
  },

  // ---------- Clinical (14) ----------
  {
    id: 'anthropometry',
    group: 'clinical',
    title: { ar: 'الحسابات الجسمانية', en: 'Anthropometry' },
    purpose: {
      ar: 'حساب 11+ مؤشراً (BMI، الوزن المثالي Devine/Robinson، المعدل ABW، WHR، WHtR، BSA، نسبة الدهون US Navy، ومنحنى نمو WHO للأطفال 5–19 سنة).',
      en: 'Computes BMI, IBW (Devine/Robinson), ABW, WHR, WHtR, BSA, US Navy BF%, weight-change %, and WHO 5–19y growth curves.',
    },
    steps: {
      ar: ['راجع الطول والوزن والعمر ومحيطات الخصر والورك والرقبة.', 'لاحظ التحويل التلقائي لمنحنى WHO عند اختيار طفل.', 'اضغط حفظ لتسجيل القياس في تاريخ المريض.'],
      en: ['Verify height, weight, age, and circumferences.', 'WHO BMI-for-age auto-activates for ages 5–19.', 'Save measurements to history.'],
    },
    caseTitle: { ar: 'طفل 10 سنوات — طول 138 سم، وزن 43 كجم', en: '10y Child — 138 cm, 43 kg' },
    caseExample: {
      ar: 'بدلاً من قراءة BMI البالغين الخاطئة (22.6)، يطبّق البرنامج منحنى WHO تلقائياً ويصنّف الحالة فوق المئين 95 لتبدأ خطة عائلية لطيفة بدون حرمان.',
      en: 'Instead of misleading adult BMI (22.6), WHO BMI-for-age flags >95th percentile so care focuses on gentle family habits.',
    },
  },
  {
    id: 'inbody',
    group: 'clinical',
    title: { ar: 'تحليل InBody وتكوين الجسم', en: 'InBody Composition' },
    purpose: {
      ar: 'تسجيل ومقارنة الكتلة العضلية (SMM)، كتلة الدهون (BFM)، الدهون الحشوية، الماء الكلي (TBW)، وECW/TBW عبر الجلسات.',
      en: 'Tracks SMM, BFM, visceral fat, TBW, BMR, and ECW/TBW trends across visits.',
    },
    steps: {
      ar: ['أدخل قراءة الجهاز مع توحيد ظروف القياس.', 'قارن تغيّر الدهون مقابل العضلات في الرسم البياني.'],
      en: ['Enter session readings under consistent fasting conditions.', 'Compare fat loss vs. lean mass retention.'],
    },
    caseTitle: { ar: 'ثبات الميزان رغم التحسن الفعلي', en: 'Scale Plateau vs Real Progress' },
    caseExample: {
      ar: 'انخفض الوزن 2 كجم فقط، لكن InBody أثبت فقدان 3.4 كجم دهون وزيادة 1.4 كجم عضلات مع هبوط الدهون الحشوية من 13 إلى 10.',
      en: 'Only -2 kg on the scale, yet InBody confirms -3.4 kg fat loss and +1.4 kg muscle gain (visceral fat 13 → 10).',
    },
  },
  {
    id: 'progressPhotos',
    group: 'clinical',
    title: { ar: 'صور قبل/بعد للتقدم', en: 'Progress Photos' },
    purpose: {
      ar: 'حفظ صور متابعة بموافقة المريض ومقارنتها جنباً إلى جنب لتوثيق التغير الشكلي.',
      en: 'Consent-based before/after photo tracking with side-by-side comparison.',
    },
    steps: {
      ar: ['وثّق موافقة المريض أولاً.', 'ارفع صوراً بزاوية وإضاءة ثابتة وقارن بين تاريخين.'],
      en: ['Confirm patient consent first.', 'Upload consistent-angle photos and compare dates.'],
    },
    caseTitle: { ar: 'متابعة رياضي في مرحلة التنشيف', en: 'Athlete Cutting Phase' },
    caseExample: {
      ar: 'بعد ثبات الوزن عند 82 كجم لثلاثة أسابيع، أظهرت المقارنة البصرية انخفاضاً واضحاً في الخصر مما رفع التزام المريض.',
      en: 'During a 3-week plateau at 82 kg, visual comparison revealed clear waist reduction and restored motivation.',
    },
  },
  {
    id: 'energy',
    group: 'clinical',
    title: { ar: 'احتياجات الطاقة', en: 'Energy Needs' },
    purpose: {
      ar: 'مقارنة 8 معادلات علمية لـ BMR/REE وحساب TDEE وفق النشاط وتحديد العجز أو الفائض اليومي.',
      en: 'Side-by-side comparison of 8 BMR/REE equations plus TDEE and deficit/surplus goal.',
    },
    steps: {
      ar: ['قارن النتائج واختر المعادلة الأنسب (Mifflin لمعظم البالغين، Katch-McArdle مع نسبة دهون دقيقة).', 'حدد مستوى النشاط ومقدار العجز/الزيادة.', 'اعتمد السعرات لإرسالها للمغذيات.'],
      en: ['Select the right equation (Mifflin for general adults; Katch-McArdle when BF% is known).', 'Set activity and deficit.', 'Apply target kcal.'],
    },
    caseTitle: { ar: 'منى (34 سنة — 86 كجم، 162 سم)', en: 'Mona (34y — 86 kg, 162 cm)' },
    caseExample: {
      ar: 'Mifflin-St Jeor تعطي BMR ≈ 1,546 وTDEE ≈ 2,126 kcal مع نشاط خفيف. بخصم 500 kcal يُعتمد هدف 1,625 kcal/يوم (~0.45 كجم/أسبوع).',
      en: 'Mifflin gives BMR ≈ 1,546 and TDEE ≈ 2,126 kcal (light activity). A 500 kcal deficit sets a safe target of 1,625 kcal/day.',
    },
  },
  {
    id: 'macros',
    group: 'clinical',
    title: { ar: 'المغذيات الكبرى والدقيقة', en: 'Macronutrients' },
    purpose: {
      ar: 'توزيع السعرات إلى بروتين وكارب ودهون بالجرام والنسب وg/kg مع الألياف والماء والفيتامينات والمعادن.',
      en: 'Distributes kcal into protein, carbs, and fat (g, %, g/kg) alongside fiber, fluid, vitamins, and minerals.',
    },
    steps: {
      ar: ['اختر نمط الحالة (متوازن، سكري، كلى، رياضي).', 'عدّل النسب وتأكد من تطابق المجموع مع السعرات المستهدفة.'],
      en: ['Pick a clinical macro profile.', 'Tune ratios while verifying exact kcal reconciliation.'],
    },
    caseTitle: { ar: 'توزيع 1,625 kcal لخسارة صحية', en: '1,625 kcal Weight-Loss Split' },
    caseExample: {
      ar: 'بروتين 25% (102g) لحماية العضل، كارب 45% (183g) مع ألياف 25–30g، ودهون صحية 30% (54g).',
      en: '25% protein (102 g) to preserve lean mass, 45% carbs (183 g) with ≥25–30 g fiber, and 30% fat (54 g).',
    },
  },
  {
    id: 'clinicalCare',
    group: 'clinical',
    title: { ar: 'الفحص والتغذية الأنبوبية/الوريدية', en: 'Screening & EN/PN' },
    purpose: {
      ar: 'أدوات NRS-2002، MUST، MNA-SF، GLIM، NICE Refeeding، وحاسبات التغذية الأنبوبية EN والوريدية TPN/PPN.',
      en: 'Malnutrition screening (NRS-2002, MUST, MNA-SF, GLIM), refeeding risk, and EN/TPN calculators.',
    },
    steps: {
      ar: ['أجرِ فحص سوء التغذية للمريض المنوّم.', 'تحقق من خطر إعادة التغذية قبل رفع السعرات.', 'احسب EN (معدل الضخ والماء الفاصل) أو TPN (GIR والمسار).'],
      en: ['Screen inpatient risk.', 'Assess refeeding risk before feeding aggressively.', 'Compute EN flush/rate or TPN GIR and access route.'],
    },
    caseTitle: { ar: 'مريض 72 سنة فقد 10% من وزنه', en: '72y Inpatient — 10% Weight Loss' },
    caseExample: {
      ar: 'نتيجة NRS-2002 = 5 (معرض للخطر) مع خطر إعادة تغذية عالٍ فيبدأ بـ 600 kcal/يوم مع ثيامين ومراقبة فوسفور وبوتاسيوم وماغنيسيوم.',
      en: 'NRS-2002 = 5 with high NICE refeeding risk → initiates gently at 600 kcal/day with thiamine and electrolyte monitoring.',
    },
  },
  {
    id: 'specialtyCalcs',
    group: 'clinical',
    title: { ar: 'السكري والكبد والكلى والحديد', en: 'Diabetes, Liver & Renal' },
    purpose: {
      ar: 'حاسبات ICR/ISF/Bolus، TIR/GMI، FIB-4، Child-Pugh، MELD، الغسيل الكلوي nPNA، Sampson-NIH LDL، وGanzoni للحديد.',
      en: 'Insulin dosing, TIR/GMI, FIB-4, Child-Pugh, MELD, HD/nPNA, Sampson-NIH LDL, and Ganzoni iron deficit.',
    },
    steps: {
      ar: ['افتح تبويب التخصص المطلوب.', 'أدخل التحاليل والوزن واقرأ التفسير والحدود الآمنة فوراً.'],
      en: ['Select the specialty tab.', 'Input labs and weight to get validated clinical outputs.'],
    },
    caseTitle: { ar: 'دهون ثلاثية 480 mg/dL + سكري نوع 1', en: 'TG 480 mg/dL & T1DM Bolus' },
    caseExample: {
      ar: 'عند TG ≥ 400 تُلغى معادلة Friedewald وتُحسب Sampson-NIH LDL تلقائياً. ولوجبة 60g كارب بسكر 210 (هدف 120، ICR=10، ISF=35) يكون Bolus ≈ 8.6 U.',
      en: 'Sampson-NIH replaces invalid Friedewald when TG ≥ 400. For 60 g carbs at BG 210 (target 120, ICR 10, ISF 35) → 8.6 U bolus.',
    },
  },
  {
    id: 'specialTools',
    group: 'clinical',
    title: { ar: 'الحالات الخاصة وADIME وHall', en: 'Special Cases & ADIME' },
    purpose: {
      ar: 'البتر (Osterkamp)، الوزن الجاف للاستسقاء، الحمل (IOM)، Chumlea للركبة، الحروق (Parkland/Curreri)، ميزان النيتروجين، نموذج Hall، ومذكرة ADIME.',
      en: 'Amputation, dry weight, pregnancy IOM, knee-height Chumlea, burns, nitrogen balance, Hall dynamic weight, and ADIME builder.',
    },
    steps: {
      ar: ['اختر الأداة المناسبة وأدخل القراءات.', 'استخدم نموذج Hall لشرح تباطؤ النزول للمريض بواقعية.'],
      en: ['Select the relevant formula.', 'Use Hall dynamic projection to set realistic weight-loss expectations.'],
    },
    caseTitle: { ar: 'لماذا لا يستمر النزول بنفس السرعة؟', en: 'Dynamic vs Linear Weight Loss' },
    caseExample: {
      ar: 'لرجل 90 كجم بعجز 500 kcal، يبيّن نموذج Hall أن التكيف الأيضي يبطئ النزول طبيعياً مقارنة بقاعدة 3500 kcal الخطية غير الدقيقة.',
      en: 'For a 90 kg man on a 500 kcal deficit, Hall shows realistic adaptation vs the overly optimistic linear 3500 kcal rule.',
    },
  },
  {
    id: 'sportsPediatrics',
    group: 'clinical',
    title: { ar: 'الرياضيون والأطفال والرضّع', en: 'Sports & Pediatrics' },
    purpose: {
      ar: 'توافر الطاقة RED-S، معدل التعرق 150%، Jackson-Pollock، النمو التعويضي، MUAC، سوائل الأطفال Holliday-Segar، وحليب الرضّع.',
      en: 'RED-S energy availability, sweat rate, JP-3 BF%, catch-up growth, MUAC, Holliday-Segar fluids, and infant formula.',
    },
    steps: {
      ar: ['للرياضيين: أدخل الوزن قبل/بعد التمرين والسوائل والزمن.', 'للأطفال: أدخل العمر والوزن ودرجة الجفاف أو MUAC.'],
      en: ['Athletes: enter pre/post weight, duration, and fluid.', 'Pediatrics: enter age, weight, dehydration, or MUAC.'],
    },
    caseTitle: { ar: 'عدّاء 70 كجم فقد 1 كجم خلال ساعة', en: '70 kg Runner Sweat Rate' },
    caseExample: {
      ar: 'مع شرب 500 mL أثناء الجري يكون معدل التعرق 1.5 L/ساعة ويُوصى بتعويض 150% من المفقود مع صوديوم بعد التمرين.',
      en: 'With 500 mL consumed mid-run, sweat rate is 1.5 L/h and 150% post-exercise rehydration is calculated automatically.',
    },
  },
  {
    id: 'wellnessPractice',
    group: 'clinical',
    title: { ar: 'القلب والأورام والسمنة ورمضان', en: 'Cardio, Bariatrics & Fasting' },
    purpose: {
      ar: 'مؤشرات LAP وHSI وMEDAS-14، نتائج جراحات السمنة (%TWL/%EWL)، فرز الأورام PG-SGA، وتوزيع سعرات رمضان.',
      en: 'Cardiometabolic indices (LAP, HSI, MEDAS-14), bariatric %TWL/%EWL, oncology PG-SGA, and Ramadan kcal split.',
    },
    steps: {
      ar: ['أدخل بيانات المتابعة أو الاستبيان.', 'راجع التقييم وتوجيهات التدخل العاجل إن لزم.'],
      en: ['Enter follow-up metrics or screening items.', 'Review severity tier and triage recommendations.'],
    },
    caseTitle: { ar: 'بعد 9 أشهر من تكميم المعدة', en: '9 Months Post-Sleeve' },
    caseExample: {
      ar: 'وزن قبل العملية 120 كجم، مثالي 60 كجم، حالي 84 كجم ← يحسب %TWL = 30% و%EWL = 60% (نجاح ممتاز).',
      en: 'Pre-op 120 kg, ideal 60 kg, current 84 kg → %TWL = 30% and %EWL = 60% (excellent outcome).',
    },
  },
  {
    id: 'glp1Tracker',
    group: 'clinical',
    title: { ar: 'متابعة GLP-1 والتخسيس', en: 'GLP-1 Support' },
    purpose: {
      ar: 'تتبع جرعات Semaglutide/Tirzepatide والأعراض الجانبية مع حماية الكتلة العضلية بحد أدنى آمن من البروتين.',
      en: 'Tracks weekly GLP-1 dosing, GI side effects, hydration, and minimum protein floors to protect lean mass.',
    },
    steps: {
      ar: ['سجّل الجرعة والتاريخ والوزن وأي غثيان أو إمساك.', 'تابع تنبيه انخفاض البروتين أو السوائل.'],
      en: ['Log weekly dose, weight, and GI symptoms.', 'Monitor low-protein or dehydration flags.'],
    },
    caseTitle: { ar: 'مريضة على Semaglutide 1.0 mg', en: 'Semaglutide 1.0 mg Patient' },
    caseExample: {
      ar: 'بسبب الغثيان هبط أكلها إلى 850 kcal فقط؛ يُوصي الأخصائي بـ 5 وجبات صغيرة خفيفة الدسم وعالية البروتين لتجنب هزل العضلات.',
      en: 'Intake dropped to 850 kcal from nausea → switched to 5 small, low-fat, protein-forward meals.',
    },
  },
  {
    id: 'reverseDiet',
    group: 'clinical',
    title: { ar: 'التثبيت ورفع السعرات', en: 'Reverse Dieting' },
    purpose: {
      ar: 'رفع السعرات تدريجياً أسبوعاً بعد أسبوع من حمية منخفضة إلى مستوى التثبيت دون ارتداد سريع في الوزن.',
      en: 'Gradual week-by-week calorie ramp back to maintenance with preserved protein floors.',
    },
    steps: {
      ar: ['أدخل السعرات الحالية والمستهدفة ومقدار الزيادة الأسبوعية.', 'راجع جدول الأسابيع ووزن المريض كل أسبوعين.'],
      en: ['Set start kcal, target kcal, and weekly step.', 'Follow the multi-week ramp while tracking weight.'],
    },
    caseTitle: { ar: 'تثبيت الوزن بعد حمية 1,400 kcal', en: 'Maintenance After 1,400 kcal' },
    caseExample: {
      ar: 'رفع تدريجي من 1,400 إلى 2,000 kcal على مدار 7 أسابيع (+85–100 kcal/أسبوع) مع ثبات البروتين يومياً.',
      en: '7-week ramp from 1,400 to 2,000 kcal (+85–100 kcal/week) preventing rebound gain.',
    },
  },
  {
    id: 'hydrationTracker',
    group: 'clinical',
    title: { ar: 'حاسبة الماء والإلكتروليت', en: 'Hydration & Electrolytes' },
    purpose: {
      ar: 'حساب الاحتياج اليومي من السوائل حسب الوزن والحرارة والنشاط مع سقف أمان لمرضى الكلى أو قصور القلب.',
      en: 'Daily fluid and electrolyte calculation with automatic medical caps for CKD or heart failure.',
    },
    steps: {
      ar: ['أدخل الوزن ومدة التمرين والطقس.', 'فعّل قيد السوائل الطبي إن وجد (مثلاً 1,500 mL).'],
      en: ['Enter weight, exercise minutes, and climate.', 'Apply medical fluid restriction when indicated.'],
    },
    caseTitle: { ar: 'مريض كلى بسقف سوائل 1,500 mL', en: 'CKD 1,500 mL Fluid Cap' },
    caseExample: {
      ar: 'حتى في الجو الحار يثبّت البرنامج الحد الأقصى عند 1,500 mL/يوم بدلاً من التوصية الطبيعية المرتفعة (> 2,500 mL).',
      en: 'Even in hot weather the calculator enforces the ≤1,500 mL cap safely.',
    },
  },
  {
    id: 'sleepStressTracker',
    group: 'clinical',
    title: { ar: 'تقييم النوم والتوتر', en: 'Sleep & Stress' },
    purpose: {
      ar: 'قياس جودة النوم ومقياس التوتر PSS-4 (مع العكس التلقائي للأسئلة الإيجابية) وأثرهما على الشهية والالتزام.',
      en: 'Scores sleep quality and PSS-4 perceived stress (auto reverse-scoring) to uncover adherence barriers.',
    },
    steps: {
      ar: ['أدخل ساعات النوم ومرات الاستيقاظ.', 'أجب عن أسئلة PSS-4 الأربعة واقرأ مستوى التوتر والتوصيات.'],
      en: ['Log sleep hours and awakenings.', 'Complete the 4 PSS-4 items to classify stress level.'],
    },
    caseTitle: { ar: 'موظف بنوم 5 ساعات وPSS-4 = 16', en: 'High-Stress 5h Sleeper' },
    caseExample: {
      ar: 'بدلاً من خفض السعرات أكثر بسبب النهم الليلي، يعالج الأخصائي وقت العشاء والكافيين وروتين النوم أولاً.',
      en: 'Addresses evening routine, meal timing, and caffeine before cutting calories further.',
    },
  },

  // ---------- Nutrition (18) ----------
  {
    id: 'dietaryRecall',
    group: 'nutrition',
    title: { ar: 'الاستدعاء الغذائي 24س وFFQ', en: '24h Recall & FFQ' },
    purpose: {
      ar: 'مقارنة ما أكله المريض فعلياً خلال 24 ساعة بأهدافه لكشف الفجوات السعرية والبروتينية، مع تقييم FFQ.',
      en: 'Compares actual 24-hour intake against targets and scores habitual FFQ diet quality.',
    },
    steps: {
      ar: ['دوّن كل ما تناوله المريض بالكميات الفعلية.', 'راجع الفارق في السعرات والبروتين وأكمل بنود FFQ.'],
      en: ['Log every food/drink consumed in 24h.', 'Review kcal/protein gaps and complete FFQ.'],
    },
    caseTitle: { ar: '«أكلي قليل جداً لكن وزني ثابت!»', en: 'Hidden Calories Discovery' },
    caseExample: {
      ar: 'كشف التحليل أن القهوة المحلّاة والمخبوزات بين الوجبات تضيف 780 kcal بينما البروتين أقل من 55% من المطلوب.',
      en: 'Recall reveals 780 kcal from sweetened lattes and pastries while protein sits below 55% of target.',
    },
  },
  {
    id: 'symptomDiary',
    group: 'nutrition',
    title: { ar: 'مفكرة الأعراض والالتزام', en: 'Symptom Diary' },
    purpose: {
      ar: 'ربط الأعراض الهضمية أو العامة (انتفاخ، حرقة، إمساك، دوخة) بالوجبات المشتبه بها ومستوى الالتزام.',
      en: 'Correlates GI or systemic symptoms with meals and daily adherence scores.',
    },
    steps: {
      ar: ['سجّل العرض والشدة (1–5) والطعام المشتبه به.', 'راجع النمط المتكرر قبل تعديل الخطة.'],
      en: ['Log symptom, severity (1–5), and suspect foods.', 'Spot recurring triggers across days.'],
    },
    caseTitle: { ar: 'انتفاخ متكرر مع القولون العصبي', en: 'IBS Trigger Pattern' },
    caseExample: {
      ar: 'أظهرت المفكرة تكرر الانتفاخ أيام تناول البقوليات والتفاح، فجرّب الأخصائي خفض FODMAP وتحسنت الأعراض.',
      en: 'Repeated bloating traced to legumes and apples led to a targeted low-FODMAP trial.',
    },
  },
  {
    id: 'familyMeals',
    group: 'nutrition',
    title: { ar: 'خطط التغذية العائلية', en: 'Family Portions' },
    purpose: {
      ar: 'تقسيم وجبة منزلية واحدة بالجرام لكل فرد في الأسرة حسب هدف سعراته دون الحاجة لطبخ منفصل.',
      en: 'Splits one shared home-cooked meal into gram-accurate portions for every family member.',
    },
    steps: {
      ar: ['أضف أفراد الأسرة وأهداف سعراتهم.', 'أدخل الوجبة ليظهر نصيب كل فرد بدقة.'],
      en: ['Add family members and kcal goals.', 'Enter the dish to generate personalized portions.'],
    },
    caseTitle: { ar: 'وجبة واحدة لأسرة من 3 أفراد', en: 'One Pot, Three Goals' },
    caseExample: {
      ar: 'الأم 1,500 kcal، الطفل 1,700 kcal، الأب 2,200 kcal ← نفس صينية الدجاج والأرز تُقسم (120g / 160g / 240g أرز).',
      en: 'Mom (1,500), child (1,700), dad (2,200) share one chicken-and-rice meal with scaled gram portions.',
    },
  },
  {
    id: 'recipeScaler',
    group: 'nutrition',
    title: { ar: 'محجّم ومحلّل الوصفات', en: 'Recipe Scaler' },
    purpose: {
      ar: 'ضرب أو تقسيم مقادير أي وصفة من عدد حصص إلى آخر مع إعادة حساب السعرات والماكروز لكل حصة.',
      en: 'Scales recipe ingredients proportionally across serving counts with exact per-serving macros.',
    },
    steps: {
      ar: ['أدخل المكونات وعدد الحصص الأصلي والمطلوب.', 'اعتمد المقادير الجديدة لتجهيز الوجبات (Meal Prep).'],
      en: ['Add ingredients, base servings, and target servings.', 'Use scaled weights for accurate meal prep.'],
    },
    caseTitle: { ar: 'تحضير 5 علب شوفان للعمل', en: '5-Day Meal Prep Oats' },
    caseExample: {
      ar: 'تحويل وصفة من حصتين إلى 5 حصص يضرب المقادير ×2.5 تلقائياً مع عرض سعرات كل علبة بدقة.',
      en: 'Scaling 2 → 5 servings multiplies every ingredient ×2.5 and shows exact kcal per container.',
    },
  },
  {
    id: 'workoutFueling',
    group: 'nutrition',
    title: { ar: 'تغذية ما قبل وبعد التمرين', en: 'Workout Fueling' },
    purpose: {
      ar: 'تحديد كارب وبروتين وسوائل ما قبل وأثناء وبعد التمرين حسب الوزن والمدة والشدة.',
      en: 'Pre-, intra-, and post-workout carb, protein, and fluid targets tuned to duration and intensity.',
    },
    steps: {
      ar: ['أدخل وزن الرياضي ومدة التمرين وشدته.', 'راجع نافذة «أثناء التمرين» التي تتفعّل للجلسات الطويلة/العالية.'],
      en: ['Enter weight, duration, and intensity.', 'Intra-workout carbs auto-enable for long/intense sessions.'],
    },
    caseTitle: { ar: 'لاعب كرة 70 كجم — 90 دقيقة شدة عالية', en: '90-min High-Intensity Training' },
    caseExample: {
      ar: 'يقترح النظام ~68g كارب أثناء التمرين مع سوائل أعلى، مقارنة بـ 0g لجلسة مشي خفيف 40 دقيقة.',
      en: 'Recommends ~68 g intra-workout carbs vs 0 g for a light 40-min walk.',
    },
  },
  {
    id: 'allergySwapMatrix',
    group: 'nutrition',
    title: { ar: 'بدائل الحساسية وعدم التحمل', en: 'Allergy Swaps' },
    purpose: {
      ar: 'مصفوفة بدائل آمنة لـ 6 مجموعات حساسية (الجلوتين، الألبان، البيض، المكسرات، الصويا، المأكولات البحرية).',
      en: 'Ready safe-swap matrix across 6 major allergen groups preserving nutritional balance.',
    },
    steps: {
      ar: ['اختر نوع الحساسية أو عدم التحمل.', 'استبدل الصنف في خطة المريض مباشرة.'],
      en: ['Filter by allergen group.', 'Apply equivalent safe swaps in the meal plan.'],
    },
    caseTitle: { ar: 'طفل لديه حساسية ألبان', en: 'Cow-Milk Protein Allergy' },
    caseExample: {
      ar: 'يعرض بدائل الكالسيوم والبروتين (حليب صويا/شوفان مدعّم، سمسم/طحينة، سردين، بروكلي) بأمان.',
      en: 'Provides calcium/protein-matched dairy alternatives such as fortified soy milk, tahini, and sardines.',
    },
  },
  {
    id: 'shiftWorkPlanner',
    group: 'nutrition',
    title: { ar: 'تغذية الشفتات والليل', en: 'Shift-Work Plan' },
    purpose: {
      ar: 'توزيع الوجبات ووقت إيقاف الكافيين للعاملين في الشفتات الليلية أو الدوارة.',
      en: 'Aligns meal timing and caffeine cutoffs for night and rotating shift workers.',
    },
    steps: {
      ar: ['اختر نوع الشفت (نهاري/مسائي/ليلي) والسعرات والوزن.', 'شارك وقت إيقاف الكافيين الموصى به مع المريض.'],
      en: ['Select shift pattern, kcal, and weight.', 'Share the generated caffeine cutoff time.'],
    },
    caseTitle: { ar: 'ممرضة شفت ليلي (10م – 6ص)', en: 'Night-Shift Nurse (22:00–06:00)' },
    caseExample: {
      ar: 'خطة 2,000 kcal موزعة حول ساعات اليقظة الفعلية مع إيقاف الكافيين الساعة 02:00 صباحاً لتحسين النوم.',
      en: '2,000 kcal aligned to waking hours with a strict 02:00 caffeine cutoff.',
    },
  },
  {
    id: 'fastingPlanner',
    group: 'nutrition',
    title: { ar: 'الصيام المتقطع ورمضان', en: 'Fasting & Ramadan' },
    purpose: {
      ar: 'توزيع السعرات والماء بالساعة في الصيام المتقطع ورمضان مع تنبيهات أمان لمرضى السكري والكلى.',
      en: 'Hourly meal and hydration schedules for IF (16:8/18:6) and Ramadan with diabetes/renal alerts.',
    },
    steps: {
      ar: ['اختر نمط الصيام والسعرات وطبيعة الحالة.', 'راجع توزيع السحور والإفطار وتقسيم الماء.'],
      en: ['Select fasting mode and calories.', 'Check suhoor/iftar spacing and safety notices.'],
    },
    caseTitle: { ar: 'صيام رمضان لمريض سكري نوع 2', en: 'T2DM Ramadan Fasting' },
    caseExample: {
      ar: 'توزيع 1,800 kcal مع تأخير السحور الغني بالبروتين والألياف وتنبيه واضح لمخاطر الهبوط.',
      en: '1,800 kcal schedule with delayed high-fiber/protein suhoor and hypoglycemia precaution.',
    },
  },
  {
    id: 'diningOut',
    group: 'nutrition',
    title: { ar: 'بدائل المطاعم الذكية', en: 'Dining-Out Swaps' },
    purpose: {
      ar: 'مقارنة الوجبات الشائعة بالمطاعم بالبدائل الأقل سعرات وصوديوم لمساعدة المريض خارج المنزل.',
      en: 'Practical restaurant swaps cutting calories and sodium without social restriction.',
    },
    steps: {
      ar: ['ابحث عن نوع المطعم المعتاد للمريض.', 'اتفق معه على 2–3 بدائل واقعية ومحببة.'],
      en: ['Browse common cuisines.', 'Agree on 2–3 realistic go-to swaps with the patient.'],
    },
    caseTitle: { ar: 'عشاء خارج البيت أسبوعياً', en: 'Fast-Food Upgrade' },
    caseExample: {
      ar: 'تبديل برجر دبل + بطاطس مقلية بـ دجاج مشوي + سلطة + ماء فوار يوفّر مئات السعرات ونصف الصوديوم.',
      en: 'Swapping a double burger combo for grilled chicken + side salad saves hundreds of kcal and half the sodium.',
    },
  },
  {
    id: 'travelGuide',
    group: 'nutrition',
    title: { ar: 'دليل التغذية للسفر', en: 'Travel Nutrition' },
    purpose: {
      ar: 'قائمة سناكس جاهزة، هدف سوائل للطيران، وتوصيات فرق التوقيت (Jet Lag).',
      en: 'Travel snack kit, in-flight hydration target, and timezone adjustment guidance.',
    },
    steps: {
      ar: ['أدخل مدة الرحلة وفرق التوقيت.', 'اطبع الدليل أو أرسله للمريض قبل السفر.'],
      en: ['Enter flight duration and timezone shift.', 'Print or send via WhatsApp before departure.'],
    },
    caseTitle: { ar: 'رحلة طيران 9 ساعات (فرق +5 ساعات)', en: '9h Flight, +5h Timezone' },
    caseExample: {
      ar: 'يجهز النظام 6 سناكس جافة مسموحة بالمطار وهدف سوائل ≈ 2.9 لتر وتوقيت تعديل الوجبات.',
      en: 'Generates 6 airport-friendly snacks, ~2.9 L hydration goal, and meal-shift tips.',
    },
  },
  {
    id: 'foods',
    group: 'nutrition',
    title: { ar: 'قاعدة الأغذية', en: 'Food Database' },
    purpose: {
      ar: 'أصناف USDA + أطعمة مصرية وخليجية مع 11 عنصراً غذائياً + PRAL/FODMAP/Oxalate/Purine وإمكانية إضافة أصناف مخصصة.',
      en: 'USDA + Egyptian/Gulf foods with 11 nutrients, PRAL/FODMAP/oxalate/purine flags, and custom food creation.',
    },
    steps: {
      ar: ['ابحث بالعربي أو الإنجليزي وصفِّ حسب الدولة أو الميزانية.', 'أضف منتجات محلية خاصة من بطاقة التغذية.'],
      en: ['Search AR/EN and filter by country or budget.', 'Add local branded foods as needed.'],
    },
    caseTitle: { ar: 'إضافة منتج سوبرماركت محلي', en: 'Custom Local Product' },
    caseExample: {
      ar: 'إدخال «خبز بروتين» يشتريه المريض باسمه وماكروزه ليصبح متاحاً فوراً داخل مصمم الخطط.',
      en: 'Adding a patient’s preferred high-protein bread makes it immediately usable in Meal Plan Builder.',
    },
  },
  {
    id: 'exchanges',
    group: 'nutrition',
    title: { ar: 'نظام البدائل', en: 'Food Exchanges' },
    purpose: {
      ar: 'حاسبة نظام البدائل العالمي ADA/AND لتوزيع الحصص اليومية بمرونة.',
      en: 'ADA/AND Food Exchange calculator for flexible portion-based patient education.',
    },
    steps: {
      ar: ['حدد عدد الحصص من كل مجموعة غذائية.', 'تحقق من إجمالي السعرات والماكروز ووزعها على الوجبات.'],
      en: ['Set daily exchange counts per group.', 'Distribute exchanges cleanly across meals.'],
    },
    caseTitle: { ar: 'مرونة النشويات لمريضة سكري', en: 'Flexible Carb Counting' },
    caseExample: {
      ar: '6 نشويات + 5 بروتين + 3 خضار + 2 فاكهة + 2 حليب + 3 دهون مع إمكانية تبديل نصف رغيف بلدي بـ 4 ملاعق أرز.',
      en: 'Patient learns to swap half a pita directly for 4 tbsp cooked rice with identical carb impact.',
    },
  },
  {
    id: 'protocols',
    group: 'nutrition',
    title: { ar: 'بروتوكولات التغذية', en: 'MNT Protocols' },
    purpose: {
      ar: 'مكتبة بروتوكولات العلاج الغذائي الطبي (السكري، الكلى، DASH، الكبد الدهني، النقرس، القولون، السيلياك).',
      en: 'Evidence-based MNT protocol library (Diabetes, CKD, DASH, MASLD, Gout, IBS, Celiac).',
    },
    steps: {
      ar: ['ابحث عن التشخيص وافتح البروتوكول.', 'راجع الأهداف اليومية والمسموح والممنوع.'],
      en: ['Open the matching clinical protocol.', 'Review nutrient limits and food lists.'],
    },
    caseTitle: { ar: 'مريض نقرس (Uric Acid = 9.2)', en: 'Gout Flare Prevention' },
    caseExample: {
      ar: 'تحديد الأطعمة عالية البيورين (الكبد، السردين، اللحوم الحمراء) وخفض الفركتوز مع رفع الماء اليومي.',
      en: 'Restricts high-purine organs/seafood and fructose while boosting hydration.',
    },
  },
  {
    id: 'mealPlans',
    group: 'nutrition',
    title: { ar: 'مصمم الخطط الغذائية', en: 'Meal Plan Builder' },
    purpose: {
      ar: 'تصميم خطط يومية بالسحب والإفلات مع فحص الأمان التلقائي واقتراح خطة بالقواعد حسب الدولة والميزانية والحساسية.',
      en: 'Drag-and-drop daily meal designer with safety checks and rule-based suggestions (country/budget/allergens).',
    },
    steps: {
      ar: ['اختر المريض وابدأ بـ «اقتراح خطة بالقواعد» أو اسحب الأطعمة.', 'راجع تنبيهات الأمان (تُمنع الخطة الآلية للحالات عالية الخطورة دون إقرار).', 'قارن المخطط بالهدف واحفظ/اطبع.'],
      en: ['Start with rule-based plan or drag foods.', 'Verify safety alerts (high-risk cases require clinician override).', 'Save and print.'],
    },
    caseTitle: { ar: 'خطة مصرية اقتصادية 1,625 kcal', en: 'Budget Egyptian 1,625 kcal Plan' },
    caseExample: {
      ar: 'فطور فول وخبز بلدي، غداء دجاج مشوي وأرز وملوخية، عشاء جبن قريش، مع استبعاد أي حساسية مسجلة.',
      en: 'Uses affordable local staples while automatically excluding logged allergens.',
    },
  },
  {
    id: 'weeklyPlanner',
    group: 'nutrition',
    title: { ar: 'الجدول الأسبوعي والوصفات', en: 'Weekly Plan & Recipes' },
    purpose: {
      ar: 'توليد خطة 7 أيام تلقائياً واستخراج قائمة مشتريات أسبوعية مجمّعة + قوالب جاهزة.',
      en: 'Auto-generates 7-day plans matched to kcal goals with an aggregated grocery shopping list.',
    },
    steps: {
      ar: ['حدد السعرات والدولة واستثناءات الحساسية.', 'اضغط توليد 7 أيام ثم افتح قائمة التسوق لطباعتها.'],
      en: ['Set kcal, region, and allergens.', 'Generate 7 days and export/print the grocery list.'],
    },
    caseTitle: { ar: 'جدول أسبوعي مع قائمة تسوق', en: '7-Day Plan + Grocery List' },
    caseExample: {
      ar: 'خطة 1,800 kcal تولّد تلقائياً 20 بنداً مجمّعاً للسوبرماركت طوال الأسبوع.',
      en: 'An 1,800 kcal weekly plan extracts ~20 combined shopping items ready for the patient.',
    },
  },
  {
    id: 'patientHandout',
    group: 'nutrition',
    title: { ar: 'بطاقة المريض وواتساب/QR', en: 'Patient Card & WhatsApp' },
    purpose: {
      ar: 'ملخص أنيق للخطة والأهداف جاهز للإرسال عبر واتساب أو الطباعة مع QR.',
      en: 'Concise patient summary card built for instant WhatsApp sharing or print.',
    },
    steps: {
      ar: ['اختر المريض وراجع ملخص الخطة.', 'اضغط إرسال واتساب أو طباعة.'],
      en: ['Review the formatted card.', 'Send via WhatsApp or print directly.'],
    },
    caseTitle: { ar: 'تسليم الخطة في 10 ثوانٍ', en: '10-Second Handoff' },
    caseExample: {
      ar: 'تصل الخطة والأهداف للمريض مرتّبة على هاتفه فور انتهاء الجلسة بدلاً من أوراق تضيع.',
      en: 'Patient receives a crisp digital summary right on their phone at checkout.',
    },
  },
  {
    id: 'education',
    group: 'nutrition',
    title: { ar: 'كتيبات تثقيف المريض', en: 'Patient Education' },
    purpose: {
      ar: '8 كتيبات تثقيفية سريرية جاهزة للطباعة بالعربية والإنجليزية.',
      en: '8 ready-to-print bilingual clinical education leaflets.',
    },
    steps: {
      ar: ['اختر الموضوع المناسب لتشخيص المريض.', 'اضغط طباعة A4 لتسليمه نسخة واضحة.'],
      en: ['Pick the relevant condition leaflet.', 'Print clean A4 copies for patient counseling.'],
    },
    caseTitle: { ar: 'تثقيف مريض ضغط جديد', en: 'New Hypertension Counseling' },
    caseExample: {
      ar: 'يتسلم المريض كتيب تقليل الصوديوم وقراءة البطاقة الغذائية بلغة بسيطة ومبسطة.',
      en: 'Hands over a clear leaflet on reading sodium labels and DASH swaps.',
    },
  },
  {
    id: 'whatsappCenter',
    group: 'nutrition',
    title: { ar: 'قوالب واتساب السريعة', en: 'WhatsApp Templates' },
    purpose: {
      ar: 'رسائل جاهزة بمتغيرات تلقائية لتأكيد المواعيد، التذكير بالتحاليل، التحفيز، وتجديد الباقات.',
      en: 'Pre-built WhatsApp messages auto-filled with patient name, date, and reminders.',
    },
    steps: {
      ar: ['اختر القالب والمريض.', 'راجع النص التلقائي واضغط فتح في واتساب.'],
      en: ['Choose template and patient.', 'Verify preview and launch WhatsApp.'],
    },
    caseTitle: { ar: 'تأكيد 15 موعداً خلال دقيقتين', en: 'Batch Appointment Reminders' },
    caseExample: {
      ar: 'السكرتارية تؤكد مواعيد الغد باسم كل مريض وساعة حضوره الدقيقة بضغطة واحدة.',
      en: 'Front desk sends personalized reminders for 15 visits in ~2 minutes.',
    },
  },

  // ---------- Records (16) ----------
  {
    id: 'clinicOps',
    group: 'records',
    title: { ar: 'المواعيد والباقات والفواتير', en: 'Schedule, Packages & Billing' },
    purpose: {
      ar: 'تنظيم مواعيد العيادة وإصدار الفواتير ومتابعة حالات الدفع.',
      en: 'Manages appointments, invoices, and payment statuses.',
    },
    steps: {
      ar: ['أضف الموعد واربطه بالمريض.', 'عند الحضور حدّث الحالة وأصدر الفاتورة.'],
      en: ['Book appointments linked to patients.', 'Mark attended and issue receipts.'],
    },
    caseTitle: { ar: 'إيصال متابعة مدفوع', en: 'Paid Follow-Up Receipt' },
    caseExample: {
      ar: 'موعد الثلاثاء 6م بقيمة 400 جنيه؛ يُسجَّل مدفوعاً وتدخل القيمة تلقائياً في تقارير الإيراد.',
      en: 'Tuesday 6 PM follow-up logged as paid automatically updates daily/monthly revenue.',
    },
  },
  {
    id: 'soapNotes',
    group: 'records',
    title: { ar: 'ملاحظات الزيارة SOAP', en: 'SOAP Visit Notes' },
    purpose: {
      ar: 'توثيق كل زيارة سريرية بالصيغة العالمية (Subjective / Objective / Assessment / Plan).',
      en: 'Structured clinical visit documentation using the standard SOAP format.',
    },
    steps: {
      ar: ['أدخل شكوى المريض، القياسات، التقييم، وخطة المتابعة.', 'احفظ الملاحظة لتظهر أيضاً في الخط الزمني للمريض.'],
      en: ['Document S, O, A, and P fields.', 'Save to feed the patient’s Clinical Timeline.'],
    },
    caseTitle: { ar: 'الزيارة الثالثة لمريضة سكري', en: 'T2DM Visit #3 Note' },
    caseExample: {
      ar: 'S: جوع أقل. O: -2.1 كجم وHbA1c 6.7%. A: استجابة ممتازة. P: تثبيت السعرات مع مشي 30 دقيقة × 4 أيام.',
      en: 'S: less hunger. O: -2.1 kg, HbA1c 6.7%. A: improving. P: maintain kcal + 30m walk 4x/wk.',
    },
  },
  {
    id: 'packages',
    group: 'records',
    title: { ar: 'باقات واشتراكات المتابعة', en: 'Packages & Plans' },
    purpose: {
      ar: 'إنشاء باقات متعددة الجلسات مع خصم تلقائي لكل جلسة وتنبيه قبل انتهائها.',
      en: 'Tracks multi-session care packages with automatic visit deductions and renewal alerts.',
    },
    steps: {
      ar: ['أنشئ الباقة (العدد، السعر، الصلاحية).', 'اضغط «خصم جلسة» عند كل حضور.'],
      en: ['Assign session count, fee, and expiry.', 'Deduct one credit per completed visit.'],
    },
    caseTitle: { ar: 'باقة 12 جلسة متابعة', en: '12-Session Package' },
    caseExample: {
      ar: 'بعد الجلسة 11 يظهر تنبيه «متبقي جلسة واحدة» لتسهيل التجديد في الوقت المناسب.',
      en: 'Flags 1 remaining session after visit 11 so renewal is offered proactively.',
    },
  },
  {
    id: 'clinicFinance',
    group: 'records',
    title: { ar: 'المصروفات وصافي الربح', en: 'Expenses & Profit' },
    purpose: {
      ar: 'تسجيل المصروفات وحساب صافي الربح الشهري تلقائياً مقابل الإيرادات.',
      en: 'Logs operating expenses and computes net clinic profit automatically.',
    },
    steps: {
      ar: ['أضف المصروفات حسب الفئة والتاريخ.', 'قارن الإيرادات بالمصروفات وصافي الربح.'],
      en: ['Record expenses by category and date.', 'Track net margin in real time.'],
    },
    caseTitle: { ar: 'صافي ربح شهر مارس', en: 'March Net Profit' },
    caseExample: {
      ar: 'إيرادات 45,000 − مصروفات 18,500 = صافي ربح 26,500 بدون جداول Excel خارجية.',
      en: '45,000 revenue − 18,500 expenses = 26,500 net profit automatically.',
    },
  },
  {
    id: 'commissions',
    group: 'records',
    title: { ar: 'حاسبة عمولات الفريق', en: 'Staff Commissions' },
    purpose: {
      ar: 'حساب نسب وعمولات الأخصائيين والمساعدين على الجلسات أو الباقات أو المكملات.',
      en: 'Calculates staff commission payouts from sessions, packages, or product sales.',
    },
    steps: {
      ar: ['أدخل الموظف ونسبة العمولة والفترة.', 'راجع الكشف النهائي للمستحقات.'],
      en: ['Set clinician name, % rate, and period.', 'Generate accurate payout totals.'],
    },
    caseTitle: { ar: 'عمولة أخصائية متعاونة 30%', en: '30% Associate Split' },
    caseExample: {
      ar: 'جلسات بقيمة 12,000 × 30% = عمولة 3,600 واضحة وموثقة.',
      en: '12,000 in completed visits × 30% = 3,600 payout.',
    },
  },
  {
    id: 'monthlyClosing',
    group: 'records',
    title: { ar: 'الإقفال الشهري والتصدير', en: 'Monthly Closing' },
    purpose: {
      ar: 'ملخص إقفال مالي وإداري شهري جاهز للمراجعة والتصدير.',
      en: 'One-click monthly financial and operational closing summary.',
    },
    steps: {
      ar: ['اختر الشهر والسنة.', 'راجع المؤشرات وصدّر الملف للمحاسب.'],
      en: ['Select month/year.', 'Review KPIs and export for accounting.'],
    },
    caseTitle: { ar: 'إقفال نهاية الشهر', en: 'Month-End Sign-Off' },
    caseExample: {
      ar: 'يطبع المدير إجمالي الزيارات والإيرادات والمصروفات وصافي الربح خلال 10 ثوانٍ.',
      en: 'Generates full monthly audit sheet in seconds.',
    },
  },
  {
    id: 'inventory',
    group: 'records',
    title: { ar: 'مخزون المكملات والمنتجات', en: 'Clinic Inventory' },
    purpose: {
      ar: 'متابعة أرصدة المكملات والمنتجات مع تنبيهات انخفاض المخزون وانتهاء الصلاحية.',
      en: 'Tracks clinic supplement stock with low-quantity and expiry alerts.',
    },
    steps: {
      ar: ['أضف الصنف والكمية وتاريخ الصلاحية وحد إعادة الطلب.', 'حدّث الرصيد عند كل بيع.'],
      en: ['Log SKU, stock, expiry, and reorder level.', 'Adjust stock upon sale.'],
    },
    caseTitle: { ar: 'تنبيه نفاد فيتامين D3', en: 'Vitamin D3 Low Stock' },
    caseExample: {
      ar: 'عند نزول الرصيد من 20 إلى 4 علب (أقل من الحد 5) يظهر تنبيه إعادة شراء فوراً.',
      en: 'Triggers reorder alert as stock dips below threshold (4 vs 5).',
    },
  },
  {
    id: 'recallQueue',
    group: 'records',
    title: { ar: 'إعادة استدعاء المنقطعين', en: 'Recall Queue' },
    purpose: {
      ar: 'اكتشاف المرضى المنقطعين عن المتابعة لفترة محددة لإعادة التواصل معهم.',
      en: 'Identifies overdue patients who stopped attending follow-ups.',
    },
    steps: {
      ar: ['راجع القائمة أسبوعياً.', 'أرسل رسالة متابعة لطيفة أو احجز موعداً جديداً.'],
      en: ['Review weekly.', 'Send friendly check-in via WhatsApp to re-engage.'],
    },
    caseTitle: { ar: 'استعادة 4 مرضى من أصل 7', en: 'Re-Engaging Lapsed Patients' },
    caseExample: {
      ar: 'بعد 30 يوماً انقطاع، عاد 4 من أصل 7 مرضى برسالة متابعة بسيطة.',
      en: 'Friendly check-in brought back 4 of 7 lapsed patients.',
    },
  },
  {
    id: 'intakeForms',
    group: 'records',
    title: { ar: 'الاستبيان والموافقة المستنيرة', en: 'Intake & Consent' },
    purpose: {
      ar: 'توثيق استمارة استقبال المريض والموافقة المستنيرة قبل بدء البرنامج أو التصوير.',
      en: 'Records patient intake acknowledgments and informed consent forms.',
    },
    steps: {
      ar: ['راجع البنود مع المريض ووثق الاسم والتاريخ.', 'اطبع نسخة موقعة عند الحاجة.'],
      en: ['Review items, log name/date, and archive consent.'],
    },
    caseTitle: { ar: 'موافقة تصوير قبل/بعد', en: 'Photo Consent Record' },
    caseExample: {
      ar: 'حفظ إقرار موافقة المريض داخل ملفه لحماية الخصوصية وأخلاقيات العمل الطبي.',
      en: 'Stores signed permission prior to recording progress photos.',
    },
  },
  {
    id: 'referrals',
    group: 'records',
    title: { ar: 'خطابات التحويل الطبي', en: 'Referral Letters' },
    purpose: {
      ar: 'إنشاء خطابات تحويل رسمية لطبيب غدد أو باطنة أو كلى أو جراحة سمنة مع ملخص الحالة.',
      en: 'Generates formal specialist referral letters pre-filled with patient summary.',
    },
    steps: {
      ar: ['اختر المريض والتخصص المحال إليه.', 'دوّن سبب التحويل واطبع الخطاب على ترويسة العيادة.'],
      en: ['Select specialist and clinical reason.', 'Print on clinic letterhead.'],
    },
    caseTitle: { ar: 'اكتشاف TSH = 9.4', en: 'Endocrinology Referral' },
    caseExample: {
      ar: 'إصدار خطاب تحويل مهني لطبيب الغدد الصماء مرفقاً بنتيجة TSH والوزن والتاريخ.',
      en: 'Sends structured referral to endocrinology documenting elevated TSH.',
    },
  },
  {
    id: 'followup',
    group: 'records',
    title: { ar: 'المتابعة والزيارات', en: 'Patient Follow-up' },
    purpose: {
      ar: 'تسجيل الوزن والمحيطات والالتزام في كل زيارة مع رسم بياني للتطور الزمني.',
      en: 'Logs periodic weights, circumferences, adherence, and visual progress charts.',
    },
    steps: {
      ar: ['أدخل بيانات الزيارة الجديدة والتاريخ القادم.', 'اعرض الرسم البياني للمريض لمتابعة الإنجاز.'],
      en: ['Log new measurements and next appointment.', 'Review trend chart with the patient.'],
    },
    caseTitle: { ar: 'مسار 12 أسبوعاً', en: '12-Week Progress Curve' },
    caseExample: {
      ar: '102 → 98.5 → 95.8 → 93.2 كجم مع انخفاض محيط الخصر 8 سم.',
      en: 'Weight drops steadily from 102 to 93.2 kg with −8 cm waist circumference.',
    },
  },
  {
    id: 'labs',
    group: 'records',
    title: { ar: 'التحاليل المعملية', en: 'Laboratory Results' },
    purpose: {
      ar: 'تسجيل ومتابعة التحاليل مع نطاق مرجعي تلقائي (طبيعي / مرتفع / منخفض) ورسم بياني للتطور.',
      en: 'Tracks lab panels with automatic reference flagging and longitudinal trend charts.',
    },
    steps: {
      ar: ['اختر التحليل أو أضف فحصاً مخصصاً وأدخل القيمة والتاريخ.', 'قارن النتائج السابقة بالجديدة.'],
      en: ['Pick a biomarker, enter value and date.', 'Compare improvements across months.'],
    },
    caseTitle: { ar: 'تحسن السكر التراكمي والدهون', en: 'HbA1c & TG Improvement' },
    caseExample: {
      ar: 'هبوط HbA1c من 8.1% إلى 6.6% والدهون الثلاثية من 310 إلى 165 mg/dL خلال 3 أشهر.',
      en: 'HbA1c drops 8.1% → 6.6% and TG 310 → 165 mg/dL after 3 months of MNT.',
    },
  },
  {
    id: 'labSchedule',
    group: 'records',
    title: { ar: 'جدولة التحاليل الدورية', en: 'Lab Schedule' },
    purpose: {
      ar: 'جدولة مواعيد إعادة التحاليل المستقبلية لكل مريض مع تنبيه قبل الاستحقاق.',
      en: 'Schedules recurring lab reminders per patient with due-date tracking.',
    },
    steps: {
      ar: ['اختر المريض واسم التحليل وموعد الإعادة.', 'تابع المستحق قريباً في بداية كل أسبوع.'],
      en: ['Assign lab panel and due date.', 'Track upcoming orders weekly.'],
    },
    caseTitle: { ar: 'إعادة HbA1c كل 90 يوماً', en: 'Quarterly HbA1c Reminder' },
    caseExample: {
      ar: 'جدولة إعادة HbA1c وLipid Profile تلقائياً بعد 3 أشهر لمتابعة مريض السكري.',
      en: 'Auto-tracks quarterly HbA1c & lipids for diabetes care continuity.',
    },
  },
  {
    id: 'labTools',
    group: 'records',
    title: { ar: 'محوّل التحاليل والمكملات', en: 'Lab Units & UL Safety' },
    purpose: {
      ar: 'تحويل الوحدات المخبرية بالاتجاهين (mg/dL ↔ mmol/L و% ↔ mmol/mol) وفحص الحد الأعلى الآمن للمكملات UL.',
      en: 'Bidirectional lab unit converters plus supplement Tolerable Upper Limit (UL) safety checks.',
    },
    steps: {
      ar: ['أدخل القيمة والوحدة للتحويل الفوري.', 'افحص جرعة المكمل اليومية للتأكد من عدم تجاوز UL.'],
      en: ['Convert foreign lab reports cleanly.', 'Screen daily supplement doses against UL.'],
    },
    caseTitle: { ar: 'كشف جرعة زنك زائدة', en: 'Zinc UL Exceeded' },
    caseExample: {
      ar: 'Glucose 7.0 mmol/L = 126 mg/dL. ومكمل Zinc 60 mg/day يعطي تحذيراً بأنه 150% من الحد الأعلى الآمن (40 mg).',
      en: 'Converts 7.0 mmol/L → 126 mg/dL and flags 60 mg/day zinc as 150% of UL (40 mg).',
    },
  },
  {
    id: 'medications',
    group: 'records',
    title: { ar: 'الأدوية والمكملات', en: 'Medications & Supps' },
    purpose: {
      ar: 'توثيق الأدوية والمكملات مع كشف تلقائي للتداخلات الدوائية-الغذائية.',
      en: 'Logs medications/supplements with automatic drug-nutrient interaction alerts.',
    },
    steps: {
      ar: ['أضف الدواء والجرعة والتوقيت.', 'اقرأ التنبيهات الغذائية المرتبطة به فوراً.'],
      en: ['Add each medication and dose.', 'Review generated drug-nutrient warnings.'],
    },
    caseTitle: { ar: 'Metformin + Warfarin', en: 'Metformin & Warfarin Alerts' },
    caseExample: {
      ar: 'ينبّه لنقص فيتامين B12 مع Metformin وتثبيت كمية فيتامين K اليومية مع Warfarin.',
      en: 'Flags B12 monitoring on Metformin and steady Vitamin K intake on Warfarin.',
    },
  },
  {
    id: 'medSchedule',
    group: 'records',
    title: { ar: 'جدول أوقات الأدوية والمكملات', en: 'Med & Supp Schedule' },
    purpose: {
      ar: 'توزيع أوقات الأدوية والمكملات تلقائياً على مدار اليوم مع فصل التعارضات.',
      en: 'Auto-schedules daily dosing windows separating absorption conflicts.',
    },
    steps: {
      ar: ['اختر أدوية ومكملات المريض.', 'اطبع الجدول الزمني الواضح (على الريق / فطور / عشاء / قبل النوم).'],
      en: ['Add active meds/supplements.', 'Print conflict-free daily timing chart.'],
    },
    caseTitle: { ar: 'فصل الثايروكسين والحديد والكالسيوم', en: 'Thyroid / Iron / Calcium Separation' },
    caseExample: {
      ar: 'الثايروكسين على الريق ← الحديد مع الفطور ← الكالسيوم مع العشاء ← الماغنيسيوم قبل النوم.',
      en: 'T4 fasting → Iron breakfast → Calcium dinner → Magnesium bedtime.',
    },
  },

  // ---------- System (7) ----------
  {
    id: 'outcomes',
    group: 'system',
    title: { ar: 'تحليلات نتائج العيادة', en: 'Clinical Outcomes' },
    purpose: {
      ar: 'مؤشرات أداء شاملة للعيادة: متوسط النزول، نسب تحقق الأهداف، وأكثر التشخيصات.',
      en: 'Aggregate clinic KPIs: weight-loss averages, goal attainment, and diagnosis breakdown.',
    },
    steps: {
      ar: ['راجعها شهرياً أو ربع سنوياً لتقييم جودة الخدمة وإبراز النتائج.'],
      en: ['Review monthly/quarterly to track clinic-wide clinical impact.'],
    },
    caseTitle: { ar: 'مراجعة نصف سنوية', en: '6-Month Outcome Review' },
    caseExample: {
      ar: '78% من مرضى السكري حققوا خفضاً ≥ 0.8% في HbA1c خلال 6 أشهر.',
      en: '78% of T2DM patients achieved ≥0.8% HbA1c reduction over 6 months.',
    },
  },
  {
    id: 'clinicalTimeline',
    group: 'system',
    title: { ar: 'الخط الزمني الشامل للمريض', en: 'Clinical Timeline' },
    purpose: {
      ar: 'تجميع كل أحداث المريض (زيارات، أوزان، تحاليل، SOAP، خطط، أدوية، أهداف، شهادات) في شريط واحد.',
      en: 'Unified chronological feed of every visit, lab, SOAP note, goal, plan, and certificate.',
    },
    steps: {
      ar: ['افتحها قبل دخول المريض لفهم رحلته كاملة خلال 15 ثانية.'],
      en: ['Scan chronologically before calling the patient into the room.'],
    },
    caseTitle: { ar: 'عودة مريض بعد 4 أشهر', en: 'Returning Patient Briefing' },
    caseExample: {
      ar: 'صفحة واحدة تعرض آخر وزن وتحليل وخطة وملاحظة SOAP دون فتح 6 شاشات منفصلة.',
      en: 'One view surfaces the last weight, lab, meal plan, and SOAP note instantly.',
    },
  },
  {
    id: 'patientGoals',
    group: 'system',
    title: { ar: 'أهداف وعادات الأسبوع', en: 'Weekly Habits' },
    purpose: {
      ar: 'متابعة 2–4 عادات صغيرة قابلة للقياس (ماء، خطوات، نوم، خضار، تقليل سكر) لتقوية الالتزام.',
      en: 'Tracks small, measurable weekly behavior habits to boost adherence.',
    },
    steps: {
      ar: ['أضف 2–4 عادات واقعية فقط.', 'حدّث نسبة الإنجاز مع المريض في كل زيارة.'],
      en: ['Set 2–4 achievable weekly targets.', 'Update completion at each check-in.'],
    },
    caseTitle: { ar: 'بداية متدرجة لمريض مزدحم', en: 'Starter Habit Triad' },
    caseExample: {
      ar: '8,000 خطوة يومياً + لتران ماء + صفر مشروبات غازية قبل فرض جدول صارم.',
      en: '8k steps + 2 L water + zero sugary drinks before strict meal targets.',
    },
  },
  {
    id: 'medicalCertificates',
    group: 'system',
    title: { ar: 'الشهادات والخطابات الطبية', en: 'Medical Certificates' },
    purpose: {
      ar: 'إصدار شهادات حضور وتوصيات غذائية رسمية للمدرسة أو العمل بترويسة العيادة.',
      en: 'Issues printable attendance notes and dietary accommodation letters.',
    },
    steps: {
      ar: ['اختر القالب والمريض وعدّل النص ثم اطبع A4.'],
      en: ['Pick a template, review text, and print A4 on clinic letterhead.'],
    },
    caseTitle: { ar: 'خطاب نظام بدون جلوتين للمدرسة', en: 'School Gluten-Free Letter' },
    caseExample: {
      ar: 'توصية رسمية للمدرسة بمنع منتجات القمح لطفل مصاب بالسيلياك تُطبع خلال ثوانٍ.',
      en: 'Produces a signed gluten-free accommodation letter for a celiac student.',
    },
  },
  {
    id: 'feedbackSurvey',
    group: 'system',
    title: { ar: 'تقييم رضا المرضى (NPS)', en: 'Patient Feedback' },
    purpose: {
      ar: 'جمع تقييم رضا المرضى (0–10) ومؤشر NPS لتحسين تجربة العيادة.',
      en: 'Captures 0–10 NPS scores and improvement comments.',
    },
    steps: {
      ar: ['سجّل تقييم المريض في نهاية باقته وراجع المتوسط العام شهرياً.'],
      en: ['Log score at package completion and review trends monthly.'],
    },
    caseTitle: { ar: 'تحسين تنظيم المواعيد', en: 'Actionable NPS Feedback' },
    caseExample: {
      ar: 'ملاحظات متكررة حول وقت الانتظار ساعدت العيادة على ضبط الفترات الزمنية بين الجلسات.',
      en: 'Repeated wait-time feedback prompted smarter appointment buffer tuning.',
    },
  },
  {
    id: 'reports',
    group: 'system',
    title: { ar: 'مصمم التقارير', en: 'Report Designer' },
    purpose: {
      ar: 'تخصيص وطباعة تقارير A4 أو تصدير Word باختيار الأقسام الظاهرة وحفظ قوالب العيادة.',
      en: 'Customizable A4 print & Word report templates with logo and clinic branding.',
    },
    steps: {
      ar: ['اختر القالب وحدد الأقسام المطلوبة.', 'اطبع A4 أو اختر PDF أو صدّر Word.'],
      en: ['Select sections and save reusable templates.', 'Print A4, export PDF, or download Word.'],
    },
    caseTitle: { ar: 'قالبان ثابتان للعيادة', en: 'Quick vs Full Report' },
    caseExample: {
      ar: 'قالب «متابعة أسبوعية 1 صفحة» + قالب «تقرير طبي شامل 4 صفحات» للعرض على الطبيب.',
      en: 'A 1-page weekly check-in template plus a 4-page comprehensive physician report.',
    },
  },
  {
    id: 'admin',
    group: 'system',
    title: { ar: 'الإدارة والتراخيص والتحقق', en: 'Admin & Validation' },
    purpose: {
      ar: 'إدارة حسابات الفريق والصلاحيات RBAC، شعار العيادة، تشغيل اختبارات المعادلات الـ 91، النسخ الاحتياطي المجدول، والـ 20 تصميماً.',
      en: 'RBAC users, clinic branding, live 91-test scientific validator, auto-backup scheduler, and 20 UI skins.',
    },
    steps: {
      ar: ['أضف أعضاء الفريق وحدد صلاحيات كل دور.', 'فعّل النسخ الاحتياطي التلقائي اليومي.', 'أعد تشغيل اختبارات المعادلات للتحقق من الدقة العلمية.'],
      en: ['Create role-scoped staff accounts.', 'Enable daily automated SQLite backups.', 'Run live scientific verification anytime.'],
    },
    caseTitle: { ar: 'حساب سكرتارية + نسخ يومي 02:00ص', en: 'Reception Role + Daily Backup' },
    caseExample: {
      ar: 'إعطاء السكرتارية صلاحية المواعيد والفواتير وواتساب فقط مع تفعيل نسخة احتياطية يومية تلقائية.',
      en: 'Limits receptionist to scheduling/billing/WhatsApp while backing up SQLite daily at 02:00.',
    },
  },
];

export const END_TO_END_CASES: EndToEndCase[] = [
  {
    id: 't2dm',
    title: { ar: 'حالة 1: سكري نوع 2 + سمنة (الأستاذ خالد، 48 سنة)', en: 'Case 1: T2DM + Obesity (Mr. Khaled, 48y)' },
    profile: {
      ar: '175 سم · 98 كجم · Metformin + Lisinopril · حساسية فول سوداني',
      en: '175 cm · 98 kg · Metformin + Lisinopril · Peanut allergy',
    },
    steps: [
      { screenId: 'patients', action: { ar: 'تسجيل البيانات والأمراض والأدوية وحساسية الفول السوداني', en: 'Log diseases, meds, and peanut allergy' } },
      { screenId: 'medications', action: { ar: 'مراجعة تنبيه فيتامين B12 مع Metformin', en: 'Review Metformin–B12 depletion alert' } },
      { screenId: 'energy', action: { ar: 'حساب TDEE بـ Mifflin واعتماد عجز 500 kcal', en: 'Compute TDEE and apply 500 kcal deficit' } },
      { screenId: 'weeklyPlanner', action: { ar: 'توليد جدول 7 أيام مع قائمة تسوق خالية من الفول السوداني', en: 'Generate 7-day allergen-safe plan & grocery list' } },
      { screenId: 'labSchedule', action: { ar: 'جدولة إعادة HbA1c بعد 90 يوماً', en: 'Schedule quarterly HbA1c check' } },
      { screenId: 'patientHandout', action: { ar: 'إرسال ملخص الخطة والأهداف للمريض عبر واتساب', en: 'Share concise summary card on WhatsApp' } },
    ],
  },
  {
    id: 'ckd',
    title: { ar: 'حالة 2: قصور كلوي مزمن CKD G3b (الحاج محمود، 63 سنة)', en: 'Case 2: CKD G3b (Mr. Mahmoud, 63y)' },
    profile: {
      ar: 'eGFR = 36 · يحتاج ضبط بروتين وصوديوم وبوتاسيوم وسوائل',
      en: 'eGFR 36 · Requires protein, Na, K, and fluid control',
    },
    steps: [
      { screenId: 'patients', action: { ar: 'تحديد مرض الكلى المزمن لتفعيل حاجز أمان الخطط الآلية', en: 'Flag CKD to block unreviewed auto-plans' } },
      { screenId: 'specialtyCalcs', action: { ar: 'حساب حدود البروتين والبوتاسيوم والفوسفور', en: 'Calculate renal protein/electrolyte targets' } },
      { screenId: 'hydrationTracker', action: { ar: 'تثبيت سقف السوائل الطبي اليومي', en: 'Apply strict daily fluid cap' } },
      { screenId: 'protocols', action: { ar: 'مراجعة بروتوكول CKD المعتمد', en: 'Consult evidence-based CKD protocol' } },
      { screenId: 'referrals', action: { ar: 'طباعة خطاب متابعة لطبيب الكلى عند الحاجة', en: 'Print nephrology referral letter' } },
    ],
  },
  {
    id: 'glp1',
    title: { ar: 'حالة 3: متابعة حقن GLP-1 (أ. دينا، 39 سنة)', en: 'Case 3: GLP-1 Follow-Up (Ms. Dina, 39y)' },
    profile: {
      ar: 'Semaglutide أسبوعياً · غثيان خفيف وحاجة لحماية العضلات',
      en: 'Weekly Semaglutide · Mild nausea, lean-mass protection',
    },
    steps: [
      { screenId: 'inbody', action: { ar: 'توثيق الكتلة العضلية الأساسية (SMM)', en: 'Baseline SMM capture' } },
      { screenId: 'glp1Tracker', action: { ar: 'تسجيل الجرعة الأسبوعية والأعراض الجانبية', en: 'Track weekly dose & GI side effects' } },
      { screenId: 'macros', action: { ar: 'ضمان حد أدنى آمن من البروتين والألياف والماء', en: 'Enforce safe protein, fiber & fluid floors' } },
      { screenId: 'reverseDiet', action: { ar: 'رفع السعرات تدريجياً عند الوصول للوزن المستهدف', en: 'Reverse diet ramp at maintenance goal' } },
    ],
  },
  {
    id: 'peds',
    title: { ar: 'حالة 4: طفلة سمنة أطفال (جنى، 10 سنوات)', en: 'Case 4: Pediatric Obesity (Jana, 10y)' },
    profile: {
      ar: '138 سم · 43 كجم · متابعة نمو صحي دون حرمان قاسٍ',
      en: '138 cm · 43 kg · Healthy growth without restrictive dieting',
    },
    steps: [
      { screenId: 'anthropometry', action: { ar: 'قراءة منحنى WHO BMI-for-Age تلقائياً', en: 'Evaluate via WHO BMI-for-Age LMS curve' } },
      { screenId: 'familyMeals', action: { ar: 'تقسيم وجبات المنزل بالجرام لكل فرد', en: 'Portion shared family meals safely' } },
      { screenId: 'patientGoals', action: { ar: 'اختيار 3 عادات أسبوعية إيجابية وبسيطة', en: 'Pick 3 positive weekly habits' } },
      { screenId: 'clinicalTimeline', action: { ar: 'متابعة الطول مع الوزن عبر الشهور', en: 'Track height/weight growth over time' } },
    ],
  },
];
