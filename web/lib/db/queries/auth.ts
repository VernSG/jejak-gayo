import { db } from '../connection';

export interface UserRow {
  id: string;
  cooperative_id: string;
  username: string;
  display_name: string;
  role: 'PENGURUS' | 'PETUGAS';
  pin_hash: string;
  failed_pin_count: number;
  locked_until: string | null;
  cooperative_code: string;
  cooperative_name: string;
  cooperative_district: string;
}

export function findUserByLogin(
  cooperativeCode: string,
  username: string,
): UserRow | undefined {
  return db()
    .prepare(
      `SELECT u.*, c.code AS cooperative_code, c.name AS cooperative_name, c.district AS cooperative_district
       FROM users u
       JOIN cooperatives c ON c.id = u.cooperative_id
       WHERE c.code = ? AND u.username = ?`,
    )
    .get(cooperativeCode, username) as UserRow | undefined;
}

export function findUserById(userId: string): UserRow | undefined {
  return db()
    .prepare(
      `SELECT u.*, c.code AS cooperative_code, c.name AS cooperative_name, c.district AS cooperative_district
       FROM users u
       JOIN cooperatives c ON c.id = u.cooperative_id
       WHERE u.id = ?`,
    )
    .get(userId) as UserRow | undefined;
}

export function recordFailedPin(
  userId: string,
  maxFailed: number,
  lockMinutes: number,
): { failedCount: number; lockedUntil: string | null } {
  const row = db()
    .prepare('SELECT failed_pin_count FROM users WHERE id = ?')
    .get(userId) as { failed_pin_count: number } | undefined;
  const nextCount = (row?.failed_pin_count ?? 0) + 1;
  let lockedUntil: string | null = null;
  if (nextCount >= maxFailed) {
    const until = new Date(Date.now() + lockMinutes * 60_000).toISOString();
    lockedUntil = until;
    db()
      .prepare('UPDATE users SET failed_pin_count = ?, locked_until = ? WHERE id = ?')
      .run(nextCount, until, userId);
  } else {
    db()
      .prepare('UPDATE users SET failed_pin_count = ? WHERE id = ?')
      .run(nextCount, userId);
  }
  return { failedCount: nextCount, lockedUntil };
}

export function resetFailedPin(userId: string): void {
  db()
    .prepare('UPDATE users SET failed_pin_count = 0, locked_until = NULL WHERE id = ?')
    .run(userId);
}
