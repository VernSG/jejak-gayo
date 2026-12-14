import { NextResponse } from 'next/server';
import { errorJson, newRequestId, requireSession } from '@/lib/api-utils';
import { updateFarmerConsent } from '@/lib/db/queries/farmers';
import { FarmerConsentPatchSchema } from '@/lib/validation/schemas';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const reqId = newRequestId();
  const auth = await requireSession();
  if (auth.error) return auth.error;

  if (auth.session.role !== 'PENGURUS') {
    return errorJson(
      403,
      'FORBIDDEN',
      'Hanya pengurus yang dapat mengubah status persetujuan petani.',
      undefined,
      reqId,
    );
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorJson(400, 'BAD_JSON', 'Permintaan JSON tidak dapat diurai.', undefined, reqId);
  }

  const parsed = FarmerConsentPatchSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(
      422,
      'VALIDATION_ERROR',
      'Status persetujuan tidak valid.',
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), issue: i.message })),
      reqId,
    );
  }

  const result = updateFarmerConsent({
    farmerId: id,
    cooperativeId: auth.session.cooperativeId,
    actorId: auth.session.userId,
    consentStatus: parsed.data.consent_status,
    nameConsent: parsed.data.name_consent,
  });

  if (!result) {
    return errorJson(404, 'FARMER_NOT_FOUND', 'Anggota tidak ditemukan.', undefined, reqId);
  }

  return NextResponse.json({
    farmer: result.farmer,
    deleted_plots: result.deletedPlots,
  });
}
