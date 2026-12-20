export type Lang = 'ar' | 'en';

export const UI_LABELS = {
  appName: { ar: 'Medical Diet Calculator Pro', en: 'Medical Diet Calculator Pro' },
  appSubtitle: { ar: 'نظام التغذية العلاجية المتقدم', en: 'Clinical Nutrition Management' },
  nav: {
    dashboard: { ar: 'لوحة التحكم', en: 'Dashboard' },
    patients: { ar: 'إدارة المرضى', en: 'Patients' },
    anthropometry: { ar: 'الحسابات الجسمانية', en: 'Anthropometry' },
    energy: { ar: 'احتياجات الطاقة', en: 'Energy Needs' },
    macros: { ar: 'المغذيات الكبرى والدقيقة', en: 'Macronutrients' },
    clinicalCare: { ar: 'الفحص والتغذية الأنبوبية/الوريدية', en: 'Screening & EN/PN' },
    specialtyCalcs: { ar: 'السكري والكبد والكلى والحديد', en: 'Diabetes, Liver & Renal' },
    specialTools: { ar: 'الحالات الخاصة وADIME وHall', en: 'Special Cases & ADIME' },
    sportsPediatrics: { ar: 'الرياضيون والأطفال والرضّع', en: 'Sports & Pediatrics' },
    wellnessPractice: { ar: 'القلب والأورام والسمنة ورمضان', en: 'Cardio, Bariatrics & Fasting' },
    dietaryRecall: { ar: 'الاستدعاء الغذائي 24س وFFQ', en: '24h Recall & FFQ' },
    patientHandout: { ar: 'بطاقة المريض وواتساب/QR', en: 'Patient Card & WhatsApp' },
    clinicOps: { ar: 'المواعيد والباقات والفواتير', en: 'Schedule, Packages & Billing' },
    foods: { ar: 'قاعدة الأغذية', en: 'Food Database' },
    exchanges: { ar: 'نظام البدائل', en: 'Food Exchanges' },
    protocols: { ar: 'بروتوكولات التغذية', en: 'MNT Protocols' },
    mealPlans: { ar: 'مصمم الخطط الغذائية', en: 'Meal Plan Builder' },
    followup: { ar: 'المتابعة والزيارات', en: 'Patient Follow-up' },
    labs: { ar: 'التحاليل المعملية', en: 'Laboratory Results' },
    medications: { ar: 'الأدوية والمكملات', en: 'Medications & Supps' },
    reports: { ar: 'مصمم التقارير', en: 'Report Designer' },
    admin: { ar: 'الإدارة والتراخيص والتحقق', en: 'Admin & Validation' },
  },
  groups: {
    overview: { ar: 'الرئيسية', en: 'Overview' },
    clinical: { ar: 'التقييم السريري', en: 'Clinical Assessment' },
    nutrition: { ar: 'التخطيط الغذائي', en: 'Nutrition Planning' },
    records: { ar: 'السجلات والمتابعة', en: 'Records & Monitoring' },
    system: { ar: 'التقارير والنظام', en: 'Reports & System' },
  },
  common: {
    search: { ar: 'بحث...', en: 'Search...' },
    save: { ar: 'حفظ', en: 'Save' },
    cancel: { ar: 'إلغاء', en: 'Cancel' },
    add: { ar: 'إضافة', en: 'Add' },
    edit: { ar: 'تعديل', en: 'Edit' },
    delete: { ar: 'حذف', en: 'Delete' },
    archive: { ar: 'أرشفة', en: 'Archive' },
    print: { ar: 'طباعة A4', en: 'Print A4' },
    exportCsv: { ar: 'تصدير CSV', en: 'Export CSV' },
    exportWord: { ar: 'تصدير Word', en: 'Export Word' },
    loading: { ar: 'جاري التحميل...', en: 'Loading...' },
    noData: { ar: 'لا توجد بيانات مسجلة حتى الآن', en: 'No records yet' },
    male: { ar: 'ذكر', en: 'Male' },
    female: { ar: 'أنثى', en: 'Female' },
    selectPatient: { ar: 'اختر المريض', en: 'Select Patient' },
    logout: { ar: 'تسجيل الخروج', en: 'Sign Out' },
    disclaimer: {
      ar: 'أداة مساعدة لأخصائيي التغذية العلاجية وليست بديلاً عن التشخيص الطبي.',
      en: 'Clinical decision-support tool for nutrition professionals — not a substitute for physician diagnosis.',
    },
  },
} as const;

export function tr<T extends { ar: string; en: string }>(obj: T, lang: Lang): string {
  return obj[lang];
}
