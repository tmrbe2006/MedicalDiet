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
