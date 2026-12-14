import { NextResponse } from 'next/server';
import { errorJson, newRequestId, requireSession } from '@/lib/api-utils';
import {
  createFarmer,
  findFarmerByMemberCode,
  listFarmers,
} from '@/lib/db/queries/farmers';
import { FarmerCreateSchema } from '@/lib/validation/schemas';

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const farmers = listFarmers(auth.session.cooperativeId);
  return NextResponse.json({ farmers });
}

export async function POST(req: Request) {
  const reqId = newRequestId();
  const auth = await requireSession();
  if (auth.error) return auth.error;

  if (auth.session.role !== 'PENGURUS') {
    return errorJson(
      403,
      'FORBIDDEN',
      'Hanya pengurus yang dapat menambahkan anggota baru.',
      undefined,
      reqId,
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorJson(400, 'BAD_JSON', 'Permintaan JSON tidak dapat diurai.', undefined, reqId);
  }

  const parsed = FarmerCreateSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(
      422,
      'VALIDATION_ERROR',
      'Data anggota tidak valid.',
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), issue: i.message })),
      reqId,
    );
  }

  const existing = findFarmerByMemberCode(
    auth.session.cooperativeId,
    parsed.data.member_code,
  );
  if (existing) {
    return errorJson(
      422,
      'MEMBER_CODE_EXISTS',
      `Kode anggota ${parsed.data.member_code} sudah terdaftar di koperasi ini.`,
      undefined,
      reqId,
    );
  }

  const farmer = createFarmer({
    cooperativeId: auth.session.cooperativeId,
    memberCode: parsed.data.member_code,
    fullName: parsed.data.full_name,
    village: parsed.data.village,
    consentStatus: parsed.data.consent_status ?? 'PENDING',
    nameConsent: parsed.data.name_consent ?? false,
  });

  return NextResponse.json({ farmer }, { status: 201 });
}
