import { NextResponse } from 'next/server';
import { RULES } from '@/config/rules';
import { errorJson, newRequestId, requireSession } from '@/lib/api-utils';
import { findFarmerById } from '@/lib/db/queries/farmers';
import { findLotById } from '@/lib/db/queries/lots';
import { insertPlotAndLinkLot } from '@/lib/db/queries/plots';
import { computeGeomHash } from '@/lib/geo/hash';
import {
  computeCentroidAndArea,
  findGeometryProblem,
  normalizeGeometry,
  type SupportedGeometry,
} from '@/lib/geo/normalize';
import { serializeGeometry6 } from '@/lib/geo/serialize';
import { getReasonMessage } from '@/lib/messages.id';
import { PlotCreateSchema } from '@/lib/validation/schemas';

export async function POST(req: Request) {
  const reqId = newRequestId();
  const auth = await requireSession();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorJson(400, 'BAD_JSON', 'JSON tidak dapat diurai.', undefined, reqId);
  }

  const parsed = PlotCreateSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(
      422,
      'VALIDATION_ERROR',
      'Data kebun tidak valid.',
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), issue: i.message })),
      reqId,
    );
  }

  const d = parsed.data;
  const lot = findLotById(d.lot_id, auth.session.cooperativeId);
  if (!lot) {
    return errorJson(422, 'LOT_NOT_FOUND', 'Lot tidak ditemukan di koperasi ini.', undefined, reqId);
  }
  const farmer = findFarmerById(d.farmer_id, auth.session.cooperativeId);
  if (!farmer) {
    return errorJson(422, 'FARMER_NOT_FOUND', 'Anggota tidak ditemukan.', undefined, reqId);
  }
  if (farmer.consent_status === 'REVOKED') {
    return errorJson(422, 'CONSENT_REVOKED', 'Persetujuan petani telah dicabut.', undefined, reqId);
  }

  const inputMode = d.geometry.type === 'Point' ? 'POINT' : 'POLYGON';
  if (inputMode === 'POINT' && d.declared_area_ha >= RULES.eudr.polygonRequiredHa) {
    return errorJson(
      422,
      'GEOM_POLYGON_REQUIRED',
      `Kebun dengan luas >= ${RULES.eudr.polygonRequiredHa} ha wajib dicatat sebagai poligon.`,
      undefined,
      reqId,
    );
  }

  const problem = findGeometryProblem(d.geometry);
  if (problem) {
    return errorJson(422, problem, getReasonMessage(problem), undefined, reqId);
  }

  const norm = normalizeGeometry(d.geometry as SupportedGeometry);
  const geomHash = computeGeomHash(norm);
  const { centroidLat, centroidLon, computedAreaHa } = computeCentroidAndArea(norm);
  const geometryGeojson = serializeGeometry6(norm);

  const res = insertPlotAndLinkLot({
    lotId: lot.id,
    farmerId: farmer.id,
    plotCode: d.plot_code,
    inputMode,
    source: d.source,
    geometryGeojson,
    geomHash,
    centroidLat,
    centroidLon,
    declaredAreaHa: d.declared_area_ha,
    computedAreaHa,
    gpsAccuracyM: d.gps_accuracy_m ?? null,
    captureMetaJson: d.capture_meta ? JSON.stringify(d.capture_meta) : null,
    clientUuid: d.client_uuid,
  });

  if (res.status === 'duplicate_uuid') {
    return NextResponse.json({ duplicate: true, plot_id: res.plotId }, { status: 200 });
  }
  if (res.status === 'plot_code_exists') {
    return errorJson(
      422,
      'PLOT_CODE_EXISTS',
      `Kode kebun ${d.plot_code} sudah terdaftar untuk petani tersebut.`,
      undefined,
      reqId,
    );
  }

  return NextResponse.json({ plot_id: res.plotId, geom_hash: geomHash }, { status: 201 });
}
