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
import { SyncSchema } from '@/lib/validation/schemas';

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

  const parsed = SyncSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(
      422,
      'VALIDATION_ERROR',
      'Payload sinkronisasi tidak valid (maksimal 20 item).',
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), issue: i.message })),
      reqId,
    );
  }

  const accepted: string[] = [];
  const duplicates: string[] = [];
  const failed: Array<{ client_uuid: string; code: string }> = [];

  for (const item of parsed.data.items) {
    const d = item.payload;
    const lot = findLotById(d.lot_id, auth.session.cooperativeId);
    if (!lot) {
      failed.push({ client_uuid: item.client_uuid, code: 'LOT_NOT_FOUND' });
      continue;
    }

    const farmer = findFarmerById(d.farmer_id, auth.session.cooperativeId);
    if (!farmer) {
      failed.push({ client_uuid: item.client_uuid, code: 'FARMER_NOT_FOUND' });
      continue;
    }
    if (farmer.consent_status === 'REVOKED') {
      failed.push({ client_uuid: item.client_uuid, code: 'CONSENT_REVOKED' });
      continue;
    }

    const inputMode = d.geometry.type === 'Point' ? 'POINT' : 'POLYGON';
    if (inputMode === 'POINT' && d.declared_area_ha >= RULES.eudr.polygonRequiredHa) {
      failed.push({ client_uuid: item.client_uuid, code: 'GEOM_POLYGON_REQUIRED' });
      continue;
    }

    const problem = findGeometryProblem(d.geometry);
    if (problem) {
      failed.push({ client_uuid: item.client_uuid, code: problem });
      continue;
    }

    const norm = normalizeGeometry(d.geometry as SupportedGeometry);
    const geomHash = computeGeomHash(norm);
    const { centroidLat, centroidLon, computedAreaHa } = computeCentroidAndArea(norm);
    const geometryGeojson = serializeGeometry6(norm);

    // K-16b: Konflik UNIQUE(farmer_id, plot_code) dipetakan ke failed[], bukan exception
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
      clientUuid: item.client_uuid,
    });

    if (res.status === 'duplicate_uuid') {
      duplicates.push(item.client_uuid);
    } else if (res.status === 'plot_code_exists') {
      failed.push({ client_uuid: item.client_uuid, code: 'PLOT_CODE_EXISTS' });
    } else {
      accepted.push(item.client_uuid);
    }
  }

  return NextResponse.json({ accepted, duplicates, failed });
}
