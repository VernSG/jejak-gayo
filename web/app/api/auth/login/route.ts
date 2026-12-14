import { NextResponse } from 'next/server';
import { RULES } from '@/config/rules';
import { errorJson, newRequestId } from '@/lib/api-utils';
import { verifyPin } from '@/lib/auth/password';
import { encodeSessionToken } from '@/lib/auth/session';
import { insertAuditLog } from '@/lib/db/queries/audit';
import {
  findUserByLogin,
  recordFailedPin,
  resetFailedPin,
} from '@/lib/db/queries/auth';
import { LoginSchema } from '@/lib/validation/schemas';

export async function POST(req: Request) {
  const reqId = newRequestId();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorJson(400, 'BAD_JSON', 'Permintaan JSON tidak dapat diurai.', undefined, reqId);
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(
      422,
      'VALIDATION_ERROR',
      'Kode koperasi, username, dan PIN wajib diisi.',
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), issue: i.message })),
      reqId,
    );
  }

  const user = findUserByLogin(parsed.data.cooperative_code, parsed.data.username);
  if (!user) {
    return errorJson(
      401,
      'INVALID_CREDENTIALS',
      'Kode koperasi, username, atau PIN salah.',
      undefined,
      reqId,
    );
  }

  if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
    return errorJson(
      423,
      'ACCOUNT_LOCKED',
      `Akun terkunci sementara hingga ${user.locked_until} karena terlalu banyak percobaan PIN gagal.`,
      undefined,
      reqId,
    );
  }

  if (!verifyPin(parsed.data.pin, user.pin_hash)) {
    const res = recordFailedPin(
      user.id,
      RULES.auth.maxFailedAttempts,
      RULES.auth.lockMinutes,
    );
    if (res.lockedUntil) {
      return errorJson(
        423,
        'ACCOUNT_LOCKED',
        `Akun dikunci selama ${RULES.auth.lockMinutes} menit karena ${RULES.auth.maxFailedAttempts} kali PIN salah.`,
        undefined,
        reqId,
      );
    }
    return errorJson(
      401,
      'INVALID_CREDENTIALS',
      'Kode koperasi, username, atau PIN salah.',
      undefined,
      reqId,
    );
  }

  resetFailedPin(user.id);
  insertAuditLog({
    actorId: user.id,
    action: 'LOGIN',
    entity: 'user',
    entityId: user.id,
    meta: { cooperative_code: user.cooperative_code },
  });

  const token = encodeSessionToken({
    userId: user.id,
    cooperativeId: user.cooperative_id,
    cooperativeCode: user.cooperative_code,
    role: user.role,
    displayName: user.display_name,
  });

  const resp = NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      role: user.role,
    },
    cooperative: {
      id: user.cooperative_id,
      code: user.cooperative_code,
      name: user.cooperative_name,
      district: user.cooperative_district,
    },
  });

  resp.cookies.set(RULES.auth.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: RULES.auth.sessionTtlHours * 3600,
    secure: process.env.NODE_ENV === 'production',
  });

  return resp;
}
