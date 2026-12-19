import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const [, , src, dst] = process.argv;
if (!src || !dst) {
  console.error('Usage: node backup.mjs <src.sqlite> <dst.sqlite>');
  process.exit(1);
}
if (!fs.existsSync(src)) {
  console.error(`Source database not found: ${src}`);
  process.exit(1);
}

const db = new DatabaseSync(src);
try {
  const escaped = dst.replace(/'/g, "''");
  db.exec(`VACUUM INTO '${escaped}'`);
} finally {
  db.close();
}
