import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { RULES } from '@/config/rules';
import { hashPin, verifyPin } from '@/lib/auth/password';
import { decodeSessionToken, encodeSessionToken } from '@/lib/auth/session';
import { closeDb, db } from '@/lib/db/connection';
import { findUserById, recordFailedPin, resetFailedPin } from '@/lib/db/queries/auth';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jejak-auth-'));
const { maxFailedAttempts, lockMinutes, sessionTtlHours } = RULES.auth;
const fail = () => recordFailedPin('u1', maxFailedAttempts, lockMinutes);

beforeAll(() => {
  process.env.DATABASE_PATH = path.join(dir, 't.db');
  db().exec(`
    INSERT INTO cooperatives (id, code, name, district) VALUES ('c1','K1','K','ACEH_TENGAH');
    INSERT INTO users (id, cooperative_id, username, display_name, role, pin_hash) VALUES ('u1','c1','u','U','PENGURUS','x');
  `);
});
afterEach(() => vi.useRealTimers());
afterAll(() => {
  closeDb();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('lockout PIN (ADR-017)', () => {
  it('mengunci pada kegagalan kelima dan memberi 5 percobaan baru setelah kunci berakhir', () => {
    vi.useFakeTimers({ now: new Date('2026-12-15T00:00:00Z') });
    for (let i = 1; i < maxFailedAttempts; i++) expect(fail().lockedUntil).toBeNull();
    expect(fail().lockedUntil).toBe('2026-12-15T00:15:00.000Z');

    vi.setSystemTime(new Date('2026-12-15T00:15:01Z'));
    expect(fail()).toEqual({ failedCount: 1, lockedUntil: null });
    expect(findUserById('u1')?.locked_until).toBeNull();
  });

  it('login benar mengembalikan hitungan ke nol', () => {
    fail();
    resetFailedPin('u1');
    expect(findUserById('u1')?.failed_pin_count).toBe(0);
  });
});

describe('sesi dan PIN', () => {
  const payload = {
    userId: 'u1', cooperativeId: 'c1', cooperativeCode: 'K1',
    role: 'PENGURUS' as const, displayName: 'U',
  };

  it('menolak token yang diubah atau kedaluwarsa', () => {
    vi.useFakeTimers({ now: new Date('2026-12-15T00:00:00Z') });
    const token = encodeSessionToken(payload);
    expect(decodeSessionToken(token)?.cooperativeId).toBe('c1');
    const [body, sig] = token.split('.');
    const forged = Buffer.from(
      JSON.stringify({ ...decodeSessionToken(token), cooperativeId: 'c2' }),
    ).toString('base64url');
    expect(decodeSessionToken(`${forged}.${sig}`)).toBeNull();
    expect(decodeSessionToken(body)).toBeNull();
    vi.advanceTimersByTime(sessionTtlHours * 3600_000 + 1);
    expect(decodeSessionToken(token)).toBeNull();
  });

  it('PIN disimpan sebagai hash', () => {
    const h = hashPin('123456');
    expect(h).not.toContain('123456');
    expect(verifyPin('123456', h)).toBe(true);
    expect(verifyPin('654321', h)).toBe(false);
  });
});
