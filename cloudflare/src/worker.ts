/**
 * Cloudflare Worker Entry — Multi-Tenant Cloud Edition
 * Shares the EXACT same scientific calculation engine (../../shared/clinicalEngine.ts)
 * with the Windows Local Node.js + SQLite Edition.
 */
import {
  calculateAnthropometry,
  compareAllEnergyEquations,
  calculateMacronutrients,
} from '../../shared/clinicalEngine.ts';
import { generateRuleBasedMealPlan } from '../../shared/mealAssistant.ts';
import { FOOD_DATABASE_SEED } from '../../shared/foodData.ts';

interface D1DatabaseLike {
  prepare(sql: string): {
    bind(...args: unknown[]): {
      all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
      first<T = Record<string, unknown>>(): Promise<T | null>;
      run(): Promise<unknown>;
    };
  };
}

interface Env {
  DB: D1DatabaseLike;
  STORAGE: {
    put(key: string, body: ArrayBuffer | string, opts?: { httpMetadata?: { contentType: string } }): Promise<unknown>;
  };
  ASSETS: { fetch(req: Request): Promise<Response> };
  SESSION_SECRET: string; // Stored in Cloudflare Secrets (wrangler secret put SESSION_SECRET)
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function verifyBearerTenant(req: Request, secret: string): Promise<{ uid: string; tid: string; role: string } | null> {
  const auth = req.headers.get('Authorization') || '';
  if (!auth.startsWith('Bearer ') || !secret) return null;
  const [payloadB64, sigB64] = auth.slice(7).split('.');
  if (!payloadB64 || !sigB64) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const sigBytes = Uint8Array.from(atob(sigB64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const ok = await crypto.subtle.verify('HMAC', key, sigBytes, enc.encode(payloadB64));
  if (!ok) return null;
  const parsed = JSON.parse(atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/')));
  if (!parsed.exp || parsed.exp < Date.now()) return null;
  return { uid: parsed.uid, tid: parsed.tid, role: parsed.role };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname === '/api/health') {
      return json({ status: 'ok', runtime: 'cloudflare-workers', database: 'd1' });
    }

    if (url.pathname.startsWith('/api/')) {
      const session = await verifyBearerTenant(req, env.SESSION_SECRET);
      if (!session) return json({ error: 'Unauthorized' }, 401);

      if (url.pathname === '/api/patients' && req.method === 'GET') {
        const { results } = await env.DB.prepare(
          `SELECT * FROM patients WHERE tenant_id = ? ORDER BY updated_at DESC`,
        ).bind(session.tid).all();
        return json(results);
      }

      if (url.pathname === '/api/anthropometry/calculate' && req.method === 'POST') {
        const body = await req.json();
        return json({ result: calculateAnthropometry(body as never) });
      }

      if (url.pathname === '/api/energy/calculate' && req.method === 'POST') {
        const body = await req.json();
        return json({ results: compareAllEnergyEquations(body as never) });
      }

      if (url.pathname === '/api/macros/calculate' && req.method === 'POST') {
        const body = await req.json();
        return json(calculateMacronutrients(body as never));
      }

      if (url.pathname === '/api/meal-assistant/generate' && req.method === 'POST') {
        const body = await req.json();
        return json(generateRuleBasedMealPlan(body as never, FOOD_DATABASE_SEED));
      }

      if (url.pathname === '/api/reports/archive' && req.method === 'POST') {
        const body = await req.json() as { reportId: string; html: string };
        const key = `${session.tid}/reports/${body.reportId}.html`;
        await env.STORAGE.put(key, body.html, { httpMetadata: { contentType: 'text/html; charset=utf-8' } });
        return json({ ok: true, key });
      }

      return json({ error: 'Route not found' }, 404);
    }

    return env.ASSETS.fetch(req);
  },

  async scheduled(_event: unknown, env: Env): Promise<void> {
    // Daily maintenance: mark expired trial subscriptions safely without deleting patient records
    await env.DB.prepare(
      `UPDATE subscriptions SET status = 'expired' WHERE expires_at < date('now') AND status = 'active'`,
    ).bind().run();
  },
};
