import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { RULES } from '@/config/rules';

export interface SessionPayload {
  userId: string;
  cooperativeId: string;
  cooperativeCode: string;
  role: 'PENGURUS' | 'PETUGAS';
  displayName: string;
  exp: number;
}

function sign(data: string): string {
  return crypto
    .createHmac('sha256', RULES.auth.sessionSecret)
    .update(data)
    .digest('base64url');
}

export function encodeSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + RULES.auth.sessionTtlHours * 3600_000,
  };
  const body = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = sign(body);
  return `${body}.${sig}`;
}

export function decodeSessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = sign(body);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8'),
    ) as SessionPayload;
    if (!parsed.userId || !parsed.cooperativeId || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(RULES.auth.cookieName)?.value;
  return decodeSessionToken(token);
}
