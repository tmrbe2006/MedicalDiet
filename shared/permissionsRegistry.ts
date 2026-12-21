/**
 * Granular Screen-Level & Field-Level RBAC Permissions Registry
 * Defines all 14 application screens and their configurable form fields.
 */
import type { NavSection } from '../src/types.ts';

export type FieldAccessLevel = 'editable' | 'readonly' | 'hidden';

export interface FieldPermDef {
  key: string;
  ar: string;
  en: string;
}

export interface ScreenPermDef {
  id: NavSection;
  ar: string;
  en: string;
  fields: FieldPermDef[];
}

export interface ScreenPermissionState {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canPrint: boolean;
  canExport: boolean;
}

export interface RolePermissionsPayload {
  roleId: string;
  screens: Record<string, ScreenPermissionState>;
  fields: Record<string, Record<string, FieldAccessLevel>>; // screenId -> fieldKey -> level
}

export const SCREEN_PERMISSION_REGISTRY: ScreenPermDef[] = [
  {
    id: 'dashboard',
    ar: 'لوحة التحكم',
    en: 'Dashboard',
    fields: [
      { key: 'kpis', ar: 'مؤشرات الأداء (KPIs)', en: 'KPI Cards' },
      { key: 'charts', ar: 'الرسوم البيانية', en: 'Analytics Charts' },
      { key: 'appointments', ar: 'المواعيد القادمة', en: 'Upcoming Appointments' },
      { key: 'quick_actions', ar: 'الإجراءات السريعة', en: 'Quick Actions' },
    ],
  },
  {
    id: 'patients',
    ar: 'ملفات المرضى',
    en: 'Patients',
    fields: [
      { key: 'patient_code', ar: 'كود المريض', en: 'Patient Code' },
      { key: 'full_name', ar: 'الاسم الكامل', en: 'Full Name' },
      { key: 'gender_dob', ar: 'النوع وتاريخ الميلاد', en: 'Gender & DOB' },
      { key: 'anthropometrics', ar: 'الطول والوزن والمحيطات', en: 'Height, Weight & Circumferences' },
      { key: 'medical_history', ar: 'التاريخ الطبي والأمراض', en: 'Medical History & Diseases' },
      { key: 'medications_summary', ar: 'ملخص الأدوية', en: 'Medications Summary' },
      { key: 'allergies_prefs', ar: 'الحساسية والتفضيلات الغذائية', en: 'Allergies & Preferences' },
      { key: 'lifestyle', ar: 'النشاط والمهنة والنوم والتدخين', en: 'Lifestyle Fields' },
      { key: 'safety_flags', ar: 'أعلام السلامة (حمل/رضاعة/ICU)', en: 'Clinical Safety Flags' },
      { key: 'next_appointment', ar: 'الموعد القادم', en: 'Next Appointment' },
    ],
  },
  {
    id: 'anthropometry',
    ar: 'الحسابات الجسمانية',
    en: 'Anthropometry',
    fields: [
      { key: 'core_inputs', ar: 'المدخلات الأساسية (طول/وزن/عمر)', en: 'Core Inputs' },
      { key: 'circumferences', ar: 'المحيطات (خصر/ورك/رقبة/معصم)', en: 'Circumferences & Wrist' },
      { key: 'advanced_metrics', ar: 'المؤشرات المتقدمة (FFMI/ABSI/BAI)', en: 'Advanced Indices' },
      { key: 'growth_chart', ar: 'منحنى نمو الأطفال WHO', en: 'Pediatric Growth Chart' },
      { key: 'save_chart', ar: 'حفظ في ملف المريض', en: 'Save to Patient Chart' },
    ],
  },
  {
    id: 'energy',
    ar: 'حاسبة الطاقة والمعادلات الطبية',
    en: 'Energy & Medical Equations',
    fields: [
      { key: 'equations_table', ar: 'جدول مقارنة المعادلات', en: 'Equations Comparator' },
      { key: 'activity_goal', ar: 'النشاط والهدف والعجز السعري', en: 'Activity & Calorie Goal' },
      { key: 'clinical_indices', ar: 'المعادلات السريرية (eGFR/HOMA-IR/...)', en: 'Clinical Indices' },
      { key: 'custom_equations', ar: 'منشئ المعادلات الطبية المخصصة', en: 'Custom Equation Builder' },
      { key: 'apply_target', ar: 'إرسال السعرات للمغذيات والخطط', en: 'Apply Target kcal' },
    ],
  },
  {
    id: 'macros',
    ar: 'المغذيات الكبرى والدقيقة',
    en: 'Macros & Micronutrients',
    fields: [
      { key: 'target_kcal', ar: 'السعرات المستهدفة', en: 'Target kcal' },
      { key: 'clinical_profile', ar: 'الحالة الطبية', en: 'Clinical Profile' },
      { key: 'macro_ratios', ar: 'نسب البروتين والكارب والدهون', en: 'Macro Ratios' },
      { key: 'fatty_acids', ar: 'تفاصيل الأحماض الدهنية والألياف', en: 'Fatty Acids & Fiber Detail' },
      { key: 'vitamins', ar: 'الفيتامينات (13 فيتامين)', en: 'Vitamins Profile' },
      { key: 'minerals', ar: 'المعادن والإلكتروليتات (12 معدن)', en: 'Minerals & Electrolytes' },
    ],
  },
  {
    id: 'clinicalCare',
    ar: 'الفحص السريري والتغذية الأنبوبية/الوريدية',
    en: 'Clinical Screening & EN/PN',
    fields: [
      { key: 'nrs_must_mnasf', ar: 'فحص سوء التغذية (NRS-2002 / MUST / MNA-SF)', en: 'Malnutrition Screening Tools' },
      { key: 'glim_refeeding', ar: 'تشخيص GLIM وخطر إعادة التغذية', en: 'GLIM & Refeeding Risk' },
      { key: 'en_calculator', ar: 'حاسبة التغذية الأنبوبية (EN)', en: 'Enteral Nutrition (EN)' },
      { key: 'pn_calculator', ar: 'حاسبة التغذية الوريدية (TPN / PPN)', en: 'Parenteral Nutrition (PN)' },
    ],
  },
  {
    id: 'specialtyCalcs',
    ar: 'السكري والكبد والكلى والحديد',
    en: 'Diabetes, Liver, Renal & Iron',
    fields: [
      { key: 'insulin_dosing', ar: 'حاسبات الأنسولين (TDD/ICR/ISF)', en: 'Insulin Dosing Calculators' },
      { key: 'tir_gl_gdm', ar: 'TIR وGMI والحمل الجلايسيمي وGDM', en: 'TIR, GL & GDM Distribution' },
      { key: 'liver_scores', ar: 'مؤشرات الكبد (FIB-4/Child-Pugh/MELD)', en: 'Liver Scores' },
      { key: 'lipids_iron_dialysis', ar: 'Sampson LDL وGanzoni والغسيل الكلوي', en: 'Sampson LDL, Ganzoni & Dialysis' },
    ],
  },
  {
    id: 'specialTools',
    ar: 'الحالات الخاصة ومسار الوزن وADIME',
    en: 'Special Cases, Hall & ADIME',
    fields: [
      { key: 'special_weights', ar: 'البتر والوزن الجاف والحمل والحروق', en: 'Amputation, Dry Weight, Pregnancy & Burns' },
      { key: 'hall_trajectory', ar: 'توقّع مسار الوزن الديناميكي (Hall/NIH)', en: 'Dynamic Weight Trajectory' },
      { key: 'adime_generator', ar: 'مولّد الملاحظة السريرية ADIME', en: 'ADIME Note Generator' },
      { key: 'food_clinical_tags', ar: 'تصنيفات PRAL/FODMAP/Oxalate/Purine', en: 'Clinical Food Flags' },
    ],
  },
  {
    id: 'sportsPediatrics',
    ar: 'التغذية الرياضية والأطفال والرضّع',
    en: 'Sports Nutrition & Pediatrics',
    fields: [
      { key: 'ea_reds', ar: 'الطاقة المتاحة RED-S والتعرّق', en: 'RED-S & Sweat Rate' },
      { key: 'skinfolds', ar: 'ثنيات الجلد Jackson-Pollock', en: 'Skinfold %BF' },
      { key: 'ped_catchup_muac', ar: 'تعويض النمو وMUAC', en: 'Catch-Up Growth & MUAC' },
      { key: 'ped_fluids_formula', ar: 'السوائل والرضاعة الصناعية', en: 'Fluids & Infant Formula' },
    ],
  },
  {
    id: 'wellnessPractice',
    ar: 'القلب والأورام وجراحات السمنة وأدوات العيادة',
    en: 'Cardio, Bariatrics, Oncology & Tools',
    fields: [
      { key: 'cardio_medas', ar: 'VAI/LAP/HSI ومقياس MEDAS-14', en: 'Cardiometabolic & MEDAS-14' },
      { key: 'bariatrics_oncology', ar: 'جراحات السمنة والأورام PG-SGA', en: 'Bariatrics & Oncology' },
      { key: 'fasting_grocery_progress', ar: 'رمضان والمشتريات وبطاقة قبل/بعد', en: 'Fasting, Grocery & Progress Card' },
    ],
  },
  {
    id: 'dietaryRecall',
    ar: 'الاستدعاء الغذائي 24 ساعة وFFQ',
    en: '24h Dietary Recall & FFQ',
    fields: [
      { key: 'recall_builder', ar: 'إدخال الوجبات وتحليل الفجوة', en: 'Recall Entry & Gap Analysis' },
      { key: 'ffq_scoring', ar: 'استبيان تكرار الطعام FFQ', en: 'FFQ Scoring' },
    ],
  },
  {
    id: 'patientHandout',
    ar: 'بطاقة المريض ومشاركة واتساب / QR',
    en: 'Patient Handout & WhatsApp / QR',
    fields: [
      { key: 'handout_card', ar: 'بطاقة الملخص اليومي القابلة للطباعة', en: 'Printable Summary Card' },
      { key: 'whatsapp_qr', ar: 'رابط واتساب ورمز QR', en: 'WhatsApp Share & QR Code' },
    ],
  },
  {
    id: 'clinicOps',
    ar: 'المواعيد والباقات والإيصالات',
    en: 'Clinic Schedule, Packages & Receipts',
    fields: [
      { key: 'appointments', ar: 'جدول المواعيد', en: 'Appointments' },
      { key: 'packages', ar: 'الباقات والجلسات', en: 'Packages & Sessions' },
      { key: 'receipts', ar: 'الإيصالات والفواتير البيضاء', en: 'Receipts & Billing' },
    ],
  },
  {
    id: 'foods',
    ar: 'قاعدة الأغذية',
    en: 'Food Database',
    fields: [
      { key: 'country_filter', ar: 'التصنيف حسب البلد', en: 'Country Filter' },
      { key: 'category_filter', ar: 'التصنيف حسب الفئة', en: 'Category Filter' },
      { key: 'nutrient_inspector', ar: 'تفاصيل العناصر الغذائية والمصدر', en: 'Nutrient Inspector' },
      { key: 'custom_food_form', ar: 'نموذج إضافة صنف غذائي', en: 'Add Custom Food Form' },
    ],
  },
  {
    id: 'exchanges',
    ar: 'نظام البدائل الغذائية',
    en: 'Food Exchange System',
    fields: [
      { key: 'planner_table', ar: 'جدول حصص البدائل', en: 'Exchange Planner Table' },
      { key: 'swap_converter', ar: 'محوّل الجرامات والاستبدالات', en: 'Gram Converter & Swaps' },
      { key: 'search_items', ar: 'البحث داخل البدائل', en: 'Search Exchange Items' },
    ],
  },
  {
    id: 'protocols',
    ar: 'بروتوكولات التغذية العلاجية',
    en: 'MNT Protocols',
    fields: [
      { key: 'protocol_details', ar: 'تفاصيل البروتوكول والمراجع', en: 'Protocol Details' },
      { key: 'custom_notes', ar: 'تخصيصات وملاحظات العيادة', en: 'Clinic Custom Notes' },
    ],
  },
  {
    id: 'mealPlans',
    ar: 'منشئ الخطط الغذائية',
    en: 'Meal Plan Builder',
    fields: [
      { key: 'auto_assistant', ar: 'المساعد الآلي بالقواعد', en: 'Rule-Based Assistant' },
      { key: 'meal_items', ar: 'تعديل الوجبات والأصناف', en: 'Edit Meals & Items' },
      { key: 'saved_plans', ar: 'الخطط المحفوظة', en: 'Saved Plans List' },
    ],
  },
  {
    id: 'followup',
    ar: 'المتابعة والزيارات',
    en: 'Follow-Up & Visits',
    fields: [
      { key: 'add_visit', ar: 'تسجيل زيارة متابعة جديدة', en: 'Record New Visit' },
      { key: 'progress_chart', ar: 'منحنى تقدم الوزن', en: 'Weight Progress Chart' },
      { key: 'clinical_notes', ar: 'الملاحظات السريرية', en: 'Clinical Notes' },
    ],
  },
  {
    id: 'labs',
    ar: 'التحاليل المعملية',
    en: 'Laboratory Results',
    fields: [
      { key: 'add_result', ar: 'إضافة نتيجة تحليل للمريض', en: 'Add Lab Result' },
      { key: 'edit_result', ar: 'تعديل نتيجة تحليل', en: 'Edit Lab Result' },
      { key: 'ref_range', ar: 'المدى المرجعي', en: 'Reference Range' },
      { key: 'lab_catalog', ar: 'إدارة دليل التحاليل (إضافة/تعديل/حذف)', en: 'Lab Catalog CRUD' },
      { key: 'lab_notes', ar: 'ملاحظات التحليل', en: 'Lab Notes' },
    ],
  },
  {
    id: 'medications',
    ar: 'الأدوية والمكملات',
    en: 'Medications & Supplements',
    fields: [
      { key: 'add_medication', ar: 'إضافة دواء/مكمل', en: 'Add Medication/Supplement' },
      { key: 'ddi_alerts', ar: 'تنبيهات التداخل الدوائي-الغذائي', en: 'DDI Alerts' },
    ],
  },
  {
    id: 'weeklyPlanner',
    ar: 'الجدول الأسبوعي ومكتبة الوصفات',
    en: 'Weekly Planner & Recipes',
    fields: [
      { key: 'recipes', ar: 'مكتبة الوصفات المحسوبة', en: 'Calculated Recipes' },
      { key: 'weekly_grid', ar: 'شبكة الوجبات الأسبوعية (7 أيام)', en: '7-Day Meal Grid' },
    ],
  },
  {
    id: 'education',
    ar: 'كتيبات تثقيف المريض (8 أمراض)',
    en: 'Patient Education Handouts',
    fields: [
      { key: 'leaflets', ar: 'المنشورات القابلة للطباعة', en: 'Printable Leaflets' },
    ],
  },
  {
    id: 'inbody',
    ar: 'تحليل InBody وتكوين الجسم',
    en: 'InBody Body Composition',
    fields: [
      { key: 'record_scan', ar: 'تسجيل قياس InBody جديد', en: 'Record InBody Scan' },
      { key: 'comparison', ar: 'مقارنة الأول مقابل الأحدث والمنحنى', en: 'First vs Latest & Trend' },
    ],
  },
  {
    id: 'labTools',
    ar: 'محوّل وحدات التحاليل وسلامة المكملات',
    en: 'Lab Unit Converter & UL Safety',
    fields: [
      { key: 'unit_converter', ar: 'تحويل الوحدات وHbA1c', en: 'Unit Converter & HbA1c' },
      { key: 'supplement_ul', ar: 'فحص الحد الأعلى للمكملات (UL)', en: 'Supplement UL Safety' },
    ],
  },
  {
    id: 'intakeForms',
    ar: 'استبيان ما قبل الزيارة والموافقة المستنيرة',
    en: 'Intake & Informed Consent Forms',
    fields: [
      { key: 'intake_form', ar: 'استمارة التقييم والموافقة', en: 'Intake & Consent Form' },
    ],
  },
  {
    id: 'outcomes',
    ar: 'تحليلات نتائج العيادة والأداء',
    en: 'Clinical Outcomes Analytics',
    fields: [
      { key: 'metrics', ar: 'مؤشرات نزول الوزن والتحاليل والالتزام', en: 'Weight, Lab & Compliance Metrics' },
    ],
  },
  {
    id: 'whatsappCenter',
    ar: 'قوالب رسائل واتساب السريعة',
    en: 'WhatsApp Quick Templates',
    fields: [{ key: 'templates', ar: 'قوالب التذكير والمتابعة', en: 'Reminder Templates' }],
  },
  {
    id: 'referrals',
    ar: 'خطابات التحويل الطبي الرسمية',
    en: 'Physician Referral Letters',
    fields: [{ key: 'letter_builder', ar: 'إصدار وطباعة خطاب الإحالة', en: 'Letter Builder & Print' }],
  },
  {
    id: 'clinicFinance',
    ar: 'دفتر المصروفات وصافي الربح',
    en: 'Clinic Expenses & Net Profit',
    fields: [{ key: 'ledger', ar: 'تسجيل المصروفات والتقارير المالية', en: 'Expenses & Profit Reports' }],
  },
  {
    id: 'progressPhotos',
    ar: 'متابعة صور قبل/بعد للمريض',
    en: 'Progress Photos Tracker',
    fields: [{ key: 'photos', ar: 'رفع ومقارنة صور التقدم', en: 'Upload & Compare Photos' }],
  },
  {
    id: 'recallQueue',
    ar: 'قائمة المرضى المنقطعين وإعادة الاستدعاء',
    en: 'Inactive Patient Recall Queue',
    fields: [{ key: 'queue', ar: 'تتبّع حالة التواصل والحجز', en: 'Contact Status Tracking' }],
  },
  {
    id: 'glp1Tracker',
    ar: 'متابعة مستخدمي أدوية التخسيس (GLP-1)',
    en: 'GLP-1 Nutrition Support',
    fields: [{ key: 'logs', ar: 'الجرعات والأعراض وهدف البروتين', en: 'Doses, Side Effects & Protein' }],
  },
  {
    id: 'inventory',
    ar: 'مخزون المكملات ومنتجات العيادة',
    en: 'Clinic Supplement Inventory',
    fields: [{ key: 'stock', ar: 'الكميات والصلاحية والتنبيهات', en: 'Stock & Expiry Alerts' }],
  },
  {
    id: 'symptomDiary',
    ar: 'مفكرة الأعراض والماء والنوم اليومية',
    en: 'Daily Symptom & Habit Diary',
    fields: [{ key: 'entries', ar: 'تسجيل الأعراض والمحفّزات', en: 'Symptom & Trigger Logs' }],
  },
  {
    id: 'commissions',
    ar: 'حاسبة عمولات الأطباء والأخصائيين',
    en: 'Clinician Commission Calculator',
    fields: [{ key: 'payouts', ar: 'النسب والعمولات الشهرية', en: 'Monthly Commission Payouts' }],
  },
  {
    id: 'patientTransfer',
    ar: 'تصدير واستيراد ملف مريض كامل',
    en: 'Single-Patient Export & Import',
    fields: [{ key: 'transfer', ar: 'نسخة فردية JSON', en: 'Patient JSON Bundle' }],
  },
  {
    id: 'reverseDiet',
    ar: 'برنامج التثبيت ورفع السعرات التدريجي',
    en: 'Reverse Dieting & Maintenance',
    fields: [{ key: 'plan', ar: 'خطة الأسابيع والأرقام', en: 'Weekly Ramp Plan' }],
  },
  {
    id: 'medSchedule',
    ar: 'جدول أوقات الأدوية والمكملات اليومي',
    en: 'Daily Med & Supplement Schedule',
    fields: [{ key: 'schedule', ar: 'توزيع الأوقات والتعارضات', en: 'Timing Slots & Alerts' }],
  },
  {
    id: 'monthlyClosing',
    ar: 'تقرير الإقفال الشهري المجمّع',
    en: 'Monthly Clinic Closing Report',
    fields: [{ key: 'report', ar: 'ملخص المالية والعمولات والنتائج', en: 'Finance & Clinical Summary' }],
  },
  {
    id: 'familyMeals',
    ar: 'حاسبة حصص التغذية العائلية',
    en: 'Family Meal Portion Calculator',
    fields: [{ key: 'calc', ar: 'توزيع الحصص بالجرام', en: 'Household Portioning' }],
  },
  {
    id: 'packages',
    ar: 'باقات واشتراكات المتابعة',
    en: 'Follow-up Packages & Subscriptions',
    fields: [{ key: 'manage', ar: 'إدارة الباقات وخصم الجلسات', en: 'Manage & Deduct Sessions' }],
  },
  {
    id: 'fastingPlanner',
    ar: 'مخطط الصيام المتقطع ورمضان بالساعات',
    en: 'Hourly Fasting & Ramadan Planner',
    fields: [{ key: 'plan', ar: 'توزيع الساعات وتنبيهات السلامة', en: 'Hourly Schedule & Alerts' }],
  },
  {
    id: 'hydrationTracker',
    ar: 'حاسبة وبطاقة الماء والإلكتروليت',
    en: 'Hydration & Electrolyte Tracker',
    fields: [{ key: 'calc', ar: 'حساب الاحتياج والبطاقة الأسبوعية', en: 'Targets & Weekly Sheet' }],
  },
  {
    id: 'diningOut',
    ar: 'دليل البدائل الذكية للمطاعم',
    en: 'Dining-Out Smart Swap Guide',
    fields: [{ key: 'guide', ar: 'مقارنة الوجبات والبدائل', en: 'Restaurant Comparisons' }],
  },
  {
    id: 'travelGuide',
    ar: 'دليل التغذية للسفر والرحلات',
    en: 'Travel & Emergency Nutrition Guide',
    fields: [{ key: 'guide', ar: 'خطة السفر والوجبات المحمولة', en: 'Portable Kit & Checklist' }],
  },
  {
    id: 'patientPortal',
    ar: 'بطاقة متابعة المريض الذاتية QR',
    en: 'Patient Self-Service QR Portal',
    fields: [{ key: 'share', ar: 'توليد وإلغاء روابط QR', en: 'Generate & Revoke QR Links' }],
  },
  {
    id: 'soapNotes',
    ar: 'ملاحظات الزيارة السريرية SOAP',
    en: 'SOAP Clinical Visit Notes',
    fields: [{ key: 'notes', ar: 'تدوين وطباعة ملاحظات الزيارة', en: 'Record & Print SOAP Notes' }],
  },
  {
    id: 'labSchedule',
    ar: 'جدولة التحاليل الدورية والتذكير',
    en: 'Recurring Lab Schedule & Reminders',
    fields: [{ key: 'reminders', ar: 'متابعة مواعيد إعادة التحاليل', en: 'Manage Lab Reminders' }],
  },
  {
    id: 'allergySwapMatrix',
    ar: 'مصفوفة بدائل الحساسية وعدم التحمل',
    en: 'Allergy & Intolerance Swap Matrix',
    fields: [{ key: 'matrix', ar: 'دليل الاستبدال المتوازن', en: 'Nutrient-Matched Swaps' }],
  },
  {
    id: 'shiftWorkPlanner',
    ar: 'مخطط تغذية العمل بنظام الشفتات',
    en: 'Shift-Work & Night-Shift Planner',
    fields: [{ key: 'plan', ar: 'توزيع الوجبات والكافيين', en: 'Shift Meal & Caffeine Plan' }],
  },
  {
    id: 'sleepStressTracker',
    ar: 'تقييم النوم والتوتر PSS-4',
    en: 'Sleep Quality & PSS-4 Stress Tracker',
    fields: [{ key: 'assess', ar: 'حساب المؤشر والتوصيات', en: 'Score & Recommendations' }],
  },
  {
    id: 'recipeScaler',
    ar: 'محجّم ومحلّل الوصفات المنزلية',
    en: 'Home Recipe Scaler & Analyzer',
    fields: [{ key: 'scale', ar: 'تحجيم وحفظ الوصفات', en: 'Scale & Save Recipes' }],
  },
  {
    id: 'clinicalTimeline',
    ar: 'الخط الزمني الشامل للمريض',
    en: 'Unified Clinical Timeline',
    fields: [{ key: 'view', ar: 'استعراض السجل الزمني الموحّد', en: 'View Unified History' }],
  },
  {
    id: 'patientGoals',
    ar: 'متابعة الأهداف والعادات الأسبوعية',
    en: 'Weekly Behavioral Habit Tracker',
    fields: [{ key: 'goals', ar: 'تتبع الأهداف الأسبوعية', en: 'Manage Weekly Habits' }],
  },
  {
    id: 'workoutFueling',
    ar: 'مخطط تغذية ما قبل وأثناء وبعد التمرين',
    en: 'Workout Fueling Planner',
    fields: [{ key: 'plan', ar: 'حساب وقود التمرين', en: 'Fueling Windows' }],
  },
  {
    id: 'medicalCertificates',
    ar: 'مولّد الشهادات والخطابات الطبية الرسمية',
    en: 'Official Medical Certificates',
    fields: [{ key: 'issue', ar: 'إصدار وطباعة الشهادات', en: 'Issue & Print Letters' }],
  },
  {
    id: 'feedbackSurvey',
    ar: 'استبيان رضا المرضى ومؤشر NPS',
    en: 'Patient Feedback & NPS Survey',
    fields: [{ key: 'survey', ar: 'تحليل رضا العملاء', en: 'Track Feedback & NPS' }],
  },
  {
    id: 'reports',
    ar: 'مصمم التقارير والطباعة',
    en: 'Report Designer',
    fields: [
      { key: 'style_tools', ar: 'أدوات تنسيق شكل التقرير', en: 'Layout & Style Controls' },
      { key: 'sections_toggle', ar: 'ترتيب وإظهار/إخفاء الأقسام', en: 'Section Order & Visibility' },
      { key: 'templates', ar: 'قوالب التقارير المحفوظة', en: 'Saved Report Templates' },
      { key: 'recommendations', ar: 'توصيات الأخصائي', en: 'Clinician Recommendations' },
      { key: 'export_word', ar: 'تصدير Word', en: 'Export Word' },
    ],
  },
  {
    id: 'admin',
    ar: 'الإدارة والإعدادات',
    en: 'Admin & Settings',
    fields: [
      { key: 'clinic_profile', ar: 'بيانات المركز الطبي والشعار', en: 'Clinic Profile & Logo' },
      { key: 'validation', ar: 'اختبارات التحقق العلمي', en: 'Scientific Validation' },
      { key: 'users_rbac', ar: 'المستخدمون وصلاحيات الشاشات والحقول', en: 'Users & Granular RBAC' },
      { key: 'subscription', ar: 'الاشتراكات والتراخيص', en: 'Subscriptions' },
      { key: 'audit_logs', ar: 'سجل التدقيق', en: 'Audit Log' },
      { key: 'backup_scheduler', ar: 'النسخ الاحتياطي التلقائي المجدول', en: 'Scheduled Auto-Backup' },
    ],
  },
];

export const DEFAULT_ROLE_SCREEN_ACCESS: ScreenPermissionState = {
  canView: true,
  canCreate: true,
  canEdit: true,
  canDelete: true,
  canPrint: true,
  canExport: true,
};

export function getBaselineRolePermissions(roleId: string): RolePermissionsPayload {
  const screens: Record<string, ScreenPermissionState> = {};
  const fields: Record<string, Record<string, FieldAccessLevel>> = {};

  for (const sc of SCREEN_PERMISSION_REGISTRY) {
    let access: ScreenPermissionState = { ...DEFAULT_ROLE_SCREEN_ACCESS };
    if (roleId === 'owner' || roleId === 'administrator' || roleId === 'admin') {
      access = { canView: true, canCreate: true, canEdit: true, canDelete: true, canPrint: true, canExport: true };
    } else if (roleId === 'nutritionist') {
      const isAdmin = sc.id === 'admin';
      access = {
        canView: !isAdmin,
        canCreate: !isAdmin,
        canEdit: !isAdmin,
        canDelete: sc.id !== 'admin' && sc.id !== 'patients',
        canPrint: true,
        canExport: true,
      };
    } else if (roleId === 'assistant') {
      const readOnlyOrHidden = ['admin', 'protocols', 'reports'].includes(sc.id);
      access = {
        canView: sc.id !== 'admin',
        canCreate: ['patients', 'followup', 'labs', 'mealPlans'].includes(sc.id),
        canEdit: ['patients', 'followup', 'labs'].includes(sc.id),
        canDelete: false,
        canPrint: !readOnlyOrHidden || sc.id === 'reports',
        canExport: sc.id === 'reports',
      };
    } else if (roleId === 'receptionist') {
      const allowed = ['dashboard', 'patients', 'followup'].includes(sc.id);
      access = {
        canView: allowed,
        canCreate: sc.id === 'patients',
        canEdit: sc.id === 'patients',
        canDelete: false,
        canPrint: sc.id === 'patients',
        canExport: false,
      };
    } else if (roleId === 'viewer') {
      access = {
        canView: sc.id !== 'admin',
        canCreate: false,
        canEdit: false,
        canDelete: false,
        canPrint: true,
        canExport: false,
      };
    }

    screens[sc.id] = access;
    fields[sc.id] = {};
    for (const f of sc.fields) {
      if (roleId === 'viewer') {
        fields[sc.id][f.key] = 'readonly';
      } else if (roleId === 'receptionist' && sc.id === 'patients' && ['medical_history', 'medications_summary', 'safety_flags'].includes(f.key)) {
        fields[sc.id][f.key] = 'hidden';
      } else {
        fields[sc.id][f.key] = 'editable';
      }
    }
  }

  return { roleId, screens, fields };
}
