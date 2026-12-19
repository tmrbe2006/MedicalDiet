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
import { FOOD_DATABASE_SEED } from './shared/foodData.ts';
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

  const patients = db.prepare(`SELECT id, full_name, patient_code, gender, dob, height_cm, current_weight_kg, target_weight_kg, next_appointment, status FROM patients WHERE tenant_id = ? AND status = 'active'`).all(tid) as Array<Record<string, unknown>>;

  let bmiSum = 0;
  let bmiCount = 0;
  let lossCount = 0;
  let gainCount = 0;
  let followUpDue = 0;
  const todayStr = new Date().toISOString().slice(0, 10);
  const bmiBuckets = { under: 0, normal: 0, over: 0, obese: 0 };

  const upcoming: Array<{ id: string; code: string; name: string; date: string }> = [];

  for (const p of patients) {
    const h = Number(p.height_cm) / 100;
    const w = Number(p.current_weight_kg);
    const tw = p.target_weight_kg ? Number(p.target_weight_kg) : null;
    const age = computeAgeYears(p.dob as string);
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
    LIMIT 20
  `).all(tid);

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
    },
    bmiDistribution: [
      { category: 'Underweight', categoryAr: 'نقص وزن', count: bmiBuckets.under },
      { category: 'Normal', categoryAr: 'طبيعي', count: bmiBuckets.normal },
      { category: 'Overweight', categoryAr: 'زيادة وزن', count: bmiBuckets.over },
      { category: 'Obese', categoryAr: 'سمنة', count: bmiBuckets.obese },
    ],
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

app.get('/api/foods', requireAuth, (req, res) => {
  const all = getAllFoodsForTenant(req.user!.tenantId);
  const category = String(req.query.category || 'all');
  const q = String(req.query.q || '').trim().toLowerCase();
  const filtered = all.filter((f) => {
    if (category !== 'all' && f.categoryId !== category) return false;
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

app.delete('/api/labs/:id', requireAuth, requirePermission('labs', 'delete'), (req, res) => {
  db.prepare(`DELETE FROM laboratory_results WHERE id = ? AND tenant_id = ?`).run(req.params.id, req.user!.tenantId);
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Medical Diet Calculator Professional listening on http://localhost:${PORT}`);
  });
}

startServer();
