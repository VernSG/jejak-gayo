import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { RULES } from '@/config/rules';
import { getSessionFromCookies, type SessionPayload } from './auth/session';

export function newRequestId(): string {
  return `req_${crypto.randomUUID().slice(0, 12)}`;
}

export function errorJson(
  status: number,
  code: string,
  message: string,
  details?: Array<{ field: string; issue: string }>,
  requestId = newRequestId(),
) {
  return NextResponse.json(
    {
      request_id: requestId,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    { status },
  );
}

export async function requireSession(): Promise<
  { session: SessionPayload; error?: never } | { session?: never; error: NextResponse }
> {
  const session = await getSessionFromCookies();
  if (!session) {
    return {
      error: errorJson(401, 'UNAUTHORIZED', 'Sesi tidak valid atau telah berakhir.'),
    };
  }
  return { session };
}

/** Koordinat di log harus memakai fungsi ini (NFR privasi). */
export function roundCoordLog(val: number): number {
  return Number(val.toFixed(RULES.logging.coordPrecision));
}
