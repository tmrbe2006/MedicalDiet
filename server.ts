/**
 * Medical Diet Calculator Professional — Full-Stack Node.js / Express + SQLite Server
 * Mounts Vite dev middleware in development and serves built dist/ assets in production.
 * NO Electron, NO Python, NO PHP, NO external paid AI APIs.
 */
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db, DB_FILE_PATH, runMigrationsAndSeed, seedSamplePatientsForTenant, writeAuditLog } from './server/db.ts';
import { hashPassword, verifyPassword, signSessionToken, requireAuth, requirePermission } from './server/auth.ts';
import {
  calculateAnthropometry,
  compareAllEnergyEquations,
  calculateMacronutrients,
  evaluateClinicalSafety,
  getWhoGrowthCurve,
} from './shared/clinicalEngine.ts';
import { generateRuleBasedMealPlan } from './shared/mealAssistant.ts';
import { detectDrugNutrientInteractions } from './shared/medications.ts';
import { FOOD_DATABASE_SEED, FOOD_COUNTRIES } from './shared/foodData.ts';
import { SCREEN_PERMISSION_REGISTRY, getBaselineRolePermissions } from './shared/permissionsRegistry.ts';
import { evaluateSafeFormula, extractFormulaVariables } from './shared/safeFormula.ts';
import {
  getBackupSchedule,
  saveBackupSchedule,
  performSqliteBackup,
  listSqliteBackups,
  resolveBackupDir,
  startBackupScheduler,
} from './server/backupScheduler.ts';
import { runAllScientificTests } from './tests/scientific.test.ts';
import {
  ensureLicenseSchema,
  getLicenseStatus,
  checkCanAddPatient,
  activateLicenseKey,
  clearActivatedLicense,
  isTrialBuildEnv,
  TRIAL_MAX_PATIENTS,
} from './server/license.ts';

// Run SQLite schema migrations & seed reference datasets on boot
runMigrationsAndSeed();
ensureLicenseSchema();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '5mb' }));

// CORS restriction: allow same-origin or explicitly listed ALLOWED_ORIGIN entries (never wildcard on auth routes)
const allowedOrigins = (process.env.ALLOWED_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
  }
  next();
});

function computeAgeYears(dob: string): number {
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return 30;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age -= 1;
  return Math.max(0, age);
}

function getAllFoodsForTenant(tenantId: string) {
  const rows = db.prepare(`
    SELECT f.*, n.calories, n.protein, n.carbs, n.fat, n.saturated_fat, n.fiber, n.sugar, n.sodium, n.potassium, n.calcium, n.iron,
           c.name_en as category_name_en, c.name_ar as category_name_ar
    FROM foods f
    JOIN food_nutrients n ON n.food_id = f.id
    JOIN food_categories c ON c.id = f.category_id
    WHERE f.tenant_id IS NULL OR f.tenant_id = ?
    ORDER BY f.category_id, f.code
  `).all(tenantId) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: r.id as string,
    code: r.code as string,
    nameAr: r.name_ar as string,
    nameEn: r.name_en as string,
    categoryId: r.category_id as string,
    categoryNameEn: r.category_name_en as string,
    categoryNameAr: r.category_name_ar as string,
    exchangeGroup: r.exchange_group as 'milk' | 'vegetable' | 'fruit' | 'starch' | 'meat' | 'fat' | 'other',
    calories: Number(r.calories),
    protein: Number(r.protein),
    carbs: Number(r.carbs),
    fat: Number(r.fat),
    saturatedFat: Number(r.saturated_fat),
    fiber: Number(r.fiber),
    sugar: Number(r.sugar),
    sodium: Number(r.sodium),
    potassium: Number(r.potassium),
    calcium: Number(r.calcium),
    iron: Number(r.iron),
    servingSizeG: Number(r.serving_size_g),
    servingLabelEn: r.serving_label_en as string,
    servingLabelAr: r.serving_label_ar as string,
    ediblePortionPct: Number(r.edible_portion_pct),
    allergens: JSON.parse((r.allergens_json as string) || '[]') as string[],
    countries: JSON.parse((r.countries_json as string) || '["EG","SA","AE","INTL"]') as string[],
    budgetTier: (r.budget_tier as 'low' | 'medium' | 'high') || 'medium',
    mealSlots: JSON.parse((r.meal_slots_json as string) || '["lunch","dinner"]') as Array<'breakfast' | 'lunch' | 'dinner' | 'snack'>,
    source: r.source as string,
    sourceRef: r.source_ref as string,
    updatedAt: r.updated_at as string,
    isCustom: Boolean(r.tenant_id),
  }));
}

// ---------- Health & Setup Status ----------
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', database: 'sqlite', version: '1.0.0' });
});

app.get('/api/auth/status', (_req, res) => {
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number };
  res.json({
    needsSetup: count.c === 0,
    requiresSetupCode: Boolean(process.env.ADMIN_SETUP_CODE),
    isTrialBuild: isTrialBuildEnv(),
  });
});

// ---------- Standalone User Manual Download (never opens inside app) ----------
app.get('/api/manual/download', (_req, res) => {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'downloads', 'Medical_Diet_Calculator_Pro_User_Manual_AR.html'),
    path.resolve(process.cwd(), 'public', 'downloads', 'Medical_Diet_Calculator_Pro_User_Manual_AR.html'),
    path.resolve(process.cwd(), 'docs', 'USER_MANUAL_AR.html'),
  ];
  const file = candidates.find((p) => fs.existsSync(p));
  if (!file) {
    res.status(404).json({ error: 'User manual file not found' });
    return;
  }
  res.download(file, 'Medical_Diet_Calculator_Pro_User_Manual_AR.html');
});

// ---------- Auth: Atomic First-Run Owner Setup ----------
const setupSchema = z.object({
  clinicName: z.string().min(2).max(120),
  country: z.enum(['EG', 'SA', 'AE', 'INTL']).default('EG'),
  fullName: z.string().min(2).max(100),
  qualifications: z.string().max(160).optional().default(''),
  email: z.string().email().max(160),
  password: z.string().min(8).max(128),
  setupCode: z.string().optional(),
  loadSampleData: z.boolean().optional().default(true),
});

app.post('/api/auth/setup', (req, res) => {
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number };
  if (count.c > 0) {
    res.status(409).json({ error: 'Initial setup already completed. Please sign in or register a clinic tenant.' });
    return;
  }
  const parsed = setupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
    return;
  }
  const envCode = process.env.ADMIN_SETUP_CODE;
  if (envCode && parsed.data.setupCode !== envCode) {
    res.status(403).json({ error: 'Invalid setup code' });
    return;
  }

  const tenantId = `ten_${crypto.randomUUID().slice(0, 8)}`;
  const userId = `usr_${crypto.randomUUID().slice(0, 8)}`;
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  db.exec('BEGIN IMMEDIATE;');
  try {
    const again = db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number };
    if (again.c > 0) {
      db.exec('ROLLBACK;');
      res.status(409).json({ error: 'Initial setup already completed' });
      return;
    }
    db.prepare(`INSERT INTO tenants (id, name, country, license_key) VALUES (?, ?, ?, ?)`).run(
      tenantId, parsed.data.clinicName, parsed.data.country, `MDCP-${tenantId.toUpperCase()}`,
    );
    const initTier = isTrialBuildEnv() ? 'trial' : 'professional';
    const initMaxPatients = isTrialBuildEnv() ? TRIAL_MAX_PATIENTS : 500;
    db.prepare(`INSERT INTO subscriptions (id, tenant_id, plan_tier, max_patients, max_users, max_reports, max_meal_plans, storage_mb, expires_at) VALUES (?, ?, ?, ?, 10, 1000, 1000, 5000, ?)`).run(
      `sub_${tenantId}`, tenantId, initTier, initMaxPatients, expires,
    );
    db.prepare(`INSERT INTO app_settings (tenant_id, default_lang, default_theme, default_skin, clinic_header, nutritionist_title) VALUES (?, 'ar', 'light', 'slate-teal', ?, ?)`).run(
      tenantId, parsed.data.clinicName, parsed.data.qualifications || 'Clinical Nutrition Specialist',
    );
    db.prepare(`INSERT INTO users (id, tenant_id, email, password_hash, full_name, qualifications, role_id) VALUES (?, ?, ?, ?, ?, ?, 'owner')`).run(
      userId, tenantId, parsed.data.email.toLowerCase(), hashPassword(parsed.data.password), parsed.data.fullName, parsed.data.qualifications || '',
    );
    db.exec('COMMIT;');
  } catch (e) {
    db.exec('ROLLBACK;');
    res.status(500).json({ error: 'Database setup error', detail: (e as Error).message });
    return;
  }

  if (!isTrialBuildEnv() && parsed.data.loadSampleData) {
    seedSamplePatientsForTenant(tenantId, userId);
  }
  writeAuditLog(tenantId, userId, parsed.data.fullName, 'SETUP', 'tenant', tenantId, 'Initial clinic owner created');

  const token = signSessionToken({ uid: userId, tid: tenantId, role: 'owner' });
  res.status(201).json({
    token,
    user: {
      id: userId,
      tenantId,
      tenantName: parsed.data.clinicName,
      email: parsed.data.email.toLowerCase(),
      fullName: parsed.data.fullName,
      qualifications: parsed.data.qualifications || '',
      roleId: 'owner',
    },
  });
});

// ---------- Auth: Register Additional Isolated Clinic Tenant ----------
app.post('/api/auth/register-tenant', (req, res) => {
  const parsed = setupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() });
    return;
  }
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(parsed.data.email.toLowerCase());
  if (exists) {
    res.status(409).json({ error: 'Email already registered' });
    return;
  }
  const tenantId = `ten_${crypto.randomUUID().slice(0, 8)}`;
  const userId = `usr_${crypto.randomUUID().slice(0, 8)}`;
  const expires = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  db.prepare(`INSERT INTO tenants (id, name, country, license_key) VALUES (?, ?, ?, ?)`).run(
    tenantId, parsed.data.clinicName, parsed.data.country, `TRIAL-${tenantId.toUpperCase()}`,
  );
  const regMaxPatients = isTrialBuildEnv() ? TRIAL_MAX_PATIENTS : 25;
  db.prepare(`INSERT INTO subscriptions (id, tenant_id, plan_tier, max_patients, max_users, max_reports, max_meal_plans, storage_mb, expires_at) VALUES (?, ?, 'trial', ?, 2, 50, 50, 250, ?)`).run(
    `sub_${tenantId}`, tenantId, regMaxPatients, expires,
  );
  db.prepare(`INSERT INTO app_settings (tenant_id, default_lang, default_theme, default_skin, clinic_header, nutritionist_title) VALUES (?, 'ar', 'light', 'medical-blue', ?, ?)`).run(
    tenantId, parsed.data.clinicName, parsed.data.qualifications || 'Clinical Nutrition Specialist',
  );
  db.prepare(`INSERT INTO users (id, tenant_id, email, password_hash, full_name, qualifications, role_id) VALUES (?, ?, ?, ?, ?, ?, 'owner')`).run(
    userId, tenantId, parsed.data.email.toLowerCase(), hashPassword(parsed.data.password), parsed.data.fullName, parsed.data.qualifications || '',
  );
  if (!isTrialBuildEnv() && parsed.data.loadSampleData) {
    seedSamplePatientsForTenant(tenantId, userId);
  }
  writeAuditLog(tenantId, userId, parsed.data.fullName, 'REGISTER', 'tenant', tenantId, 'New isolated clinic workspace created');
  const token = signSessionToken({ uid: userId, tid: tenantId, role: 'owner' });
  res.status(201).json({
    token,
    user: {
      id: userId, tenantId, tenantName: parsed.data.clinicName,
      email: parsed.data.email.toLowerCase(), fullName: parsed.data.fullName,
      qualifications: parsed.data.qualifications || '', roleId: 'owner',
    },
  });
});

// ---------- Auth: Login ----------
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

app.post('/api/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid credentials format' });
    return;
  }
  const row = db.prepare(`
    SELECT u.id, u.tenant_id, t.name as tenant_name, u.email, u.password_hash, u.full_name, u.qualifications, u.role_id, u.is_active
    FROM users u JOIN tenants t ON t.id = u.tenant_id
    WHERE u.email = ?
  `).get(parsed.data.email.toLowerCase()) as
    | { id: string; tenant_id: string; tenant_name: string; email: string; password_hash: string; full_name: string; qualifications: string; role_id: string; is_active: number }
    | undefined;

  if (!row || row.is_active !== 1 || !verifyPassword(parsed.data.password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  writeAuditLog(row.tenant_id, row.id, row.full_name, 'LOGIN', 'user', row.id, 'Session started');
  const token = signSessionToken({ uid: row.id, tid: row.tenant_id, role: row.role_id });
  res.json({
    token,
    user: {
      id: row.id, tenantId: row.tenant_id, tenantName: row.tenant_name,
      email: row.email, fullName: row.full_name, qualifications: row.qualifications || '', roleId: row.role_id,
    },
  });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const settings = db.prepare(`SELECT * FROM app_settings WHERE tenant_id = ?`).get(req.user!.tenantId);
  const sub = db.prepare(`SELECT * FROM subscriptions WHERE tenant_id = ?`).get(req.user!.tenantId);
  const permissions = db.prepare(`SELECT * FROM permissions WHERE role_id = ?`).all(req.user!.roleId);
  res.json({ user: req.user, settings, subscription: sub, permissions });
});

// ---------- Dashboard Analytics ----------
app.get('/api/dashboard', requireAuth, (req, res) => {
  const tid = req.user!.tenantId;
  const totalPatients = (db.prepare(`SELECT COUNT(*) as c FROM patients WHERE tenant_id = ?`).get(tid) as { c: number }).c;
  const activePatients = (db.prepare(`SELECT COUNT(*) as c FROM patients WHERE tenant_id = ? AND status = 'active'`).get(tid) as { c: number }).c;
  const newPatients = (db.prepare(`SELECT COUNT(*) as c FROM patients WHERE tenant_id = ? AND created_at >= date('now', '-30 days')`).get(tid) as { c: number }).c;
  const activeMealPlans = (db.prepare(`SELECT COUNT(*) as c FROM diet_plans WHERE tenant_id = ? AND status = 'active' AND is_template = 0`).get(tid) as { c: number }).c;

  const patients = db.prepare(`SELECT id, full_name, patient_code, gender, dob, height_cm, current_weight_kg, target_weight_kg, current_diseases, next_appointment, status FROM patients WHERE tenant_id = ? AND status = 'active'`).all(tid) as Array<Record<string, unknown>>;

  let bmiSum = 0;
  let bmiCount = 0;
  let lossCount = 0;
  let gainCount = 0;
  let followUpDue = 0;
  const todayStr = new Date().toISOString().slice(0, 10);
  const bmiBuckets = { under: 0, normal: 0, over: 0, obese: 0 };
  const genderBuckets = { male: 0, female: 0 };
  const ageBuckets = { ped: 0, young: 0, adult: 0, middle: 0, senior: 0 };
  const diseaseCounts = new Map<string, number>();

  const upcoming: Array<{ id: string; code: string; name: string; date: string }> = [];

  for (const p of patients) {
    if (p.gender === 'male') genderBuckets.male++;
    else genderBuckets.female++;

    const h = Number(p.height_cm) / 100;
    const w = Number(p.current_weight_kg);
    const tw = p.target_weight_kg ? Number(p.target_weight_kg) : null;
    const age = computeAgeYears(p.dob as string);
    if (age < 18) ageBuckets.ped++;
    else if (age < 30) ageBuckets.young++;
    else if (age < 45) ageBuckets.adult++;
    else if (age < 60) ageBuckets.middle++;
    else ageBuckets.senior++;

    if (h > 0 && age >= 18) {
      const bmi = w / (h * h);
      bmiSum += bmi;
      bmiCount += 1;
      if (bmi < 18.5) bmiBuckets.under++;
      else if (bmi < 25) bmiBuckets.normal++;
      else if (bmi < 30) bmiBuckets.over++;
      else bmiBuckets.obese++;
    }
    if (tw !== null) {
      if (tw < w) lossCount++;
      else if (tw > w) gainCount++;
    }
    const rawDiseases = String(p.current_diseases || '').split(',').map((s) => s.trim()).filter(Boolean);
    for (const d of rawDiseases) {
      diseaseCounts.set(d, (diseaseCounts.get(d) || 0) + 1);
    }
    const nextApp = p.next_appointment as string | null;
    if (nextApp) {
      if (nextApp <= todayStr) followUpDue++;
      upcoming.push({ id: p.id as string, code: p.patient_code as string, name: p.full_name as string, date: nextApp });
    }
  }
  upcoming.sort((a, b) => a.date.localeCompare(b.date));

  const recentVisits = db.prepare(`
    SELECT v.visit_date, v.weight_kg, v.bmi, v.compliance_pct, p.full_name
    FROM patient_visits v JOIN patients p ON p.id = v.patient_id
    WHERE v.tenant_id = ?
    ORDER BY v.visit_date ASC
    LIMIT 30
  `).all(tid);

  const visitsByMonth = db.prepare(`
    SELECT substr(visit_date, 1, 7) as month, COUNT(*) as visits, ROUND(AVG(compliance_pct), 0) as avgCompliance
    FROM patient_visits
    WHERE tenant_id = ?
    GROUP BY substr(visit_date, 1, 7)
    ORDER BY month ASC
    LIMIT 12
  `).all(tid);

  const labFlagsRows = db.prepare(`
    SELECT flag, COUNT(*) as count FROM laboratory_results WHERE tenant_id = ? GROUP BY flag
  `).all(tid) as Array<{ flag: string; count: number }>;
  const labFlagMap = { normal: 0, high: 0, low: 0 };
  for (const r of labFlagsRows) {
    if (r.flag === 'high') labFlagMap.high = Number(r.count);
    else if (r.flag === 'low') labFlagMap.low = Number(r.count);
    else labFlagMap.normal += Number(r.count);
  }
  const totalAbnormalLabs = labFlagMap.high + labFlagMap.low;

  const planCalRows = db.prepare(`
    SELECT target_kcal FROM diet_plans WHERE tenant_id = ? AND is_template = 0
  `).all(tid) as Array<{ target_kcal: number }>;
  const calBuckets = { lt1500: 0, b1500_2000: 0, b2000_2500: 0, gt2500: 0 };
  for (const r of planCalRows) {
    const k = Number(r.target_kcal || 0);
    if (k < 1500) calBuckets.lt1500++;
    else if (k < 2000) calBuckets.b1500_2000++;
    else if (k < 2500) calBuckets.b2000_2500++;
    else calBuckets.gt2500++;
  }

  const allFoods = getAllFoodsForTenant(tid);
  const countryMap = new Map<string, number>();
  for (const f of allFoods) {
    for (const c of f.countries) {
      countryMap.set(c, (countryMap.get(c) || 0) + 1);
    }
  }
  const foodsByCountry = FOOD_COUNTRIES.map((c) => ({
    code: c.code,
    nameAr: c.ar,
    nameEn: c.en,
    count: countryMap.get(c.code) || 0,
  })).filter((x) => x.count > 0);

  const protocolCount = (db.prepare(`SELECT COUNT(*) as c FROM nutrition_protocols`).get() as { c: number }).c;
  const exchangeGroupCount = (db.prepare(`SELECT COUNT(*) as c FROM food_exchanges`).get() as { c: number }).c;
  const labCatalogCount = (db.prepare(`SELECT COUNT(*) as c FROM lab_catalog WHERE tenant_id IS NULL OR tenant_id = ?`).get(tid) as { c: number }).c;
  const customEquationCount = (db.prepare(`SELECT COUNT(*) as c FROM custom_equations WHERE tenant_id = ?`).get(tid) as { c: number }).c;
  const backupSchedule = getBackupSchedule(tid);

  const topDiseases = Array.from(diseaseCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  res.json({
    kpis: {
      totalPatients,
      activePatients,
      newPatients,
      followUpDue,
      lossProgressCount: lossCount,
      gainProgressCount: gainCount,
      averageBmi: bmiCount > 0 ? +(bmiSum / bmiCount).toFixed(1) : null,
      activeMealPlans,
      upcomingAppointmentsCount: upcoming.length,
      totalAbnormalLabs,
      foodsCount: allFoods.length,
      protocolCount,
      exchangeGroupCount,
      labCatalogCount,
      customEquationCount,
    },
    bmiDistribution: [
      { category: 'Underweight', categoryAr: 'نقص وزن', count: bmiBuckets.under },
      { category: 'Normal', categoryAr: 'طبيعي', count: bmiBuckets.normal },
      { category: 'Overweight', categoryAr: 'زيادة وزن', count: bmiBuckets.over },
      { category: 'Obese', categoryAr: 'سمنة', count: bmiBuckets.obese },
    ],
    genderDistribution: [
      { name: 'Male', nameAr: 'ذكور', value: genderBuckets.male },
      { name: 'Female', nameAr: 'إناث', value: genderBuckets.female },
    ],
    ageDistribution: [
      { group: '<18', groupAr: 'أطفال ومراهقون', count: ageBuckets.ped },
      { group: '18-29', groupAr: '18–29', count: ageBuckets.young },
      { group: '30-44', groupAr: '30–44', count: ageBuckets.adult },
      { group: '45-59', groupAr: '45–59', count: ageBuckets.middle },
      { group: '60+', groupAr: '60+', count: ageBuckets.senior },
    ],
    topDiseases,
    visitsByMonth,
    labFlagsSummary: [
      { status: 'Normal', statusAr: 'طبيعي', value: labFlagMap.normal },
      { status: 'High', statusAr: 'مرتفع', value: labFlagMap.high },
      { status: 'Low', statusAr: 'منخفض', value: labFlagMap.low },
    ],
    mealPlanCalories: [
      { bucket: '<1500 kcal', count: calBuckets.lt1500 },
      { bucket: '1500-1999', count: calBuckets.b1500_2000 },
      { bucket: '2000-2499', count: calBuckets.b2000_2500 },
      { bucket: '2500+', count: calBuckets.gt2500 },
    ],
    foodsByCountry,
    backupStatus: {
      enabled: backupSchedule.enabled,
      frequency: backupSchedule.frequency,
      lastRunAt: backupSchedule.lastRunAt,
      lastStatus: backupSchedule.lastStatus,
    },
    recentVisits,
    upcomingAppointments: upcoming.slice(0, 6),
  });
});

// ---------- Patients CRUD (Multi-Tenant Isolated) ----------
const patientSchema = z.object({
  patientCode: z.string().min(1).max(40).optional(),
  fullName: z.string().min(2).max(120),
  gender: z.enum(['male', 'female']),
  dob: z.string().min(8).max(20),
  heightCm: z.number().min(30).max(250),
  currentWeightKg: z.number().min(1).max(400),
  targetWeightKg: z.number().min(1).max(400).nullable().optional(),
  waistCm: z.number().min(20).max(250).nullable().optional(),
  hipCm: z.number().min(20).max(250).nullable().optional(),
  neckCm: z.number().min(15).max(80).nullable().optional(),
  medicalHistory: z.string().max(2000).optional().default(''),
  currentDiseases: z.string().max(1000).optional().default(''),
  medicationsSummary: z.string().max(1000).optional().default(''),
  foodAllergies: z.string().max(500).optional().default(''),
  foodIntolerances: z.string().max(500).optional().default(''),
  dietaryPreferences: z.string().max(500).optional().default(''),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'very_active', 'extra_active']).default('sedentary'),
  occupation: z.string().max(120).optional().default(''),
  sleepPattern: z.string().max(120).optional().default(''),
  smokingStatus: z.string().max(60).optional().default('non_smoker'),
  previousDiets: z.string().max(1000).optional().default(''),
  isPregnant: z.boolean().optional().default(false),
  isLactating: z.boolean().optional().default(false),
  isCriticallyIll: z.boolean().optional().default(false),
  hasEatingDisorder: z.boolean().optional().default(false),
  nextAppointment: z.string().max(20).nullable().optional(),
});

app.get('/api/patients', requireAuth, requirePermission('patients', 'view'), (req, res) => {
  const tid = req.user!.tenantId;
  const search = String(req.query.search || '').trim();
  const status = String(req.query.status || 'all');
  let sql = `SELECT * FROM patients WHERE tenant_id = ?`;
  const params: (string | number)[] = [tid];
  if (status === 'active' || status === 'archived') {
    sql += ` AND status = ?`;
    params.push(status);
  }
  if (search) {
    sql += ` AND (full_name LIKE ? OR patient_code LIKE ? OR current_diseases LIKE ?)`;
    const q = `%${search}%`;
    params.push(q, q, q);
  }
  sql += ` ORDER BY updated_at DESC`;
  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  const enriched = rows.map((p) => {
    const ageYears = computeAgeYears(p.dob as string);
    const hM = Number(p.height_cm) / 100;
    const bmi = hM > 0 ? +(Number(p.current_weight_kg) / (hM * hM)).toFixed(2) : null;
    const safetyAlerts = evaluateClinicalSafety({
      ageYears,
      bmi: bmi ?? undefined,
      conditions: String(p.current_diseases || '').split(',').map((s) => s.trim()).filter(Boolean),
      isPregnant: p.is_pregnant === 1,
      isLactating: p.is_lactating === 1,
      isCriticallyIll: p.is_critically_ill === 1,
      hasEatingDisorder: p.has_eating_disorder === 1,
    });
    return { ...p, age_years: ageYears, bmi, safety_alerts: safetyAlerts };
  });
  res.json(enriched);
});

app.get('/api/patients/:id', requireAuth, requirePermission('patients', 'view'), (req, res) => {
  const tid = req.user!.tenantId;
  const pid = req.params.id;
  const patient = db.prepare(`SELECT * FROM patients WHERE id = ? AND tenant_id = ?`).get(pid, tid) as Record<string, unknown> | undefined;
  if (!patient) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const visits = db.prepare(`SELECT * FROM patient_visits WHERE patient_id = ? AND tenant_id = ? ORDER BY visit_date DESC`).all(pid, tid);
  const labs = db.prepare(`SELECT * FROM laboratory_results WHERE patient_id = ? AND tenant_id = ? ORDER BY test_date DESC`).all(pid, tid);
  const medications = db.prepare(`SELECT * FROM medications WHERE patient_id = ? AND tenant_id = ? ORDER BY created_at DESC`).all(pid, tid) as Array<{ product_name: string }>;
  const supplements = db.prepare(`SELECT * FROM supplements WHERE patient_id = ? AND tenant_id = ? ORDER BY created_at DESC`).all(pid, tid);
  const plans = db.prepare(`SELECT * FROM diet_plans WHERE patient_id = ? AND tenant_id = ? ORDER BY created_at DESC`).all(pid, tid);
  const anthropometryHistory = db.prepare(`SELECT * FROM anthropometric_measurements WHERE patient_id = ? AND tenant_id = ? ORDER BY measured_at DESC`).all(pid, tid);
  const interactions = detectDrugNutrientInteractions(medications.map((m) => m.product_name));
  const ageYears = computeAgeYears(patient.dob as string);

  res.json({
    patient: { ...patient, age_years: ageYears },
    visits, labs, medications, supplements, plans, anthropometryHistory, interactions,
  });
});

app.post('/api/patients', requireAuth, requirePermission('patients', 'create'), (req, res) => {
  const tid = req.user!.tenantId;
  const gate = checkCanAddPatient(tid);
  if (!gate.allowed) {
    res.status(403).json({ error: gate.error, code: 'PATIENT_LIMIT_REACHED', license: gate.status });
    return;
  }
  const count = (db.prepare(`SELECT COUNT(*) as c FROM patients WHERE tenant_id = ?`).get(tid) as { c: number }).c;
  const parsed = patientSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid patient data', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const id = `pat_${crypto.randomUUID().slice(0, 10)}`;
  const code = d.patientCode || `PT-${1000 + count + 1}`;
  db.prepare(`
    INSERT INTO patients (
      id, tenant_id, patient_code, full_name, gender, dob, height_cm, current_weight_kg, target_weight_kg,
      waist_cm, hip_cm, neck_cm, medical_history, current_diseases, medications_summary, food_allergies,
      food_intolerances, dietary_preferences, activity_level, occupation, sleep_pattern, smoking_status,
      previous_diets, is_pregnant, is_lactating, is_critically_ill, has_eating_disorder, next_appointment, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, tid, code, d.fullName, d.gender, d.dob, d.heightCm, d.currentWeightKg, d.targetWeightKg ?? null,
    d.waistCm ?? null, d.hipCm ?? null, d.neckCm ?? null, d.medicalHistory, d.currentDiseases, d.medicationsSummary,
    d.foodAllergies, d.foodIntolerances, d.dietaryPreferences, d.activityLevel, d.occupation, d.sleepPattern,
    d.smokingStatus, d.previousDiets, d.isPregnant ? 1 : 0, d.isLactating ? 1 : 0, d.isCriticallyIll ? 1 : 0,
    d.hasEatingDisorder ? 1 : 0, d.nextAppointment ?? null, req.user!.id,
  );
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'CREATE', 'patient', id, `${code} ${d.fullName}`);
  res.status(201).json({ id, patientCode: code });
});

app.put('/api/patients/:id', requireAuth, requirePermission('patients', 'edit'), (req, res) => {
  const tid = req.user!.tenantId;
  const parsed = patientSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid patient data', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const result = db.prepare(`
    UPDATE patients SET
      full_name=?, gender=?, dob=?, height_cm=?, current_weight_kg=?, target_weight_kg=?,
      waist_cm=?, hip_cm=?, neck_cm=?, medical_history=?, current_diseases=?, medications_summary=?,
      food_allergies=?, food_intolerances=?, dietary_preferences=?, activity_level=?, occupation=?,
      sleep_pattern=?, smoking_status=?, previous_diets=?, is_pregnant=?, is_lactating=?,
      is_critically_ill=?, has_eating_disorder=?, next_appointment=?, updated_at=datetime('now')
    WHERE id=? AND tenant_id=?
  `).run(
    d.fullName, d.gender, d.dob, d.heightCm, d.currentWeightKg, d.targetWeightKg ?? null,
    d.waistCm ?? null, d.hipCm ?? null, d.neckCm ?? null, d.medicalHistory, d.currentDiseases, d.medicationsSummary,
    d.foodAllergies, d.foodIntolerances, d.dietaryPreferences, d.activityLevel, d.occupation, d.sleepPattern,
    d.smokingStatus, d.previousDiets, d.isPregnant ? 1 : 0, d.isLactating ? 1 : 0, d.isCriticallyIll ? 1 : 0,
    d.hasEatingDisorder ? 1 : 0, d.nextAppointment ?? null, req.params.id, tid,
  );
  if (result.changes === 0) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'UPDATE', 'patient', req.params.id, d.fullName);
  res.json({ ok: true });
});

app.patch('/api/patients/:id/archive', requireAuth, requirePermission('patients', 'edit'), (req, res) => {
  const tid = req.user!.tenantId;
  const status = req.body.status === 'active' ? 'active' : 'archived';
  const result = db.prepare(`UPDATE patients SET status = ?, updated_at = datetime('now') WHERE id = ? AND tenant_id = ?`).run(status, req.params.id, tid);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  writeAuditLog(tid, req.user!.id, req.user!.fullName, status === 'archived' ? 'ARCHIVE' : 'RESTORE', 'patient', req.params.id, '');
  res.json({ ok: true, status });
});

// ---------- Calculations Endpoints ----------
app.post('/api/anthropometry/calculate', requireAuth, (req, res) => {
  const result = calculateAnthropometry(req.body);
  const growthCurve = result.isPediatric ? getWhoGrowthCurve(req.body.gender) : null;
  if (req.body.saveToPatientId) {
    const pat = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(req.body.saveToPatientId, req.user!.tenantId);
    if (pat) {
      db.prepare(`
        INSERT INTO anthropometric_measurements (id, tenant_id, patient_id, measured_at, height_cm, weight_kg, waist_cm, hip_cm, neck_cm, bmi, ibw_devine, abw, whr, whtr, bsa, body_fat_pct, lean_mass_kg)
        VALUES (?, ?, ?, date('now'), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `ant_${crypto.randomUUID().slice(0, 8)}`, req.user!.tenantId, req.body.saveToPatientId,
        req.body.heightCm, req.body.weightKg, req.body.waistCm ?? null, req.body.hipCm ?? null, req.body.neckCm ?? null,
        result.bmi.value, result.ibwDevine.value, result.abw.value, result.whr.value, result.whtr.value,
        result.bsaMosteller.value, result.estimatedBodyFatUsNavy.value, result.leanBodyMassKg,
      );
      db.prepare(`UPDATE patients SET current_weight_kg = ?, height_cm = ?, waist_cm = COALESCE(?, waist_cm), hip_cm = COALESCE(?, hip_cm), neck_cm = COALESCE(?, neck_cm), updated_at = datetime('now') WHERE id = ? AND tenant_id = ?`).run(
        req.body.weightKg, req.body.heightCm, req.body.waistCm ?? null, req.body.hipCm ?? null, req.body.neckCm ?? null, req.body.saveToPatientId, req.user!.tenantId,
      );
      writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'SAVE', 'anthropometry', req.body.saveToPatientId, `BMI=${result.bmi.value}`);
    }
  }
  res.json({ result, growthCurve });
});

app.post('/api/energy/calculate', requireAuth, (req, res) => {
  const results = compareAllEnergyEquations(req.body);
  res.json({ results });
});

app.post('/api/macros/calculate', requireAuth, (req, res) => {
  res.json(calculateMacronutrients(req.body));
});

// ---------- Foods & Categories ----------
app.get('/api/foods/categories', requireAuth, (_req, res) => {
  res.json(db.prepare(`SELECT * FROM food_categories ORDER BY name_en`).all());
});

app.get('/api/foods/countries', requireAuth, (_req, res) => {
  res.json(FOOD_COUNTRIES);
});

app.get('/api/foods', requireAuth, (req, res) => {
  const all = getAllFoodsForTenant(req.user!.tenantId);
  const category = String(req.query.category || 'all');
  const country = String(req.query.country || 'all');
  const q = String(req.query.q || '').trim().toLowerCase();
  const filtered = all.filter((f) => {
    if (category !== 'all' && f.categoryId !== category) return false;
    if (country !== 'all' && !f.countries.includes(country)) return false;
    if (q && !f.nameAr.toLowerCase().includes(q) && !f.nameEn.toLowerCase().includes(q) && !f.code.toLowerCase().includes(q)) return false;
    return true;
  });
  res.json(filtered);
});

app.post('/api/foods', requireAuth, requirePermission('foods', 'create'), (req, res) => {
  const f = req.body;
  const id = `food_c_${crypto.randomUUID().slice(0, 8)}`;
  const code = `CUS-${Math.floor(100 + Math.random() * 899)}`;
  db.prepare(`
    INSERT INTO foods (id, tenant_id, code, name_ar, name_en, category_id, exchange_group, serving_size_g, serving_label_en, serving_label_ar, edible_portion_pct, allergens_json, countries_json, budget_tier, meal_slots_json, source, source_ref, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, date('now'))
  `).run(
    id, req.user!.tenantId, code, f.nameAr, f.nameEn, f.categoryId || 'international', f.exchangeGroup || 'other',
    Number(f.servingSizeG || 100), f.servingLabelEn || '100 g', f.servingLabelAr || '100 جم', Number(f.ediblePortionPct || 100),
    JSON.stringify(f.allergens || []), JSON.stringify(f.countries || ['EG', 'SA', 'AE', 'INTL']), f.budgetTier || 'medium',
    JSON.stringify(f.mealSlots || ['lunch', 'dinner']), f.source || 'Clinic Custom Verified Entry', f.sourceRef || 'Manual entry',
  );
  db.prepare(`
    INSERT INTO food_nutrients (food_id, calories, protein, carbs, fat, saturated_fat, fiber, sugar, sodium, potassium, calcium, iron)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, Number(f.calories || 0), Number(f.protein || 0), Number(f.carbs || 0), Number(f.fat || 0),
    Number(f.saturatedFat || 0), Number(f.fiber || 0), Number(f.sugar || 0), Number(f.sodium || 0),
    Number(f.potassium || 0), Number(f.calcium || 0), Number(f.iron || 0),
  );
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'food', id, f.nameEn);
  res.status(201).json({ id, code });
});

app.get('/api/exchanges', requireAuth, (_req, res) => {
  const rows = db.prepare(`SELECT * FROM food_exchanges`).all() as Array<Record<string, unknown>>;
  res.json(rows.map((r) => ({ ...r, examples: JSON.parse(r.examples_json as string) })));
});

// ---------- MNT Protocols (with tenant customization persistence) ----------
app.get('/api/protocols', requireAuth, (req, res) => {
  const tid = req.user!.tenantId;
  const rows = db.prepare(`
    SELECT p.*, c.custom_notes, c.updated_at as custom_updated_at
    FROM nutrition_protocols p
    LEFT JOIN protocol_customizations c ON c.protocol_id = p.id AND c.tenant_id = ?
    ORDER BY p.category, p.name_en
  `).all(tid) as Array<Record<string, unknown>>;
  res.json(rows.map((r) => ({
    ...JSON.parse(r.content_json as string),
    customNotes: (r.custom_notes as string) || '',
    customUpdatedAt: (r.custom_updated_at as string) || null,
  })));
});

app.put('/api/protocols/:id/customize', requireAuth, requirePermission('calculations', 'edit'), (req, res) => {
  const tid = req.user!.tenantId;
  const customNotes = String(req.body.customNotes || '');
  db.prepare(`
    INSERT INTO protocol_customizations (tenant_id, protocol_id, custom_notes, updated_by, updated_at)
    VALUES (?, ?, ?, ?, datetime('now'))
    ON CONFLICT(tenant_id, protocol_id) DO UPDATE SET custom_notes = excluded.custom_notes, updated_by = excluded.updated_by, updated_at = datetime('now')
  `).run(tid, req.params.id, customNotes, req.user!.fullName);
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'CUSTOMIZE', 'protocol', req.params.id, 'Updated clinic notes');
  res.json({ ok: true });
});

// ---------- Meal Plans CRUD & Rule-Based Assistant ----------
app.get('/api/meal-plans', requireAuth, requirePermission('meal_plans', 'view'), (req, res) => {
  const tid = req.user!.tenantId;
  const patientId = req.query.patientId ? String(req.query.patientId) : null;
  let sql = `
    SELECT dp.*, p.full_name as patient_name, p.patient_code
    FROM diet_plans dp
    LEFT JOIN patients p ON p.id = dp.patient_id
    WHERE dp.tenant_id = ?
  `;
  const params: string[] = [tid];
  if (patientId) {
    sql += ` AND dp.patient_id = ?`;
    params.push(patientId);
  }
  sql += ` ORDER BY dp.created_at DESC`;
  const plans = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;

  const getMeals = db.prepare(`SELECT * FROM diet_plan_meals WHERE plan_id = ? ORDER BY day_index, meal_order`);
  const getItems = db.prepare(`SELECT * FROM meal_items WHERE meal_id = ?`);

  res.json(plans.map((pl) => {
    const meals = (getMeals.all(pl.id as string) as Array<Record<string, unknown>>).map((m) => ({
      ...m,
      items: getItems.all(m.id as string),
    }));
    return { ...pl, meals };
  }));
});

app.post('/api/meal-plans', requireAuth, requirePermission('meal_plans', 'create'), (req, res) => {
  const tid = req.user!.tenantId;
  const { patientId, title, planType, mealsPerDay, targetKcal, targetProteinG, targetCarbsG, targetFatG, isTemplate, notes, meals } = req.body;
  const planId = `pln_${crypto.randomUUID().slice(0, 10)}`;
  db.exec('BEGIN IMMEDIATE;');
  try {
    db.prepare(`
      INSERT INTO diet_plans (id, tenant_id, patient_id, title, plan_type, meals_per_day, target_kcal, target_protein_g, target_carbs_g, target_fat_g, is_template, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      planId, tid, patientId || null, title || 'Meal Plan', planType || 'daily', Number(mealsPerDay || 4),
      Number(targetKcal || 1800), targetProteinG ?? null, targetCarbsG ?? null, targetFatG ?? null,
      isTemplate ? 1 : 0, notes || '', req.user!.id,
    );
    const insMeal = db.prepare(`INSERT INTO diet_plan_meals (id, plan_id, day_index, meal_order, meal_name, slot) VALUES (?, ?, ?, ?, ?, ?)`);
    const insItem = db.prepare(`
      INSERT INTO meal_items (id, meal_id, food_code, food_name_ar, food_name_en, quantity_g, unit, calories, protein, carbs, fat, fiber)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    (meals || []).forEach((m: Record<string, unknown>, idx: number) => {
      const mealId = `ml_${crypto.randomUUID().slice(0, 10)}`;
      insMeal.run(mealId, planId, Number(m.dayIndex || 1), idx + 1, String(m.name || `Meal ${idx + 1}`), String(m.slot || 'lunch'));
      ((m.items as Array<Record<string, unknown>>) || []).forEach((it) => {
        insItem.run(
          `mi_${crypto.randomUUID().slice(0, 10)}`, mealId,
          String(it.foodCode || ''), String(it.nameAr || ''), String(it.nameEn || ''),
          Number(it.quantityG || 100), String(it.unit || 'g'),
          Number(it.calories || 0), Number(it.protein || 0), Number(it.carbs || 0), Number(it.fat || 0), Number(it.fiber || 0),
        );
      });
    });
    db.exec('COMMIT;');
  } catch (e) {
    db.exec('ROLLBACK;');
    res.status(500).json({ error: 'Failed to save meal plan', detail: (e as Error).message });
    return;
  }
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'CREATE', 'meal_plan', planId, title || 'Meal Plan');
  res.status(201).json({ id: planId });
});

app.delete('/api/meal-plans/:id', requireAuth, requirePermission('meal_plans', 'delete'), (req, res) => {
  const result = db.prepare(`DELETE FROM diet_plans WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Meal plan not found' });
    return;
  }
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'DELETE', 'meal_plan', req.params.id, '');
  res.json({ ok: true });
});

app.post('/api/meal-assistant/generate', requireAuth, (req, res) => {
  const catalog = getAllFoodsForTenant(req.user!.tenantId);
  const response = generateRuleBasedMealPlan(req.body, catalog.length > 0 ? catalog : FOOD_DATABASE_SEED);
  res.json(response);
});

// ---------- Patient Follow-Up Visits ----------
app.post('/api/visits', requireAuth, requirePermission('patients', 'edit'), (req, res) => {
  const tid = req.user!.tenantId;
  const { patientId, visitDate, weightKg, waistCm, bodyFatPct, targetKcal, compliancePct, feedback, clinicalNotes } = req.body;
  const pat = db.prepare(`SELECT height_cm FROM patients WHERE id = ? AND tenant_id = ?`).get(patientId, tid) as { height_cm: number } | undefined;
  if (!pat) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const hM = pat.height_cm / 100;
  const bmi = hM > 0 ? +(Number(weightKg) / (hM * hM)).toFixed(2) : null;
  const id = `vis_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO patient_visits (id, tenant_id, patient_id, visit_date, weight_kg, bmi, waist_cm, body_fat_pct, target_kcal, compliance_pct, feedback, clinical_notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, tid, patientId, visitDate || new Date().toISOString().slice(0, 10), Number(weightKg), bmi, waistCm ?? null, bodyFatPct ?? null, targetKcal ?? null, Number(compliancePct ?? 80), feedback || '', clinicalNotes || '', req.user!.id);
  db.prepare(`UPDATE patients SET current_weight_kg = ?, waist_cm = COALESCE(?, waist_cm), updated_at = datetime('now') WHERE id = ? AND tenant_id = ?`).run(Number(weightKg), waistCm ?? null, patientId, tid);
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'CREATE', 'visit', id, `Weight=${weightKg}kg`);
  res.status(201).json({ id, bmi });
});

app.get('/api/visits/:patientId', requireAuth, requirePermission('patients', 'view'), (req, res) => {
  res.json(db.prepare(`SELECT * FROM patient_visits WHERE patient_id = ? AND tenant_id = ? ORDER BY visit_date ASC`).all(req.params.patientId, req.user!.tenantId));
});

// ---------- Laboratory Results ----------
app.get('/api/labs/:patientId', requireAuth, requirePermission('labs', 'view'), (req, res) => {
  res.json(db.prepare(`SELECT * FROM laboratory_results WHERE patient_id = ? AND tenant_id = ? ORDER BY test_date DESC`).all(req.params.patientId, req.user!.tenantId));
});

app.post('/api/labs', requireAuth, requirePermission('labs', 'create'), (req, res) => {
  const tid = req.user!.tenantId;
  const { patientId, testDate, panelName, testName, value, unit, refLow, refHigh, notes } = req.body;
  const numVal = Number(value);
  let flag = 'normal';
  if (refLow !== null && refLow !== undefined && refLow !== '' && numVal < Number(refLow)) flag = 'low';
  else if (refHigh !== null && refHigh !== undefined && refHigh !== '' && numVal > Number(refHigh)) flag = 'high';
  const id = `lab_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO laboratory_results (id, tenant_id, patient_id, test_date, panel_name, test_name, value, unit, ref_low, ref_high, flag, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, tid, patientId, testDate || new Date().toISOString().slice(0, 10), panelName, testName, numVal, unit, refLow ?? null, refHigh ?? null, flag, notes || '');
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'CREATE', 'lab', id, `${testName}=${numVal} ${unit}`);
  res.status(201).json({ id, flag });
});

app.put('/api/labs/:id', requireAuth, requirePermission('labs', 'edit'), (req, res) => {
  const tid = req.user!.tenantId;
  const { testDate, panelName, testName, value, unit, refLow, refHigh, notes } = req.body;
  const numVal = Number(value);
  if (!Number.isFinite(numVal)) {
    res.status(400).json({ error: 'Numeric value is required' });
    return;
  }
  let flag = 'normal';
  const lowNum = refLow !== null && refLow !== undefined && refLow !== '' ? Number(refLow) : null;
  const highNum = refHigh !== null && refHigh !== undefined && refHigh !== '' ? Number(refHigh) : null;
  if (lowNum !== null && Number.isFinite(lowNum) && numVal < lowNum) flag = 'low';
  else if (highNum !== null && Number.isFinite(highNum) && numVal > highNum) flag = 'high';

  const result = db.prepare(`
    UPDATE laboratory_results
    SET test_date = ?, panel_name = ?, test_name = ?, value = ?, unit = ?, ref_low = ?, ref_high = ?, flag = ?, notes = ?
    WHERE id = ? AND tenant_id = ?
  `).run(
    String(testDate || new Date().toISOString().slice(0, 10)),
    String(panelName || 'General'),
    String(testName || ''),
    numVal,
    String(unit || ''),
    lowNum,
    highNum,
    flag,
    String(notes || ''),
    req.params.id,
    tid,
  );
  if (result.changes === 0) {
    res.status(404).json({ error: 'Lab result not found' });
    return;
  }
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'UPDATE', 'lab', req.params.id, `${testName}=${numVal} ${unit}`);
  res.json({ ok: true, flag });
});

app.delete('/api/labs/:id', requireAuth, requirePermission('labs', 'delete'), (req, res) => {
  db.prepare(`DELETE FROM laboratory_results WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Lab Catalog CRUD (Add / Edit / Delete Test Definitions) ----------
const labCatalogSchema = z.object({
  panelName: z.string().min(1).max(80),
  nameEn: z.string().min(1).max(120),
  nameAr: z.string().min(1).max(120),
  unit: z.string().min(1).max(40),
  refLow: z.number().nullable().optional(),
  refHigh: z.number().nullable().optional(),
  clinicalNote: z.string().max(400).optional().default(''),
});

app.get('/api/lab-catalog', requireAuth, (req, res) => {
  const tid = req.user!.tenantId;
  const rows = db.prepare(`
    SELECT * FROM lab_catalog
    WHERE tenant_id IS NULL OR tenant_id = ?
    ORDER BY panel_name, name_en
  `).all(tid) as Array<Record<string, unknown>>;
  res.json(rows.map((r) => ({
    id: String(r.id),
    panelName: String(r.panel_name),
    nameEn: String(r.name_en),
    nameAr: String(r.name_ar),
    unit: String(r.unit),
    refLow: r.ref_low === null || r.ref_low === undefined ? null : Number(r.ref_low),
    refHigh: r.ref_high === null || r.ref_high === undefined ? null : Number(r.ref_high),
    clinicalNote: String(r.clinical_note || ''),
    isCustom: Boolean(r.tenant_id),
  })));
});

app.post('/api/lab-catalog', requireAuth, requirePermission('labs', 'create'), (req, res) => {
  const parsed = labCatalogSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid lab definition', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const id = `lc_c_${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(`
    INSERT INTO lab_catalog (id, tenant_id, panel_name, name_en, name_ar, unit, ref_low, ref_high, clinical_note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user!.tenantId, d.panelName, d.nameEn, d.nameAr, d.unit, d.refLow ?? null, d.refHigh ?? null, d.clinicalNote);
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'lab_catalog', id, d.nameEn);
  res.status(201).json({ id });
});

app.put('/api/lab-catalog/:id', requireAuth, requirePermission('labs', 'edit'), (req, res) => {
  const tid = req.user!.tenantId;
  const parsed = labCatalogSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid lab definition', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const existing = db.prepare(`SELECT tenant_id FROM lab_catalog WHERE id = ?`).get(req.params.id) as { tenant_id: string | null } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Lab catalog item not found' });
    return;
  }
  if (existing.tenant_id === null) {
    // Allow clinic to create a custom copy when editing a global test without altering other tenants
    const newId = `lc_c_${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(`
      INSERT INTO lab_catalog (id, tenant_id, panel_name, name_en, name_ar, unit, ref_low, ref_high, clinical_note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(newId, tid, d.panelName, d.nameEn, d.nameAr, d.unit, d.refLow ?? null, d.refHigh ?? null, d.clinicalNote);
    writeAuditLog(tid, req.user!.id, req.user!.fullName, 'CUSTOMIZE', 'lab_catalog', newId, d.nameEn);
    res.json({ ok: true, id: newId, cloned: true });
    return;
  }
  if (existing.tenant_id !== tid) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  db.prepare(`
    UPDATE lab_catalog SET panel_name = ?, name_en = ?, name_ar = ?, unit = ?, ref_low = ?, ref_high = ?, clinical_note = ?
    WHERE id = ? AND tenant_id = ?
  `).run(d.panelName, d.nameEn, d.nameAr, d.unit, d.refLow ?? null, d.refHigh ?? null, d.clinicalNote, req.params.id, tid);
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'UPDATE', 'lab_catalog', req.params.id, d.nameEn);
  res.json({ ok: true, id: req.params.id });
});

app.delete('/api/lab-catalog/:id', requireAuth, requirePermission('labs', 'delete'), (req, res) => {
  const tid = req.user!.tenantId;
  const result = db.prepare(`DELETE FROM lab_catalog WHERE id = ? AND tenant_id = ?`).run(req.params.id, tid);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Only custom clinic lab definitions can be deleted' });
    return;
  }
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'DELETE', 'lab_catalog', req.params.id, '');
  res.json({ ok: true });
});

// ---------- Medications & Supplements with Drug-Nutrient Interactions ----------
app.get('/api/medications/:patientId', requireAuth, requirePermission('patients', 'view'), (req, res) => {
  const tid = req.user!.tenantId;
  const meds = db.prepare(`SELECT * FROM medications WHERE patient_id = ? AND tenant_id = ? ORDER BY created_at DESC`).all(req.params.patientId, tid) as Array<{ product_name: string }>;
  const supps = db.prepare(`SELECT * FROM supplements WHERE patient_id = ? AND tenant_id = ? ORDER BY created_at DESC`).all(req.params.patientId, tid);
  const interactions = detectDrugNutrientInteractions(meds.map((m) => m.product_name));
  res.json({ medications: meds, supplements: supps, interactions });
});

app.post('/api/medications', requireAuth, requirePermission('patients', 'edit'), (req, res) => {
  const tid = req.user!.tenantId;
  const { kind, patientId, productName, dose, frequency, startDate, endDate, prescriber, notes } = req.body;
  const table = kind === 'supplement' ? 'supplements' : 'medications';
  const id = `${kind === 'supplement' ? 'sup' : 'med'}_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO ${table} (id, tenant_id, patient_id, product_name, dose, frequency, start_date, end_date, prescriber, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, tid, patientId, productName, dose || '', frequency || '', startDate || null, endDate || null, prescriber || '', notes || '');
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'CREATE', table, id, productName);
  res.status(201).json({ id });
});

app.delete('/api/medications/:kind/:id', requireAuth, requirePermission('patients', 'edit'), (req, res) => {
  const table = req.params.kind === 'supplement' ? 'supplements' : 'medications';
  db.prepare(`DELETE FROM ${table} WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Users, RBAC, Audit Logs, Subscription & Settings ----------
app.get('/api/admin/users', requireAuth, requirePermission('users', 'view'), (req, res) => {
  const users = db.prepare(`SELECT id, email, full_name, qualifications, role_id, is_active, created_at FROM users WHERE tenant_id = ? ORDER BY created_at DESC`).all(req.user!.tenantId);
  const roles = db.prepare(`SELECT * FROM roles`).all();
  const permissions = db.prepare(`SELECT * FROM permissions`).all();
  res.json({ users, roles, permissions });
});

app.post('/api/admin/users', requireAuth, requirePermission('users', 'create'), (req, res) => {
  const tid = req.user!.tenantId;
  const sub = db.prepare(`SELECT max_users FROM subscriptions WHERE tenant_id = ?`).get(tid) as { max_users: number } | undefined;
  const count = (db.prepare(`SELECT COUNT(*) as c FROM users WHERE tenant_id = ?`).get(tid) as { c: number }).c;
  if (sub && count >= sub.max_users) {
    res.status(403).json({ error: `User limit reached (${sub.max_users} users).` });
    return;
  }
  const { fullName, email, password, qualifications, roleId } = req.body;
  if (!fullName || !email || !password || String(password).length < 8) {
    res.status(400).json({ error: 'Name, email, and 8+ character password required' });
    return;
  }
  const id = `usr_${crypto.randomUUID().slice(0, 8)}`;
  try {
    db.prepare(`INSERT INTO users (id, tenant_id, email, password_hash, full_name, qualifications, role_id) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
      id, tid, String(email).toLowerCase(), hashPassword(String(password)), String(fullName), String(qualifications || ''), String(roleId || 'nutritionist'),
    );
  } catch {
    res.status(409).json({ error: 'Email already exists' });
    return;
  }
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'CREATE', 'user', id, `${email} (${roleId})`);
  res.status(201).json({ id });
});

app.get('/api/admin/audit-logs', requireAuth, requirePermission('audit', 'view'), (req, res) => {
  res.json(db.prepare(`SELECT * FROM audit_logs WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 100`).all(req.user!.tenantId));
});

app.get('/api/admin/subscription', requireAuth, (req, res) => {
  const tid = req.user!.tenantId;
  const sub = db.prepare(`SELECT * FROM subscriptions WHERE tenant_id = ?`).get(tid);
  const usage = {
    patients: (db.prepare(`SELECT COUNT(*) as c FROM patients WHERE tenant_id = ?`).get(tid) as { c: number }).c,
    users: (db.prepare(`SELECT COUNT(*) as c FROM users WHERE tenant_id = ?`).get(tid) as { c: number }).c,
    mealPlans: (db.prepare(`SELECT COUNT(*) as c FROM diet_plans WHERE tenant_id = ?`).get(tid) as { c: number }).c,
  };
  res.json({ subscription: sub, usage });
});

app.put('/api/admin/subscription', requireAuth, requirePermission('billing', 'edit'), (req, res) => {
  const tid = req.user!.tenantId;
  if (getLicenseStatus(tid).isTrialMode) {
    res.status(403).json({
      error: 'لا يمكن تجاوز حد النسخة التجريبية (5 مرضى) بدون مفتاح تفعيل صالح. / Trial Edition requires a valid signed license key to upgrade.',
      code: 'TRIAL_LOCKED',
    });
    return;
  }
  const tier = String(req.body.planTier || 'professional');
  const TIER_MAP: Record<string, { mp: number; mu: number; mr: number; mpl: number; st: number }> = {
    trial: { mp: 25, mu: 2, mr: 50, mpl: 50, st: 250 },
    basic: { mp: 100, mu: 3, mr: 300, mpl: 300, st: 1000 },
    professional: { mp: 500, mu: 10, mr: 2000, mpl: 2000, st: 5000 },
    clinic: { mp: 2500, mu: 35, mr: 10000, mpl: 10000, st: 25000 },
    enterprise: { mp: 50000, mu: 500, mr: 200000, mpl: 200000, st: 250000 },
  };
  const spec = TIER_MAP[tier] || TIER_MAP.professional;
  db.prepare(`
    UPDATE subscriptions SET plan_tier = ?, max_patients = ?, max_users = ?, max_reports = ?, max_meal_plans = ?, storage_mb = ?, status = 'active'
    WHERE tenant_id = ?
  `).run(tier, spec.mp, spec.mu, spec.mr, spec.mpl, spec.st, tid);
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'UPGRADE', 'subscription', tid, `Plan=${tier}`);
  res.json({ ok: true, tier, limits: spec });
});

// ---------- Offline Ed25519 License & Trial Activation ----------
app.get('/api/license/status', requireAuth, (req, res) => {
  res.json(getLicenseStatus(req.user!.tenantId));
});

app.post('/api/license/activate', requireAuth, (req, res) => {
  if (req.user!.roleId !== 'owner' && req.user!.roleId !== 'administrator') {
    res.status(403).json({ error: 'Only clinic owner or administrator can activate a license key.' });
    return;
  }
  const licenseKey = String(req.body?.licenseKey || '').trim();
  if (!licenseKey) {
    res.status(400).json({ error: 'يرجى لصق مفتاح التفعيل أولاً / License key is required' });
    return;
  }
  const result = activateLicenseKey(req.user!.tenantId, licenseKey);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  writeAuditLog(
    req.user!.tenantId,
    req.user!.id,
    req.user!.fullName,
    'LICENSE_ACTIVATE',
    'license',
    result.payload.licenseId,
    `edition=${result.payload.edition}, maxPatients=${result.payload.maxPatients ?? 'UNLIMITED'}`,
  );
  res.json({ ok: true, status: result.status, payload: result.payload });
});

app.post('/api/license/deactivate', requireAuth, (req, res) => {
  if (req.user!.roleId !== 'owner' && req.user!.roleId !== 'administrator') {
    res.status(403).json({ error: 'Only clinic owner or administrator can deactivate a license key.' });
    return;
  }
  clearActivatedLicense();
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'LICENSE_CLEAR', 'license', null, 'Activated key cleared');
  res.json({ ok: true, status: getLicenseStatus(req.user!.tenantId) });
});

app.put('/api/settings', requireAuth, (req, res) => {
  const tid = req.user!.tenantId;
  const { defaultLang, defaultTheme, defaultSkin, clinicHeader, nutritionistTitle } = req.body;
  db.prepare(`
    INSERT INTO app_settings (tenant_id, default_lang, default_theme, default_skin, clinic_header, nutritionist_title)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(tenant_id) DO UPDATE SET
      default_lang = excluded.default_lang,
      default_theme = excluded.default_theme,
      default_skin = excluded.default_skin,
      clinic_header = excluded.clinic_header,
      nutritionist_title = excluded.nutritionist_title
  `).run(tid, defaultLang || 'ar', defaultTheme || 'light', defaultSkin || 'slate-teal', clinicHeader || '', nutritionistTitle || '');
  if (clinicHeader) {
    db.prepare(`UPDATE tenants SET name = ? WHERE id = ?`).run(clinicHeader, tid);
  }
  res.json({ ok: true });
});

// ---------- Scientific Validation Live Runner ----------
app.get('/api/validation/run', requireAuth, (_req, res) => {
  const results = runAllScientificTests();
  const passed = results.filter((r) => r.passed).length;
  res.json({ total: results.length, passed, failed: results.length - passed, results });
});

// ---------- Local Tenant JSON Backup Export & Safe Download ----------
app.get('/api/backup/export', requireAuth, requirePermission('audit', 'view'), (req, res) => {
  const tid = req.user!.tenantId;
  const payload = {
    exportedAt: new Date().toISOString(),
    tenant: db.prepare(`SELECT * FROM tenants WHERE id = ?`).get(tid),
    patients: db.prepare(`SELECT * FROM patients WHERE tenant_id = ?`).all(tid),
    visits: db.prepare(`SELECT * FROM patient_visits WHERE tenant_id = ?`).all(tid),
    labs: db.prepare(`SELECT * FROM laboratory_results WHERE tenant_id = ?`).all(tid),
    medications: db.prepare(`SELECT * FROM medications WHERE tenant_id = ?`).all(tid),
    supplements: db.prepare(`SELECT * FROM supplements WHERE tenant_id = ?`).all(tid),
    dietPlans: db.prepare(`SELECT * FROM diet_plans WHERE tenant_id = ?`).all(tid),
    settings: db.prepare(`SELECT * FROM app_settings WHERE tenant_id = ?`).get(tid),
  };
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'BACKUP', 'tenant', tid, 'Exported tenant JSON backup');
  res.setHeader('Content-Disposition', `attachment; filename="mdcp-backup-${tid}.json"`);
  res.json(payload);
});

app.get('/api/backup/db-info', requireAuth, requirePermission('audit', 'view'), (_req, res) => {
  const baseDir = path.dirname(DB_FILE_PATH);
  const resolved = path.resolve(DB_FILE_PATH);
  const safe = resolved.startsWith(baseDir + path.sep);
  const stats = safe && fs.existsSync(resolved) ? fs.statSync(resolved) : null;
  res.json({ engine: 'SQLite (WAL Mode)', fileName: path.basename(DB_FILE_PATH), sizeBytes: stats ? stats.size : 0, updatedAt: stats ? stats.mtime.toISOString() : null });
});

// ---------- Clinic / Medical Center Profile ----------
const clinicProfileSchema = z.object({
  clinicName: z.string().min(1).max(160),
  subtitle: z.string().max(200).optional().default(''),
  phone: z.string().max(60).optional().default(''),
  email: z.string().max(160).optional().default(''),
  address: z.string().max(300).optional().default(''),
  website: z.string().max(200).optional().default(''),
  licenseNo: z.string().max(100).optional().default(''),
  taxNo: z.string().max(100).optional().default(''),
  footerNote: z.string().max(400).optional().default(''),
  logoDataUrl: z.string().max(600_000).optional().default(''),
});

app.get('/api/clinic-profile', requireAuth, (req, res) => {
  const tid = req.user!.tenantId;
  const row = db.prepare(`SELECT * FROM clinic_profiles WHERE tenant_id = ?`).get(tid) as Record<string, unknown> | undefined;
  const tenant = db.prepare(`SELECT name, address, phone, license_key FROM tenants WHERE id = ?`).get(tid) as Record<string, unknown> | undefined;
  const settings = db.prepare(`SELECT clinic_header, nutritionist_title FROM app_settings WHERE tenant_id = ?`).get(tid) as Record<string, unknown> | undefined;

  res.json({
    clinicName: String(row?.clinic_name || tenant?.name || settings?.clinic_header || 'Medical Diet Calculator Clinic'),
    subtitle: String(row?.subtitle || settings?.nutritionist_title || 'Clinical Nutrition & Diet Therapy Center'),
    phone: String(row?.phone || tenant?.phone || ''),
    email: String(row?.email || ''),
    address: String(row?.address || tenant?.address || ''),
    website: String(row?.website || ''),
    licenseNo: String(row?.license_no || tenant?.license_key || ''),
    taxNo: String(row?.tax_no || ''),
    footerNote: String(row?.footer_note || ''),
    logoDataUrl: String(row?.logo_data_url || ''),
  });
});

app.put('/api/clinic-profile', requireAuth, (req, res) => {
  if (!['owner', 'administrator'].includes(req.user!.roleId)) {
    res.status(403).json({ error: 'Only Owner or Administrator can update clinic profile' });
    return;
  }
  const parsed = clinicProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid clinic profile data', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  if (d.logoDataUrl && !/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(d.logoDataUrl)) {
    res.status(400).json({ error: 'Logo must be a valid PNG, JPEG, WebP, or GIF image' });
    return;
  }
  const tid = req.user!.tenantId;
  db.prepare(`
    INSERT INTO clinic_profiles (tenant_id, clinic_name, subtitle, phone, email, address, website, license_no, tax_no, footer_note, logo_data_url, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(tenant_id) DO UPDATE SET
      clinic_name = excluded.clinic_name,
      subtitle = excluded.subtitle,
      phone = excluded.phone,
      email = excluded.email,
      address = excluded.address,
      website = excluded.website,
      license_no = excluded.license_no,
      tax_no = excluded.tax_no,
      footer_note = excluded.footer_note,
      logo_data_url = excluded.logo_data_url,
      updated_at = datetime('now')
  `).run(tid, d.clinicName, d.subtitle, d.phone, d.email, d.address, d.website, d.licenseNo, d.taxNo, d.footerNote, d.logoDataUrl);
  db.prepare(`UPDATE tenants SET name = ?, address = ?, phone = ? WHERE id = ?`).run(d.clinicName, d.address, d.phone, tid);
  db.prepare(`UPDATE app_settings SET clinic_header = ?, nutritionist_title = ? WHERE tenant_id = ?`).run(d.clinicName, d.subtitle, tid);
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'UPDATE', 'clinic_profile', tid, d.clinicName);
  res.json({ ok: true });
});

// ---------- Automatic Backup Scheduler API ----------
function requireAdminRole(req: express.Request, res: express.Response): boolean {
  if (!['owner', 'administrator'].includes(req.user!.roleId)) {
    res.status(403).json({ error: 'Administrator or Owner role required' });
    return false;
  }
  return true;
}

const backupScheduleSchema = z.object({
  enabled: z.boolean().optional(),
  frequency: z.enum(['daily', 'weekly', 'monthly']).optional(),
  timeOfDay: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  dayOfWeek: z.number().int().min(0).max(6).optional(),
  dayOfMonth: z.number().int().min(1).max(28).optional(),
  targetDir: z.string().max(260).optional(),
  retentionCount: z.number().int().min(3).max(90).optional(),
});

app.get('/api/admin/backup-schedule', requireAuth, (req, res) => {
  if (!requireAdminRole(req, res)) return;
  const schedule = getBackupSchedule(req.user!.tenantId);
  const backups = listSqliteBackups(req.user!.tenantId);
  res.json({ schedule, backups, dbPath: DB_FILE_PATH });
});

app.put('/api/admin/backup-schedule', requireAuth, (req, res) => {
  if (!requireAdminRole(req, res)) return;
  const parsed = backupScheduleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid schedule settings', details: parsed.error.flatten() });
    return;
  }
  const saved = saveBackupSchedule(req.user!.tenantId, parsed.data);
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'UPDATE', 'backup_schedule', req.user!.tenantId, `${saved.frequency} @ ${saved.timeOfDay} enabled=${saved.enabled}`);
  res.json({ schedule: saved });
});

app.post('/api/admin/backup-now', requireAuth, (req, res) => {
  if (!requireAdminRole(req, res)) return;
  try {
    const created = performSqliteBackup(req.user!.tenantId, 'manual');
    writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'BACKUP_SQLITE', 'database', created.fileName, `${created.sizeBytes} bytes`);
    res.status(201).json({ backup: created, backups: listSqliteBackups(req.user!.tenantId), schedule: getBackupSchedule(req.user!.tenantId) });
  } catch (err) {
    res.status(500).json({ error: `Backup failed: ${(err as Error).message}` });
  }
});

app.get('/api/admin/backups', requireAuth, (req, res) => {
  if (!requireAdminRole(req, res)) return;
  res.json({ backups: listSqliteBackups(req.user!.tenantId) });
});

app.get('/api/admin/backups/download/:fileName', requireAuth, (req, res) => {
  if (!requireAdminRole(req, res)) return;
  const safeName = path.basename(String(req.params.fileName || ''));
  if (!safeName.endsWith('.sqlite') || safeName !== req.params.fileName) {
    res.status(400).json({ error: 'Invalid backup file name' });
    return;
  }
  const cfg = getBackupSchedule(req.user!.tenantId);
  const dir = resolveBackupDir(cfg.targetDir);
  const resolved = path.resolve(dir, safeName);
  if (!resolved.startsWith(dir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Backup file not found' });
    return;
  }
  res.download(resolved, safeName);
});

app.delete('/api/admin/backups/:fileName', requireAuth, (req, res) => {
  if (!requireAdminRole(req, res)) return;
  const safeName = path.basename(String(req.params.fileName || ''));
  if (!safeName.endsWith('.sqlite') || safeName !== req.params.fileName) {
    res.status(400).json({ error: 'Invalid backup file name' });
    return;
  }
  const cfg = getBackupSchedule(req.user!.tenantId);
  const dir = resolveBackupDir(cfg.targetDir);
  const resolved = path.resolve(dir, safeName);
  if (!resolved.startsWith(dir + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Backup file not found' });
    return;
  }
  fs.unlinkSync(resolved);
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'DELETE', 'backup_file', safeName, '');
  res.json({ ok: true });
});

// ---------- Granular Screen & Field Permissions ----------
function loadEffectivePermissionsForRole(tenantId: string, roleId: string) {
  const base = getBaselineRolePermissions(roleId);
  const screenRows = db.prepare(`SELECT * FROM role_screen_permissions WHERE tenant_id = ? AND role_id = ?`).all(tenantId, roleId) as Array<Record<string, unknown>>;
  for (const r of screenRows) {
    const sid = String(r.screen_id);
    if (base.screens[sid]) {
      base.screens[sid] = {
        canView: Boolean(r.can_view),
        canCreate: Boolean(r.can_create),
        canEdit: Boolean(r.can_edit),
        canDelete: Boolean(r.can_delete),
        canPrint: Boolean(r.can_print),
        canExport: Boolean(r.can_export),
      };
    }
  }
  const fieldRows = db.prepare(`SELECT * FROM role_field_permissions WHERE tenant_id = ? AND role_id = ?`).all(tenantId, roleId) as Array<Record<string, unknown>>;
  for (const r of fieldRows) {
    const sid = String(r.screen_id);
    const fk = String(r.field_key);
    if (base.fields[sid] && ['editable', 'readonly', 'hidden'].includes(String(r.access_level))) {
      base.fields[sid][fk] = String(r.access_level) as 'editable' | 'readonly' | 'hidden';
    }
  }
  return base;
}

app.get('/api/auth/my-permissions', requireAuth, (req, res) => {
  res.json(loadEffectivePermissionsForRole(req.user!.tenantId, req.user!.roleId));
});

app.get('/api/admin/screen-permissions', requireAuth, (req, res) => {
  if (!requireAdminRole(req, res)) return;
  const roles = db.prepare(`SELECT * FROM roles`).all() as Array<{ id: string; name_en: string; name_ar: string }>;
  const matrix = roles.map((r) => ({
    role: r,
    permissions: loadEffectivePermissionsForRole(req.user!.tenantId, r.id),
  }));
  res.json({ registry: SCREEN_PERMISSION_REGISTRY, matrix });
});

app.put('/api/admin/screen-permissions', requireAuth, (req, res) => {
  if (!requireAdminRole(req, res)) return;
  const { roleId, screens, fields } = req.body as {
    roleId?: string;
    screens?: Record<string, { canView: boolean; canCreate: boolean; canEdit: boolean; canDelete: boolean; canPrint: boolean; canExport: boolean }>;
    fields?: Record<string, Record<string, 'editable' | 'readonly' | 'hidden'>>;
  };
  if (!roleId) {
    res.status(400).json({ error: 'roleId is required' });
    return;
  }
  const tid = req.user!.tenantId;
  const roleExists = db.prepare(`SELECT id FROM roles WHERE id = ?`).get(roleId);
  if (!roleExists) {
    res.status(404).json({ error: 'Role not found' });
    return;
  }

  db.exec('BEGIN IMMEDIATE;');
  try {
    const insScreen = db.prepare(`
      INSERT INTO role_screen_permissions (tenant_id, role_id, screen_id, can_view, can_create, can_edit, can_delete, can_print, can_export)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(tenant_id, role_id, screen_id) DO UPDATE SET
        can_view = excluded.can_view,
        can_create = excluded.can_create,
        can_edit = excluded.can_edit,
        can_delete = excluded.can_delete,
        can_print = excluded.can_print,
        can_export = excluded.can_export
    `);
    const insField = db.prepare(`
      INSERT INTO role_field_permissions (tenant_id, role_id, screen_id, field_key, access_level)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(tenant_id, role_id, screen_id, field_key) DO UPDATE SET access_level = excluded.access_level
    `);

    if (screens) {
      for (const [sid, p] of Object.entries(screens)) {
        // Keep Owner always able to access Admin so clinics never lock themselves out
        const keepAdmin = roleId === 'owner' && sid === 'admin';
        insScreen.run(
          tid, roleId, sid,
          keepAdmin ? 1 : (p.canView ? 1 : 0),
          keepAdmin ? 1 : (p.canCreate ? 1 : 0),
          keepAdmin ? 1 : (p.canEdit ? 1 : 0),
          keepAdmin ? 1 : (p.canDelete ? 1 : 0),
          p.canPrint ? 1 : 0,
          p.canExport ? 1 : 0,
        );
      }
    }
    if (fields) {
      for (const [sid, fMap] of Object.entries(fields)) {
        for (const [fk, lvl] of Object.entries(fMap)) {
          if (['editable', 'readonly', 'hidden'].includes(lvl)) {
            insField.run(tid, roleId, sid, fk, lvl);
          }
        }
      }
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    res.status(500).json({ error: (err as Error).message });
    return;
  }
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'UPDATE', 'permissions', roleId, 'Updated granular screen & field permissions');
  res.json({ ok: true, permissions: loadEffectivePermissionsForRole(tid, roleId) });
});

// ---------- Custom Medical Equations Builder CRUD ----------
const customEqSchema = z.object({
  nameAr: z.string().min(1).max(140),
  nameEn: z.string().min(1).max(140),
  category: z.string().min(1).max(60).default('Clinical'),
  descriptionAr: z.string().max(400).optional().default(''),
  descriptionEn: z.string().max(400).optional().default(''),
  formula: z.string().min(1).max(400),
  unit: z.string().max(60).optional().default(''),
  reference: z.string().max(200).optional().default(''),
  variables: z.array(z.object({
    key: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
    labelAr: z.string().max(100),
    labelEn: z.string().max(100),
    unit: z.string().max(40).optional().default(''),
    defaultValue: z.number().optional().default(1),
    min: z.number().optional(),
    max: z.number().optional(),
  })).optional(),
  ranges: z.array(z.object({
    labelAr: z.string().max(80),
    labelEn: z.string().max(80),
    min: z.number().nullable().optional(),
    max: z.number().nullable().optional(),
    color: z.enum(['emerald', 'amber', 'rose', 'sky']).default('emerald'),
  })).optional(),
});

app.get('/api/custom-equations', requireAuth, (req, res) => {
  const rows = db.prepare(`SELECT * FROM custom_equations WHERE tenant_id = ? ORDER BY created_at DESC`).all(req.user!.tenantId) as Array<Record<string, unknown>>;
  res.json(rows.map((r) => ({
    id: String(r.id),
    nameAr: String(r.name_ar),
    nameEn: String(r.name_en),
    category: String(r.category),
    descriptionAr: String(r.description_ar || ''),
    descriptionEn: String(r.description_en || ''),
    formula: String(r.formula),
    unit: String(r.unit || ''),
    reference: String(r.reference || ''),
    variables: JSON.parse(String(r.variables_json || '[]')),
    ranges: JSON.parse(String(r.ranges_json || '[]')),
    createdAt: String(r.created_at),
  })));
});

app.post('/api/custom-equations', requireAuth, requirePermission('calculations', 'create'), (req, res) => {
  const parsed = customEqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid equation data', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const detectedVars = extractFormulaVariables(d.formula);
  const testMap: Record<string, number> = {};
  const finalVars = d.variables && d.variables.length > 0
    ? d.variables
    : detectedVars.map((k) => ({ key: k, labelAr: k, labelEn: k, unit: '', defaultValue: 10 }));
  for (const v of finalVars) testMap[v.key] = v.defaultValue || 1;
  const testRun = evaluateSafeFormula(d.formula, testMap);
  if (testRun.error && !testRun.error.includes('Division by zero')) {
    res.status(400).json({ error: `Formula error: ${testRun.error}` });
    return;
  }
  const id = `ceq_${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(`
    INSERT INTO custom_equations (id, tenant_id, name_ar, name_en, category, description_ar, description_en, formula, unit, reference, variables_json, ranges_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user!.tenantId, d.nameAr, d.nameEn, d.category, d.descriptionAr, d.descriptionEn, d.formula, d.unit, d.reference, JSON.stringify(finalVars), JSON.stringify(d.ranges || []));
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'custom_equation', id, d.nameEn);
  res.status(201).json({ id });
});

app.put('/api/custom-equations/:id', requireAuth, requirePermission('calculations', 'edit'), (req, res) => {
  const parsed = customEqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid equation data', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const finalVars = d.variables && d.variables.length > 0
    ? d.variables
    : extractFormulaVariables(d.formula).map((k) => ({ key: k, labelAr: k, labelEn: k, unit: '', defaultValue: 10 }));
  const testMap: Record<string, number> = {};
  for (const v of finalVars) testMap[v.key] = v.defaultValue || 1;
  const testRun = evaluateSafeFormula(d.formula, testMap);
  if (testRun.error && !testRun.error.includes('Division by zero')) {
    res.status(400).json({ error: `Formula error: ${testRun.error}` });
    return;
  }
  const result = db.prepare(`
    UPDATE custom_equations
    SET name_ar = ?, name_en = ?, category = ?, description_ar = ?, description_en = ?, formula = ?, unit = ?, reference = ?, variables_json = ?, ranges_json = ?
    WHERE id = ? AND tenant_id = ?
  `).run(d.nameAr, d.nameEn, d.category, d.descriptionAr, d.descriptionEn, d.formula, d.unit, d.reference, JSON.stringify(finalVars), JSON.stringify(d.ranges || []), req.params.id, req.user!.tenantId);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Equation not found' });
    return;
  }
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'UPDATE', 'custom_equation', req.params.id, d.nameEn);
  res.json({ ok: true });
});

app.delete('/api/custom-equations/:id', requireAuth, requirePermission('calculations', 'delete'), (req, res) => {
  db.prepare(`DELETE FROM custom_equations WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'DELETE', 'custom_equation', req.params.id, '');
  res.json({ ok: true });
});

// ---------- Patient Clinical Assessments Persistence (Phases 1–5) ----------
const assessmentSchema = z.object({
  patientId: z.string().min(1),
  assessmentType: z.string().min(1).max(60),
  titleAr: z.string().min(1).max(200),
  titleEn: z.string().min(1).max(200),
  scoreLabel: z.string().max(120).optional().default(''),
  severity: z.enum(['emerald', 'amber', 'rose', 'sky', 'normal']).optional().default('normal'),
  summaryAr: z.string().max(6000).optional().default(''),
  summaryEn: z.string().max(6000).optional().default(''),
  payload: z.record(z.string(), z.unknown()).optional().default({}),
  assessedDate: z.string().max(20).optional(),
});

app.get('/api/assessments/:patientId', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT id, patient_id, assessment_type, title_ar, title_en, score_label, severity, summary_ar, summary_en, payload_json, assessed_by, assessed_date, created_at
    FROM clinical_assessments
    WHERE tenant_id = ? AND patient_id = ?
    ORDER BY assessed_date DESC, created_at DESC
    LIMIT 100
  `).all(req.user!.tenantId, req.params.patientId) as Array<Record<string, unknown>>;
  res.json(rows.map((r) => ({
    id: String(r.id),
    patientId: String(r.patient_id),
    assessmentType: String(r.assessment_type),
    titleAr: String(r.title_ar),
    titleEn: String(r.title_en),
    scoreLabel: String(r.score_label || ''),
    severity: String(r.severity || 'normal'),
    summaryAr: String(r.summary_ar || ''),
    summaryEn: String(r.summary_en || ''),
    payload: JSON.parse(String(r.payload_json || '{}')),
    assessedBy: String(r.assessed_by || ''),
    assessedDate: String(r.assessed_date || ''),
    createdAt: String(r.created_at || ''),
  })));
});

app.post('/api/assessments', requireAuth, (req, res) => {
  const parsed = assessmentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid assessment payload', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `asm_${crypto.randomUUID().slice(0, 12)}`;
  const assessedDate = d.assessedDate && /^\d{4}-\d{2}-\d{2}$/.test(d.assessedDate)
    ? d.assessedDate
    : new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO clinical_assessments (id, tenant_id, patient_id, assessment_type, title_ar, title_en, score_label, severity, summary_ar, summary_en, payload_json, assessed_by, assessed_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user!.tenantId,
    d.patientId,
    d.assessmentType,
    d.titleAr,
    d.titleEn,
    d.scoreLabel,
    d.severity,
    d.summaryAr,
    d.summaryEn,
    JSON.stringify(d.payload),
    req.user!.fullName,
    assessedDate
  );
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'clinical_assessment', id, `${d.assessmentType}:${d.patientId}`);
  res.status(201).json({ id, assessedDate });
});

app.delete('/api/assessments/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM clinical_assessments WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'DELETE', 'clinical_assessment', req.params.id, '');
  res.json({ ok: true });
});

// ---------- Phase B: 24-Hour Dietary Recalls & FFQ ----------
const recallSchema = z.object({
  patientId: z.string().min(1).max(80),
  recallDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  items: z.array(z.record(z.string(), z.unknown())).max(150).default([]),
  totals: z.record(z.string(), z.unknown()).default({}),
  targets: z.record(z.string(), z.unknown()).default({}),
  ffq: z.record(z.string(), z.string()).default({}),
  ffqScore: z.number().min(0).max(100).default(0),
  notes: z.string().max(1000).optional().default(''),
});

app.get('/api/recalls/:patientId', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT id, patient_id, recall_date, items_json, totals_json, targets_json, ffq_json, ffq_score, notes, created_by, created_at
    FROM dietary_recalls
    WHERE tenant_id = ? AND patient_id = ?
    ORDER BY recall_date DESC, created_at DESC
  `).all(req.user!.tenantId, req.params.patientId) as Array<Record<string, unknown>>;
  res.json(rows.map((r) => ({
    id: String(r.id),
    patientId: String(r.patient_id),
    recallDate: String(r.recall_date),
    items: JSON.parse(String(r.items_json || '[]')),
    totals: JSON.parse(String(r.totals_json || '{}')),
    targets: JSON.parse(String(r.targets_json || '{}')),
    ffq: JSON.parse(String(r.ffq_json || '{}')),
    ffqScore: Number(r.ffq_score || 0),
    notes: String(r.notes || ''),
    createdBy: String(r.created_by || ''),
    createdAt: String(r.created_at),
  })));
});

app.post('/api/recalls', requireAuth, (req, res) => {
  const parsed = recallSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid dietary recall payload' });
    return;
  }
  const d = parsed.data;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `rec_${crypto.randomUUID().slice(0, 12)}`;
  const recallDate = d.recallDate || new Date().toISOString().slice(0, 10);
  db.prepare(`
    INSERT INTO dietary_recalls (id, tenant_id, patient_id, recall_date, items_json, totals_json, targets_json, ffq_json, ffq_score, notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, req.user!.tenantId, d.patientId, recallDate,
    JSON.stringify(d.items), JSON.stringify(d.totals), JSON.stringify(d.targets), JSON.stringify(d.ffq),
    Math.round(d.ffqScore), d.notes, req.user!.fullName,
  );
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'dietary_recall', id, d.patientId);
  res.status(201).json({ id, recallDate });
});

app.delete('/api/recalls/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM dietary_recalls WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'DELETE', 'dietary_recall', req.params.id, '');
  res.json({ ok: true });
});

// ---------- Phase E: Bulk CSV Import for Labs & Foods ----------
const labImportRowSchema = z.object({
  testDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  panelName: z.string().min(1).max(80).default('General'),
  testName: z.string().min(1).max(160),
  value: z.number().finite(),
  unit: z.string().max(40).default(''),
  refLow: z.number().finite().nullable().optional(),
  refHigh: z.number().finite().nullable().optional(),
  notes: z.string().max(400).optional().default(''),
});

app.post('/api/labs/import', requireAuth, requirePermission('labs', 'create'), (req, res) => {
  const schema = z.object({
    patientId: z.string().min(1).max(80),
    rows: z.array(labImportRowSchema).min(1).max(200),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid lab import payload', details: parsed.error.flatten() });
    return;
  }
  const tid = req.user!.tenantId;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(parsed.data.patientId, tid);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const insert = db.prepare(`
    INSERT INTO laboratory_results (id, tenant_id, patient_id, test_date, panel_name, test_name, value, unit, ref_low, ref_high, flag, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const today = new Date().toISOString().slice(0, 10);
  let inserted = 0;
  for (const r of parsed.data.rows) {
    const low = r.refLow ?? null;
    const high = r.refHigh ?? null;
    let flag = 'normal';
    if (low !== null && r.value < low) flag = 'low';
    else if (high !== null && r.value > high) flag = 'high';
    insert.run(`lab_${crypto.randomUUID().slice(0, 10)}`, tid, parsed.data.patientId, r.testDate || today, r.panelName, r.testName, r.value, r.unit, low, high, flag, r.notes);
    inserted++;
  }
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'IMPORT', 'lab', parsed.data.patientId, `${inserted} rows`);
  res.status(201).json({ inserted });
});

const foodImportRowSchema = z.object({
  nameAr: z.string().min(1).max(160),
  nameEn: z.string().min(1).max(160),
  categoryId: z.string().max(60).optional().default('international'),
  exchangeGroup: z.enum(['milk', 'vegetable', 'fruit', 'starch', 'meat', 'fat', 'other']).optional().default('other'),
  servingSizeG: z.number().positive().max(2000).optional().default(100),
  calories: z.number().min(0).max(1500),
  protein: z.number().min(0).max(150).optional().default(0),
  carbs: z.number().min(0).max(150).optional().default(0),
  fat: z.number().min(0).max(150).optional().default(0),
  fiber: z.number().min(0).max(100).optional().default(0),
  sodium: z.number().min(0).max(50000).optional().default(0),
  potassium: z.number().min(0).max(20000).optional().default(0),
  calcium: z.number().min(0).max(10000).optional().default(0),
  iron: z.number().min(0).max(500).optional().default(0),
});

app.post('/api/foods/import', requireAuth, requirePermission('foods', 'create'), (req, res) => {
  const schema = z.object({ rows: z.array(foodImportRowSchema).min(1).max(200) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid food import payload', details: parsed.error.flatten() });
    return;
  }
  const tid = req.user!.tenantId;
  const insFood = db.prepare(`
    INSERT INTO foods (id, tenant_id, code, name_ar, name_en, category_id, exchange_group, serving_size_g, serving_label_en, serving_label_ar, edible_portion_pct, allergens_json, countries_json, budget_tier, meal_slots_json, source, source_ref, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 100, '[]', '["EG","SA","AE","INTL"]', 'medium', '["breakfast","lunch","dinner","snack"]', 'Clinic CSV Import', 'Bulk import', date('now'))
  `);
  const insNut = db.prepare(`
    INSERT INTO food_nutrients (food_id, calories, protein, carbs, fat, saturated_fat, fiber, sugar, sodium, potassium, calcium, iron)
    VALUES (?, ?, ?, ?, ?, 0, ?, 0, ?, ?, ?, ?)
  `);
  let inserted = 0;
  for (const f of parsed.data.rows) {
    const id = `food_c_${crypto.randomUUID().slice(0, 8)}`;
    const code = `CSV-${Math.floor(1000 + Math.random() * 8999)}`;
    insFood.run(id, tid, code, f.nameAr, f.nameEn, f.categoryId, f.exchangeGroup, f.servingSizeG, `${f.servingSizeG} g`, `${f.servingSizeG} جم`);
    insNut.run(id, f.calories, f.protein, f.carbs, f.fat, f.fiber, f.sodium, f.potassium, f.calcium, f.iron);
    inserted++;
  }
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'IMPORT', 'food', tid, `${inserted} rows`);
  res.status(201).json({ inserted });
});

// ---------- Phase F: Clinic Operations (Appointments, Packages, Receipts) ----------
const apptSchema = z.object({
  patientId: z.string().min(1).max(80),
  apptDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  apptTime: z.string().regex(/^\d{2}:\d{2}$/).default('10:00'),
  durationMin: z.number().int().min(10).max(240).default(30),
  visitType: z.enum(['initial', 'followup', 'inbody', 'online', 'review']).default('followup'),
  status: z.enum(['scheduled', 'completed', 'cancelled', 'no_show']).default('scheduled'),
  notes: z.string().max(400).optional().default(''),
});

app.get('/api/appointments', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT a.*, p.full_name as patient_name, p.patient_code
    FROM clinic_appointments a
    JOIN patients p ON p.id = a.patient_id
    WHERE a.tenant_id = ?
    ORDER BY a.appt_date DESC, a.appt_time ASC
    LIMIT 200
  `).all(req.user!.tenantId) as Array<Record<string, unknown>>;
  res.json(rows);
});

app.post('/api/appointments', requireAuth, (req, res) => {
  const parsed = apptSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid appointment payload' });
    return;
  }
  const d = parsed.data;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `apt_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO clinic_appointments (id, tenant_id, patient_id, appt_date, appt_time, duration_min, visit_type, status, notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user!.tenantId, d.patientId, d.apptDate, d.apptTime, d.durationMin, d.visitType, d.status, d.notes, req.user!.fullName);
  db.prepare(`UPDATE patients SET next_appointment = ? WHERE id = ? AND tenant_id = ? AND (? >= date('now'))`).run(d.apptDate, d.patientId, req.user!.tenantId, d.apptDate);
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'appointment', id, `${d.apptDate} ${d.apptTime}`);
  res.status(201).json({ id });
});

app.put('/api/appointments/:id', requireAuth, (req, res) => {
  const status = String(req.body?.status || '');
  if (!['scheduled', 'completed', 'cancelled', 'no_show'].includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  const r = db.prepare(`UPDATE clinic_appointments SET status = ? WHERE id = ? AND tenant_id = ?`).run(status, req.params.id, req.user!.tenantId);
  if (r.changes === 0) {
    res.status(404).json({ error: 'Appointment not found' });
    return;
  }
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'UPDATE', 'appointment', req.params.id, status);
  res.json({ ok: true });
});

app.delete('/api/appointments/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM clinic_appointments WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

const packageSchema = z.object({
  patientId: z.string().min(1).max(80),
  packageName: z.string().min(1).max(160),
  totalSessions: z.number().int().min(1).max(100),
  usedSessions: z.number().int().min(0).max(100).default(0),
  price: z.number().min(0).max(1000000).default(0),
  currency: z.string().min(1).max(10).default('EGP'),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  notes: z.string().max(400).optional().default(''),
});

app.get('/api/packages', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT pk.*, p.full_name as patient_name, p.patient_code
    FROM patient_packages pk
    JOIN patients p ON p.id = pk.patient_id
    WHERE pk.tenant_id = ?
    ORDER BY pk.created_at DESC
  `).all(req.user!.tenantId) as Array<Record<string, unknown>>;
  res.json(rows);
});

app.post('/api/packages', requireAuth, (req, res) => {
  const parsed = packageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid package payload' });
    return;
  }
  const d = parsed.data;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `pkg_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO patient_packages (id, tenant_id, patient_id, package_name, total_sessions, used_sessions, price, currency, start_date, expiry_date, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
  `).run(id, req.user!.tenantId, d.patientId, d.packageName, d.totalSessions, Math.min(d.usedSessions, d.totalSessions), d.price, d.currency, d.startDate || new Date().toISOString().slice(0, 10), d.expiryDate ?? null, d.notes);
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'package', id, d.packageName);
  res.status(201).json({ id });
});

app.put('/api/packages/:id/use-session', requireAuth, (req, res) => {
  const pkg = db.prepare(`SELECT id, total_sessions, used_sessions FROM patient_packages WHERE id = ? AND tenant_id = ?`).get(req.params.id, req.user!.tenantId) as { id: string; total_sessions: number; used_sessions: number } | undefined;
  if (!pkg) {
    res.status(404).json({ error: 'Package not found' });
    return;
  }
  const delta = Number(req.body?.delta ?? 1) < 0 ? -1 : 1;
  const next = Math.max(0, Math.min(pkg.total_sessions, pkg.used_sessions + delta));
  const status = next >= pkg.total_sessions ? 'completed' : 'active';
  db.prepare(`UPDATE patient_packages SET used_sessions = ?, status = ? WHERE id = ? AND tenant_id = ?`).run(next, status, pkg.id, req.user!.tenantId);
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'UPDATE', 'package', pkg.id, `${next}/${pkg.total_sessions}`);
  res.json({ ok: true, usedSessions: next, status });
});

app.delete('/api/packages/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM patient_packages WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

const receiptSchema = z.object({
  patientId: z.string().min(1).max(80),
  packageId: z.string().max(80).nullable().optional(),
  amount: z.number().min(0).max(1000000),
  currency: z.string().min(1).max(10).default('EGP'),
  paymentMethod: z.enum(['cash', 'card', 'transfer', 'insurance']).default('cash'),
  issuedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  description: z.string().max(400).optional().default(''),
});

app.get('/api/receipts', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT r.*, p.full_name as patient_name, p.patient_code, pk.package_name
    FROM clinic_receipts r
    JOIN patients p ON p.id = r.patient_id
    LEFT JOIN patient_packages pk ON pk.id = r.package_id
    WHERE r.tenant_id = ?
    ORDER BY r.issued_date DESC, r.created_at DESC
    LIMIT 200
  `).all(req.user!.tenantId) as Array<Record<string, unknown>>;
  res.json(rows);
});

app.post('/api/receipts', requireAuth, (req, res) => {
  const parsed = receiptSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid receipt payload' });
    return;
  }
  const d = parsed.data;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const countRow = db.prepare(`SELECT COUNT(*) as c FROM clinic_receipts WHERE tenant_id = ?`).get(req.user!.tenantId) as { c: number };
  const receiptNo = `RCP-${new Date().getFullYear()}-${String((countRow?.c || 0) + 1).padStart(4, '0')}`;
  const id = `rcp_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO clinic_receipts (id, tenant_id, patient_id, package_id, receipt_no, amount, currency, payment_method, issued_date, description, issued_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user!.tenantId, d.patientId, d.packageId ?? null, receiptNo, d.amount, d.currency, d.paymentMethod, d.issuedDate || new Date().toISOString().slice(0, 10), d.description, req.user!.fullName);
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'receipt', id, `${receiptNo}:${d.amount}`);
  res.status(201).json({ id, receiptNo });
});

app.delete('/api/receipts/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM clinic_receipts WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 1: Clinical Recipes Library CRUD ----------
const recipeSchema = z.object({
  nameAr: z.string().trim().min(1).max(160),
  nameEn: z.string().trim().min(1).max(160).optional().default(''),
  mealSlot: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).optional().default('lunch'),
  servings: z.number().int().min(1).max(50).optional().default(1),
  ingredients: z.array(z.object({
    foodCode: z.string().max(60).optional().default(''),
    nameAr: z.string().max(160),
    nameEn: z.string().max(160).optional().default(''),
    grams: z.number().min(0).max(5000),
    kcal: z.number().min(0).max(20000),
    protein: z.number().min(0).max(1000),
    carbs: z.number().min(0).max(2000),
    fat: z.number().min(0).max(1000),
    fiber: z.number().min(0).max(500).optional().default(0),
  })).max(60),
  instructions: z.string().max(2000).optional().default(''),
});

app.get('/api/recipes', requireAuth, (req, res) => {
  const rows = db.prepare(`SELECT * FROM clinical_recipes WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 300`).all(req.user!.tenantId) as Array<Record<string, unknown>>;
  res.json(rows.map((r) => ({
    id: String(r.id),
    nameAr: String(r.name_ar),
    nameEn: String(r.name_en || r.name_ar),
    mealSlot: String(r.meal_slot),
    servings: Number(r.servings || 1),
    ingredients: JSON.parse(String(r.ingredients_json || '[]')),
    kcalPerServing: Number(r.kcal_per_serving || 0),
    proteinPerServing: Number(r.protein_per_serving || 0),
    carbsPerServing: Number(r.carbs_per_serving || 0),
    fatPerServing: Number(r.fat_per_serving || 0),
    fiberPerServing: Number(r.fiber_per_serving || 0),
    instructions: String(r.instructions || ''),
    createdAt: String(r.created_at),
  })));
});

app.post('/api/recipes', requireAuth, (req, res) => {
  const parsed = recipeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid recipe payload' });
    return;
  }
  const d = parsed.data;
  const s = Math.max(1, d.servings);
  const tot = d.ingredients.reduce(
    (acc, it) => ({
      kcal: acc.kcal + it.kcal,
      protein: acc.protein + it.protein,
      carbs: acc.carbs + it.carbs,
      fat: acc.fat + it.fat,
      fiber: acc.fiber + (it.fiber || 0),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
  );
  const id = `rcp_food_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO clinical_recipes (id, tenant_id, name_ar, name_en, meal_slot, servings, ingredients_json, kcal_per_serving, protein_per_serving, carbs_per_serving, fat_per_serving, fiber_per_serving, instructions)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user!.tenantId,
    d.nameAr,
    d.nameEn || d.nameAr,
    d.mealSlot,
    s,
    JSON.stringify(d.ingredients),
    Math.round((tot.kcal / s) * 10) / 10,
    Math.round((tot.protein / s) * 10) / 10,
    Math.round((tot.carbs / s) * 10) / 10,
    Math.round((tot.fat / s) * 10) / 10,
    Math.round((tot.fiber / s) * 10) / 10,
    d.instructions,
  );
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'clinical_recipe', id, d.nameAr);
  res.status(201).json({ id });
});

app.delete('/api/recipes/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM clinical_recipes WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 1: 7-Day Rotating Weekly Meal Plans CRUD ----------
const weeklyPlanSlotItemSchema = z.object({
  uid: z.string().max(60),
  nameAr: z.string().max(180),
  nameEn: z.string().max(180).optional().default(''),
  kcal: z.number().min(0).max(10000),
  protein: z.number().min(0).max(500),
  carbs: z.number().min(0).max(1000),
  fat: z.number().min(0).max(500),
  fiber: z.number().min(0).max(200).optional().default(0),
});

const weeklyPlanSchema = z.object({
  patientId: z.string().nullable().optional(),
  title: z.string().trim().min(1).max(180),
  targetKcal: z.number().int().min(500).max(10000).optional().default(1800),
  days: z.array(z.object({
    dayIndex: z.number().int().min(0).max(6),
    breakfast: z.array(weeklyPlanSlotItemSchema).max(20),
    lunch: z.array(weeklyPlanSlotItemSchema).max(20),
    dinner: z.array(weeklyPlanSlotItemSchema).max(20),
    snack: z.array(weeklyPlanSlotItemSchema).max(20),
  })).length(7),
  notes: z.string().max(1500).optional().default(''),
});

app.get('/api/weekly-plans', requireAuth, (req, res) => {
  const patientId = typeof req.query.patientId === 'string' && req.query.patientId ? req.query.patientId : null;
  const rows = patientId
    ? db.prepare(`SELECT wp.*, p.full_name as patient_name FROM weekly_meal_plans wp LEFT JOIN patients p ON p.id = wp.patient_id WHERE wp.tenant_id = ? AND wp.patient_id = ? ORDER BY wp.created_at DESC LIMIT 50`).all(req.user!.tenantId, patientId)
    : db.prepare(`SELECT wp.*, p.full_name as patient_name FROM weekly_meal_plans wp LEFT JOIN patients p ON p.id = wp.patient_id WHERE wp.tenant_id = ? ORDER BY wp.created_at DESC LIMIT 100`).all(req.user!.tenantId);
  res.json((rows as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    patientId: r.patient_id ? String(r.patient_id) : null,
    patientName: r.patient_name ? String(r.patient_name) : null,
    title: String(r.title),
    targetKcal: Number(r.target_kcal || 1800),
    days: JSON.parse(String(r.days_json || '[]')),
    notes: String(r.notes || ''),
    createdBy: String(r.created_by || ''),
    createdAt: String(r.created_at),
  })));
});

app.post('/api/weekly-plans', requireAuth, (req, res) => {
  const parsed = weeklyPlanSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid weekly plan payload' });
    return;
  }
  const d = parsed.data;
  if (d.patientId) {
    const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
    if (!pt) {
      res.status(404).json({ error: 'Patient not found' });
      return;
    }
  }
  const id = `wmp_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO weekly_meal_plans (id, tenant_id, patient_id, title, target_kcal, days_json, notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user!.tenantId, d.patientId ?? null, d.title, d.targetKcal, JSON.stringify(d.days), d.notes, req.user!.fullName);
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'weekly_meal_plan', id, d.title);
  res.status(201).json({ id });
});

app.delete('/api/weekly-plans/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM weekly_meal_plans WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 3: Clinic Operations & Finance Alerts ----------
app.get('/api/clinic-alerts', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const tomorrow = new Date(now.getTime() + 86400000);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);
  const monthPrefix = todayStr.slice(0, 7);

  const todayAppointments = db.prepare(`
    SELECT a.id, a.appt_date, a.appt_time, a.visit_type, a.status, p.full_name as patient_name
    FROM clinic_appointments a
    JOIN patients p ON p.id = a.patient_id
    WHERE a.tenant_id = ? AND a.appt_date = ? AND a.status != 'cancelled'
    ORDER BY a.appt_time ASC
    LIMIT 20
  `).all(tenantId, todayStr) as Array<Record<string, unknown>>;

  const tomorrowAppointments = db.prepare(`
    SELECT a.id, a.appt_date, a.appt_time, a.visit_type, a.status, p.full_name as patient_name
    FROM clinic_appointments a
    JOIN patients p ON p.id = a.patient_id
    WHERE a.tenant_id = ? AND a.appt_date = ? AND a.status != 'cancelled'
    ORDER BY a.appt_time ASC
    LIMIT 20
  `).all(tenantId, tomorrowStr) as Array<Record<string, unknown>>;

  const lowPackages = db.prepare(`
    SELECT pk.id, pk.package_name, pk.total_sessions, pk.used_sessions,
           (pk.total_sessions - pk.used_sessions) as remaining_sessions,
           pk.expiry_date, p.full_name as patient_name
    FROM patient_packages pk
    JOIN patients p ON p.id = pk.patient_id
    WHERE pk.tenant_id = ? AND pk.status = 'active' AND (pk.total_sessions - pk.used_sessions) <= 2
    ORDER BY remaining_sessions ASC
    LIMIT 20
  `).all(tenantId) as Array<Record<string, unknown>>;

  const revRow = db.prepare(`
    SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count
    FROM clinic_receipts
    WHERE tenant_id = ? AND substr(issued_date, 1, 7) = ?
  `).get(tenantId, monthPrefix) as { total: number; count: number };

  const revByCurr = db.prepare(`
    SELECT currency, COALESCE(SUM(amount), 0) as total
    FROM clinic_receipts
    WHERE tenant_id = ? AND substr(issued_date, 1, 7) = ?
    GROUP BY currency
  `).all(tenantId, monthPrefix) as Array<{ currency: string; total: number }>;

  const unpaidPackages = db.prepare(`
    SELECT pk.id, pk.package_name, pk.price, pk.currency, p.full_name as patient_name,
           COALESCE((SELECT SUM(r.amount) FROM clinic_receipts r WHERE r.package_id = pk.id AND r.tenant_id = pk.tenant_id), 0) as paid_amount
    FROM patient_packages pk
    JOIN patients p ON p.id = pk.patient_id
    WHERE pk.tenant_id = ? AND pk.price > 0
  `).all(tenantId) as Array<{ id: string; package_name: string; price: number; currency: string; patient_name: string; paid_amount: number }>;

  const unpaidList = unpaidPackages
    .map((p) => ({
      id: p.id,
      packageName: p.package_name,
      patientName: p.patient_name,
      currency: p.currency,
      price: Number(p.price),
      paidAmount: Number(p.paid_amount),
      balanceDue: Math.round((Number(p.price) - Number(p.paid_amount)) * 100) / 100,
    }))
    .filter((p) => p.balanceDue > 0.01);

  const totalUnpaidBalance = Math.round(unpaidList.reduce((s, p) => s + p.balanceDue, 0) * 100) / 100;

  res.json({
    todayDate: todayStr,
    tomorrowDate: tomorrowStr,
    month: monthPrefix,
    todayAppointments,
    tomorrowAppointments,
    lowPackages,
    monthlyRevenue: Math.round(Number(revRow?.total || 0) * 100) / 100,
    monthlyReceiptsCount: Number(revRow?.count || 0),
    revenueByCurrency: revByCurr,
    unpaidPackages: unpaidList.slice(0, 15),
    unpaidPackagesCount: unpaidList.length,
    totalUnpaidBalance,
  });
});

// ---------- Phase 4: Detailed InBody / Body Composition Scans ----------
const inbodySchema = z.object({
  patientId: z.string().min(1),
  scanDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  weightKg: z.number().min(1).max(400),
  smmKg: z.number().min(0).max(200).nullable().optional(),
  bodyFatKg: z.number().min(0).max(250).nullable().optional(),
  bodyFatPct: z.number().min(0).max(80).nullable().optional(),
  visceralFatLevel: z.number().min(0).max(30).nullable().optional(),
  tbwL: z.number().min(0).max(150).nullable().optional(),
  ecwL: z.number().min(0).max(100).nullable().optional(),
  icwL: z.number().min(0).max(100).nullable().optional(),
  bmrKcal: z.number().min(0).max(8000).nullable().optional(),
  phaseAngle: z.number().min(0).max(20).nullable().optional(),
  notes: z.string().max(1500).optional().default(''),
});

app.get('/api/inbody/:patientId', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT * FROM inbody_measurements
    WHERE tenant_id = ? AND patient_id = ?
    ORDER BY scan_date ASC, created_at ASC
  `).all(req.user!.tenantId, req.params.patientId);
  res.json(rows);
});

app.post('/api/inbody', requireAuth, (req, res) => {
  const parsed = inbodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid InBody payload' });
    return;
  }
  const d = parsed.data;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `inb_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO inbody_measurements (id, tenant_id, patient_id, scan_date, weight_kg, smm_kg, body_fat_kg, body_fat_pct, visceral_fat_level, tbw_l, ecw_l, icw_l, bmr_kcal, phase_angle, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user!.tenantId,
    d.patientId,
    d.scanDate || new Date().toISOString().slice(0, 10),
    d.weightKg,
    d.smmKg ?? null,
    d.bodyFatKg ?? null,
    d.bodyFatPct ?? null,
    d.visceralFatLevel ?? null,
    d.tbwL ?? null,
    d.ecwL ?? null,
    d.icwL ?? null,
    d.bmrKcal ?? null,
    d.phaseAngle ?? null,
    d.notes,
  );
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'inbody_scan', id, `${d.patientId}:${d.weightKg}kg`);
  res.status(201).json({ id });
});

app.delete('/api/inbody/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM inbody_measurements WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 6: Pre-Visit Intake & Informed Consent Forms ----------
const intakeFormSchema = z.object({
  patientId: z.string().min(1),
  formDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  chiefGoal: z.string().max(1000).optional().default(''),
  mealPattern: z.string().max(1000).optional().default(''),
  waterLiters: z.number().min(0).max(15).optional().default(2),
  sleepHours: z.number().min(0).max(24).optional().default(7),
  stressLevel: z.number().int().min(1).max(10).optional().default(5),
  exerciseDays: z.number().int().min(0).max(7).optional().default(2),
  digestiveIssues: z.string().max(1000).optional().default(''),
  consentAgreed: z.boolean().optional().default(true),
  signerName: z.string().max(200).optional().default(''),
  guardianName: z.string().max(200).optional().default(''),
  notes: z.string().max(1500).optional().default(''),
});

app.get('/api/intake-forms/:patientId', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT * FROM intake_consent_forms
    WHERE tenant_id = ? AND patient_id = ?
    ORDER BY form_date DESC, created_at DESC
  `).all(req.user!.tenantId, req.params.patientId);
  res.json(rows);
});

app.post('/api/intake-forms', requireAuth, (req, res) => {
  const parsed = intakeFormSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid intake form payload' });
    return;
  }
  const d = parsed.data;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `intk_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO intake_consent_forms (id, tenant_id, patient_id, form_date, chief_goal, meal_pattern, water_liters, sleep_hours, stress_level, exercise_days, digestive_issues, consent_agreed, signer_name, guardian_name, notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user!.tenantId,
    d.patientId,
    d.formDate || new Date().toISOString().slice(0, 10),
    d.chiefGoal,
    d.mealPattern,
    d.waterLiters,
    d.sleepHours,
    d.stressLevel,
    d.exerciseDays,
    d.digestiveIssues,
    d.consentAgreed ? 1 : 0,
    d.signerName,
    d.guardianName,
    d.notes,
    req.user!.fullName,
  );
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'intake_form', id, d.patientId);
  res.status(201).json({ id });
});

app.delete('/api/intake-forms/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM intake_consent_forms WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 7: Clinical Outcomes Analytics ----------
app.get('/api/outcomes', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;

  const patients = db.prepare(`
    SELECT id, full_name, current_weight_kg, target_weight_kg, current_diseases, status
    FROM patients WHERE tenant_id = ?
  `).all(tenantId) as Array<{ id: string; full_name: string; current_weight_kg: number; target_weight_kg: number | null; current_diseases: string; status: string }>;

  const visits = db.prepare(`
    SELECT patient_id, visit_date, weight_kg, compliance_pct
    FROM patient_visits
    WHERE tenant_id = ?
    ORDER BY visit_date ASC, created_at ASC
  `).all(tenantId) as Array<{ patient_id: string; visit_date: string; weight_kg: number; compliance_pct: number | null }>;

  const visitsByPt = new Map<string, typeof visits>();
  let complianceSum = 0;
  let complianceCount = 0;
  for (const v of visits) {
    const arr = visitsByPt.get(v.patient_id) || [];
    arr.push(v);
    visitsByPt.set(v.patient_id, arr);
    if (v.compliance_pct != null && Number.isFinite(Number(v.compliance_pct))) {
      complianceSum += Number(v.compliance_pct);
      complianceCount++;
    }
  }

  let trackedCount = 0;
  let totalLossKg = 0;
  let totalTwlPct = 0;
  let achieved5Pct = 0;
  let achieved10Pct = 0;
  const distribution = {
    lossGe10: 0,
    loss5To10: 0,
    loss0To5: 0,
    gainedOrSame: 0,
  };

  const topImprovers: Array<{ patientId: string; fullName: string; startKg: number; latestKg: number; deltaKg: number; twlPct: number }> = [];

  for (const p of patients) {
    const pv = visitsByPt.get(p.id) || [];
    if (pv.length >= 2) {
      const startKg = Number(pv[0].weight_kg);
      const latestKg = Number(pv[pv.length - 1].weight_kg);
      if (startKg > 0) {
        const lossKg = startKg - latestKg;
        const twlPct = (lossKg / startKg) * 100;
        trackedCount++;
        totalLossKg += lossKg;
        totalTwlPct += twlPct;
        if (twlPct >= 5) achieved5Pct++;
        if (twlPct >= 10) achieved10Pct++;
        if (twlPct >= 10) distribution.lossGe10++;
        else if (twlPct >= 5) distribution.loss5To10++;
        else if (twlPct > 0.2) distribution.loss0To5++;
        else distribution.gainedOrSame++;
        topImprovers.push({
          patientId: p.id,
          fullName: p.full_name,
          startKg: Math.round(startKg * 10) / 10,
          latestKg: Math.round(latestKg * 10) / 10,
          deltaKg: Math.round((latestKg - startKg) * 10) / 10,
          twlPct: Math.round(twlPct * 10) / 10,
        });
      }
    }
  }
  topImprovers.sort((a, b) => b.twlPct - a.twlPct);

  // Lab improvements (HbA1c and LDL)
  const labs = db.prepare(`
    SELECT patient_id, test_name, test_date, value
    FROM laboratory_results
    WHERE tenant_id = ?
    ORDER BY test_date ASC, created_at ASC
  `).all(tenantId) as Array<{ patient_id: string; test_name: string; test_date: string; value: number }>;

  const labsByKey = new Map<string, number[]>();
  for (const l of labs) {
    const name = l.test_name.toLowerCase();
    let bucket: string | null = null;
    if (name.includes('hba1c') || name.includes('التراكمي') || name.includes('a1c')) bucket = 'hba1c';
    else if (name.includes('ldl')) bucket = 'ldl';
    if (!bucket) continue;
    const key = `${l.patient_id}::${bucket}`;
    const arr = labsByKey.get(key) || [];
    arr.push(Number(l.value));
    labsByKey.set(key, arr);
  }

  let hba1cTracked = 0;
  let hba1cImproved = 0;
  let hba1cDeltaSum = 0;
  let ldlTracked = 0;
  let ldlImproved = 0;
  let ldlDeltaSum = 0;

  for (const [key, vals] of labsByKey.entries()) {
    if (vals.length < 2) continue;
    const delta = vals[vals.length - 1] - vals[0];
    if (key.endsWith('::hba1c')) {
      hba1cTracked++;
      hba1cDeltaSum += delta;
      if (delta < 0) hba1cImproved++;
    } else if (key.endsWith('::ldl')) {
      ldlTracked++;
      ldlDeltaSum += delta;
      if (delta < 0) ldlImproved++;
    }
  }

  // Package completion rate
  const pkgs = db.prepare(`
    SELECT total_sessions, used_sessions, status FROM patient_packages WHERE tenant_id = ?
  `).all(tenantId) as Array<{ total_sessions: number; used_sessions: number; status: string }>;
  const totalSessions = pkgs.reduce((s, pk) => s + Number(pk.total_sessions || 0), 0);
  const usedSessions = pkgs.reduce((s, pk) => s + Number(pk.used_sessions || 0), 0);
  const packageCompletionRate = totalSessions > 0 ? Math.round((usedSessions / totalSessions) * 100) : 0;

  // Top clinical conditions
  const condCounts = new Map<string, number>();
  for (const p of patients) {
    const raw = (p.current_diseases || '').trim();
    if (!raw) continue;
    for (const part of raw.split(/[,;،\n]+/)) {
      const clean = part.trim();
      if (!clean || clean.length < 2) continue;
      condCounts.set(clean, (condCounts.get(clean) || 0) + 1);
    }
  }
  const topConditions = Array.from(condCounts.entries())
    .map(([condition, count]) => ({ condition, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  res.json({
    totalPatients: patients.length,
    activePatients: patients.filter((p) => p.status === 'active').length,
    trackedWeightPatients: trackedCount,
    avgWeightLossKg: trackedCount > 0 ? Math.round((totalLossKg / trackedCount) * 10) / 10 : 0,
    avgTwlPct: trackedCount > 0 ? Math.round((totalTwlPct / trackedCount) * 10) / 10 : 0,
    pctAchieved5Loss: trackedCount > 0 ? Math.round((achieved5Pct / trackedCount) * 100) : 0,
    pctAchieved10Loss: trackedCount > 0 ? Math.round((achieved10Pct / trackedCount) * 100) : 0,
    achieved5Count: achieved5Pct,
    weightDistribution: distribution,
    avgCompliancePct: complianceCount > 0 ? Math.round(complianceSum / complianceCount) : 0,
    hba1cTracked,
    hba1cImproved,
    avgHba1cDelta: hba1cTracked > 0 ? Math.round((hba1cDeltaSum / hba1cTracked) * 100) / 100 : 0,
    ldlTracked,
    ldlImproved,
    avgLdlDelta: ldlTracked > 0 ? Math.round((ldlDeltaSum / ldlTracked) * 10) / 10 : 0,
    packageCount: pkgs.length,
    packageCompletionRate,
    topConditions,
    topImprovers: topImprovers.slice(0, 6),
  });
});

// ---------- Phase 3: Physician Referral Letters CRUD ----------
const referralSchema = z.object({
  patientId: z.string().min(1),
  letterDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  specialtyAr: z.string().trim().min(1).max(120),
  specialtyEn: z.string().trim().max(120).optional().default(''),
  doctorName: z.string().max(160).optional().default(''),
  urgency: z.enum(['routine', 'soon', 'urgent']).optional().default('routine'),
  reason: z.string().max(1500).optional().default(''),
  summaryNotes: z.string().max(2500).optional().default(''),
});

app.get('/api/referrals/:patientId', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT * FROM referral_letters
    WHERE tenant_id = ? AND patient_id = ?
    ORDER BY letter_date DESC, created_at DESC
  `).all(req.user!.tenantId, req.params.patientId);
  res.json(rows);
});

app.post('/api/referrals', requireAuth, (req, res) => {
  const parsed = referralSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid referral payload' });
    return;
  }
  const d = parsed.data;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `ref_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO referral_letters (id, tenant_id, patient_id, letter_date, specialty_ar, specialty_en, doctor_name, urgency, reason, summary_notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user!.tenantId,
    d.patientId,
    d.letterDate || new Date().toISOString().slice(0, 10),
    d.specialtyAr,
    d.specialtyEn || d.specialtyAr,
    d.doctorName,
    d.urgency,
    d.reason,
    d.summaryNotes,
    req.user!.fullName,
  );
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'referral_letter', id, d.patientId);
  res.status(201).json({ id });
});

app.delete('/api/referrals/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM referral_letters WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 4: Clinic Expenses & Net Profit Ledger ----------
const expenseSchema = z.object({
  expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  category: z.enum(['rent', 'salaries', 'supplies', 'utilities', 'marketing', 'equipment', 'other']).optional().default('other'),
  title: z.string().trim().min(1).max(200),
  amount: z.number().positive().max(10000000),
  currency: z.string().trim().min(2).max(10).optional().default('EGP'),
  notes: z.string().max(1000).optional().default(''),
});

app.get('/api/expenses', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT * FROM clinic_expenses
    WHERE tenant_id = ?
    ORDER BY expense_date DESC, created_at DESC
    LIMIT 300
  `).all(req.user!.tenantId);
  res.json(rows);
});

app.post('/api/expenses', requireAuth, (req, res) => {
  const parsed = expenseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid expense payload' });
    return;
  }
  const d = parsed.data;
  const id = `exp_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO clinic_expenses (id, tenant_id, expense_date, category, title, amount, currency, notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user!.tenantId,
    d.expenseDate || new Date().toISOString().slice(0, 10),
    d.category,
    d.title,
    d.amount,
    d.currency,
    d.notes,
    req.user!.fullName,
  );
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'clinic_expense', id, `${d.title}:${d.amount}`);
  res.status(201).json({ id });
});

app.delete('/api/expenses/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM clinic_expenses WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

app.get('/api/finance/summary', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const month = typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
    ? req.query.month
    : new Date().toISOString().slice(0, 7);

  const revRows = db.prepare(`
    SELECT currency, COALESCE(SUM(amount), 0) as total
    FROM clinic_receipts
    WHERE tenant_id = ? AND substr(issued_date, 1, 7) = ?
    GROUP BY currency
  `).all(tenantId, month) as Array<{ currency: string; total: number }>;

  const expRows = db.prepare(`
    SELECT currency, COALESCE(SUM(amount), 0) as total
    FROM clinic_expenses
    WHERE tenant_id = ? AND substr(expense_date, 1, 7) = ?
    GROUP BY currency
  `).all(tenantId, month) as Array<{ currency: string; total: number }>;

  const expByCat = db.prepare(`
    SELECT category, COALESCE(SUM(amount), 0) as total
    FROM clinic_expenses
    WHERE tenant_id = ? AND substr(expense_date, 1, 7) = ?
    GROUP BY category
    ORDER BY total DESC
  `).all(tenantId, month) as Array<{ category: string; total: number }>;

  // 6-month trend
  const monthlyTrend: Array<{ month: string; revenue: number; expenses: number; profit: number }> = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mStr = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const r = db.prepare(`SELECT COALESCE(SUM(amount), 0) as t FROM clinic_receipts WHERE tenant_id = ? AND substr(issued_date, 1, 7) = ?`).get(tenantId, mStr) as { t: number };
    const e = db.prepare(`SELECT COALESCE(SUM(amount), 0) as t FROM clinic_expenses WHERE tenant_id = ? AND substr(expense_date, 1, 7) = ?`).get(tenantId, mStr) as { t: number };
    const rev = Math.round(Number(r?.t || 0) * 100) / 100;
    const exp = Math.round(Number(e?.t || 0) * 100) / 100;
    monthlyTrend.push({ month: mStr, revenue: rev, expenses: exp, profit: Math.round((rev - exp) * 100) / 100 });
  }

  const totalRevenue = Math.round(revRows.reduce((s, r) => s + Number(r.total || 0), 0) * 100) / 100;
  const totalExpenses = Math.round(expRows.reduce((s, r) => s + Number(r.total || 0), 0) * 100) / 100;

  res.json({
    month,
    totalRevenue,
    totalExpenses,
    netProfit: Math.round((totalRevenue - totalExpenses) * 100) / 100,
    revenueByCurrency: revRows,
    expensesByCurrency: expRows,
    expensesByCategory: expByCat,
    monthlyTrend,
  });
});

// ---------- Phase 5: Before/After Progress Photos Tracker ----------
const progressPhotoSchema = z.object({
  patientId: z.string().min(1),
  photoDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  weightKg: z.number().min(1).max(400).nullable().optional(),
  label: z.enum(['before', 'progress', 'after', 'side']).optional().default('progress'),
  imageDataUrl: z.string().min(30).max(2000000),
  notes: z.string().max(800).optional().default(''),
});

app.get('/api/progress-photos/:patientId', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT * FROM progress_photos
    WHERE tenant_id = ? AND patient_id = ?
    ORDER BY photo_date ASC, created_at ASC
  `).all(req.user!.tenantId, req.params.patientId);
  res.json(rows);
});

app.post('/api/progress-photos', requireAuth, (req, res) => {
  const parsed = progressPhotoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid photo payload or file too large' });
    return;
  }
  const d = parsed.data;
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d.imageDataUrl)) {
    res.status(400).json({ error: 'Only JPEG, PNG, or WebP images are allowed' });
    return;
  }
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `ph_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO progress_photos (id, tenant_id, patient_id, photo_date, weight_kg, label, image_data_url, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user!.tenantId,
    d.patientId,
    d.photoDate || new Date().toISOString().slice(0, 10),
    d.weightKg ?? null,
    d.label,
    d.imageDataUrl,
    d.notes,
  );
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'progress_photo', id, d.patientId);
  res.status(201).json({ id });
});

app.delete('/api/progress-photos/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM progress_photos WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 6: Reusable Therapeutic Diet Templates CRUD ----------
const dietTemplateSchema = z.object({
  nameAr: z.string().trim().min(1).max(160),
  nameEn: z.string().trim().max(160).optional().default(''),
  conditionTag: z.string().max(60).optional().default('general'),
  targetKcal: z.number().int().min(500).max(8000).optional().default(1600),
  days: z.array(z.object({
    dayIndex: z.number().int().min(0).max(6),
    breakfast: z.array(weeklyPlanSlotItemSchema).max(20),
    lunch: z.array(weeklyPlanSlotItemSchema).max(20),
    dinner: z.array(weeklyPlanSlotItemSchema).max(20),
    snack: z.array(weeklyPlanSlotItemSchema).max(20),
  })).length(7),
  notes: z.string().max(1500).optional().default(''),
});

app.get('/api/diet-templates', requireAuth, (req, res) => {
  const rows = db.prepare(`SELECT * FROM diet_templates WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 100`).all(req.user!.tenantId) as Array<Record<string, unknown>>;
  res.json(rows.map((r) => ({
    id: String(r.id),
    nameAr: String(r.name_ar),
    nameEn: String(r.name_en || r.name_ar),
    conditionTag: String(r.condition_tag || 'general'),
    targetKcal: Number(r.target_kcal || 1600),
    days: JSON.parse(String(r.days_json || '[]')),
    notes: String(r.notes || ''),
    createdAt: String(r.created_at),
  })));
});

app.post('/api/diet-templates', requireAuth, (req, res) => {
  const parsed = dietTemplateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid diet template payload' });
    return;
  }
  const d = parsed.data;
  const id = `dtpl_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO diet_templates (id, tenant_id, name_ar, name_en, condition_tag, target_kcal, days_json, notes, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user!.tenantId,
    d.nameAr,
    d.nameEn || d.nameAr,
    d.conditionTag,
    d.targetKcal,
    JSON.stringify(d.days),
    d.notes,
    req.user!.fullName,
  );
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'diet_template', id, d.nameAr);
  res.status(201).json({ id });
});

app.delete('/api/diet-templates/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM diet_templates WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 7: Inactive Patient Recall Task Queue ----------
const recallUpdateSchema = z.object({
  patientId: z.string().min(1),
  taskType: z.enum(['inactive_visit', 'overdue_labs', 'low_package']),
  status: z.enum(['pending', 'contacted', 'booked', 'snoozed']),
  note: z.string().max(600).optional().default(''),
});

app.get('/api/recall-queue', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const todayMs = Date.now();
  const daysSince = (iso: string | null) => {
    if (!iso) return null;
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return null;
    return Math.max(0, Math.floor((todayMs - ms) / 86400000));
  };

  const patients = db.prepare(`
    SELECT p.id, p.patient_code, p.full_name, p.created_at, p.next_appointment,
           (SELECT MAX(v.visit_date) FROM patient_visits v WHERE v.patient_id = p.id AND v.tenant_id = p.tenant_id) as last_visit_date,
           (SELECT MAX(l.test_date) FROM laboratory_results l WHERE l.patient_id = p.id AND l.tenant_id = p.tenant_id) as last_lab_date,
           (SELECT MIN(pk.total_sessions - pk.used_sessions) FROM patient_packages pk WHERE pk.patient_id = p.id AND pk.tenant_id = p.tenant_id AND pk.status = 'active') as min_remaining_sessions
    FROM patients p
    WHERE p.tenant_id = ? AND p.status = 'active'
  `).all(tenantId) as Array<{
    id: string;
    patient_code: string;
    full_name: string;
    created_at: string;
    next_appointment: string | null;
    last_visit_date: string | null;
    last_lab_date: string | null;
    min_remaining_sessions: number | null;
  }>;

  const taskRows = db.prepare(`SELECT patient_id, task_type, status, note, updated_at FROM recall_tasks WHERE tenant_id = ?`).all(tenantId) as Array<{
    patient_id: string;
    task_type: string;
    status: string;
    note: string;
    updated_at: string;
  }>;
  const taskMap = new Map(taskRows.map((t) => [`${t.patient_id}::${t.task_type}`, t]));

  const items: Array<{
    patientId: string;
    patientCode: string;
    fullName: string;
    taskType: 'inactive_visit' | 'overdue_labs' | 'low_package';
    reasonDate: string | null;
    daysAgo: number | null;
    remainingSessions: number | null;
    status: 'pending' | 'contacted' | 'booked' | 'snoozed';
    note: string;
  }> = [];

  for (const p of patients) {
    const vDays = daysSince(p.last_visit_date || p.created_at);
    if (vDays != null && vDays >= 30) {
      const saved = taskMap.get(`${p.id}::inactive_visit`);
      items.push({
        patientId: p.id,
        patientCode: p.patient_code,
        fullName: p.full_name,
        taskType: 'inactive_visit',
        reasonDate: p.last_visit_date || p.created_at.slice(0, 10),
        daysAgo: vDays,
        remainingSessions: null,
        status: (saved?.status as 'pending' | 'contacted' | 'booked' | 'snoozed') || 'pending',
        note: saved?.note || '',
      });
    }

    const lDays = daysSince(p.last_lab_date);
    if (lDays != null && lDays >= 90) {
      const saved = taskMap.get(`${p.id}::overdue_labs`);
      items.push({
        patientId: p.id,
        patientCode: p.patient_code,
        fullName: p.full_name,
        taskType: 'overdue_labs',
        reasonDate: p.last_lab_date,
        daysAgo: lDays,
        remainingSessions: null,
        status: (saved?.status as 'pending' | 'contacted' | 'booked' | 'snoozed') || 'pending',
        note: saved?.note || '',
      });
    }

    if (p.min_remaining_sessions != null && p.min_remaining_sessions <= 2) {
      const saved = taskMap.get(`${p.id}::low_package`);
      items.push({
        patientId: p.id,
        patientCode: p.patient_code,
        fullName: p.full_name,
        taskType: 'low_package',
        reasonDate: null,
        daysAgo: null,
        remainingSessions: p.min_remaining_sessions,
        status: (saved?.status as 'pending' | 'contacted' | 'booked' | 'snoozed') || 'pending',
        note: saved?.note || '',
      });
    }
  }

  res.json(items);
});

app.put('/api/recall-queue', requireAuth, (req, res) => {
  const parsed = recallUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid recall task payload' });
    return;
  }
  const d = parsed.data;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `rcl_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO recall_tasks (id, tenant_id, patient_id, task_type, status, note, updated_by, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(tenant_id, patient_id, task_type)
    DO UPDATE SET status = excluded.status, note = excluded.note, updated_by = excluded.updated_by, updated_at = datetime('now')
  `).run(id, req.user!.tenantId, d.patientId, d.taskType, d.status, d.note, req.user!.fullName);
  res.json({ ok: true });
});

// ---------- Phase 2: GLP-1 Medication Nutrition & Side-Effect Logs ----------
const glp1Schema = z.object({
  patientId: z.string().min(1),
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  medication: z.string().trim().min(1).max(80),
  doseMg: z.number().min(0).max(50),
  weightKg: z.number().min(1).max(400).nullable().optional(),
  nausea: z.number().int().min(0).max(3).optional().default(0),
  constipation: z.number().int().min(0).max(3).optional().default(0),
  reflux: z.number().int().min(0).max(3).optional().default(0),
  lowAppetite: z.number().int().min(0).max(3).optional().default(0),
  fatigue: z.number().int().min(0).max(3).optional().default(0),
  proteinGTarget: z.number().min(0).max(400).nullable().optional(),
  waterL: z.number().min(0).max(15).nullable().optional(),
  notes: z.string().max(1500).optional().default(''),
});

app.get('/api/glp1/:patientId', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT * FROM glp1_logs
    WHERE tenant_id = ? AND patient_id = ?
    ORDER BY log_date DESC, created_at DESC
  `).all(req.user!.tenantId, req.params.patientId);
  res.json(rows);
});

app.post('/api/glp1', requireAuth, (req, res) => {
  const parsed = glp1Schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid GLP-1 log payload' });
    return;
  }
  const d = parsed.data;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `glp_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO glp1_logs (id, tenant_id, patient_id, log_date, medication, dose_mg, weight_kg, nausea, constipation, reflux, low_appetite, fatigue, protein_g_target, water_l, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, req.user!.tenantId, d.patientId, d.logDate || new Date().toISOString().slice(0, 10),
    d.medication, d.doseMg, d.weightKg ?? null, d.nausea, d.constipation, d.reflux,
    d.lowAppetite, d.fatigue, d.proteinGTarget ?? null, d.waterL ?? null, d.notes,
  );
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'glp1_log', id, `${d.medication}:${d.doseMg}mg`);
  res.status(201).json({ id });
});

app.delete('/api/glp1/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM glp1_logs WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 3: Clinic Supplement & Product Inventory ----------
const inventorySchema = z.object({
  sku: z.string().max(60).optional().default(''),
  itemName: z.string().trim().min(1).max(160),
  category: z.enum(['supplement', 'protein', 'snack', 'device', 'other']).optional().default('supplement'),
  quantity: z.number().int().min(0).max(100000),
  reorderLevel: z.number().int().min(0).max(10000).optional().default(5),
  unitCost: z.number().min(0).max(1000000).optional().default(0),
  salePrice: z.number().min(0).max(1000000).optional().default(0),
  currency: z.string().trim().min(2).max(10).optional().default('EGP'),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  notes: z.string().max(1000).optional().default(''),
});

app.get('/api/inventory', requireAuth, (req, res) => {
  const rows = db.prepare(`SELECT * FROM clinic_inventory WHERE tenant_id = ? ORDER BY item_name ASC`).all(req.user!.tenantId);
  res.json(rows);
});

app.post('/api/inventory', requireAuth, (req, res) => {
  const parsed = inventorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid inventory payload' });
    return;
  }
  const d = parsed.data;
  const id = `inv_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO clinic_inventory (id, tenant_id, sku, item_name, category, quantity, reorder_level, unit_cost, sale_price, currency, expiry_date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user!.tenantId, d.sku, d.itemName, d.category, d.quantity, d.reorderLevel, d.unitCost, d.salePrice, d.currency, d.expiryDate ?? null, d.notes);
  writeAuditLog(req.user!.tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'inventory', id, d.itemName);
  res.status(201).json({ id });
});

app.put('/api/inventory/:id/adjust', requireAuth, (req, res) => {
  const delta = Number(req.body?.delta);
  if (!Number.isFinite(delta) || Math.abs(delta) > 1000) {
    res.status(400).json({ error: 'Invalid adjustment delta' });
    return;
  }
  db.prepare(`
    UPDATE clinic_inventory
    SET quantity = MAX(0, quantity + ?), updated_at = datetime('now')
    WHERE id = ? AND tenant_id = ?
  `).run(Math.trunc(delta), req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

app.delete('/api/inventory/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM clinic_inventory WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 4: Daily Symptom, Water, Sleep & Habit Diary ----------
const symptomDiarySchema = z.object({
  patientId: z.string().min(1),
  entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  waterL: z.number().min(0).max(15).optional().default(2),
  sleepHours: z.number().min(0).max(24).optional().default(7),
  energyLevel: z.number().int().min(1).max(5).optional().default(3),
  bloating: z.number().int().min(0).max(3).optional().default(0),
  headache: z.number().int().min(0).max(3).optional().default(0),
  bowelStatus: z.enum(['normal', 'constipated', 'loose', 'irregular']).optional().default('normal'),
  suspectedFoods: z.string().max(400).optional().default(''),
  notes: z.string().max(1000).optional().default(''),
});

app.get('/api/symptom-diary/:patientId', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT * FROM symptom_diary
    WHERE tenant_id = ? AND patient_id = ?
    ORDER BY entry_date DESC, created_at DESC
    LIMIT 120
  `).all(req.user!.tenantId, req.params.patientId);
  res.json(rows);
});

app.post('/api/symptom-diary', requireAuth, (req, res) => {
  const parsed = symptomDiarySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid symptom diary payload' });
    return;
  }
  const d = parsed.data;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, req.user!.tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `sym_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO symptom_diary (id, tenant_id, patient_id, entry_date, water_l, sleep_hours, energy_level, bloating, headache, bowel_status, suspected_foods, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user!.tenantId, d.patientId, d.entryDate || new Date().toISOString().slice(0, 10), d.waterL, d.sleepHours, d.energyLevel, d.bloating, d.headache, d.bowelStatus, d.suspectedFoods, d.notes);
  res.status(201).json({ id });
});

app.delete('/api/symptom-diary/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM symptom_diary WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 5: Clinician Commission Calculator ----------
app.get('/api/commissions', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const month = typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
    ? req.query.month
    : new Date().toISOString().slice(0, 7);

  const revenueRows = db.prepare(`
    SELECT COALESCE(NULLIF(TRIM(issued_by), ''), 'Clinic') as staff_name,
           currency,
           COUNT(*) as receipts_count,
           COALESCE(SUM(amount), 0) as total_revenue
    FROM clinic_receipts
    WHERE tenant_id = ? AND substr(issued_date, 1, 7) = ?
    GROUP BY staff_name, currency
    ORDER BY total_revenue DESC
  `).all(tenantId, month) as Array<{ staff_name: string; currency: string; receipts_count: number; total_revenue: number }>;

  const rateRows = db.prepare(`SELECT staff_name, commission_pct FROM staff_commission_rates WHERE tenant_id = ?`).all(tenantId) as Array<{ staff_name: string; commission_pct: number }>;
  const rateMap = new Map(rateRows.map((r) => [r.staff_name, Number(r.commission_pct)]));

  const result = revenueRows.map((r) => {
    const pct = rateMap.has(r.staff_name) ? rateMap.get(r.staff_name)! : 20;
    const rev = Math.round(Number(r.total_revenue) * 100) / 100;
    return {
      staffName: r.staff_name,
      currency: r.currency,
      receiptsCount: Number(r.receipts_count),
      totalRevenue: rev,
      commissionPct: pct,
      commissionAmount: Math.round(((rev * pct) / 100) * 100) / 100,
    };
  });

  res.json({ month, rows: result });
});

app.put('/api/commissions/rate', requireAuth, (req, res) => {
  const staffName = String(req.body?.staffName || '').trim().slice(0, 160);
  const pct = Number(req.body?.commissionPct);
  if (!staffName || !Number.isFinite(pct) || pct < 0 || pct > 100) {
    res.status(400).json({ error: 'Invalid commission rate payload' });
    return;
  }
  const id = `cmr_${crypto.randomUUID().slice(0, 10)}`;
  db.prepare(`
    INSERT INTO staff_commission_rates (id, tenant_id, staff_name, commission_pct, updated_at)
    VALUES (?, ?, ?, ?, datetime('now'))
    ON CONFLICT(tenant_id, staff_name)
    DO UPDATE SET commission_pct = excluded.commission_pct, updated_at = datetime('now')
  `).run(id, req.user!.tenantId, staffName, pct);
  res.json({ ok: true });
});

// ---------- Phase 6: Single-Patient Full Export & Import Bundle ----------
app.get('/api/patients/:id/export', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const pid = req.params.id;
  const patient = db.prepare(`SELECT * FROM patients WHERE id = ? AND tenant_id = ?`).get(pid, tenantId);
  if (!patient) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const visits = db.prepare(`SELECT * FROM patient_visits WHERE patient_id = ? AND tenant_id = ? ORDER BY visit_date ASC`).all(pid, tenantId);
  const labs = db.prepare(`SELECT * FROM laboratory_results WHERE patient_id = ? AND tenant_id = ? ORDER BY test_date ASC`).all(pid, tenantId);
  const medications = db.prepare(`SELECT * FROM medications WHERE patient_id = ? AND tenant_id = ?`).all(pid, tenantId);
  const inbody = db.prepare(`SELECT * FROM inbody_measurements WHERE patient_id = ? AND tenant_id = ? ORDER BY scan_date ASC`).all(pid, tenantId);
  const glp1 = db.prepare(`SELECT * FROM glp1_logs WHERE patient_id = ? AND tenant_id = ? ORDER BY log_date ASC`).all(pid, tenantId);
  const diary = db.prepare(`SELECT * FROM symptom_diary WHERE patient_id = ? AND tenant_id = ? ORDER BY entry_date ASC`).all(pid, tenantId);

  writeAuditLog(tenantId, req.user!.id, req.user!.fullName, 'EXPORT', 'patient_bundle', pid, 'json');
  res.json({
    format: 'mdcp-patient-bundle-v1',
    exportedAt: new Date().toISOString(),
    patient,
    visits,
    labs,
    medications,
    inbody,
    glp1,
    diary,
  });
});

app.post('/api/patients/import', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const gate = checkCanAddPatient(tenantId);
  if (!gate.allowed) {
    res.status(403).json({ error: gate.error, code: 'PATIENT_LIMIT_REACHED', license: gate.status });
    return;
  }
  const bundle = req.body;
  if (!bundle || bundle.format !== 'mdcp-patient-bundle-v1' || !bundle.patient?.full_name) {
    res.status(400).json({ error: 'Invalid patient bundle format' });
    return;
  }
  const src = bundle.patient as Record<string, unknown>;
  const newId = `pt_${crypto.randomUUID().slice(0, 10)}`;
  const code = `IMP-${Date.now().toString(36).toUpperCase()}`;
  const gender = src.gender === 'female' ? 'female' : 'male';
  db.prepare(`
    INSERT INTO patients (
      id, tenant_id, patient_code, full_name, gender, dob, height_cm, current_weight_kg,
      target_weight_kg, waist_cm, hip_cm, neck_cm, medical_history, current_diseases,
      medications_summary, food_allergies, food_intolerances, dietary_preferences,
      activity_level, occupation, sleep_pattern, smoking_status, previous_diets,
      is_pregnant, is_lactating, is_critically_ill, has_eating_disorder, status, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
  `).run(
    newId, tenantId, code, String(src.full_name).slice(0, 180), gender,
    String(src.dob || '1990-01-01').slice(0, 10),
    Number(src.height_cm) || 170, Number(src.current_weight_kg) || 70,
    src.target_weight_kg != null ? Number(src.target_weight_kg) : null,
    src.waist_cm != null ? Number(src.waist_cm) : null,
    src.hip_cm != null ? Number(src.hip_cm) : null,
    src.neck_cm != null ? Number(src.neck_cm) : null,
    String(src.medical_history || ''), String(src.current_diseases || ''),
    String(src.medications_summary || ''), String(src.food_allergies || ''),
    String(src.food_intolerances || ''), String(src.dietary_preferences || ''),
    String(src.activity_level || 'sedentary'), String(src.occupation || ''),
    String(src.sleep_pattern || ''), String(src.smoking_status || 'non_smoker'),
    String(src.previous_diets || ''),
    src.is_pregnant ? 1 : 0, src.is_lactating ? 1 : 0, src.is_critically_ill ? 1 : 0, src.has_eating_disorder ? 1 : 0,
    req.user!.id,
  );

  let importedVisits = 0;
  if (Array.isArray(bundle.visits)) {
    for (const v of bundle.visits.slice(0, 200)) {
      db.prepare(`
        INSERT INTO patient_visits (id, tenant_id, patient_id, visit_date, weight_kg, bmi, waist_cm, body_fat_pct, target_kcal, compliance_pct, feedback, clinical_notes, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `vis_${crypto.randomUUID().slice(0, 10)}`, tenantId, newId,
        String(v.visit_date || new Date().toISOString().slice(0, 10)).slice(0, 10),
        Number(v.weight_kg) || 0, v.bmi != null ? Number(v.bmi) : null,
        v.waist_cm != null ? Number(v.waist_cm) : null, v.body_fat_pct != null ? Number(v.body_fat_pct) : null,
        v.target_kcal != null ? Number(v.target_kcal) : null, Number(v.compliance_pct) || 80,
        String(v.feedback || ''), String(v.clinical_notes || ''), req.user!.id,
      );
      importedVisits++;
    }
  }

  let importedLabs = 0;
  if (Array.isArray(bundle.labs)) {
    for (const l of bundle.labs.slice(0, 300)) {
      db.prepare(`
        INSERT INTO laboratory_results (id, tenant_id, patient_id, test_date, panel_name, test_name, value, unit, ref_low, ref_high, flag, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `lab_${crypto.randomUUID().slice(0, 10)}`, tenantId, newId,
        String(l.test_date || new Date().toISOString().slice(0, 10)).slice(0, 10),
        String(l.panel_name || 'General'), String(l.test_name || 'Test'),
        Number(l.value) || 0, String(l.unit || ''),
        l.ref_low != null ? Number(l.ref_low) : null, l.ref_high != null ? Number(l.ref_high) : null,
        String(l.flag || 'normal'), String(l.notes || ''),
      );
      importedLabs++;
    }
  }

  let importedInbody = 0;
  if (Array.isArray(bundle.inbody)) {
    for (const b of bundle.inbody.slice(0, 200)) {
      db.prepare(`
        INSERT INTO inbody_measurements (id, tenant_id, patient_id, scan_date, weight_kg, smm_kg, body_fat_kg, body_fat_pct, visceral_fat_level, tbw_l, ecw_l, icw_l, bmr_kcal, phase_angle, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `inb_${crypto.randomUUID().slice(0, 10)}`, tenantId, newId,
        String(b.scan_date || new Date().toISOString().slice(0, 10)).slice(0, 10),
        Number(b.weight_kg) || 0, b.smm_kg ?? null, b.body_fat_kg ?? null, b.body_fat_pct ?? null,
        b.visceral_fat_level ?? null, b.tbw_l ?? null, b.ecw_l ?? null, b.icw_l ?? null,
        b.bmr_kcal ?? null, b.phase_angle ?? null, String(b.notes || ''),
      );
      importedInbody++;
    }
  }

  writeAuditLog(tenantId, req.user!.id, req.user!.fullName, 'IMPORT', 'patient_bundle', newId, `${code}:${importedVisits}v/${importedLabs}l`);
  res.status(201).json({ id: newId, patientCode: code, importedVisits, importedLabs, importedInbody });
});

// ---------- Final Phase: Monthly Clinic Closing Report ----------
app.get('/api/monthly-closing', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const month = typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
    ? req.query.month
    : new Date().toISOString().slice(0, 7);

  const revenueByCurrency = db.prepare(`
    SELECT currency, COUNT(*) as count, COALESCE(SUM(amount), 0) as total
    FROM clinic_receipts
    WHERE tenant_id = ? AND substr(issued_date, 1, 7) = ?
    GROUP BY currency
    ORDER BY total DESC
  `).all(tenantId, month) as Array<{ currency: string; count: number; total: number }>;

  const expensesByCurrency = db.prepare(`
    SELECT currency, COUNT(*) as count, COALESCE(SUM(amount), 0) as total
    FROM clinic_expenses
    WHERE tenant_id = ? AND substr(expense_date, 1, 7) = ?
    GROUP BY currency
    ORDER BY total DESC
  `).all(tenantId, month) as Array<{ currency: string; count: number; total: number }>;

  const totalRevenue = Math.round(revenueByCurrency.reduce((s, r) => s + Number(r.total || 0), 0) * 100) / 100;
  const totalExpenses = Math.round(expensesByCurrency.reduce((s, r) => s + Number(r.total || 0), 0) * 100) / 100;
  const netProfit = Math.round((totalRevenue - totalExpenses) * 100) / 100;

  const newPatientsRow = db.prepare(`
    SELECT COUNT(*) as c FROM patients WHERE tenant_id = ? AND substr(created_at, 1, 7) = ?
  `).get(tenantId, month) as { c: number };

  const visitsRow = db.prepare(`
    SELECT COUNT(*) as c, AVG(CASE WHEN compliance_pct IS NOT NULL THEN compliance_pct END) as avg_comp
    FROM patient_visits
    WHERE tenant_id = ? AND substr(visit_date, 1, 7) = ?
  `).get(tenantId, month) as { c: number; avg_comp: number | null };

  const labsRow = db.prepare(`
    SELECT COUNT(*) as c FROM laboratory_results WHERE tenant_id = ? AND substr(test_date, 1, 7) = ?
  `).get(tenantId, month) as { c: number };

  const staffRev = db.prepare(`
    SELECT COALESCE(NULLIF(TRIM(issued_by), ''), 'Clinic') as staff_name,
           currency,
           COUNT(*) as receipts_count,
           COALESCE(SUM(amount), 0) as total_revenue
    FROM clinic_receipts
    WHERE tenant_id = ? AND substr(issued_date, 1, 7) = ?
    GROUP BY staff_name, currency
    ORDER BY total_revenue DESC
  `).all(tenantId, month) as Array<{ staff_name: string; currency: string; receipts_count: number; total_revenue: number }>;

  const rateRows = db.prepare(`SELECT staff_name, commission_pct FROM staff_commission_rates WHERE tenant_id = ?`).all(tenantId) as Array<{ staff_name: string; commission_pct: number }>;
  const rateMap = new Map(rateRows.map((r) => [r.staff_name, Number(r.commission_pct)]));

  const commissions = staffRev.map((r) => {
    const pct = rateMap.has(r.staff_name) ? rateMap.get(r.staff_name)! : 20;
    const rev = Math.round(Number(r.total_revenue) * 100) / 100;
    return {
      staffName: r.staff_name,
      currency: r.currency,
      receiptsCount: Number(r.receipts_count),
      totalRevenue: rev,
      commissionPct: pct,
      commissionAmount: Math.round(((rev * pct) / 100) * 100) / 100,
    };
  });

  const condRows = db.prepare(`
    SELECT current_diseases FROM patients WHERE tenant_id = ? AND TRIM(COALESCE(current_diseases, '')) != ''
  `).all(tenantId) as Array<{ current_diseases: string }>;

  const condCounts = new Map<string, number>();
  for (const row of condRows) {
    const parts = String(row.current_diseases || '').split(/[,،;/]+/).map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
      condCounts.set(part, (condCounts.get(part) || 0) + 1);
    }
  }
  const topConditions = Array.from(condCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([condition, count]) => ({ condition, count }));

  res.json({
    month,
    totalRevenue,
    totalExpenses,
    netProfit,
    revenueByCurrency: revenueByCurrency.map((r) => ({ currency: r.currency, count: Number(r.count), total: Math.round(Number(r.total) * 100) / 100 })),
    expensesByCurrency: expensesByCurrency.map((r) => ({ currency: r.currency, count: Number(r.count), total: Math.round(Number(r.total) * 100) / 100 })),
    newPatients: Number(newPatientsRow?.c || 0),
    visitsCount: Number(visitsRow?.c || 0),
    labsCount: Number(labsRow?.c || 0),
    avgCompliancePct: visitsRow?.avg_comp != null ? Math.round(Number(visitsRow.avg_comp) * 10) / 10 : null,
    commissions,
    topConditions,
  });
});

// ---------- Phase 1 (New Batch): Patient Follow-up Packages & Subscriptions ----------
const packageCreateSchema = z.object({
  patientId: z.string().min(1).max(100),
  packageName: z.string().min(1).max(160),
  totalSessions: z.number().int().min(1).max(200),
  price: z.number().min(0).max(1000000),
  currency: z.string().min(1).max(12).optional().default('EGP'),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(1000).optional().default(''),
});

app.get('/api/packages', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const patientId = typeof req.query.patientId === 'string' ? req.query.patientId.trim() : '';
  const rows = patientId
    ? db.prepare(`
        SELECT p.*, pt.full_name as patient_name
        FROM patient_packages p
        LEFT JOIN patients pt ON pt.id = p.patient_id AND pt.tenant_id = p.tenant_id
        WHERE p.tenant_id = ? AND p.patient_id = ?
        ORDER BY p.created_at DESC
      `).all(tenantId, patientId)
    : db.prepare(`
        SELECT p.*, pt.full_name as patient_name
        FROM patient_packages p
        LEFT JOIN patients pt ON pt.id = p.patient_id AND pt.tenant_id = p.tenant_id
        WHERE p.tenant_id = ?
        ORDER BY p.created_at DESC
        LIMIT 300
      `).all(tenantId);

  res.json((rows as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    patientId: String(r.patient_id),
    patientName: String(r.patient_name || ''),
    packageName: String(r.package_name),
    totalSessions: Number(r.total_sessions || 0),
    usedSessions: Number(r.used_sessions || 0),
    remainingSessions: Math.max(0, Number(r.total_sessions || 0) - Number(r.used_sessions || 0)),
    price: Number(r.price || 0),
    currency: String(r.currency || 'EGP'),
    startDate: String(r.start_date),
    expiryDate: String(r.expiry_date),
    status: String(r.status),
    notes: String(r.notes || ''),
  })));
});

app.post('/api/packages', requireAuth, (req, res) => {
  const parsed = packageCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid package data' });
    return;
  }
  const tenantId = req.user!.tenantId;
  const d = parsed.data;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `pkg_${crypto.randomUUID().slice(0, 12)}`;
  db.prepare(`
    INSERT INTO patient_packages (id, tenant_id, patient_id, package_name, total_sessions, used_sessions, price, currency, start_date, expiry_date, status, notes)
    VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 'active', ?)
  `).run(id, tenantId, d.patientId, d.packageName, d.totalSessions, d.price, d.currency, d.startDate, d.expiryDate, d.notes);
  writeAuditLog(tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'patient_package', id, d.packageName);
  res.status(201).json({ id });
});

app.post('/api/packages/:id/deduct', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const row = db.prepare(`SELECT * FROM patient_packages WHERE id = ? AND tenant_id = ?`).get(req.params.id, tenantId) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Package not found' });
    return;
  }
  const total = Number(row.total_sessions || 0);
  const used = Number(row.used_sessions || 0);
  if (used >= total) {
    res.status(400).json({ error: 'No sessions remaining' });
    return;
  }
  const nextUsed = used + 1;
  const nextStatus = nextUsed >= total ? 'completed' : 'active';
  db.prepare(`UPDATE patient_packages SET used_sessions = ?, status = ? WHERE id = ? AND tenant_id = ?`)
    .run(nextUsed, nextStatus, req.params.id, tenantId);
  writeAuditLog(tenantId, req.user!.id, req.user!.fullName, 'UPDATE', 'patient_package', String(req.params.id), `deduct:${nextUsed}/${total}`);
  res.json({ ok: true, usedSessions: nextUsed, remainingSessions: total - nextUsed, status: nextStatus });
});

app.delete('/api/packages/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM patient_packages WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 6 (New Batch): Patient Self-Service QR Portal ----------
app.get('/api/portal/list/:patientId', requireAuth, (req, res) => {
  const rows = db.prepare(`
    SELECT id, token, expires_at, revoked, created_by, created_at
    FROM patient_portal_tokens
    WHERE tenant_id = ? AND patient_id = ?
    ORDER BY created_at DESC
    LIMIT 20
  `).all(req.user!.tenantId, req.params.patientId) as Array<Record<string, unknown>>;
  res.json(rows.map((r) => ({
    id: String(r.id),
    token: String(r.token),
    expiresAt: String(r.expires_at),
    revoked: Boolean(r.revoked),
    createdBy: String(r.created_by || ''),
    createdAt: String(r.created_at),
  })));
});

app.post('/api/portal/create', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const patientId = String(req.body?.patientId || '').trim();
  const validDays = Math.max(1, Math.min(90, Number(req.body?.validDays || 14)));
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(patientId, tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `prt_${crypto.randomUUID().slice(0, 12)}`;
  const token = crypto.randomBytes(24).toString('base64url');
  const expiresAt = new Date(Date.now() + validDays * 86400_000).toISOString();
  db.prepare(`
    INSERT INTO patient_portal_tokens (id, tenant_id, patient_id, token, expires_at, revoked, created_by)
    VALUES (?, ?, ?, ?, ?, 0, ?)
  `).run(id, tenantId, patientId, token, expiresAt, req.user!.fullName);
  writeAuditLog(tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'portal_token', id, `${validDays}d`);
  res.status(201).json({ id, token, expiresAt });
});

app.delete('/api/portal/:id', requireAuth, (req, res) => {
  db.prepare(`UPDATE patient_portal_tokens SET revoked = 1 WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// Public read-only portal lookup by unguessable expiring token
app.get('/api/public/portal/:token', (req, res) => {
  const token = String(req.params.token || '').trim();
  if (token.length < 16 || token.length > 120) {
    res.status(404).json({ error: 'Invalid link' });
    return;
  }
  const tokRow = db.prepare(`
    SELECT tenant_id, patient_id, expires_at, revoked
    FROM patient_portal_tokens
    WHERE token = ?
  `).get(token) as { tenant_id: string; patient_id: string; expires_at: string; revoked: number } | undefined;

  if (!tokRow || tokRow.revoked || Date.now() > Date.parse(tokRow.expires_at)) {
    res.status(404).json({ error: 'Portal link expired or revoked' });
    return;
  }

  const clinic = db.prepare(`SELECT name, phone, address FROM tenants WHERE id = ?`).get(tokRow.tenant_id) as { name: string; phone?: string; address?: string } | undefined;
  const patient = db.prepare(`
    SELECT full_name, current_weight_kg, target_weight_kg, next_appointment
    FROM patients WHERE id = ? AND tenant_id = ?
  `).get(tokRow.patient_id, tokRow.tenant_id) as { full_name: string; current_weight_kg: number; target_weight_kg: number | null; next_appointment: string | null } | undefined;

  if (!patient) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }

  const weeklyPlan = db.prepare(`
    SELECT title, target_kcal, days_json, notes
    FROM weekly_meal_plans
    WHERE tenant_id = ? AND patient_id = ?
    ORDER BY created_at DESC LIMIT 1
  `).get(tokRow.tenant_id, tokRow.patient_id) as { title: string; target_kcal: number; days_json: string; notes: string } | undefined;

  const pkg = db.prepare(`
    SELECT package_name, total_sessions, used_sessions, expiry_date
    FROM patient_packages
    WHERE tenant_id = ? AND patient_id = ? AND status = 'active'
    ORDER BY created_at DESC LIMIT 1
  `).get(tokRow.tenant_id, tokRow.patient_id) as { package_name: string; total_sessions: number; used_sessions: number; expiry_date: string } | undefined;

  let days: unknown[] = [];
  if (weeklyPlan?.days_json) {
    try {
      const parsedDays = JSON.parse(weeklyPlan.days_json);
      if (Array.isArray(parsedDays)) days = parsedDays;
    } catch {
      days = [];
    }
  }

  res.json({
    clinic: {
      name: clinic?.name || 'Medical Clinic',
      phone: clinic?.phone || '',
      address: clinic?.address || '',
    },
    patient: {
      fullName: patient.full_name,
      currentWeightKg: patient.current_weight_kg,
      targetWeightKg: patient.target_weight_kg,
      nextAppointment: patient.next_appointment,
    },
    weeklyPlan: weeklyPlan
      ? { title: weeklyPlan.title, targetKcal: weeklyPlan.target_kcal, notes: weeklyPlan.notes || '', days }
      : null,
    activePackage: pkg
      ? {
          packageName: pkg.package_name,
          totalSessions: pkg.total_sessions,
          usedSessions: pkg.used_sessions,
          remainingSessions: Math.max(0, pkg.total_sessions - pkg.used_sessions),
          expiryDate: pkg.expiry_date,
        }
      : null,
    expiresAt: tokRow.expires_at,
  });
});

// ---------- Phase 1 (Batch E): Structured SOAP Clinical Visit Notes ----------
const soapSchema = z.object({
  patientId: z.string().min(1).max(100),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().max(180).optional().default(''),
  subjective: z.string().max(4000).optional().default(''),
  objective: z.string().max(4000).optional().default(''),
  assessment: z.string().max(4000).optional().default(''),
  plan: z.string().max(4000).optional().default(''),
});

app.get('/api/soap-notes', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const patientId = typeof req.query.patientId === 'string' ? req.query.patientId.trim() : '';
  const rows = patientId
    ? db.prepare(`
        SELECT s.*, p.full_name as patient_name
        FROM soap_notes s
        LEFT JOIN patients p ON p.id = s.patient_id AND p.tenant_id = s.tenant_id
        WHERE s.tenant_id = ? AND s.patient_id = ?
        ORDER BY s.visit_date DESC, s.created_at DESC
      `).all(tenantId, patientId)
    : db.prepare(`
        SELECT s.*, p.full_name as patient_name
        FROM soap_notes s
        LEFT JOIN patients p ON p.id = s.patient_id AND p.tenant_id = s.tenant_id
        WHERE s.tenant_id = ?
        ORDER BY s.visit_date DESC, s.created_at DESC
        LIMIT 200
      `).all(tenantId);

  res.json((rows as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    patientId: String(r.patient_id),
    patientName: String(r.patient_name || ''),
    visitDate: String(r.visit_date),
    title: String(r.title || ''),
    subjective: String(r.subjective || ''),
    objective: String(r.objective || ''),
    assessment: String(r.assessment || ''),
    plan: String(r.plan || ''),
    authorName: String(r.author_name || ''),
  })));
});

app.post('/api/soap-notes', requireAuth, (req, res) => {
  const parsed = soapSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid SOAP note payload' });
    return;
  }
  const d = parsed.data;
  const tenantId = req.user!.tenantId;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `soap_${crypto.randomUUID().slice(0, 12)}`;
  db.prepare(`
    INSERT INTO soap_notes (id, tenant_id, patient_id, visit_date, title, subjective, objective, assessment, plan, author_name)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, tenantId, d.patientId, d.visitDate, d.title, d.subjective, d.objective, d.assessment, d.plan, req.user!.fullName);
  writeAuditLog(tenantId, req.user!.id, req.user!.fullName, 'CREATE', 'soap_note', id, d.visitDate);
  res.status(201).json({ id });
});

app.delete('/api/soap-notes/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM soap_notes WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 2 (Batch E): Recurring Lab Schedule & Reminders ----------
const labRemSchema = z.object({
  patientId: z.string().min(1).max(100),
  testName: z.string().min(1).max(160),
  intervalMonths: z.number().int().min(1).max(24),
  lastDoneDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  nextDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(1000).optional().default(''),
});

app.get('/api/lab-reminders', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const patientId = typeof req.query.patientId === 'string' ? req.query.patientId.trim() : '';
  const rows = patientId
    ? db.prepare(`
        SELECT r.*, p.full_name as patient_name
        FROM lab_reminders r
        LEFT JOIN patients p ON p.id = r.patient_id AND p.tenant_id = r.tenant_id
        WHERE r.tenant_id = ? AND r.patient_id = ?
        ORDER BY r.status ASC, r.next_due_date ASC
      `).all(tenantId, patientId)
    : db.prepare(`
        SELECT r.*, p.full_name as patient_name
        FROM lab_reminders r
        LEFT JOIN patients p ON p.id = r.patient_id AND p.tenant_id = r.tenant_id
        WHERE r.tenant_id = ?
        ORDER BY r.status ASC, r.next_due_date ASC
        LIMIT 300
      `).all(tenantId);

  res.json((rows as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    patientId: String(r.patient_id),
    patientName: String(r.patient_name || ''),
    testName: String(r.test_name),
    intervalMonths: Number(r.interval_months || 3),
    lastDoneDate: r.last_done_date ? String(r.last_done_date) : null,
    nextDueDate: String(r.next_due_date),
    status: String(r.status),
    notes: String(r.notes || ''),
  })));
});

app.post('/api/lab-reminders', requireAuth, (req, res) => {
  const parsed = labRemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid lab reminder payload' });
    return;
  }
  const d = parsed.data;
  const tenantId = req.user!.tenantId;
  const pt = db.prepare(`SELECT id FROM patients WHERE id = ? AND tenant_id = ?`).get(d.patientId, tenantId);
  if (!pt) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  const id = `lrm_${crypto.randomUUID().slice(0, 12)}`;
  db.prepare(`
    INSERT INTO lab_reminders (id, tenant_id, patient_id, test_name, interval_months, last_done_date, next_due_date, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)
  `).run(id, tenantId, d.patientId, d.testName, d.intervalMonths, d.lastDoneDate ?? null, d.nextDueDate, d.notes);
  res.status(201).json({ id });
});

app.post('/api/lab-reminders/:id/complete', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const row = db.prepare(`SELECT * FROM lab_reminders WHERE id = ? AND tenant_id = ?`).get(req.params.id, tenantId) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Reminder not found' });
    return;
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  const dt = new Date(`${todayStr}T00:00:00Z`);
  dt.setUTCMonth(dt.getUTCMonth() + Number(row.interval_months || 3));
  const nextDue = dt.toISOString().slice(0, 10);
  db.prepare(`UPDATE lab_reminders SET last_done_date = ?, next_due_date = ?, status = 'pending' WHERE id = ? AND tenant_id = ?`)
    .run(todayStr, nextDue, req.params.id, tenantId);
  res.json({ ok: true, lastDoneDate: todayStr, nextDueDate: nextDue });
});

app.delete('/api/lab-reminders/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM lab_reminders WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 1 (Batch F): Unified Patient Clinical Timeline ----------
app.get('/api/patients/:id/timeline', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const pid = req.params.id;
  const events: Array<{ id: string; type: string; date: string; title: string; detail: string }> = [];

  const visits = db.prepare(`SELECT id, visit_date, weight_kg, bmi, compliance_pct, notes FROM patient_visits WHERE tenant_id = ? AND patient_id = ?`).all(tenantId, pid) as Array<Record<string, unknown>>;
  for (const v of visits) {
    events.push({
      id: `v_${v.id}`,
      type: 'visit',
      date: String(v.visit_date),
      title: `Visit · ${v.weight_kg} kg`,
      detail: [v.bmi != null ? `BMI ${v.bmi}` : '', v.compliance_pct != null ? `Compliance ${v.compliance_pct}%` : '', String(v.notes || '')].filter(Boolean).join(' · '),
    });
  }

  const labs = db.prepare(`SELECT id, test_date, test_name, value, unit, flag FROM laboratory_results WHERE tenant_id = ? AND patient_id = ?`).all(tenantId, pid) as Array<Record<string, unknown>>;
  for (const l of labs) {
    events.push({
      id: `l_${l.id}`,
      type: 'lab',
      date: String(l.test_date),
      title: `${l.test_name}: ${l.value} ${l.unit || ''}`.trim(),
      detail: String(l.flag || 'normal'),
    });
  }

  const inbody = db.prepare(`SELECT id, scan_date, weight_kg, body_fat_pct, smm_kg FROM inbody_measurements WHERE tenant_id = ? AND patient_id = ?`).all(tenantId, pid) as Array<Record<string, unknown>>;
  for (const b of inbody) {
    events.push({
      id: `b_${b.id}`,
      type: 'inbody',
      date: String(b.scan_date),
      title: `InBody · ${b.weight_kg} kg`,
      detail: [b.body_fat_pct != null ? `BF ${b.body_fat_pct}%` : '', b.smm_kg != null ? `SMM ${b.smm_kg} kg` : ''].filter(Boolean).join(' · '),
    });
  }

  const soaps = db.prepare(`SELECT id, visit_date, title, assessment FROM soap_notes WHERE tenant_id = ? AND patient_id = ?`).all(tenantId, pid) as Array<Record<string, unknown>>;
  for (const s of soaps) {
    events.push({
      id: `s_${s.id}`,
      type: 'soap',
      date: String(s.visit_date),
      title: String(s.title || 'SOAP Note'),
      detail: String(s.assessment || '').slice(0, 140),
    });
  }

  const pkgs = db.prepare(`SELECT id, start_date, package_name, used_sessions, total_sessions FROM patient_packages WHERE tenant_id = ? AND patient_id = ?`).all(tenantId, pid) as Array<Record<string, unknown>>;
  for (const p of pkgs) {
    events.push({
      id: `p_${p.id}`,
      type: 'package',
      date: String(p.start_date),
      title: String(p.package_name),
      detail: `${p.used_sessions}/${p.total_sessions} sessions used`,
    });
  }

  events.sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));
  res.json({ events });
});

// ---------- Phase 2 (Batch F): Weekly Behavioral Goals & Habits ----------
app.get('/api/goals', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const patientId = typeof req.query.patientId === 'string' ? req.query.patientId.trim() : '';
  if (!patientId) {
    res.json([]);
    return;
  }
  const rows = db.prepare(`
    SELECT * FROM patient_goals WHERE tenant_id = ? AND patient_id = ? ORDER BY created_at DESC LIMIT 50
  `).all(tenantId, patientId) as Array<Record<string, unknown>>;

  res.json(rows.map((r) => {
    let daysDone: number[] = [0, 0, 0, 0, 0, 0, 0];
    try {
      const parsed = JSON.parse(String(r.days_done_json || '[]'));
      if (Array.isArray(parsed) && parsed.length === 7) daysDone = parsed.map((n) => (n ? 1 : 0));
    } catch {
      daysDone = [0, 0, 0, 0, 0, 0, 0];
    }
    return {
      id: String(r.id),
      patientId: String(r.patient_id),
      title: String(r.title),
      targetLabel: String(r.target_label || ''),
      daysDone,
      weekStart: String(r.week_start),
    };
  }));
});

app.post('/api/goals', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const patientId = String(req.body?.patientId || '').trim();
  const title = String(req.body?.title || '').trim().slice(0, 160);
  const targetLabel = String(req.body?.targetLabel || '').trim().slice(0, 80);
  const weekStart = typeof req.body?.weekStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.weekStart)
    ? req.body.weekStart
    : new Date().toISOString().slice(0, 10);
  if (!patientId || !title) {
    res.status(400).json({ error: 'Patient and title required' });
    return;
  }
  const id = `gol_${crypto.randomUUID().slice(0, 12)}`;
  db.prepare(`
    INSERT INTO patient_goals (id, tenant_id, patient_id, title, target_label, days_done_json, week_start)
    VALUES (?, ?, ?, ?, ?, '[0,0,0,0,0,0,0]', ?)
  `).run(id, tenantId, patientId, title, targetLabel, weekStart);
  res.status(201).json({ id });
});

app.put('/api/goals/:id/toggle', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const dayIdx = Number(req.body?.dayIndex);
  if (!Number.isInteger(dayIdx) || dayIdx < 0 || dayIdx > 6) {
    res.status(400).json({ error: 'Invalid day index' });
    return;
  }
  const row = db.prepare(`SELECT days_done_json FROM patient_goals WHERE id = ? AND tenant_id = ?`).get(req.params.id, tenantId) as { days_done_json: string } | undefined;
  if (!row) {
    res.status(404).json({ error: 'Goal not found' });
    return;
  }
  let arr: number[] = [0, 0, 0, 0, 0, 0, 0];
  try {
    const parsed = JSON.parse(row.days_done_json || '[]');
    if (Array.isArray(parsed) && parsed.length === 7) arr = parsed.map((n) => (n ? 1 : 0));
  } catch {
    arr = [0, 0, 0, 0, 0, 0, 0];
  }
  arr[dayIdx] = arr[dayIdx] ? 0 : 1;
  db.prepare(`UPDATE patient_goals SET days_done_json = ? WHERE id = ? AND tenant_id = ?`).run(JSON.stringify(arr), req.params.id, tenantId);
  res.json({ ok: true, daysDone: arr });
});

app.delete('/api/goals/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM patient_goals WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 4 (Batch F): Official Medical Certificates & Letters ----------
const certSchema = z.object({
  patientId: z.string().min(1).max(100),
  certType: z.string().min(1).max(60),
  recipient: z.string().max(180).optional().default(''),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  subject: z.string().max(220).optional().default(''),
  body: z.string().min(1).max(4000),
});

app.get('/api/certificates', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const rows = db.prepare(`
    SELECT c.*, p.full_name as patient_name
    FROM medical_certificates c
    LEFT JOIN patients p ON p.id = c.patient_id AND p.tenant_id = c.tenant_id
    WHERE c.tenant_id = ?
    ORDER BY c.issue_date DESC, c.created_at DESC
    LIMIT 150
  `).all(tenantId) as Array<Record<string, unknown>>;
  res.json(rows.map((r) => ({
    id: String(r.id),
    patientId: String(r.patient_id),
    patientName: String(r.patient_name || ''),
    certType: String(r.cert_type),
    recipient: String(r.recipient || ''),
    issueDate: String(r.issue_date),
    subject: String(r.subject || ''),
    body: String(r.body || ''),
    issuedBy: String(r.issued_by || ''),
  })));
});

app.post('/api/certificates', requireAuth, (req, res) => {
  const parsed = certSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid certificate payload' });
    return;
  }
  const d = parsed.data;
  const id = `crt_${crypto.randomUUID().slice(0, 12)}`;
  db.prepare(`
    INSERT INTO medical_certificates (id, tenant_id, patient_id, cert_type, recipient, issue_date, subject, body, issued_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user!.tenantId, d.patientId, d.certType, d.recipient, d.issueDate, d.subject, d.body, req.user!.fullName);
  res.status(201).json({ id });
});

app.delete('/api/certificates/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM medical_certificates WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Phase 5 (Batch F): Patient Feedback & NPS Satisfaction ----------
const fbSchema = z.object({
  patientId: z.string().max(100).optional().nullable(),
  ratingStars: z.number().int().min(1).max(5),
  npsScore: z.number().int().min(0).max(10),
  comment: z.string().max(1000).optional().default(''),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

app.get('/api/feedback', requireAuth, (req, res) => {
  const tenantId = req.user!.tenantId;
  const rows = db.prepare(`
    SELECT f.*, p.full_name as patient_name
    FROM patient_feedback f
    LEFT JOIN patients p ON p.id = f.patient_id AND p.tenant_id = f.tenant_id
    WHERE f.tenant_id = ?
    ORDER BY f.visit_date DESC, f.created_at DESC
    LIMIT 200
  `).all(tenantId) as Array<Record<string, unknown>>;

  const items = rows.map((r) => ({
    id: String(r.id),
    patientName: String(r.patient_name || ''),
    ratingStars: Number(r.rating_stars || 5),
    npsScore: Number(r.nps_score || 10),
    comment: String(r.comment || ''),
    visitDate: String(r.visit_date),
  }));

  const count = items.length;
  const avgStars = count ? Math.round((items.reduce((s, x) => s + x.ratingStars, 0) / count) * 100) / 100 : 0;
  const promoters = items.filter((x) => x.npsScore >= 9).length;
  const detractors = items.filter((x) => x.npsScore <= 6).length;
  const nps = count ? Math.round(((promoters - detractors) / count) * 100) : 0;

  res.json({ summary: { count, avgStars, nps, promoters, detractors }, items });
});

app.post('/api/feedback', requireAuth, (req, res) => {
  const parsed = fbSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid feedback payload' });
    return;
  }
  const d = parsed.data;
  const id = `fbk_${crypto.randomUUID().slice(0, 12)}`;
  db.prepare(`
    INSERT INTO patient_feedback (id, tenant_id, patient_id, rating_stars, nps_score, comment, visit_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user!.tenantId, d.patientId || null, d.ratingStars, d.npsScore, d.comment, d.visitDate);
  res.status(201).json({ id });
});

app.delete('/api/feedback/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM patient_feedback WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Report Designer Templates CRUD ----------
app.get('/api/reports/templates', requireAuth, (req, res) => {
  const rows = db.prepare(`SELECT * FROM report_designer_templates WHERE tenant_id = ? ORDER BY created_at DESC`).all(req.user!.tenantId) as Array<Record<string, unknown>>;
  res.json(rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    reportType: String(r.report_type),
    config: JSON.parse(String(r.config_json || '{}')),
    isDefault: Boolean(r.is_default),
    createdAt: String(r.created_at),
  })));
});

app.post('/api/reports/templates', requireAuth, (req, res) => {
  const { name, reportType, config, isDefault } = req.body;
  if (!name || !config) {
    res.status(400).json({ error: 'Template name and config are required' });
    return;
  }
  const tid = req.user!.tenantId;
  const id = `rpt_${crypto.randomUUID().slice(0, 8)}`;
  if (isDefault) {
    db.prepare(`UPDATE report_designer_templates SET is_default = 0 WHERE tenant_id = ?`).run(tid);
  }
  db.prepare(`
    INSERT INTO report_designer_templates (id, tenant_id, name, report_type, config_json, is_default)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, tid, String(name).slice(0, 120), String(reportType || 'comprehensive'), JSON.stringify(config), isDefault ? 1 : 0);
  writeAuditLog(tid, req.user!.id, req.user!.fullName, 'CREATE', 'report_template', id, String(name));
  res.status(201).json({ id });
});

app.put('/api/reports/templates/:id', requireAuth, (req, res) => {
  const tid = req.user!.tenantId;
  const { name, reportType, config, isDefault } = req.body;
  if (isDefault) {
    db.prepare(`UPDATE report_designer_templates SET is_default = 0 WHERE tenant_id = ?`).run(tid);
  }
  const result = db.prepare(`
    UPDATE report_designer_templates SET name = ?, report_type = ?, config_json = ?, is_default = ?
    WHERE id = ? AND tenant_id = ?
  `).run(String(name || 'Template'), String(reportType || 'comprehensive'), JSON.stringify(config || {}), isDefault ? 1 : 0, req.params.id, tid);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Template not found' });
    return;
  }
  res.json({ ok: true });
});

app.delete('/api/reports/templates/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM report_designer_templates WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
  res.json({ ok: true });
});

// ---------- Serve Frontend (Vite Dev Middleware or Static Dist) ----------
const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  startBackupScheduler();

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Medical Diet Calculator Professional listening on http://localhost:${PORT}`);
  });

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    server.close(() => {
      try {
        db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
      } catch {
        // ignore if already closing
      }
      try {
        db.close();
      } catch {
        // ignore
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer();
