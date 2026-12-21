/**
 * Automatic Scheduled SQLite Database Backup Engine (Daily / Weekly / Monthly)
 * Uses Node 22+ built-in node:sqlite `VACUUM INTO` for WAL-safe hot snapshots.
 * Runs automatically while the Windows/local server is running.
 */
import fs from 'node:fs';
import path from 'node:path';
import { db, DB_FILE_PATH } from './db.ts';

export type BackupFrequency = 'daily' | 'weekly' | 'monthly';

export interface BackupScheduleConfig {
  enabled: boolean;
  frequency: BackupFrequency;
  timeOfDay: string; // HH:MM (24h local time)
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday (for weekly)
  dayOfMonth: number; // 1 .. 28 (for monthly)
  targetDir: string; // empty = default ./backups beside database
  retentionCount: number; // keep last N backups
  lastRunAt: string | null;
  lastStatus: string | null;
  lastFile: string | null;
}

export function getDefaultBackupDir(): string {
  const dbParent = path.dirname(DB_FILE_PATH);
  const parentName = path.basename(dbParent).toLowerCase();
  if (parentName === 'db') {
    return path.resolve(dbParent, 'backups');
  }
  if (parentName === 'data') {
    return path.resolve(dbParent, '..', 'backups');
  }
  return path.resolve(process.cwd(), 'backups');
}

export function resolveBackupDir(customDir?: string): string {
  const trimmed = (customDir || '').trim();
  const dir = trimmed ? path.resolve(trimmed) : getDefaultBackupDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function getBackupSchedule(tenantId: string): BackupScheduleConfig {
  const row = db.prepare(`SELECT * FROM backup_schedules WHERE tenant_id = ?`).get(tenantId) as Record<string, unknown> | undefined;
  if (!row) {
    return {
      enabled: false,
      frequency: 'daily',
      timeOfDay: '02:00',
      dayOfWeek: 0,
      dayOfMonth: 1,
      targetDir: '',
      retentionCount: 14,
      lastRunAt: null,
      lastStatus: null,
      lastFile: null,
    };
  }
  return {
    enabled: Boolean(row.enabled),
    frequency: (row.frequency as BackupFrequency) || 'daily',
    timeOfDay: String(row.time_of_day || '02:00'),
    dayOfWeek: Number(row.day_of_week ?? 0),
    dayOfMonth: Number(row.day_of_month ?? 1),
    targetDir: String(row.target_dir || ''),
    retentionCount: Number(row.retention_count ?? 14),
    lastRunAt: row.last_run_at ? String(row.last_run_at) : null,
    lastStatus: row.last_status ? String(row.last_status) : null,
    lastFile: row.last_file ? String(row.last_file) : null,
  };
}

export function saveBackupSchedule(tenantId: string, cfg: Partial<BackupScheduleConfig>): BackupScheduleConfig {
  const current = getBackupSchedule(tenantId);
  const next: BackupScheduleConfig = {
    ...current,
    enabled: cfg.enabled ?? current.enabled,
    frequency: cfg.frequency ?? current.frequency,
    timeOfDay: cfg.timeOfDay ?? current.timeOfDay,
    dayOfWeek: Math.max(0, Math.min(6, Number(cfg.dayOfWeek ?? current.dayOfWeek))),
    dayOfMonth: Math.max(1, Math.min(28, Number(cfg.dayOfMonth ?? current.dayOfMonth))),
    targetDir: cfg.targetDir !== undefined ? String(cfg.targetDir).trim() : current.targetDir,
    retentionCount: Math.max(3, Math.min(90, Number(cfg.retentionCount ?? current.retentionCount))),
  };
  db.prepare(`
    INSERT INTO backup_schedules (tenant_id, enabled, frequency, time_of_day, day_of_week, day_of_month, target_dir, retention_count, last_run_at, last_status, last_file, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(tenant_id) DO UPDATE SET
      enabled = excluded.enabled,
      frequency = excluded.frequency,
      time_of_day = excluded.time_of_day,
      day_of_week = excluded.day_of_week,
      day_of_month = excluded.day_of_month,
      target_dir = excluded.target_dir,
      retention_count = excluded.retention_count,
      updated_at = datetime('now')
  `).run(
    tenantId,
    next.enabled ? 1 : 0,
    next.frequency,
    next.timeOfDay,
    next.dayOfWeek,
    next.dayOfMonth,
    next.targetDir,
    next.retentionCount,
    next.lastRunAt,
    next.lastStatus,
    next.lastFile,
  );
  return getBackupSchedule(tenantId);
}

export function performSqliteBackup(tenantId: string, reason = 'manual'): { fileName: string; filePath: string; sizeBytes: number; createdAt: string } {
  const cfg = getBackupSchedule(tenantId);
  const dir = resolveBackupDir(cfg.targetDir);
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    '_',
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('');
  const fileName = `mdcp_${reason}_${stamp}.sqlite`;
  const filePath = path.join(dir, fileName);

  try {
    const escaped = filePath.replace(/'/g, "''");
    db.exec(`VACUUM INTO '${escaped}'`);
    const stats = fs.statSync(filePath);

    // Prune older auto backups beyond retentionCount
    const allFiles = fs
      .readdirSync(dir)
      .filter((f) => f.startsWith('mdcp_') && f.endsWith('.sqlite'))
      .map((f) => ({ name: f, mtime: fs.statSync(path.join(dir, f)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime);

    for (const old of allFiles.slice(cfg.retentionCount)) {
      try {
        fs.unlinkSync(path.join(dir, old.name));
      } catch {
        // ignore locked files
      }
    }

    db.prepare(`
      INSERT INTO backup_schedules (tenant_id, enabled, frequency, time_of_day, day_of_week, day_of_month, target_dir, retention_count, last_run_at, last_status, last_file, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(tenant_id) DO UPDATE SET
        last_run_at = excluded.last_run_at,
        last_status = excluded.last_status,
        last_file = excluded.last_file,
        updated_at = datetime('now')
    `).run(
      tenantId,
      cfg.enabled ? 1 : 0,
      cfg.frequency,
      cfg.timeOfDay,
      cfg.dayOfWeek,
      cfg.dayOfMonth,
      cfg.targetDir,
      cfg.retentionCount,
      now.toISOString(),
      'success',
      fileName,
    );

    return { fileName, filePath, sizeBytes: stats.size, createdAt: now.toISOString() };
  } catch (err) {
    db.prepare(`
      UPDATE backup_schedules SET last_run_at = ?, last_status = ?, updated_at = datetime('now') WHERE tenant_id = ?
    `).run(now.toISOString(), `error: ${(err as Error).message}`, tenantId);
    throw err;
  }
}

export function listSqliteBackups(tenantId: string): Array<{ fileName: string; sizeBytes: number; createdAt: string; dir: string }> {
  const cfg = getBackupSchedule(tenantId);
  const dir = resolveBackupDir(cfg.targetDir);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sqlite'))
    .map((f) => {
      const full = path.join(dir, f);
      const st = fs.statSync(full);
      return { fileName: f, sizeBytes: st.size, createdAt: st.mtime.toISOString(), dir };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function isScheduleDue(cfg: BackupScheduleConfig, now: Date): boolean {
  if (!cfg.enabled) return false;
  const [hhStr, mmStr] = (cfg.timeOfDay || '02:00').split(':');
  const hh = Number(hhStr);
  const mm = Number(mmStr);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return false;

  const targetToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
  if (now < targetToday) return false;

  const lastRun = cfg.lastRunAt ? new Date(cfg.lastRunAt) : null;

  if (cfg.frequency === 'daily') {
    return !lastRun || lastRun < targetToday;
  }
  if (cfg.frequency === 'weekly') {
    if (now.getDay() !== cfg.dayOfWeek) return false;
    return !lastRun || (now.getTime() - lastRun.getTime() > 1000 * 60 * 60 * 24 * 6);
  }
  if (cfg.frequency === 'monthly') {
    if (now.getDate() !== cfg.dayOfMonth) return false;
    return !lastRun || lastRun.getMonth() !== now.getMonth() || lastRun.getFullYear() !== now.getFullYear();
  }
  return false;
}

let timer: ReturnType<typeof setInterval> | null = null;

export function startBackupScheduler() {
  if (timer) return;
  const check = () => {
    try {
      const rows = db.prepare(`SELECT tenant_id FROM backup_schedules WHERE enabled = 1`).all() as Array<{ tenant_id: string }>;
      const now = new Date();
      for (const r of rows) {
        const cfg = getBackupSchedule(r.tenant_id);
        if (isScheduleDue(cfg, now)) {
          try {
            performSqliteBackup(r.tenant_id, `auto_${cfg.frequency}`);
            console.log(`[AutoBackup] ${cfg.frequency} backup succeeded for tenant ${r.tenant_id}`);
          } catch (err) {
            console.error(`[AutoBackup] Failed for tenant ${r.tenant_id}:`, (err as Error).message);
          }
        }
      }
    } catch {
      // ignore scheduler tick error
    }
  };
  // Check every 60 seconds
  timer = setInterval(check, 60_000);
  if (timer.unref) timer.unref();
}
