import fs from 'node:fs';
import path from 'node:path';
import type Database from 'better-sqlite3';

export function runMigrations(conn: Database.Database): void {
  conn.exec(
    "CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')))",
  );
  const rows = conn
    .prepare('SELECT version FROM schema_migrations')
    .all() as Array<{ version: number }>;
  const done = new Set(rows.map((r) => r.version));

  const dir = path.join(process.cwd(), 'lib/db/migrations');
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const version = Number(file.split('_')[0]);
    if (!Number.isInteger(version) || done.has(version)) continue;
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    conn.transaction(() => {
      conn.exec(sql);
      conn
        .prepare('INSERT INTO schema_migrations (version) VALUES (?)')
        .run(version);
    })();
  }
}
