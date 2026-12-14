import crypto from 'node:crypto';
import { db } from '../connection';

export interface PlotWithFarmerRow {
  id: string;
  farmer_id: string;
  plot_code: string;
  input_mode: 'POINT' | 'POLYGON';
  source: 'CSV' | 'GEOJSON' | 'GPS' | 'WALK';
  geometry_geojson: string;
  geom_hash: string;
  centroid_lat: number;
  centroid_lon: number;
  declared_area_ha: number | null;
  computed_area_ha: number | null;
  gps_accuracy_m: number | null;
  capture_meta_json: string | null;
  client_uuid: string | null;
  created_at: string;
  updated_at: string;
  member_code: string;
  full_name: string;
  village: string | null;
  consent_status: 'PENDING' | 'GRANTED' | 'REVOKED';
  name_consent: number;
  cooperative_id: string;
}

export function plotsForLot(
  lotId: string,
  cooperativeId: string,
): PlotWithFarmerRow[] {
  return db()
    .prepare(
      `SELECT p.*, f.member_code, f.full_name, f.village, f.consent_status, f.name_consent, f.cooperative_id
       FROM lot_plots lp
       JOIN plots p   ON p.id = lp.plot_id
       JOIN farmers f ON f.id = p.farmer_id
       JOIN lots l    ON l.id = lp.lot_id
       WHERE lp.lot_id = ? AND l.cooperative_id = ?
       ORDER BY p.created_at ASC`,
    )
    .all(lotId, cooperativeId) as PlotWithFarmerRow[];
}

export function findPlotByIdForCoop(
  plotId: string,
  cooperativeId: string,
): PlotWithFarmerRow | undefined {
  return db()
    .prepare(
      `SELECT p.*, f.member_code, f.full_name, f.village, f.consent_status, f.name_consent, f.cooperative_id
       FROM plots p
       JOIN farmers f ON f.id = p.farmer_id
       WHERE p.id = ? AND f.cooperative_id = ?`,
    )
    .get(plotId, cooperativeId) as PlotWithFarmerRow | undefined;
}

export function findPlotByClientUuid(clientUuid: string): { id: string } | undefined {
  return db()
    .prepare('SELECT id FROM plots WHERE client_uuid = ?')
    .get(clientUuid) as { id: string } | undefined;
}

export function findPlotByFarmerAndCode(
  farmerId: string,
  plotCode: string,
): { id: string } | undefined {
  return db()
    .prepare('SELECT id FROM plots WHERE farmer_id = ? AND plot_code = ?')
    .get(farmerId, plotCode) as { id: string } | undefined;
}

export function insertPlotAndLinkLot(input: {
  id?: string;
  lotId: string;
  farmerId: string;
  plotCode: string;
  inputMode: 'POINT' | 'POLYGON';
  source: 'CSV' | 'GEOJSON' | 'GPS' | 'WALK';
  geometryGeojson: string;
  geomHash: string;
  centroidLat: number;
  centroidLon: number;
  declaredAreaHa: number | null;
  computedAreaHa: number | null;
  gpsAccuracyM: number | null;
  captureMetaJson: string | null;
  clientUuid: string | null;
}): { status: 'created' | 'duplicate_uuid' | 'plot_code_exists'; plotId?: string } {
  if (input.clientUuid) {
    const dup = findPlotByClientUuid(input.clientUuid);
    if (dup) return { status: 'duplicate_uuid', plotId: dup.id };
  }
  const existingCode = findPlotByFarmerAndCode(input.farmerId, input.plotCode);
  if (existingCode) {
    return { status: 'plot_code_exists' };
  }

  const plotId = input.id ?? `plt_${crypto.randomUUID()}`;
  db().transaction(() => {
    db()
      .prepare(
        `INSERT INTO plots (
           id, farmer_id, plot_code, input_mode, source, geometry_geojson, geom_hash,
           centroid_lat, centroid_lon, declared_area_ha, computed_area_ha,
           gps_accuracy_m, capture_meta_json, client_uuid
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        plotId,
        input.farmerId,
        input.plotCode,
        input.inputMode,
        input.source,
        input.geometryGeojson,
        input.geomHash,
        input.centroidLat,
        input.centroidLon,
        input.declaredAreaHa,
        input.computedAreaHa,
        input.gpsAccuracyM,
        input.captureMetaJson,
        input.clientUuid,
      );

    db()
      .prepare('INSERT OR IGNORE INTO lot_plots (lot_id, plot_id) VALUES (?, ?)')
      .run(input.lotId, plotId);
    // K-12: bila ada kebun baru sejak run terakhir, status lot kembali DRAFT
    db()
      .prepare("UPDATE lots SET status = 'DRAFT' WHERE id = ? AND status != 'CHECKING'")
      .run(input.lotId);
  })();

  return { status: 'created', plotId };
}
