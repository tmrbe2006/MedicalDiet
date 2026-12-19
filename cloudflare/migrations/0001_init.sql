-- Cloudflare D1 Schema Migration 0001_init.sql
-- Identical structure to local SQLite database for Medical Diet Calculator Professional
-- Multi-Tenant Architecture: Every tenant-owned record strictly carries tenant_id.

CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'EG',
  license_key TEXT,
  logo_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS permissions (
  role_id TEXT NOT NULL,
  resource TEXT NOT NULL,
  can_view INTEGER NOT NULL DEFAULT 0,
  can_create INTEGER NOT NULL DEFAULT 0,
  can_edit INTEGER NOT NULL DEFAULT 0,
  can_delete INTEGER NOT NULL DEFAULT 0,
  can_export INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (role_id, resource)
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  qualifications TEXT DEFAULT '',
  role_id TEXT NOT NULL DEFAULT 'nutritionist',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id);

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
  expires_at TEXT NOT NULL
);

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
  is_pregnant INTEGER NOT NULL DEFAULT 0,
  is_lactating INTEGER NOT NULL DEFAULT 0,
  is_critically_ill INTEGER NOT NULL DEFAULT 0,
  has_eating_disorder INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  next_appointment TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(tenant_id, patient_code)
);
CREATE INDEX IF NOT EXISTS idx_patients_tenant ON patients(tenant_id, status);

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
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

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
  notes TEXT DEFAULT ''
);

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
  notes TEXT DEFAULT ''
);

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
  notes TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS diet_plans (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  patient_id TEXT,
  title TEXT NOT NULL,
  plan_type TEXT NOT NULL DEFAULT 'daily',
  meals_per_day INTEGER NOT NULL DEFAULT 4,
  target_kcal REAL NOT NULL,
  is_template INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS diet_plan_meals (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL,
  day_index INTEGER NOT NULL DEFAULT 1,
  meal_order INTEGER NOT NULL,
  meal_name TEXT NOT NULL,
  slot TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meal_items (
  id TEXT PRIMARY KEY,
  meal_id TEXT NOT NULL,
  food_code TEXT NOT NULL,
  food_name_ar TEXT NOT NULL,
  food_name_en TEXT NOT NULL,
  quantity_g REAL NOT NULL,
  calories REAL NOT NULL,
  protein REAL NOT NULL,
  carbs REAL NOT NULL,
  fat REAL NOT NULL,
  fiber REAL NOT NULL DEFAULT 0
);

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
