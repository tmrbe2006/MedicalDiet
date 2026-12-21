#!/usr/bin/env node
/**
 * Medical Diet Calculator Professional — Offline Ed25519 License Key Generator
 * OWNER ONLY — NEVER ship this file or license_keys/private.pem to clients!
 *
 * Usage:
 *   node tools/keygen.mjs              (interactive wizard)
 *   node tools/keygen.mjs init         (generate keypair if missing)
 *   node tools/keygen.mjs sign --device MDCP-XXXX-XXXX-XXXX --clinic "Clinic Name" --edition full --days 365 --max ""
 *   node tools/keygen.mjs verify <MDCP1...>
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const KEYS_DIR = path.resolve('license_keys');
const PRIV_PATH = path.join(KEYS_DIR, 'private.pem');
const PUB_PATH = path.join(KEYS_DIR, 'public.pem');
const LOG_PATH = path.join(KEYS_DIR, 'issued_keys.log');

function ensureKeysDir() {
  if (!fs.existsSync(KEYS_DIR)) fs.mkdirSync(KEYS_DIR, { recursive: true });
}

function initKeyPair(force = false) {
  ensureKeysDir();
  if (!force && fs.existsSync(PRIV_PATH) && fs.existsSync(PUB_PATH)) {
    console.log('Keypair already exists in license_keys/.');
    return {
      privatePem: fs.readFileSync(PRIV_PATH, 'utf8'),
      publicPem: fs.readFileSync(PUB_PATH, 'utf8'),
    };
  }
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
  const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const publicPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  fs.writeFileSync(PRIV_PATH, privatePem, { mode: 0o600 });
  fs.writeFileSync(PUB_PATH, publicPem, { mode: 0o644 });
  console.log(`Generated new Ed25519 keypair in ${KEYS_DIR}`);
  console.log('IMPORTANT: Keep license_keys/private.pem strictly private and backed up!');
  return { privatePem, publicPem };
}

function signLicense({ deviceId, clinic, edition = 'full', maxPatients = null, days = null }) {
  if (!fs.existsSync(PRIV_PATH)) {
    throw new Error('Missing license_keys/private.pem. Run: node tools/keygen.mjs init');
  }
  const privatePem = fs.readFileSync(PRIV_PATH, 'utf8');
  const now = new Date();
  const expiresAt =
    days && Number.isFinite(Number(days)) && Number(days) > 0
      ? new Date(now.getTime() + Number(days) * 24 * 60 * 60 * 1000).toISOString()
      : null;

  const cleanDevice = String(deviceId || '*').trim().toUpperCase();
  const parsedMax =
    maxPatients !== null && maxPatients !== '' && Number.isFinite(Number(maxPatients)) && Number(maxPatients) > 0
      ? Math.floor(Number(maxPatients))
      : null;

  const payload = {
    v: 1,
    licenseId: `LIC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    edition: edition === 'pro' ? 'pro' : edition === 'trial' ? 'trial' : 'full',
    clinic: String(clinic || 'Licensed Clinic').trim().slice(0, 120),
    deviceId: cleanDevice,
    maxPatients: parsedMax,
    issuedAt: now.toISOString(),
    expiresAt,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto.sign(null, Buffer.from(payloadB64, 'utf8'), privatePem).toString('base64url');
  const key = `MDCP1.${payloadB64}.${signature}`;

  ensureKeysDir();
  fs.appendFileSync(
    LOG_PATH,
    `${now.toISOString()} | ${payload.licenseId} | device=${payload.deviceId} | clinic=${payload.clinic} | edition=${payload.edition} | maxPatients=${payload.maxPatients ?? 'UNLIMITED'} | expires=${payload.expiresAt ?? 'LIFETIME'}\n`,
    'utf8',
  );

  return { key, payload };
}

function verifyLicense(key) {
  if (!fs.existsSync(PUB_PATH)) {
    throw new Error('Missing license_keys/public.pem.');
  }
  const publicPem = fs.readFileSync(PUB_PATH, 'utf8');
  const parts = String(key || '').trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'MDCP1') {
    return { valid: false, reason: 'Invalid key format (expected MDCP1.<payload>.<signature>)' };
  }
  const [, payloadB64, sigB64] = parts;
  const ok = crypto.verify(
    null,
    Buffer.from(payloadB64, 'utf8'),
    publicPem,
    Buffer.from(sigB64, 'base64url'),
  );
  if (!ok) return { valid: false, reason: 'Signature verification failed' };
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  const expired = payload.expiresAt ? new Date(payload.expiresAt).getTime() < Date.now() : false;
  return { valid: !expired, expired, payload };
}

function getArg(args, flag) {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : undefined;
}

const args = process.argv.slice(2);
const cmd = args[0];

if (cmd === 'init') {
  initKeyPair(args.includes('--force'));
} else if (cmd === 'verify') {
  console.log(JSON.stringify(verifyLicense(args[1]), null, 2));
} else if (cmd === 'sign') {
  const res = signLicense({
    deviceId: getArg(args, '--device') || '*',
    clinic: getArg(args, '--clinic') || 'Licensed Clinic',
    edition: getArg(args, '--edition') || 'full',
    maxPatients: getArg(args, '--max') ?? null,
    days: getArg(args, '--days') ?? null,
  });
  console.log('\n=== LICENSE KEY GENERATED ===');
  console.log(res.key);
  console.log('\nDetails:', JSON.stringify(res.payload, null, 2));
} else {
  const rl = readline.createInterface({ input, output });
  try {
    if (!fs.existsSync(PRIV_PATH)) {
      console.log('No keypair found yet — creating Ed25519 keypair in license_keys/ ...');
      initKeyPair(false);
    }
    console.log('\n============================================================');
    console.log(' Medical Diet Calculator Pro — License Key Generator (OWNER)');
    console.log('============================================================\n');
    const deviceId = (await rl.question('Device ID (e.g. MDCP-XXXX-XXXX-XXXX, or * for any PC) [*]: ')).trim() || '*';
    const clinic = (await rl.question('Clinic Name [Licensed Clinic]: ')).trim() || 'Licensed Clinic';
    const edition = ((await rl.question('Edition (full / pro) [full]: ')).trim().toLowerCase() === 'pro' ? 'pro' : 'full');
    const maxStr = (await rl.question('Max Patients (leave blank for UNLIMITED) []: ')).trim();
    const daysStr = (await rl.question('Validity in days (leave blank for LIFETIME) []: ')).trim();

    const { key, payload } = signLicense({
      deviceId,
      clinic,
      edition,
      maxPatients: maxStr || null,
      days: daysStr || null,
    });

    console.log('\n------------------------------------------------------------');
    console.log('SIGNED LICENSE KEY (Send this key to the client):');
    console.log('------------------------------------------------------------');
    console.log(key);
    console.log('------------------------------------------------------------');
    console.log(`License ID   : ${payload.licenseId}`);
    console.log(`Clinic       : ${payload.clinic}`);
    console.log(`Device ID    : ${payload.deviceId}`);
    console.log(`Edition      : ${payload.edition}`);
    console.log(`Max Patients : ${payload.maxPatients ?? 'UNLIMITED'}`);
    console.log(`Expires      : ${payload.expiresAt ?? 'LIFETIME'}`);
    console.log('Logged to    : license_keys/issued_keys.log\n');
  } finally {
    rl.close();
  }
}
