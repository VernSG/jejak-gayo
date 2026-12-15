import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, closeDb } from '../lib/db/connection';
import { hashPin } from '../lib/auth/password';
import {
  computeCentroidAndArea,
  normalizeGeometry,
  type SupportedGeometry,
} from '../lib/geo/normalize';
import { computeGeomHash } from '../lib/geo/hash';
import { serializeGeometry6 } from '../lib/geo/serialize';

function upsertFarmer(input: {
  id: string;
  coopId: string;
  memberCode: string;
  fullName: string;
  village: string;
  consentStatus: 'PENDING' | 'GRANTED' | 'REVOKED';
  nameConsent: number;
}) {
  db()
    .prepare(
      `INSERT INTO farmers (id, cooperative_id, member_code, full_name, village, consent_status, name_consent, consent_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 'PENDING' THEN NULL ELSE datetime('now') END)
       ON CONFLICT(cooperative_id, member_code) DO UPDATE SET
         full_name = excluded.full_name,
         village = excluded.village,
         consent_status = excluded.consent_status,
         name_consent = excluded.name_consent`,
    )
    .run(
      input.id,
      input.coopId,
      input.memberCode,
      input.fullName,
      input.village,
      input.consentStatus,
      input.nameConsent,
      input.consentStatus,
    );
}

function upsertPlot(input: {
  id: string;
  lotId: string;
  farmerId: string;
  plotCode: string;
  source: 'CSV' | 'GEOJSON' | 'GPS' | 'WALK';
  geometry: SupportedGeometry;
  declaredAreaHa: number;
  gpsAccuracyM?: number | null;
  captureMeta?: Record<string, unknown> | null;
}) {
  const norm = normalizeGeometry(input.geometry);
  const geomHash = computeGeomHash(norm);
  const { centroidLat, centroidLon, computedAreaHa } = computeCentroidAndArea(norm);
  const geojsonStr = serializeGeometry6(norm);

  db()
    .prepare(
      `INSERT INTO plots (
         id, farmer_id, plot_code, input_mode, source, geometry_geojson, geom_hash,
         centroid_lat, centroid_lon, declared_area_ha, computed_area_ha,
         gps_accuracy_m, capture_meta_json
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(farmer_id, plot_code) DO UPDATE SET
         geometry_geojson = excluded.geometry_geojson,
         geom_hash = excluded.geom_hash,
         centroid_lat = excluded.centroid_lat,
         centroid_lon = excluded.centroid_lon,
         declared_area_ha = excluded.declared_area_ha,
         computed_area_ha = excluded.computed_area_ha`,
    )
    .run(
      input.id,
      input.farmerId,
      input.plotCode,
      norm.type === 'Point' ? 'POINT' : 'POLYGON',
      input.source,
      geojsonStr,
      geomHash,
      centroidLat,
      centroidLon,
      input.declaredAreaHa,
      computedAreaHa,
      input.gpsAccuracyM ?? null,
      input.captureMeta ? JSON.stringify(input.captureMeta) : null,
    );

  db()
    .prepare('INSERT OR IGNORE INTO lot_plots (lot_id, plot_id) VALUES (?, ?)')
    .run(input.lotId, input.id);
}

interface DemoPoints {
  points: Array<{ sample: string; map_class: string; lat: number; lon: number }>;
  walk_polygon: Array<[number, number]>;
}

/**
 * Lot demo 25 kebun. Koordinat nyata dari blok uji peta terbuka (ADR-021), tetapi petani,
 * desa, dan luasnya SINTETIS. 20 kebun diperiksa AI; 5 kebun memperlihatkan kasus sanitizer.
 */
function seedDemoLot(coopId: string) {
  const demo = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'data/seed/demo_points.json'), 'utf8'),
  ) as DemoPoints;
  const lotId = 'lot_demo_citra';
  db()
    .prepare(
      `INSERT INTO lots (id, cooperative_id, lot_code, harvest_season, status)
       VALUES (?, ?, 'LOT-DEMO-CITRA', '2026/2027', 'DRAFT')
       ON CONFLICT(cooperative_id, lot_code) DO NOTHING`,
    )
    .run(lotId, coopId);

  let n = 0;
  const add = (input: {
    source: 'CSV' | 'GEOJSON' | 'GPS' | 'WALK';
    geometry: SupportedGeometry;
    areaHa: number;
    consent?: 'PENDING' | 'GRANTED';
    gpsAccuracyM?: number;
  }) => {
    n += 1;
    const no = String(n).padStart(2, '0');
    const farmerId = `frm_demo_${no}`;
    upsertFarmer({
      id: farmerId,
      coopId,
      memberCode: `SINTETIS-D${no}`,
      fullName: `Petani Sintetis ${no}`,
      village: `Desa Contoh ${'ABCDE'[n % 5]}`,
      consentStatus: input.consent ?? 'GRANTED',
      nameConsent: n % 2,
    });
    upsertPlot({
      id: `plt_demo_${no}`,
      lotId,
      farmerId,
      plotCode: `DEMO-${no}`,
      source: input.source,
      geometry: input.geometry,
      declaredAreaHa: input.areaHa,
      gpsAccuracyM: input.gpsAccuracyM,
    });
    return `plt_demo_${no}`;
  };
  const point = (lon: number, lat: number): SupportedGeometry => ({
    type: 'Point',
    coordinates: [lon, lat],
  });
  const square = (lon: number, lat: number): SupportedGeometry => ({
    type: 'Polygon',
    coordinates: [
      [[0, 0], [0.001011, 0], [0.001011, 0.001011], [0, 0.001011], [0, 0]].map(
        ([dx, dy]): [number, number] => [
          Number((lon + dx).toFixed(6)),
          Number((lat + dy).toFixed(6)),
        ],
      ),
    ],
  });

  demo.points.forEach((p, i) =>
    add({ source: 'CSV', geometry: point(p.lon, p.lat), areaHa: (6 + ((i * 7) % 12)) / 10 }),
  );
  add({
    source: 'WALK',
    geometry: { type: 'Polygon', coordinates: [demo.walk_polygon] },
    areaHa: 4.1,
    gpsAccuracyM: 6,
  });

  // Lima kasus sanitizer di sekitar titik pertama.
  const { lon, lat } = demo.points[0];
  const at = (dx: number, dy: number) => [Number((lon + dx).toFixed(6)), Number((lat + dy).toFixed(6))];
  const [bigLon, bigLat] = at(0.003111, 0.002113);
  add({ source: 'GPS', geometry: point(bigLon, bigLat), areaHa: 4.6, gpsAccuracyM: 8 });
  const [pendLon, pendLat] = at(-0.003113, 0.002117);
  add({ source: 'CSV', geometry: point(pendLon, pendLat), areaHa: 1.1, consent: 'PENDING' });
  const [ovlLon, ovlLat] = at(0.004117, -0.003119);
  add({ source: 'GEOJSON', geometry: square(ovlLon, ovlLat), areaHa: 1.2 });
  add({ source: 'GEOJSON', geometry: square(ovlLon + 0.0005, ovlLat + 0.0005), areaHa: 1.2 });
  const [swapLon, swapLat] = at(-0.004119, -0.003121);
  const swapped = add({ source: 'CSV', geometry: point(swapLon, swapLat), areaHa: 0.9 });
  // Koordinat tertukar disimpan langsung agar terbaca oleh sanitizer.
  db()
    .prepare(
      `UPDATE plots SET geometry_geojson = ?, geom_hash = ?, centroid_lat = ?, centroid_lon = ?,
         capture_meta_json = ? WHERE id = ?`,
    )
    .run(
      `{"type":"Point","coordinates":[${swapLat.toFixed(6)},${swapLon.toFixed(6)}]}`,
      crypto.createHash('sha256').update(`POINT|${swapLat.toFixed(6)},${swapLon.toFixed(6)}`).digest('hex'),
      swapLon,
      swapLat,
      JSON.stringify({ raw_coords_text: [{ lat: swapLon.toFixed(6), lon: swapLat.toFixed(6) }] }),
      swapped,
    );
  console.log(`Lot LOT-DEMO-CITRA siap (${n} kebun; petani SINTETIS).`);
}

function main() {
  const conn = db();

  // 1. Koperasi dev SINTETIS (KOP-DEV)
  const coopId = 'coop_dev_01';
  conn
    .prepare(
      `INSERT INTO cooperatives (id, code, name, district)
       VALUES (?, 'KOP-DEV', 'Koperasi Sintetis Gayo (DEV)', 'ACEH_TENGAH')
       ON CONFLICT(code) DO NOTHING`,
    )
    .run(coopId);

  // 2. Pengguna dev: pengurus & petugas (PIN: 123456)
  const pinHash = hashPin('123456');
  conn
    .prepare(
      `INSERT INTO users (id, cooperative_id, username, display_name, role, pin_hash)
       VALUES (?, ?, 'pengurus', 'Pengurus Sintetis', 'PENGURUS', ?)
       ON CONFLICT(cooperative_id, username) DO NOTHING`,
    )
    .run('usr_dev_pengurus', coopId, pinHash);

  conn
    .prepare(
      `INSERT INTO users (id, cooperative_id, username, display_name, role, pin_hash)
       VALUES (?, ?, 'petugas', 'Petugas Sintetis', 'PETUGAS', ?)
       ON CONFLICT(cooperative_id, username) DO NOTHING`,
    )
    .run('usr_dev_petugas', coopId, pinHash);

  // Koperasi kedua untuk uji isolasi lintas koperasi (SEC-02)
  const coop2Id = 'coop_dev_02';
  conn
    .prepare(
      `INSERT INTO cooperatives (id, code, name, district)
       VALUES (?, 'KOP-LAIN', 'Koperasi Pembanding (DEV)', 'BENER_MERIAH')
       ON CONFLICT(code) DO NOTHING`,
    )
    .run(coop2Id);
  conn
    .prepare(
      `INSERT INTO users (id, cooperative_id, username, display_name, role, pin_hash)
       VALUES (?, ?, 'pengurus', 'Pengurus Koperasi Lain', 'PENGURUS', ?)
       ON CONFLICT(cooperative_id, username) DO NOTHING`,
    )
    .run('usr_lain_pengurus', coop2Id, pinHash);

  // 3. Lot demo SINTETIS
  const lotId = 'lot_dev_demo';
  conn
    .prepare(
      `INSERT INTO lots (id, cooperative_id, lot_code, harvest_season, status)
       VALUES (?, ?, 'LOT-DEV-2026', '2026/2027', 'DRAFT')
       ON CONFLICT(cooperative_id, lot_code) DO NOTHING`,
    )
    .run(lotId, coopId);

  const lot2Id = 'lot_lain_01';
  conn
    .prepare(
      `INSERT INTO lots (id, cooperative_id, lot_code, harvest_season, status)
       VALUES (?, ?, 'LOT-LAIN-01', '2026/2027', 'DRAFT')
       ON CONFLICT(cooperative_id, lot_code) DO NOTHING`,
    )
    .run(lot2Id, coop2Id);

  // 4. Petani SINTETIS (mencakup semua kasus §6.8)
  const farmers = [
    { id: 'frm_dev_01', memberCode: 'SINTETIS-01', fullName: 'Petani Sintetis Hijau', village: 'Desa Sintetis A', consentStatus: 'GRANTED' as const, nameConsent: 1 },
    { id: 'frm_dev_02', memberCode: 'SINTETIS-02', fullName: 'Petani Sintetis Merah', village: 'Desa Sintetis B', consentStatus: 'GRANTED' as const, nameConsent: 0 },
    { id: 'frm_dev_03', memberCode: 'SINTETIS-03', fullName: 'Petani Sintetis Keyakinan Rendah', village: 'Desa Sintetis C', consentStatus: 'GRANTED' as const, nameConsent: 1 },
    { id: 'frm_dev_04', memberCode: 'SINTETIS-04', fullName: 'Petani Sintetis Pending', village: 'Desa Sintetis D', consentStatus: 'PENDING' as const, nameConsent: 0 },
    { id: 'frm_dev_05', memberCode: 'SINTETIS-05', fullName: 'Petani Sintetis Swap', village: 'Desa Sintetis E', consentStatus: 'GRANTED' as const, nameConsent: 0 },
    { id: 'frm_dev_06', memberCode: 'SINTETIS-06', fullName: 'Petani Sintetis Luas', village: 'Desa Sintetis F', consentStatus: 'GRANTED' as const, nameConsent: 1 },
    { id: 'frm_dev_07', memberCode: 'SINTETIS-07', fullName: 'Petani Sintetis Overlap A', village: 'Desa Sintetis G', consentStatus: 'GRANTED' as const, nameConsent: 1 },
    { id: 'frm_dev_08', memberCode: 'SINTETIS-08', fullName: 'Petani Sintetis Overlap B', village: 'Desa Sintetis G', consentStatus: 'GRANTED' as const, nameConsent: 0 },
    { id: 'frm_dev_09', memberCode: 'SINTETIS-09', fullName: 'Petani Sintetis Walk', village: 'Desa Sintetis H', consentStatus: 'GRANTED' as const, nameConsent: 1 },
  ];
  for (const f of farmers) {
    upsertFarmer({ ...f, coopId });
  }

  // 5. Kebun SINTETIS di dalam boundary placeholder (lon 96.45..97.35, lat 4.25..4.95)
  // Kasus Hijau
  upsertPlot({
    id: 'plt_dev_hijau',
    lotId,
    farmerId: 'frm_dev_01',
    plotCode: 'KBN-HIJAU-01',
    source: 'CSV',
    geometry: { type: 'Point', coordinates: [96.823456, 4.612345] },
    declaredAreaHa: 1.4,
  });

  // Kasus Merah
  upsertPlot({
    id: 'plt_dev_merah',
    lotId,
    farmerId: 'frm_dev_02',
    plotCode: 'KBN-MERAH-01',
    source: 'CSV',
    geometry: { type: 'Point', coordinates: [96.834567, 4.623456] },
    declaredAreaHa: 1.8,
  });

  // Kasus Keyakinan Rendah (0.79)
  upsertPlot({
    id: 'plt_dev_lowconf',
    lotId,
    farmerId: 'frm_dev_03',
    plotCode: 'KBN-LOWCONF-01',
    source: 'CSV',
    geometry: { type: 'Point', coordinates: [96.845678, 4.634567] },
    declaredAreaHa: 1.2,
  });

  // Kasus Persetujuan PENDING
  upsertPlot({
    id: 'plt_dev_pending',
    lotId,
    farmerId: 'frm_dev_04',
    plotCode: 'KBN-PENDING-01',
    source: 'CSV',
    geometry: { type: 'Point', coordinates: [96.856789, 4.645678] },
    declaredAreaHa: 1.5,
  });

  // Kasus Lintang-Bujur Tertukar (lon=4.656789, lat=96.867890)
  // Simpan langsung tanpa normalisasi agar tetap tertukar untuk diuji sanitizer
  const swapGeom = '{"type":"Point","coordinates":[4.656789,96.867890]}';
  const swapHash = crypto.createHash('sha256').update('POINT|4.656789,96.867890').digest('hex');
  conn
    .prepare(
      `INSERT INTO plots (
         id, farmer_id, plot_code, input_mode, source, geometry_geojson, geom_hash,
         centroid_lat, centroid_lon, declared_area_ha, capture_meta_json
       ) VALUES (?, ?, ?, 'POINT', 'CSV', ?, ?, ?, ?, ?, ?)
       ON CONFLICT(farmer_id, plot_code) DO NOTHING`,
    )
    .run('plt_dev_swap', 'frm_dev_05', 'KBN-SWAP-01', swapGeom, swapHash, 96.86789, 4.656789, 1.1,
      JSON.stringify({ raw_coords_text: [{ lat: '96.867890', lon: '4.656789' }] }));
  conn
    .prepare('INSERT OR IGNORE INTO lot_plots (lot_id, plot_id) VALUES (?, ?)')
    .run(lotId, 'plt_dev_swap');

  // Kasus Titik dengan Luas >= 4 ha
  upsertPlot({
    id: 'plt_dev_bigpt',
    lotId,
    farmerId: 'frm_dev_06',
    plotCode: 'KBN-BIGPT-01',
    source: 'GPS',
    geometry: { type: 'Point', coordinates: [96.878901, 4.66789] },
    declaredAreaHa: 4.5,
    gpsAccuracyM: 8.5,
  });

  // Kasus Overlap dua petani berbeda
  upsertPlot({
    id: 'plt_dev_ovl_a',
    lotId,
    farmerId: 'frm_dev_07',
    plotCode: 'KBN-OVL-A',
    source: 'GEOJSON',
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [96.900000, 4.700000],
        [96.902000, 4.700000],
        [96.902000, 4.702000],
        [96.900000, 4.702000],
        [96.900000, 4.700000],
      ]],
    },
    declaredAreaHa: 4.9,
  });

  upsertPlot({
    id: 'plt_dev_ovl_b',
    lotId,
    farmerId: 'frm_dev_08',
    plotCode: 'KBN-OVL-B',
    source: 'GEOJSON',
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [96.901000, 4.701000],
        [96.903000, 4.701000],
        [96.903000, 4.703000],
        [96.901000, 4.703000],
        [96.901000, 4.701000],
      ]],
    },
    declaredAreaHa: 4.9,
  });

  // Kasus Kebun WALK (>= 4 ha, valid, Hijau)
  upsertPlot({
    id: 'plt_dev_walk',
    lotId,
    farmerId: 'frm_dev_09',
    plotCode: 'KBN-WALK-01',
    source: 'WALK',
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [96.920000, 4.720000],
        [96.922500, 4.720000],
        [96.922500, 4.722500],
        [96.920000, 4.722500],
        [96.920000, 4.720000],
      ]],
    },
    declaredAreaHa: 7.7,
    gpsAccuracyM: 12.0,
    captureMeta: { point_count: 5, worst_accuracy_m: 12.0, duration_s: 340 },
  });

  if (process.argv.includes('--demo')) seedDemoLot(coopId);

  console.log('Seed SINTETIS selesai untuk koperasi KOP-DEV (lot LOT-DEV-2026).');
  closeDb();
}

main();
