import { NextResponse } from 'next/server';
import { RULES } from '@/config/rules';

export async function POST() {
  const resp = NextResponse.json({ ok: true });
  resp.cookies.set(RULES.auth.cookieName, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return resp;
}
