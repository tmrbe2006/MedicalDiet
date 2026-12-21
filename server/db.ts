/**
 * Genuine SQLite Database Layer (Node 22+ built-in node:sqlite)
 * Mirrors Cloudflare D1 migrations identically (all 25 clinical & SaaS tables).
 */
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { FOOD_CATEGORIES, FOOD_DATABASE_SEED } from '../shared/foodData.ts';
import { EXCHANGE_GROUPS } from '../shared/exchangeSystem.ts';
import { MNT_PROTOCOLS } from '../shared/mntProtocols.ts';

const legacyDevPath = path.resolve(process.cwd(), './data/mdcp.sqlite');
const configuredPath =
  process.env.SQLITE_DB_PATH ||
  (fs.existsSync(legacyDevPath) ? './data/mdcp.sqlite' : './DB/mdcp.sqlite');
export const DB_FILE_PATH = path.resolve(process.cwd(), configuredPath);
const DB_DIR = path.dirname(DB_FILE_PATH);

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

export const db = new DatabaseSync(DB_FILE_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

const MIGRATION_001_SQL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 1. Tenants (Multi-Tenant Clinics / Centers)
CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'EG',
  license_key TEXT,
  logo_url TEXT,
  address TEXT,
  phone TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Roles
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description TEXT
);

-- 3. Permissions
CREATE TABLE IF NOT EXISTS permissions (
  role_id TEXT NOT NULL,
  resource TEXT NOT NULL,
  can_view INTEGER NOT NULL DEFAULT 0,
  can_create INTEGER NOT NULL DEFAULT 0,
  can_edit INTEGER NOT NULL DEFAULT 0,
  can_delete INTEGER NOT NULL DEFAULT 0,
  can_export INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (role_id, resource),
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 4. Users
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  qualifications TEXT DEFAULT '',
  role_id TEXT NOT NULL DEFAULT 'nutritionist',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);
CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id);

-- 5. Subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL UNIQUE,
  plan_tier TEXT NOT NULL DEFAULT 'trial',
  max_patients INTEGER NOT NULL DEFAULT 25,
  max_users INTEGER NOT NULL DEFAULT 2,
  max_reports INTEGER NOT NULL DEFAULT 50,
  max_meal_plans INTEGER NOT NULL DEFAULT 50,
  storage_mb INTEGER NOT NULL DEFAULT 250,
  status TEXT NOT NULL DEFAULT 'active',
  starts_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- 6. Patients
CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_code TEXT NOT NULL,
  full_name TEXT NOT NULL,
  gender TEXT NOT NULL CHECK(gender IN ('male','female')),
  dob TEXT NOT NULL,
  height_cm REAL NOT NULL,
  current_weight_kg REAL NOT NULL,
  target_weight_kg REAL,
  waist_cm REAL,
  hip_cm REAL,
  neck_cm REAL,
  medical_history TEXT DEFAULT '',
  current_diseases TEXT DEFAULT '',
  medications_summary TEXT DEFAULT '',
  food_allergies TEXT DEFAULT '',
  food_intolerances TEXT DEFAULT '',
  dietary_preferences TEXT DEFAULT '',
  activity_level TEXT NOT NULL DEFAULT 'sedentary',
  occupation TEXT DEFAULT '',
  sleep_pattern TEXT DEFAULT '',
  smoking_status TEXT DEFAULT 'non_smoker',
  previous_diets TEXT DEFAULT '',
  is_pregnant INTEGER NOT NULL DEFAULT 0,
  is_lactating INTEGER NOT NULL DEFAULT 0,
  is_critically_ill INTEGER NOT NULL DEFAULT 0,
  has_eating_disorder INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','archived')),
  next_appointment TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(tenant_id, patient_code),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_patients_tenant ON patients(tenant_id, status);

-- 7. Patient Visits
CREATE TABLE IF NOT EXISTS patient_visits (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  visit_date TEXT NOT NULL,
  weight_kg REAL NOT NULL,
  bmi REAL,
  waist_cm REAL,
  body_fat_pct REAL,
  target_kcal REAL,
  compliance_pct INTEGER DEFAULT 80,
  feedback TEXT DEFAULT '',
  clinical_notes TEXT DEFAULT '',
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_visits_patient ON patient_visits(tenant_id, patient_id, visit_date);

-- 8. Anthropometric Measurements
CREATE TABLE IF NOT EXISTS anthropometric_measurements (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  measured_at TEXT NOT NULL,
  height_cm REAL NOT NULL,
  weight_kg REAL NOT NULL,
  waist_cm REAL,
  hip_cm REAL,
  neck_cm REAL,
  bmi REAL,
  ibw_devine REAL,
  abw REAL,
  whr REAL,
  whtr REAL,
  bsa REAL,
  body_fat_pct REAL,
  lean_mass_kg REAL,
  notes TEXT DEFAULT '',
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- 9. Clinical Conditions
CREATE TABLE IF NOT EXISTS clinical_conditions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  protocol_id TEXT,
  condition_name TEXT NOT NULL,
  diagnosed_at TEXT,
  severity TEXT DEFAULT 'moderate',
  notes TEXT DEFAULT '',
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- 10. Laboratory Results
CREATE TABLE IF NOT EXISTS laboratory_results (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  test_date TEXT NOT NULL,
  panel_name TEXT NOT NULL,
  test_name TEXT NOT NULL,
  value REAL NOT NULL,
  unit TEXT NOT NULL,
  ref_low REAL,
  ref_high REAL,
  flag TEXT DEFAULT 'normal',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_labs_patient ON laboratory_results(tenant_id, patient_id, test_date);

-- 11. Medications
CREATE TABLE IF NOT EXISTS medications (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  dose TEXT DEFAULT '',
  frequency TEXT DEFAULT '',
  start_date TEXT,
  end_date TEXT,
  prescriber TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- 12. Supplements
CREATE TABLE IF NOT EXISTS supplements (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  dose TEXT DEFAULT '',
  frequency TEXT DEFAULT '',
  start_date TEXT,
  end_date TEXT,
  prescriber TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- 13. Food Categories
CREATE TABLE IF NOT EXISTS food_categories (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL
);

-- 14. Food Database (Global + tenant custom foods when tenant_id is set)
CREATE TABLE IF NOT EXISTS foods (
  id TEXT PRIMARY KEY,
  tenant_id TEXT,
  code TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  category_id TEXT NOT NULL,
  exchange_group TEXT NOT NULL DEFAULT 'other',
  serving_size_g REAL NOT NULL DEFAULT 100,
  serving_label_en TEXT DEFAULT '100 g',
  serving_label_ar TEXT DEFAULT '100 جم',
  edible_portion_pct REAL NOT NULL DEFAULT 100,
  allergens_json TEXT DEFAULT '[]',
  countries_json TEXT DEFAULT '["EG","SA","AE","INTL"]',
  budget_tier TEXT DEFAULT 'medium',
  meal_slots_json TEXT DEFAULT '["lunch","dinner"]',
  source TEXT NOT NULL,
  source_ref TEXT DEFAULT '',
  updated_at TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES food_categories(id)
);
CREATE INDEX IF NOT EXISTS idx_foods_cat ON foods(category_id);

-- 15. Food Nutrients (per 100g edible portion)
CREATE TABLE IF NOT EXISTS food_nutrients (
  food_id TEXT PRIMARY KEY,
  calories REAL NOT NULL,
  protein REAL NOT NULL,
  carbs REAL NOT NULL,
  fat REAL NOT NULL,
  saturated_fat REAL NOT NULL DEFAULT 0,
  fiber REAL NOT NULL DEFAULT 0,
  sugar REAL NOT NULL DEFAULT 0,
  sodium REAL NOT NULL DEFAULT 0,
  potassium REAL NOT NULL DEFAULT 0,
  calcium REAL NOT NULL DEFAULT 0,
  iron REAL NOT NULL DEFAULT 0,
  FOREIGN KEY (food_id) REFERENCES foods(id) ON DELETE CASCADE
);

-- 16. Food Exchanges
CREATE TABLE IF NOT EXISTS food_exchanges (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  carbs_g REAL NOT NULL,
  protein_g REAL NOT NULL,
  fat_g REAL NOT NULL,
  calories REAL NOT NULL,
  source TEXT NOT NULL,
  examples_json TEXT NOT NULL
);

-- 17. Diet Plans
CREATE TABLE IF NOT EXISTS diet_plans (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT,
  title TEXT NOT NULL,
  plan_type TEXT NOT NULL DEFAULT 'daily',
  meals_per_day INTEGER NOT NULL DEFAULT 4,
  target_kcal REAL NOT NULL,
  target_protein_g REAL,
  target_carbs_g REAL,
  target_fat_g REAL,
  is_template INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT DEFAULT '',
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_diet_plans_tenant ON diet_plans(tenant_id, patient_id);

-- 18. Diet Plan Meals
CREATE TABLE IF NOT EXISTS diet_plan_meals (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL,
  day_index INTEGER NOT NULL DEFAULT 1,
  meal_order INTEGER NOT NULL,
  meal_name TEXT NOT NULL,
  slot TEXT NOT NULL DEFAULT 'lunch',
  FOREIGN KEY (plan_id) REFERENCES diet_plans(id) ON DELETE CASCADE
);

-- 19. Meal Items
CREATE TABLE IF NOT EXISTS meal_items (
  id TEXT PRIMARY KEY,
  meal_id TEXT NOT NULL,
  food_code TEXT NOT NULL,
  food_name_ar TEXT NOT NULL,
  food_name_en TEXT NOT NULL,
  quantity_g REAL NOT NULL,
  unit TEXT NOT NULL DEFAULT 'g',
  calories REAL NOT NULL,
  protein REAL NOT NULL,
  carbs REAL NOT NULL,
  fat REAL NOT NULL,
  fiber REAL NOT NULL DEFAULT 0,
  FOREIGN KEY (meal_id) REFERENCES diet_plan_meals(id) ON DELETE CASCADE
);

-- 20. Nutrition Protocols (Base + Tenant Customizations)
CREATE TABLE IF NOT EXISTS nutrition_protocols (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  category TEXT NOT NULL,
  high_risk INTEGER NOT NULL DEFAULT 0,
  content_json TEXT NOT NULL,
  references_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS protocol_customizations (
  tenant_id TEXT NOT NULL,
  protocol_id TEXT NOT NULL,
  custom_notes TEXT NOT NULL DEFAULT '',
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (tenant_id, protocol_id),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (protocol_id) REFERENCES nutrition_protocols(id) ON DELETE CASCADE
);

-- 21. Clinical References
CREATE TABLE IF NOT EXISTS clinical_references (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  organization TEXT NOT NULL,
  year INTEGER NOT NULL,
  url TEXT DEFAULT ''
);

-- 22. Follow-up Records
CREATE TABLE IF NOT EXISTS follow_up_records (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  reminder_note TEXT DEFAULT '',
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- 23. Report Templates
CREATE TABLE IF NOT EXISTS report_templates (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  report_type TEXT NOT NULL,
  title TEXT NOT NULL,
  header_text TEXT DEFAULT '',
  footer_text TEXT DEFAULT '',
  show_references INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- 24. Application Settings
CREATE TABLE IF NOT EXISTS app_settings (
  tenant_id TEXT PRIMARY KEY,
  default_lang TEXT NOT NULL DEFAULT 'ar',
  default_theme TEXT NOT NULL DEFAULT 'light',
  default_skin TEXT NOT NULL DEFAULT 'slate-teal',
  clinic_header TEXT DEFAULT '',
  nutritionist_title TEXT DEFAULT '',
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- 25. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  user_id TEXT,
  user_name TEXT,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  details TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_tenant ON audit_logs(tenant_id, created_at DESC);
`;

const MIGRATION_002_SQL = `
-- 26. Clinic / Medical Center Profile (printed on ALL reports)
CREATE TABLE IF NOT EXISTS clinic_profiles (
  tenant_id TEXT PRIMARY KEY,
  clinic_name TEXT NOT NULL DEFAULT '',
  subtitle TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  license_no TEXT NOT NULL DEFAULT '',
  tax_no TEXT NOT NULL DEFAULT '',
  footer_note TEXT NOT NULL DEFAULT '',
  logo_data_url TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- 27. Scheduled Automatic SQLite Backups
CREATE TABLE IF NOT EXISTS backup_schedules (
  tenant_id TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0,
  frequency TEXT NOT NULL DEFAULT 'daily',
  time_of_day TEXT NOT NULL DEFAULT '02:00',
  day_of_week INTEGER NOT NULL DEFAULT 0,
  day_of_month INTEGER NOT NULL DEFAULT 1,
  target_dir TEXT NOT NULL DEFAULT '',
  retention_count INTEGER NOT NULL DEFAULT 14,
  last_run_at TEXT,
  last_status TEXT,
  last_file TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- 28. Granular Screen-Level RBAC Permissions
CREATE TABLE IF NOT EXISTS role_screen_permissions (
  tenant_id TEXT NOT NULL,
  role_id TEXT NOT NULL,
  screen_id TEXT NOT NULL,
  can_view INTEGER NOT NULL DEFAULT 1,
  can_create INTEGER NOT NULL DEFAULT 1,
  can_edit INTEGER NOT NULL DEFAULT 1,
  can_delete INTEGER NOT NULL DEFAULT 0,
  can_print INTEGER NOT NULL DEFAULT 1,
  can_export INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (tenant_id, role_id, screen_id),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 29. Granular Field-Level RBAC Permissions
CREATE TABLE IF NOT EXISTS role_field_permissions (
  tenant_id TEXT NOT NULL,
  role_id TEXT NOT NULL,
  screen_id TEXT NOT NULL,
  field_key TEXT NOT NULL,
  access_level TEXT NOT NULL DEFAULT 'editable' CHECK(access_level IN ('editable','readonly','hidden')),
  PRIMARY KEY (tenant_id, role_id, screen_id, field_key),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 30. Lab Catalog (Global + Tenant Custom Definitions)
CREATE TABLE IF NOT EXISTS lab_catalog (
  id TEXT PRIMARY KEY,
  tenant_id TEXT,
  panel_name TEXT NOT NULL,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  unit TEXT NOT NULL,
  ref_low REAL,
  ref_high REAL,
  clinical_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_lab_catalog_tenant ON lab_catalog(tenant_id, panel_name);

-- 31. Custom Medical Equations Builder
CREATE TABLE IF NOT EXISTS custom_equations (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Clinical',
  description_ar TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  formula TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT '',
  reference TEXT NOT NULL DEFAULT '',
  variables_json TEXT NOT NULL DEFAULT '[]',
  ranges_json TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_custom_eq_tenant ON custom_equations(tenant_id);

-- 32. Enhanced Report Designer Templates
CREATE TABLE IF NOT EXISTS report_designer_templates (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  name TEXT NOT NULL,
  report_type TEXT NOT NULL DEFAULT 'comprehensive',
  config_json TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_report_design_tenant ON report_designer_templates(tenant_id);

-- 33. Saved Clinical Assessments, Screening Results & ADIME Notes
CREATE TABLE IF NOT EXISTS clinical_assessments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  assessment_type TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  score_label TEXT NOT NULL DEFAULT '',
  severity TEXT NOT NULL DEFAULT 'normal',
  summary_ar TEXT NOT NULL DEFAULT '',
  summary_en TEXT NOT NULL DEFAULT '',
  payload_json TEXT NOT NULL DEFAULT '{}',
  assessed_by TEXT NOT NULL DEFAULT '',
  assessed_date TEXT NOT NULL DEFAULT (date('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_clin_assess_patient ON clinical_assessments(tenant_id, patient_id, assessed_date);

-- 34. 24-Hour Dietary Recalls & FFQ Assessments
CREATE TABLE IF NOT EXISTS dietary_recalls (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  recall_date TEXT NOT NULL DEFAULT (date('now')),
  items_json TEXT NOT NULL DEFAULT '[]',
  totals_json TEXT NOT NULL DEFAULT '{}',
  targets_json TEXT NOT NULL DEFAULT '{}',
  ffq_json TEXT NOT NULL DEFAULT '{}',
  ffq_score INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_recalls_patient ON dietary_recalls(tenant_id, patient_id, recall_date);

-- 35. Clinic Appointments Schedule
CREATE TABLE IF NOT EXISTS clinic_appointments (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  appt_date TEXT NOT NULL,
  appt_time TEXT NOT NULL DEFAULT '10:00',
  duration_min INTEGER NOT NULL DEFAULT 30,
  visit_type TEXT NOT NULL DEFAULT 'followup',
  status TEXT NOT NULL DEFAULT 'scheduled',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_appts_tenant_date ON clinic_appointments(tenant_id, appt_date);

-- 36. Patient Subscription / Session Packages
CREATE TABLE IF NOT EXISTS patient_packages (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  package_name TEXT NOT NULL,
  total_sessions INTEGER NOT NULL DEFAULT 4,
  used_sessions INTEGER NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EGP',
  start_date TEXT NOT NULL DEFAULT (date('now')),
  expiry_date TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_pkgs_tenant ON patient_packages(tenant_id, patient_id);

-- 37. Clinic Payment Receipts
CREATE TABLE IF NOT EXISTS clinic_receipts (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  package_id TEXT,
  receipt_no TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EGP',
  payment_method TEXT NOT NULL DEFAULT 'cash',
  issued_date TEXT NOT NULL DEFAULT (date('now')),
  description TEXT NOT NULL DEFAULT '',
  issued_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_receipts_tenant_date ON clinic_receipts(tenant_id, issued_date);

-- 38. Clinical Recipe Library (Phase 1)
CREATE TABLE IF NOT EXISTS clinical_recipes (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  meal_slot TEXT NOT NULL DEFAULT 'lunch',
  servings INTEGER NOT NULL DEFAULT 1,
  ingredients_json TEXT NOT NULL DEFAULT '[]',
  kcal_per_serving REAL NOT NULL DEFAULT 0,
  protein_per_serving REAL NOT NULL DEFAULT 0,
  carbs_per_serving REAL NOT NULL DEFAULT 0,
  fat_per_serving REAL NOT NULL DEFAULT 0,
  fiber_per_serving REAL NOT NULL DEFAULT 0,
  instructions TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_recipes_tenant ON clinical_recipes(tenant_id);

-- 39. 7-Day Rotating Weekly Meal Plans (Phase 1)
CREATE TABLE IF NOT EXISTS weekly_meal_plans (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT,
  title TEXT NOT NULL,
  target_kcal INTEGER NOT NULL DEFAULT 1800,
  days_json TEXT NOT NULL DEFAULT '[]',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_weekly_plans_tenant ON weekly_meal_plans(tenant_id, patient_id);

-- 40. Detailed InBody / Body Composition Scans (Phase 4)
CREATE TABLE IF NOT EXISTS inbody_measurements (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  scan_date TEXT NOT NULL DEFAULT (date('now')),
  weight_kg REAL NOT NULL DEFAULT 0,
  smm_kg REAL,
  body_fat_kg REAL,
  body_fat_pct REAL,
  visceral_fat_level REAL,
  tbw_l REAL,
  ecw_l REAL,
  icw_l REAL,
  bmr_kcal REAL,
  phase_angle REAL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_inbody_patient ON inbody_measurements(tenant_id, patient_id, scan_date);

-- 41. Pre-Visit Intake & Informed Consent Forms (Phase 6)
CREATE TABLE IF NOT EXISTS intake_consent_forms (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  form_date TEXT NOT NULL DEFAULT (date('now')),
  chief_goal TEXT NOT NULL DEFAULT '',
  meal_pattern TEXT NOT NULL DEFAULT '',
  water_liters REAL DEFAULT 2,
  sleep_hours REAL DEFAULT 7,
  stress_level INTEGER DEFAULT 5,
  exercise_days INTEGER DEFAULT 2,
  digestive_issues TEXT NOT NULL DEFAULT '',
  consent_agreed INTEGER NOT NULL DEFAULT 1,
  signer_name TEXT NOT NULL DEFAULT '',
  guardian_name TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_intake_patient ON intake_consent_forms(tenant_id, patient_id, form_date);

-- 42. Physician Referral Letters (Phase 3)
CREATE TABLE IF NOT EXISTS referral_letters (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  letter_date TEXT NOT NULL DEFAULT (date('now')),
  specialty_ar TEXT NOT NULL DEFAULT 'غدد صماء وسكري',
  specialty_en TEXT NOT NULL DEFAULT 'Endocrinology & Diabetes',
  doctor_name TEXT NOT NULL DEFAULT '',
  urgency TEXT NOT NULL DEFAULT 'routine',
  reason TEXT NOT NULL DEFAULT '',
  summary_notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_referrals_patient ON referral_letters(tenant_id, patient_id);

-- 43. Clinic Expenses & Net Profit Ledger (Phase 4)
CREATE TABLE IF NOT EXISTS clinic_expenses (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  expense_date TEXT NOT NULL DEFAULT (date('now')),
  category TEXT NOT NULL DEFAULT 'other',
  title TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EGP',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_expenses_tenant_date ON clinic_expenses(tenant_id, expense_date);

-- 44. Before/After Progress Photos Tracker (Phase 5)
CREATE TABLE IF NOT EXISTS progress_photos (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  photo_date TEXT NOT NULL DEFAULT (date('now')),
  weight_kg REAL,
  label TEXT NOT NULL DEFAULT 'progress',
  image_data_url TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_photos_patient ON progress_photos(tenant_id, patient_id, photo_date);

-- 45. Reusable Therapeutic Diet Templates (Phase 6)
CREATE TABLE IF NOT EXISTS diet_templates (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  condition_tag TEXT NOT NULL DEFAULT 'general',
  target_kcal INTEGER NOT NULL DEFAULT 1600,
  days_json TEXT NOT NULL DEFAULT '[]',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_diet_templates_tenant ON diet_templates(tenant_id);

-- 46. Inactive Patient Recall Task Queue (Phase 7)
CREATE TABLE IF NOT EXISTS recall_tasks (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  task_type TEXT NOT NULL DEFAULT 'inactive_visit',
  status TEXT NOT NULL DEFAULT 'pending',
  note TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(tenant_id, patient_id, task_type),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_recall_tasks_tenant ON recall_tasks(tenant_id, status);

-- 47. GLP-1 Medication Nutrition & Side-Effect Logs (Phase 2)
CREATE TABLE IF NOT EXISTS glp1_logs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  log_date TEXT NOT NULL DEFAULT (date('now')),
  medication TEXT NOT NULL DEFAULT 'Semaglutide',
  dose_mg REAL NOT NULL DEFAULT 0.25,
  weight_kg REAL,
  nausea INTEGER NOT NULL DEFAULT 0,
  constipation INTEGER NOT NULL DEFAULT 0,
  reflux INTEGER NOT NULL DEFAULT 0,
  low_appetite INTEGER NOT NULL DEFAULT 0,
  fatigue INTEGER NOT NULL DEFAULT 0,
  protein_g_target REAL,
  water_l REAL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_glp1_patient ON glp1_logs(tenant_id, patient_id, log_date);

-- 48. Clinic Supplement & Product Inventory (Phase 3)
CREATE TABLE IF NOT EXISTS clinic_inventory (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  sku TEXT NOT NULL DEFAULT '',
  item_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'supplement',
  quantity INTEGER NOT NULL DEFAULT 0,
  reorder_level INTEGER NOT NULL DEFAULT 5,
  unit_cost REAL NOT NULL DEFAULT 0,
  sale_price REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EGP',
  expiry_date TEXT,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_inventory_tenant ON clinic_inventory(tenant_id);

-- 49. Daily Symptom, Water, Sleep & Habit Diary (Phase 4)
CREATE TABLE IF NOT EXISTS symptom_diary (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  entry_date TEXT NOT NULL DEFAULT (date('now')),
  water_l REAL NOT NULL DEFAULT 2,
  sleep_hours REAL NOT NULL DEFAULT 7,
  energy_level INTEGER NOT NULL DEFAULT 3,
  bloating INTEGER NOT NULL DEFAULT 0,
  headache INTEGER NOT NULL DEFAULT 0,
  bowel_status TEXT NOT NULL DEFAULT 'normal',
  suspected_foods TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_symptom_patient ON symptom_diary(tenant_id, patient_id, entry_date);

-- 50. Staff Commission Rates (Phase 5)
CREATE TABLE IF NOT EXISTS staff_commission_rates (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  staff_name TEXT NOT NULL,
  commission_pct REAL NOT NULL DEFAULT 20,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(tenant_id, staff_name),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- 51. Patient Follow-up Packages & Subscriptions
CREATE TABLE IF NOT EXISTS patient_packages (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  package_name TEXT NOT NULL,
  total_sessions INTEGER NOT NULL DEFAULT 4,
  used_sessions INTEGER NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EGP',
  start_date TEXT NOT NULL,
  expiry_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','completed','expired','cancelled')),
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_packages_tenant_patient ON patient_packages(tenant_id, patient_id);

-- 52. Patient Self-Service Portal QR Tokens (Read-only, expiring)
CREATE TABLE IF NOT EXISTS patient_portal_tokens (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0,
  created_by TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_portal_token ON patient_portal_tokens(token);

-- 53. Structured SOAP Clinical Visit Notes
CREATE TABLE IF NOT EXISTS soap_notes (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  visit_date TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  subjective TEXT NOT NULL DEFAULT '',
  objective TEXT NOT NULL DEFAULT '',
  assessment TEXT NOT NULL DEFAULT '',
  plan TEXT NOT NULL DEFAULT '',
  author_name TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_soap_notes_tenant_patient ON soap_notes(tenant_id, patient_id);

-- 54. Recurring Lab Schedule & Reminders
CREATE TABLE IF NOT EXISTS lab_reminders (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  test_name TEXT NOT NULL,
  interval_months INTEGER NOT NULL DEFAULT 3,
  last_done_date TEXT,
  next_due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed','cancelled')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_lab_reminders_tenant_due ON lab_reminders(tenant_id, next_due_date);

-- 55. Weekly Behavioral Goals & Habit Tracker
CREATE TABLE IF NOT EXISTS patient_goals (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  title TEXT NOT NULL,
  target_label TEXT NOT NULL DEFAULT '',
  days_done_json TEXT NOT NULL DEFAULT '[0,0,0,0,0,0,0]',
  week_start TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_patient_goals_tenant_patient ON patient_goals(tenant_id, patient_id);

-- 56. Official Medical Certificates & Letters
CREATE TABLE IF NOT EXISTS medical_certificates (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  cert_type TEXT NOT NULL DEFAULT 'general',
  recipient TEXT NOT NULL DEFAULT '',
  issue_date TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  issued_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_med_certs_tenant ON medical_certificates(tenant_id, patient_id);

-- 57. Patient Feedback & NPS Satisfaction Surveys
CREATE TABLE IF NOT EXISTS patient_feedback (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT,
  rating_stars INTEGER NOT NULL DEFAULT 5 CHECK(rating_stars BETWEEN 1 AND 5),
  nps_score INTEGER NOT NULL DEFAULT 10 CHECK(nps_score BETWEEN 0 AND 10),
  comment TEXT NOT NULL DEFAULT '',
  visit_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_feedback_tenant ON patient_feedback(tenant_id, visit_date);
`;

const LAB_CATALOG_SEED: Array<{ id: string; panel: string; en: string; ar: string; unit: string; low: number | null; high: number | null; note: string }> = [
  // Glycemic
  { id: 'lc_fbg', panel: 'Glycemic', en: 'Fasting Blood Glucose', ar: 'سكر صائم', unit: 'mg/dL', low: 70, high: 99, note: 'ADA normal <100; prediabetes 100–125; diabetes >=126' },
  { id: 'lc_ppbg', panel: 'Glycemic', en: '2h Post-Prandial Glucose', ar: 'سكر بعد الأكل بساعتين', unit: 'mg/dL', low: 70, high: 139, note: 'ADA target <140 normal; <180 diabetes control' },
  { id: 'lc_hba1c', panel: 'Glycemic', en: 'HbA1c', ar: 'السكر التراكمي', unit: '%', low: 4.0, high: 5.6, note: 'Prediabetes 5.7–6.4%; Diabetes >=6.5%' },
  { id: 'lc_fins', panel: 'Glycemic', en: 'Fasting Insulin', ar: 'الإنسولين الصائم', unit: 'uIU/mL', low: 2.6, high: 24.9, note: 'Use with FBG for HOMA-IR insulin resistance index' },
  { id: 'lc_cpep', panel: 'Glycemic', en: 'C-Peptide (Fasting)', ar: 'سي-بيبتايد صائم', unit: 'ng/mL', low: 0.8, high: 3.1, note: 'Reflects endogenous beta-cell insulin secretion' },
  // Lipid Profile
  { id: 'lc_tc', panel: 'Lipid Profile', en: 'Total Cholesterol', ar: 'الكوليسترول الكلي', unit: 'mg/dL', low: 0, high: 199, note: 'Desirable <200 mg/dL' },
  { id: 'lc_ldl', panel: 'Lipid Profile', en: 'LDL Cholesterol', ar: 'الكوليسترول الضار LDL', unit: 'mg/dL', low: 0, high: 99, note: 'Optimal <100; high-risk CVD <70 or <55 mg/dL' },
  { id: 'lc_hdl', panel: 'Lipid Profile', en: 'HDL Cholesterol', ar: 'الكوليسترول النافع HDL', unit: 'mg/dL', low: 40, high: 100, note: 'Higher is protective (target >=40 M / >=50 F)' },
  { id: 'lc_tg', panel: 'Lipid Profile', en: 'Triglycerides', ar: 'الدهون الثلاثية', unit: 'mg/dL', low: 0, high: 149, note: 'Normal <150; restrict added sugar & refined carbs if high' },
  { id: 'lc_nonhdl', panel: 'Lipid Profile', en: 'Non-HDL Cholesterol', ar: 'كوليسترول غير عالي الكثافة', unit: 'mg/dL', low: 0, high: 129, note: 'Total Chol minus HDL; atherogenic marker' },
  { id: 'lc_apob', panel: 'Lipid Profile', en: 'Apolipoprotein B (ApoB)', ar: 'أبو بي (ApoB)', unit: 'mg/dL', low: 0, high: 90, note: 'Direct count of atherogenic particles' },
  // Renal
  { id: 'lc_cr', panel: 'Renal', en: 'Serum Creatinine', ar: 'الكرياتينين بالدم', unit: 'mg/dL', low: 0.6, high: 1.2, note: 'Evaluate alongside eGFR & muscle mass' },
  { id: 'lc_egfr', panel: 'Renal', en: 'eGFR (CKD-EPI)', ar: 'معدل الترشيح الكبيبي', unit: 'mL/min/1.73m²', low: 60, high: 120, note: 'KDIGO G3a 45–59, G3b 30–44, G4 15–29' },
  { id: 'lc_bun', panel: 'Renal', en: 'Blood Urea Nitrogen (BUN)', ar: 'نيتروجين اليوريا بالدم', unit: 'mg/dL', low: 7, high: 20, note: 'Elevated with high protein load, dehydration, CKD' },
  { id: 'lc_ua', panel: 'Renal', en: 'Uric Acid', ar: 'حمض اليوريك', unit: 'mg/dL', low: 3.5, high: 7.0, note: 'Limit high-purine foods & fructose if elevated' },
  { id: 'lc_uacr', panel: 'Renal', en: 'Urine ACR', ar: 'نسبة الألبومين للكرياتينين بالبول', unit: 'mg/g', low: 0, high: 29, note: 'Microalbuminuria 30–300 mg/g' },
  // Hepatic
  { id: 'lc_alt', panel: 'Hepatic', en: 'ALT (SGPT)', ar: 'إنزيم الكبد ALT', unit: 'U/L', low: 7, high: 40, note: 'Key screening marker for MASLD/NAFLD' },
  { id: 'lc_ast', panel: 'Hepatic', en: 'AST (SGOT)', ar: 'إنزيم الكبد AST', unit: 'U/L', low: 10, high: 40, note: 'Interpret AST/ALT ratio in liver disease' },
  { id: 'lc_alp', panel: 'Hepatic', en: 'Alkaline Phosphatase (ALP)', ar: 'الفوسفاتاز القلوي', unit: 'U/L', low: 44, high: 147, note: 'Liver/biliary or bone turnover marker' },
  { id: 'lc_ggt', panel: 'Hepatic', en: 'GGT', ar: 'إنزيم GGT', unit: 'U/L', low: 9, high: 48, note: 'Oxidative stress & biliary/alcohol sensitivity' },
  { id: 'lc_tbili', panel: 'Hepatic', en: 'Total Bilirubin', ar: 'البيليروبين الكلي', unit: 'mg/dL', low: 0.2, high: 1.2, note: 'Hepatic & hemolytic function' },
  // Electrolytes & Minerals
  { id: 'lc_na', panel: 'Electrolytes', en: 'Sodium (Na+)', ar: 'الصوديوم', unit: 'mEq/L', low: 136, high: 145, note: 'Critical in hydration, ICU, heart & liver failure' },
  { id: 'lc_k', panel: 'Electrolytes', en: 'Potassium (K+)', ar: 'البوتاسيوم', unit: 'mEq/L', low: 3.5, high: 5.0, note: 'Monitor closely in CKD, ACEi/ARB, refeeding risk' },
  { id: 'lc_ca', panel: 'Electrolytes', en: 'Serum Calcium', ar: 'الكالسيوم بالدم', unit: 'mg/dL', low: 8.5, high: 10.2, note: 'Correct for serum albumin if <4.0 g/dL' },
  { id: 'lc_mg', panel: 'Electrolytes', en: 'Magnesium (Mg)', ar: 'المغنيسيوم', unit: 'mg/dL', low: 1.7, high: 2.3, note: 'Key refeeding & glycemic control electrolyte' },
  { id: 'lc_phos', panel: 'Electrolytes', en: 'Phosphorus (PO4)', ar: 'الفوسفور', unit: 'mg/dL', low: 2.5, high: 4.5, note: 'Limit high-P additives in CKD; monitor in refeeding' },
  { id: 'lc_zn', panel: 'Minerals', en: 'Serum Zinc', ar: 'الزنك بالدم', unit: 'mcg/dL', low: 66, high: 110, note: 'Immunity, wound healing, taste perception' },
  // Anemia & CBC
  { id: 'lc_hb', panel: 'Anemia', en: 'Hemoglobin (Hb)', ar: 'الهيموجلوبين', unit: 'g/dL', low: 12.0, high: 17.5, note: 'WHO anemia cutoff: <13 M, <12 F, <11 pregnant' },
  { id: 'lc_ferr', panel: 'Anemia', en: 'Ferritin', ar: 'مخزون الحديد (الفيريتين)', unit: 'ng/mL', low: 15, high: 150, note: 'Acute-phase reactant; interpret with CRP' },
  { id: 'lc_iron', panel: 'Anemia', en: 'Serum Iron', ar: 'الحديد بالدم', unit: 'mcg/dL', low: 60, high: 170, note: 'Fluctuates diurnally; best fasting AM' },
  { id: 'lc_tsat', panel: 'Anemia', en: 'Transferrin Saturation (TSAT)', ar: 'تشبع الترانسفيرين', unit: '%', low: 20, high: 50, note: '<20% indicates functional/absolute iron deficiency' },
  { id: 'lc_mcv', panel: 'Anemia', en: 'MCV', ar: 'متوسط حجم كرية الدم', unit: 'fL', low: 80, high: 100, note: '<80 microcytic (iron); >100 macrocytic (B12/folate)' },
  // Vitamins
  { id: 'lc_vitd', panel: 'Vitamins', en: 'Vitamin D (25-OH)', ar: 'فيتامين د (25-OH)', unit: 'ng/mL', low: 30, high: 100, note: 'Deficient <20; insufficient 20–29 ng/mL' },
  { id: 'lc_b12', panel: 'Vitamins', en: 'Vitamin B12', ar: 'فيتامين ب12', unit: 'pg/mL', low: 200, high: 900, note: 'Screen long-term Metformin, PPI, vegan, bariatric' },
  { id: 'lc_folate', panel: 'Vitamins', en: 'Serum Folate (B9)', ar: 'حمض الفوليك', unit: 'ng/mL', low: 3.1, high: 17.5, note: 'Essential pre-conception & in macrocytic anemia' },
  // Protein Status & Inflammation
  { id: 'lc_alb', panel: 'Protein Status', en: 'Serum Albumin', ar: 'الألبومين بالدم', unit: 'g/dL', low: 3.5, high: 5.0, note: 'Marker of inflammation & liver/renal loss' },
  { id: 'lc_prealb', panel: 'Protein Status', en: 'Prealbumin (Transthyretin)', ar: 'البري ألبومين', unit: 'mg/dL', low: 18, high: 38, note: 'Short half-life (~2d) visceral protein trend' },
  { id: 'lc_crp', panel: 'Inflammation', en: 'CRP (hs-CRP)', ar: 'البروتين التفاعلي C', unit: 'mg/L', low: 0, high: 3.0, note: '<1 low CV risk, 1–3 moderate, >3 high' },
  // Thyroid
  { id: 'lc_tsh', panel: 'Thyroid', en: 'TSH', ar: 'هرمون الغدة الدرقية TSH', unit: 'uIU/mL', low: 0.4, high: 4.0, note: 'Screen in unexplained weight change & dyslipidemia' },
  { id: 'lc_ft4', panel: 'Thyroid', en: 'Free T4', ar: 'هرمون T4 الحر', unit: 'ng/dL', low: 0.8, high: 1.8, note: 'Interpret alongside TSH' },
];

export function runMigrationsAndSeed() {
  const hasMig = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='schema_migrations'`).get();
  if (!hasMig) {
    db.exec(MIGRATION_001_SQL);
    db.prepare(`INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)`).run('001_init');
  } else {
    const applied = db.prepare(`SELECT version FROM schema_migrations WHERE version = ?`).get('001_init');
    if (!applied) {
      db.exec(MIGRATION_001_SQL);
      db.prepare(`INSERT INTO schema_migrations (version) VALUES (?)`).run('001_init');
    }
  }

  // Always ensure Migration 002 tables exist (safe idempotent DDL)
  db.exec(MIGRATION_002_SQL);
  db.prepare(`INSERT OR IGNORE INTO schema_migrations (version) VALUES (?)`).run('002_enhancements');

  // Seed Roles & Permissions
  const roles = [
    { id: 'owner', name_en: 'Owner', name_ar: 'مالك العيادة', desc: 'Full clinic ownership, billing, users, and audit access' },
    { id: 'administrator', name_en: 'Administrator', name_ar: 'مدير النظام', desc: 'Manage users, settings, backups, and all clinical records' },
    { id: 'nutritionist', name_en: 'Nutritionist', name_ar: 'أخصائي تغذية علاجية', desc: 'Full clinical care, calculations, meal plans, labs, and reports' },
    { id: 'assistant', name_en: 'Assistant', name_ar: 'مساعد أخصائي', desc: 'Record visits, anthropometry, and draft meal plans' },
    { id: 'receptionist', name_en: 'Receptionist', name_ar: 'استقبال', desc: 'Manage patient intake, demographics, and appointments' },
    { id: 'viewer', name_en: 'Viewer', name_ar: 'مشاهد فقط', desc: 'Read-only access to approved clinical views' },
  ];
  const insertRole = db.prepare(`INSERT OR IGNORE INTO roles (id, name_en, name_ar, description) VALUES (?, ?, ?, ?)`);
  for (const r of roles) insertRole.run(r.id, r.name_en, r.name_ar, r.desc);

  const resources = ['patients', 'calculations', 'meal_plans', 'foods', 'labs', 'reports', 'users', 'billing', 'audit'];
  const insertPerm = db.prepare(`
    INSERT OR IGNORE INTO permissions (role_id, resource, can_view, can_create, can_edit, can_delete, can_export)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const r of roles) {
    for (const res of resources) {
      let cv = 1, cc = 0, ce = 0, cd = 0, cx = 0;
      if (r.id === 'owner' || r.id === 'administrator') {
        cv = 1; cc = 1; ce = 1; cd = 1; cx = 1;
      } else if (r.id === 'nutritionist') {
        if (res === 'users' || res === 'billing' || res === 'audit') { cv = 0; }
        else { cv = 1; cc = 1; ce = 1; cd = 1; cx = 1; }
      } else if (r.id === 'assistant') {
        if (['patients', 'calculations', 'meal_plans', 'foods', 'labs'].includes(res)) { cv = 1; cc = 1; ce = 1; }
        else { cv = res === 'reports' ? 1 : 0; }
      } else if (r.id === 'receptionist') {
        cv = res === 'patients' ? 1 : 0;
        cc = res === 'patients' ? 1 : 0;
        ce = res === 'patients' ? 1 : 0;
      } else if (r.id === 'viewer') {
        cv = ['patients', 'calculations', 'meal_plans', 'foods', 'reports'].includes(res) ? 1 : 0;
      }
      insertPerm.run(r.id, res, cv, cc, ce, cd, cx);
    }
  }

  // Seed Food Categories
  const insertCat = db.prepare(`INSERT OR IGNORE INTO food_categories (id, name_en, name_ar) VALUES (?, ?, ?)`);
  for (const c of FOOD_CATEGORIES) insertCat.run(c.id, c.nameEn, c.nameAr);

  // Seed Foods & Nutrients
  const insertFood = db.prepare(`
    INSERT OR IGNORE INTO foods (id, tenant_id, code, name_ar, name_en, category_id, exchange_group, serving_size_g, serving_label_en, serving_label_ar, edible_portion_pct, allergens_json, countries_json, budget_tier, meal_slots_json, source, source_ref, updated_at)
    VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertNut = db.prepare(`
    INSERT OR IGNORE INTO food_nutrients (food_id, calories, protein, carbs, fat, saturated_fat, fiber, sugar, sodium, potassium, calcium, iron)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const f of FOOD_DATABASE_SEED) {
    const id = `food_${f.code}`;
    insertFood.run(
      id, f.code, f.nameAr, f.nameEn, f.categoryId, f.exchangeGroup,
      f.servingSizeG, f.servingLabelEn, f.servingLabelAr, f.ediblePortionPct,
      JSON.stringify(f.allergens), JSON.stringify(f.countries), f.budgetTier,
      JSON.stringify(f.mealSlots), f.source, f.sourceRef, f.updatedAt,
    );
    insertNut.run(
      id, f.calories, f.protein, f.carbs, f.fat, f.saturatedFat,
      f.fiber, f.sugar, f.sodium, f.potassium, f.calcium, f.iron,
    );
  }

  // Seed Food Exchanges (INSERT OR REPLACE so expanded items always refresh existing DBs)
  const insertEx = db.prepare(`
    INSERT OR REPLACE INTO food_exchanges (id, name_en, name_ar, carbs_g, protein_g, fat_g, calories, source, examples_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const ex of EXCHANGE_GROUPS) {
    insertEx.run(ex.id, ex.nameEn, ex.nameAr, ex.carbsG, ex.proteinG, ex.fatG, ex.calories, ex.source, JSON.stringify(ex.examples));
  }

  // Seed MNT Protocols
  const insertProt = db.prepare(`
    INSERT OR IGNORE INTO nutrition_protocols (id, name_en, name_ar, category, high_risk, content_json, references_json)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const p of MNT_PROTOCOLS) {
    insertProt.run(p.id, p.nameEn, p.nameAr, p.category, p.highRisk ? 1 : 0, JSON.stringify(p), JSON.stringify(p.references));
  }

  // Seed Lab Catalog (40 evidence-based clinical nutrition labs)
  const insertLabCat = db.prepare(`
    INSERT OR IGNORE INTO lab_catalog (id, tenant_id, panel_name, name_en, name_ar, unit, ref_low, ref_high, clinical_note)
    VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const lc of LAB_CATALOG_SEED) {
    insertLabCat.run(lc.id, lc.panel, lc.en, lc.ar, lc.unit, lc.low, lc.high, lc.note);
  }

  // Seed Scientific References
  const refs = [
    { id: 'ref_ada', code: 'ADA-2025', title: 'Standards of Care in Diabetes', org: 'American Diabetes Association', year: 2025 },
    { id: 'ref_kdigo', code: 'KDIGO-2024', title: 'CKD Evaluation & Management Guideline', org: 'Kidney Disease: Improving Global Outcomes', year: 2024 },
    { id: 'ref_espen', code: 'ESPEN-2023', title: 'Clinical Nutrition Guidelines (IBD, Liver, Geriatrics, Surgery)', org: 'European Society for Clinical Nutrition', year: 2023 },
    { id: 'ref_aspen', code: 'ASPEN-2020', title: 'Consensus Recommendations for Refeeding Syndrome', org: 'American Society for Parenteral and Enteral Nutrition', year: 2020 },
    { id: 'ref_who', code: 'WHO-2007', title: 'Growth Reference 5–19 years & Adult BMI/WHR Standards', org: 'World Health Organization', year: 2007 },
    { id: 'ref_usda', code: 'USDA-FDC-2024', title: 'FoodData Central SR Legacy & Foundation Foods', org: 'U.S. Department of Agriculture', year: 2024 },
    { id: 'ref_and', code: 'AND-CYF-2023', title: 'Choose Your Foods: Food Lists for Diabetes', org: 'Academy of Nutrition and Dietetics / ADA', year: 2023 },
  ];
  const insertRef = db.prepare(`INSERT OR IGNORE INTO clinical_references (id, code, title, organization, year) VALUES (?, ?, ?, ?, ?)`);
  for (const rf of refs) insertRef.run(rf.id, rf.code, rf.title, rf.org, rf.year);
}

export function writeAuditLog(
  tenantId: string,
  userId: string | null,
  userName: string | null,
  action: string,
  entity: string,
  entityId: string | null,
  details = '',
) {
  const id = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  db.prepare(`
    INSERT INTO audit_logs (id, tenant_id, user_id, user_name, action, entity, entity_id, details)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, tenantId, userId, userName, action, entity, entityId, details);
}

export function seedSamplePatientsForTenant(tenantId: string, createdBy: string) {
  const existing = db.prepare(`SELECT COUNT(*) as c FROM patients WHERE tenant_id = ?`).get(tenantId) as { c: number };
  if (existing.c > 0) return;

  const patients = [
    {
      id: `pat_${tenantId}_1`, code: 'PT-1001', name: 'أحمد محمود سالم', gender: 'male', dob: '1986-04-12',
      h: 176, w: 94.5, tw: 80, waist: 102, hip: 106, neck: 41,
      history: 'Type 2 Diabetes (5 yrs), mild hypertension', diseases: 'Type 2 Diabetes, Hypertension',
      meds: 'Metformin 1000mg BID, Lisinopril 10mg OD', allergies: '', intol: 'lactose',
      prefs: 'Egyptian traditional home cooking', activity: 'light', occ: 'Accountant',
      sleep: '6.5 hrs', smoke: 'former', prev: 'Keto (regained)', next: '2026-12-26',
    },
    {
      id: `pat_${tenantId}_2`, code: 'PT-1002', name: 'سارة عبدالله العتيبي', gender: 'female', dob: '1994-09-20',
      h: 162, w: 72.0, tw: 62, waist: 84, hip: 101, neck: 33,
      history: 'Hypothyroidism (controlled), iron deficiency history', diseases: 'Dyslipidemia, Anemia',
      meds: 'Levothyroxine 75mcg OD', allergies: 'peanuts', intol: '',
      prefs: 'Gulf / Mediterranean meals', activity: 'moderate', occ: 'Architect',
      sleep: '7.5 hrs', smoke: 'non_smoker', prev: 'Calorie counting', next: '2026-12-28',
    },
    {
      id: `pat_${tenantId}_3`, code: 'PT-1003', name: 'عمر طارق حسن', gender: 'male', dob: '2015-06-05',
      h: 148, w: 51.0, tw: 44, waist: 77, hip: 86, neck: 30,
      history: 'Pediatric overweight evaluation — family referred', diseases: 'Pediatric Nutrition',
      meds: '', allergies: '', intol: '',
      prefs: 'School snacks, rice, chicken', activity: 'light', occ: 'Student',
      sleep: '8.5 hrs', smoke: 'non_smoker', prev: 'None', next: '2026-12-29',
    },
    {
      id: `pat_${tenantId}_4`, code: 'PT-1004', name: 'فاطمة يوسف المنصوري', gender: 'female', dob: '1971-02-14',
      h: 158, w: 78.2, tw: 68, waist: 96, hip: 108, neck: 36,
      history: 'CKD Stage 3b, Hyperuricemia', diseases: 'Chronic Kidney Disease, Gout',
      meds: 'Losartan 50mg OD, Atorvastatin 20mg OD', allergies: 'shellfish', intol: '',
      prefs: 'Low-salt grilled fish and vegetables', activity: 'sedentary', occ: 'Retired teacher',
      sleep: '7 hrs', smoke: 'non_smoker', prev: 'Low sodium diet', next: '2026-12-24',
    },
  ];

  const insP = db.prepare(`
    INSERT INTO patients (id, tenant_id, patient_code, full_name, gender, dob, height_cm, current_weight_kg, target_weight_kg, waist_cm, hip_cm, neck_cm, medical_history, current_diseases, medications_summary, food_allergies, food_intolerances, dietary_preferences, activity_level, occupation, sleep_pattern, smoking_status, previous_diets, next_appointment, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insV = db.prepare(`
    INSERT INTO patient_visits (id, tenant_id, patient_id, visit_date, weight_kg, bmi, waist_cm, body_fat_pct, target_kcal, compliance_pct, feedback, clinical_notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insLab = db.prepare(`
    INSERT INTO laboratory_results (id, tenant_id, patient_id, test_date, panel_name, test_name, value, unit, ref_low, ref_high, flag, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insMed = db.prepare(`
    INSERT INTO medications (id, tenant_id, patient_id, product_name, dose, frequency, start_date, prescriber, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insSup = db.prepare(`
    INSERT INTO supplements (id, tenant_id, patient_id, product_name, dose, frequency, start_date, prescriber, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of patients) {
    insP.run(
      p.id, tenantId, p.code, p.name, p.gender, p.dob, p.h, p.w, p.tw, p.waist, p.hip, p.neck,
      p.history, p.diseases, p.meds, p.allergies, p.intol, p.prefs, p.activity, p.occ, p.sleep, p.smoke, p.prev, p.next, createdBy,
    );
  }

  // Visit history for Patient 1 (trending down smoothly)
  const v1 = [
    ['2026-09-15', 101.0, 32.6, 108, 30.2, 2000, 75, 'Started structured Mediterranean-Egyptian plan'],
    ['2026-10-15', 98.4, 31.8, 106, 28.9, 1950, 82, 'Good adherence; replaced white bread with Baladi'],
    ['2026-11-15', 96.2, 31.1, 104, 27.6, 1900, 85, 'Post-prandial glucose improved'],
    ['2026-12-12', 94.5, 30.5, 102, 26.5, 1850, 88, 'Sustained energy and lower waist circumference'],
  ];
  v1.forEach((v, i) => {
    insV.run(`vis_${tenantId}_1_${i}`, tenantId, `pat_${tenantId}_1`, v[0], v[1], v[2], v[3], v[4], v[5], v[6], 'Good compliance', v[7], createdBy);
  });

  // Visit history for Patient 2
  const v2 = [
    ['2026-10-01', 75.5, 28.8, 88, 33.4, 1650, 78, 'Initial visit; separated Levothyroxine from iron/calcium'],
    ['2026-11-05', 73.6, 28.0, 86, 32.1, 1600, 84, 'Improved iron absorption and energy'],
    ['2026-12-10', 72.0, 27.4, 84, 31.0, 1600, 90, 'Consistent adherence on weekends'],
  ];
  v2.forEach((v, i) => {
    insV.run(`vis_${tenantId}_2_${i}`, tenantId, `pat_${tenantId}_2`, v[0], v[1], v[2], v[3], v[4], v[5], v[6], 'Feeling better', v[7], createdBy);
  });

  // Labs
  insLab.run(`lab_${tenantId}_1`, tenantId, `pat_${tenantId}_1`, '2026-12-01', 'Glycemic', 'HbA1c', 7.1, '%', 4.0, 5.6, 'high', 'Down from 7.9% in August');
  insLab.run(`lab_${tenantId}_2`, tenantId, `pat_${tenantId}_1`, '2026-12-01', 'Glycemic', 'Fasting Blood Glucose', 132, 'mg/dL', 70, 99, 'high', 'Review carb distribution at dinner');
  insLab.run(`lab_${tenantId}_3`, tenantId, `pat_${tenantId}_1`, '2026-12-01', 'Vitamins', 'Vitamin B12', 265, 'pg/mL', 200, 900, 'normal', 'Low-normal on long-term Metformin');
  insLab.run(`lab_${tenantId}_4`, tenantId, `pat_${tenantId}_2`, '2026-11-28', 'Anemia', 'Ferritin', 14, 'ng/mL', 15, 150, 'low', 'Pair non-heme iron with Vitamin C');
  insLab.run(`lab_${tenantId}_5`, tenantId, `pat_${tenantId}_2`, '2026-11-28', 'Lipid Profile', 'LDL Cholesterol', 148, 'mg/dL', 0, 100, 'high', 'Increase oats & chia soluble fiber');
  insLab.run(`lab_${tenantId}_6`, tenantId, `pat_${tenantId}_4`, '2026-12-05', 'Renal', 'eGFR', 38, 'mL/min/1.73m²', 60, 120, 'low', 'CKD G3b — coordinate with nephrologist');
  insLab.run(`lab_${tenantId}_7`, tenantId, `pat_${tenantId}_4`, '2026-12-05', 'Electrolytes', 'Potassium (K+)', 5.1, 'mEq/L', 3.5, 5.0, 'high', 'Mild elevation; review high-K fruits');
  insLab.run(`lab_${tenantId}_8`, tenantId, `pat_${tenantId}_4`, '2026-12-05', 'Renal', 'Creatinine', 1.65, 'mg/dL', 0.6, 1.1, 'high', 'Baseline stable');

  // Medications & Supplements (triggering real Drug-Nutrient Interaction alerts!)
  insMed.run(`med_${tenantId}_1`, tenantId, `pat_${tenantId}_1`, 'Metformin (Glucophage)', '1000 mg', 'Twice daily', '2021-05-01', 'Endocrinologist', 'Take with meals');
  insMed.run(`med_${tenantId}_2`, tenantId, `pat_${tenantId}_1`, 'Lisinopril', '10 mg', 'Once daily', '2022-03-10', 'Cardiologist', 'Monitor serum K+');
  insMed.run(`med_${tenantId}_3`, tenantId, `pat_${tenantId}_2`, 'Levothyroxine (Eltroxin)', '75 mcg', 'Once daily fasting', '2020-11-01', 'Endocrinologist', 'Separate from Ca/Fe by 4h');
  insMed.run(`med_${tenantId}_4`, tenantId, `pat_${tenantId}_4`, 'Losartan', '50 mg', 'Once daily', '2022-08-01', 'Nephrologist', 'Monitor K+ and BP');
  insMed.run(`med_${tenantId}_5`, tenantId, `pat_${tenantId}_4`, 'Atorvastatin', '20 mg', 'Nightly', '2023-01-15', 'Cardiologist', 'Avoid grapefruit');
  insSup.run(`sup_${tenantId}_1`, tenantId, `pat_${tenantId}_2`, 'Vitamin D3 (Cholecalciferol)', '2000 IU', 'Daily with lunch', '2026-10-01', 'Clinic physician', 'Re-evaluate level at 12 weeks');
  insSup.run(`sup_${tenantId}_2`, tenantId, `pat_${tenantId}_1`, 'Omega-3 EPA/DHA', '1000 mg', 'Daily with dinner', '2026-09-15', 'Nutritionist note', 'Cardiometabolic support');
}
