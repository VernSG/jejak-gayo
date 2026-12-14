import { db, closeDb } from '../lib/db/connection';

function main() {
  const conn = db();
  const applied = conn
    .prepare('SELECT version, applied_at FROM schema_migrations ORDER BY version')
    .all();
  console.log('Migrasi SQLite selesai:', applied);
  closeDb();
}

main();
