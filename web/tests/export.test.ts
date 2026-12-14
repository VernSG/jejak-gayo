import { describe, expect, it } from 'vitest';
import { buildExportGeojson } from '@/lib/export/geojson';
import { sha256Buffer } from '@/lib/export/hash';
import type { PlotWithFarmerRow } from '@/lib/db/queries/plots';
import type { CheckRow } from '@/lib/db/queries/runs';

describe('export: GeoJSON 6 desimal, simulation flag, name_consent, SHA-256', () => {
  it('preserves geometry type, 6 decimals, simulation=true, and respects name_consent', () => {
    const plot: PlotWithFarmerRow = {
      id: 'plt_1',
      farmer_id: 'frm_1',
      plot_code: 'KBN-01',
      input_mode: 'POLYGON',
      source: 'WALK',
      geometry_geojson:
        '{"type":"Polygon","coordinates":[[[96.92,4.72],[96.9225,4.72],[96.9225,4.7225],[96.92,4.7225],[96.92,4.72]]]}',
      geom_hash: 'a'.repeat(64),
      centroid_lat: 4.72125,
      centroid_lon: 96.92125,
      declared_area_ha: 3.2,
      computed_area_ha: 3.1,
      gps_accuracy_m: 10,
      capture_meta_json: null,
      client_uuid: null,
      created_at: '',
      updated_at: '',
      member_code: 'M-1',
      full_name: 'Petani Uji',
      village: 'Desa Uji',
      consent_status: 'GRANTED',
      name_consent: 1,
      cooperative_id: 'coop_1',
    };

    const check: CheckRow = {
      id: 'chk_1',
      plot_id: 'plt_1',
      lot_id: 'lot_1',
      run_id: 'run_1',
      state: 'DONE',
      light: 'GREEN',
      reason_code: 'STABLE_SHADE_COFFEE',
      class_pred: 'KOPI_BERPELINDUNG',
      probs_json: null,
      confidence: 0.94,
      cos_sim: 0.95,
      euclid_dist: 0.19,
      coffee_p_base: 0.88,
      coffee_p_cur: 0.89,
      model_version: 'mock_v1',
      data_source: 'MOCK',
      thumb_base_key: null,
      thumb_cur_key: null,
      latency_ms: 10,
      created_at: '',
    };

    const geojson = buildExportGeojson({
      lotCode: 'LOT-01',
      district: 'ACEH_TENGAH',
      checkDate: '2026-12-31T00:00:00Z',
      isSimulation: true,
      includeProducerName: true,
      entries: [{ plot, check }],
    });

    expect(geojson).toContain('[96.920000,4.720000]');
    expect(geojson).toContain('"simulation":true');
    expect(geojson).toContain('"producer_name":"Petani Uji"');
    expect(geojson).toContain('"area_ha":3.1');
    expect(sha256Buffer(geojson)).toMatch(/^[a-f0-9]{64}$/);
  });
});
