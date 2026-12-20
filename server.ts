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

// Run SQLite schema migrations & seed reference datasets on boot
runMigrationsAndSeed();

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
  });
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
    db.prepare(`INSERT INTO subscriptions (id, tenant_id, plan_tier, max_patients, max_users, max_reports, max_meal_plans, storage_mb, expires_at) VALUES (?, ?, 'professional', 500, 10, 1000, 1000, 5000, ?)`).run(
      `sub_${tenantId}`, tenantId, expires,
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

  if (parsed.data.loadSampleData) {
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
  db.prepare(`INSERT INTO subscriptions (id, tenant_id, plan_tier, max_patients, max_users, max_reports, max_meal_plans, storage_mb, expires_at) VALUES (?, ?, 'trial', 25, 2, 50, 50, 250, ?)`).run(
    `sub_${tenantId}`, tenantId, expires,
  );
  db.prepare(`INSERT INTO app_settings (tenant_id, default_lang, default_theme, default_skin, clinic_header, nutritionist_title) VALUES (?, 'ar', 'light', 'medical-blue', ?, ?)`).run(
    tenantId, parsed.data.clinicName, parsed.data.qualifications || 'Clinical Nutrition Specialist',
  );
  db.prepare(`INSERT INTO users (id, tenant_id, email, password_hash, full_name, qualifications, role_id) VALUES (?, ?, ?, ?, ?, ?, 'owner')`).run(
    userId, tenantId, parsed.data.email.toLowerCase(), hashPassword(parsed.data.password), parsed.data.fullName, parsed.data.qualifications || '',
  );
  if (parsed.data.loadSampleData) {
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
  const sub = db.prepare(`SELECT max_patients FROM subscriptions WHERE tenant_id = ?`).get(tid) as { max_patients: number } | undefined;
  const count = (db.prepare(`SELECT COUNT(*) as c FROM patients WHERE tenant_id = ?`).get(tid) as { c: number }).c;
  if (sub && count >= sub.max_patients) {
    res.status(403).json({ error: `Subscription limit reached (${sub.max_patients} patients). Upgrade plan to add more.` });
    return;
  }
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Medical Diet Calculator Professional listening on http://localhost:${PORT}`);
  });
}

startServer();
