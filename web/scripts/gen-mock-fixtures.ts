import fs from 'node:fs';
import path from 'node:path';
import { computeGeomHash, computeThumbKey } from '../lib/geo/hash';
import { normalizeGeometry, type SupportedGeometry } from '../lib/geo/normalize';
import { RULES } from '../config/rules';

interface MockCaseDef {
  label: string;
  geometry: SupportedGeometry;
  class_pred: 'HUTAN_ALAMI' | 'KOPI_BERPELINDUNG' | 'LAHAN_BARU_DIBUKA' | 'NON_VEGETASI';
  probs: Record<string, number>;
  confidence: number;
  cos_sim: number;
  euclid_dist: number;
  coffee_p_base: number;
  coffee_p_cur: number;
}

const CASES: MockCaseDef[] = [
  {
    label: 'SINTETIS Hijau — Kopi Berpelindung Stabil (Titik)',
    geometry: { type: 'Point', coordinates: [96.823456, 4.612345] },
    class_pred: 'KOPI_BERPELINDUNG',
    probs: {
      HUTAN_ALAMI: 0.04,
      KOPI_BERPELINDUNG: 0.92,
      LAHAN_BARU_DIBUKA: 0.02,
      NON_VEGETASI: 0.02,
    },
    confidence: 0.92,
    cos_sim: 0.94,
    euclid_dist: 0.21,
    coffee_p_base: 0.85,
    coffee_p_cur: 0.87,
  },
  {
    label: 'SINTETIS Merah — Lahan Baru Dibuka Pasca-2020',
    geometry: { type: 'Point', coordinates: [96.834567, 4.623456] },
    class_pred: 'LAHAN_BARU_DIBUKA',
    probs: {
      HUTAN_ALAMI: 0.05,
      KOPI_BERPELINDUNG: 0.03,
      LAHAN_BARU_DIBUKA: 0.89,
      NON_VEGETASI: 0.03,
    },
    confidence: 0.89,
    cos_sim: 0.42,
    euclid_dist: 1.48,
    coffee_p_base: 0.12,
    coffee_p_cur: 0.08,
  },
  {
    label: 'SINTETIS Kuning — Keyakinan Rendah (0.79)',
    geometry: { type: 'Point', coordinates: [96.845678, 4.634567] },
    class_pred: 'KOPI_BERPELINDUNG',
    probs: {
      HUTAN_ALAMI: 0.15,
      KOPI_BERPELINDUNG: 0.79,
      LAHAN_BARU_DIBUKA: 0.04,
      NON_VEGETASI: 0.02,
    },
    confidence: 0.79,
    cos_sim: 0.91,
    euclid_dist: 0.34,
    coffee_p_base: 0.72,
    coffee_p_cur: 0.74,
  },
  {
    label: 'SINTETIS Hijau — Kebun WALK (>= 4 ha)',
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
    class_pred: 'KOPI_BERPELINDUNG',
    probs: {
      HUTAN_ALAMI: 0.03,
      KOPI_BERPELINDUNG: 0.94,
      LAHAN_BARU_DIBUKA: 0.01,
      NON_VEGETASI: 0.02,
    },
    confidence: 0.94,
    cos_sim: 0.95,
    euclid_dist: 0.19,
    coffee_p_base: 0.88,
    coffee_p_cur: 0.89,
  },
];

function main() {
  const byGeomHash: Record<string, unknown> = {};
  for (const c of CASES) {
    const norm = normalizeGeometry(c.geometry);
    const geomHash = computeGeomHash(norm);
    const baseKey = computeThumbKey(geomHash, RULES.years.baseline);
    const curKey = computeThumbKey(geomHash, RULES.years.embedding);

    let minLon = 180;
    let minLat = 90;
    let maxLon = -180;
    let maxLat = -90;
    const pts =
      norm.type === 'Point' ? [norm.coordinates] : norm.coordinates[0];
    for (const [lon, lat] of pts) {
      if (lon < minLon) minLon = lon;
      if (lat < minLat) minLat = lat;
      if (lon > maxLon) maxLon = lon;
      if (lat > maxLat) maxLat = lat;
    }

    byGeomHash[geomHash] = {
      label: c.label,
      simulation: true,
      class_pred: c.class_pred,
      probs: c.probs,
      confidence: c.confidence,
      features: {
        cos_sim: c.cos_sim,
        euclid_dist: c.euclid_dist,
        coffee_p_base: c.coffee_p_base,
        coffee_p_cur: c.coffee_p_cur,
      },
      thumbs: {
        base_key: baseKey,
        cur_key: curKey,
        bbox: [
          Number((minLon - 0.002).toFixed(6)),
          Number((minLat - 0.002).toFixed(6)),
          Number((maxLon + 0.002).toFixed(6)),
          Number((maxLat + 0.002).toFixed(6)),
        ],
      },
    };
  }

  const outPath = path.resolve(process.cwd(), '../shared/fixtures/demo_results.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        _warning:
          'DATA SIMULASI SINTETIS. Bukan hasil Google Earth Engine atau model terlatih nyata.',
        model_version: 'mock_simulasi_v1.1',
        years: RULES.years,
        by_geom_hash: byGeomHash,
      },
      null,
      2,
    ),
    'utf8',
  );
  console.log('Fixture mock SINTETIS ditulis ke:', outPath);
}

main();
