import { NextResponse } from 'next/server';
import { errorJson, newRequestId, requireSession } from '@/lib/api-utils';
import { createLot, listLots } from '@/lib/db/queries/lots';
import { LotCreateSchema } from '@/lib/validation/schemas';

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const lots = listLots(auth.session.cooperativeId);
  return NextResponse.json({ lots });
}

export async function POST(req: Request) {
  const reqId = newRequestId();
  const auth = await requireSession();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorJson(400, 'BAD_JSON', 'Permintaan JSON tidak dapat diurai.', undefined, reqId);
  }

  const parsed = LotCreateSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(
      422,
      'VALIDATION_ERROR',
      'Kode lot dan musim panen wajib diisi.',
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), issue: i.message })),
      reqId,
    );
  }

  try {
    const lot = createLot({
      cooperativeId: auth.session.cooperativeId,
      lotCode: parsed.data.lot_code,
      harvestSeason: parsed.data.harvest_season,
    });
    return NextResponse.json({ lot }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE')) {
      return errorJson(
        422,
        'LOT_CODE_EXISTS',
        `Kode lot ${parsed.data.lot_code} sudah ada di koperasi ini.`,
        undefined,
        reqId,
      );
    }
    return errorJson(500, 'INTERNAL_ERROR', 'Gagal membuat lot.', undefined, reqId);
  }
}
