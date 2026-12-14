import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { runMigrations } from './migrate';

const g = globalThis as unknown as {
  __jejakDb?: Database.Database;
  __jejakOrphansRecovered?: boolean;
};

export function db(): Database.Database {
  if (!g.__jejakDb) {
    const dbPath = path.resolve(
      process.cwd(),
      process.env.DATABASE_PATH ?? './data/jejak.db',
    );
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const conn = new Database(dbPath);
    conn.pragma('journal_mode = WAL');
    conn.pragma('foreign_keys = ON');
    conn.pragma('busy_timeout = 5000');
    runMigrations(conn);

    // K-12: Tandai run RUNNING yang yatim akibat server restart sebagai FAILED
    if (!g.__jejakOrphansRecovered) {
      conn
        .prepare(
          `UPDATE check_runs
           SET state = 'FAILED', error_code = 'SERVER_RESTARTED', finished_at = datetime('now')
           WHERE state = 'RUNNING'`,
        )
        .run();
      conn
        .prepare(
          `UPDATE lots
           SET status = 'DRAFT'
           WHERE status = 'CHECKING'`,
        )
        .run();
      g.__jejakOrphansRecovered = true;
    }

    g.__jejakDb = conn;
  }
  return g.__jejakDb;
}

export function closeDb(): void {
  if (g.__jejakDb) {
    g.__jejakDb.close();
    g.__jejakDb = undefined;
    g.__jejakOrphansRecovered = false;
  }
}
