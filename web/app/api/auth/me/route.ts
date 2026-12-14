import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/api-utils';
import { findUserById } from '@/lib/db/queries/auth';

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const user = findUserById(auth.session.userId);
  if (!user) {
    return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 });
  }

  return NextResponse.json({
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
}
