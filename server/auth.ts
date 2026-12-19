/**
 * Authentication, scrypt password hashing, HMAC-SHA256 Bearer tokens, and RBAC middleware
 */
import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db.ts';

const TOKEN_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export interface AuthUser {
  id: string;
  tenantId: string;
  tenantName: string;
  email: string;
  fullName: string;
  qualifications: string;
  roleId: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function signSessionToken(payload: { uid: string; tid: string; role: string }): string {
  const data = { ...payload, exp: Date.now() + TOKEN_TTL_MS };
  const encoded = Buffer.from(JSON.stringify(data)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): { uid: string; tid: string; role: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return { uid: parsed.uid, tid: parsed.tid, role: parsed.role };
  } catch {
    return null;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid' });
    return;
  }
  const row = db.prepare(`
    SELECT u.id, u.tenant_id, t.name as tenant_name, u.email, u.full_name, u.qualifications, u.role_id, u.is_active
    FROM users u
    JOIN tenants t ON t.id = u.tenant_id
    WHERE u.id = ? AND u.tenant_id = ?
  `).get(payload.uid, payload.tid) as
    | { id: string; tenant_id: string; tenant_name: string; email: string; full_name: string; qualifications: string; role_id: string; is_active: number }
    | undefined;

  if (!row || row.is_active !== 1) {
    res.status(401).json({ error: 'Account unavailable' });
    return;
  }

  req.user = {
    id: row.id,
    tenantId: row.tenant_id,
    tenantName: row.tenant_name,
    email: row.email,
    fullName: row.full_name,
    qualifications: row.qualifications || '',
    roleId: row.role_id,
  };
  next();
}

export function requirePermission(resource: string, action: 'view' | 'create' | 'edit' | 'delete' | 'export') {
  const col = `can_${action}`;
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (req.user.roleId === 'owner' || req.user.roleId === 'administrator') {
      next();
      return;
    }
    const perm = db.prepare(
      `SELECT ${col} as allowed FROM permissions WHERE role_id = ? AND resource = ?`,
    ).get(req.user.roleId, resource) as { allowed: number } | undefined;

    if (!perm || perm.allowed !== 1) {
      res.status(403).json({ error: `Permission denied for ${action} on ${resource}` });
      return;
    }
    next();
  };
}
