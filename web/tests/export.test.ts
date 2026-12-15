import zlib from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { buildExportGeojson } from '@/lib/export/geojson';
import { computeMiniMapExtent } from '@/lib/export/minimap';
import { sha256Buffer } from '@/lib/export/hash';
import { buildExportPdfBuffer } from '@/lib/export/pdf';
import type { PlotWithFarmerRow } from '@/lib/db/queries/plots';
import type { CheckRow, CheckRunRow } from '@/lib/db/queries/runs';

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
  thumb_bbox_json: null,
  latency_ms: 10,
  created_at: '',
};

const run = {
  id: 'run_1', lot_id: 'lot_1', state: 'DONE', mode: 'mock', baseline_year: 2020,
  embedding_year: 2025, coffee_year: 2024, model_version: 'mock_v1', total: 1, done: 1,
  error_code: null, started_by: 'u1', started_at: '', finished_at: '',
} as CheckRunRow;

/** Objek PDF menurut nomornya: kamus, dan isi stream yang sudah dibuka. */
function pdfObjects(pdf: Buffer): Map<number, { dict: string; data: Buffer }> {
  const raw = pdf.toString('latin1');
  const objects = new Map<number, { dict: string; data: Buffer }>();
  for (const m of raw.matchAll(/(?:^|\n)(\d+) 0 obj\n/g)) {
    const start = m.index + m[0].length;
    const dict = raw.slice(start, raw.indexOf('endobj', start)).split('stream\n')[0];
    const len = /\/Length (\d+)/.exec(dict);
    let data = Buffer.alloc(0);
    if (len) {
      const at = raw.indexOf('stream\n', start) + 7;
      data = Buffer.from(pdf.subarray(at, at + Number(len[1])));
      if (dict.includes('/FlateDecode')) data = zlib.inflateSync(data);
    }
    objects.set(Number(m[1]), { dict, data });
  }
  return objects;
}

/** Teks setiap halaman. Huruf tertanam dibaca balik lewat tabel ToUnicode-nya. */
function pdfPageTexts(pdf: Buffer): string[] {
  const objects = pdfObjects(pdf);
  const ref = (dict: string, key: string) =>
    Number(new RegExp(`/${key} (\\d+) 0 R`).exec(dict)![1]);
  const decoders = new Map<number, string[]>();
  const decoder = (fontId: number) => {
    let glyphs = decoders.get(fontId);
    if (!glyphs) {
      const cmap = objects.get(ref(objects.get(fontId)!.dict, 'ToUnicode'))!.data.toString('latin1');
      glyphs = [...cmap.matchAll(/<[0-9a-f]+> <[0-9a-f]+> \[([^\]]*)\]/g)]
        .flatMap((m) => [...m[1].matchAll(/<([0-9a-f ]*)>/g)])
        .map((m) => Buffer.from(m[1].replace(/ /g, ''), 'hex').swap16().toString('utf16le'));
      decoders.set(fontId, glyphs);
    }
    return glyphs;
  };

  return [...objects.values()]
    .filter((o) => /\/Type \/Page\b(?!s)/.test(o.dict))
    .map((page) => {
      const resources = objects.get(ref(page.dict, 'Resources'))!.dict;
      const content = objects.get(ref(page.dict, 'Contents'))!.data.toString('latin1');
      const out: string[] = [];
      let glyphs: string[] = [];
      for (const m of content.matchAll(/\/(F\d+) [\d.]+ Tf|\[(.*?)\] TJ/g)) {
        if (m[1]) glyphs = decoder(ref(resources, m[1]));
        else
          out.push(
            [...m[2].matchAll(/<([0-9a-f]+)>/g)]
              .flatMap((h) => h[1].match(/.{4}/g) ?? [])
              .map((id) => glyphs[parseInt(id, 16)])
              .join(''),
          );
      }
      return out.join('\n');
    });
}

describe('export: GeoJSON 6 desimal, simulation flag, name_consent, SHA-256', () => {
  it('preserves geometry type, 6 decimals, simulation=true, and respects name_consent', () => {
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

  it('peta mini PDF mengabaikan koordinat tertukar saat menghitung skala', () => {
    const ok = '{"type":"Point","coordinates":[96.823456,4.612345]}';
    const swapped = '{"type":"Point","coordinates":[4.656789,96.867890]}';
    const ext = computeMiniMapExtent([ok, swapped], [96.4, 4.2, 97.4, 5.0]);
    expect(ext.geometries).toHaveLength(1);
    expect(ext.skipped).toBe(1);
    expect(ext.bbox[0]).toBeGreaterThan(96);
    expect(ext.bbox[3]).toBeLessThan(5);
  });

  it('PDF memuat semua kebun dan penanda simulasi di setiap halaman', async () => {
    const rows = Array.from({ length: 80 }, (_, i) => ({
      plot: { ...plot, id: `plt_${i}`, plot_code: `KBN-${String(i).padStart(3, '0')}` },
      check,
      included: true,
    }));
    const pdf = await buildExportPdfBuffer({
      cooperativeName: 'Koperasi Uji', lotCode: 'LOT-01', harvestSeason: '2026/2027', run,
      isSimulation: true, sha256Geojson: 'f'.repeat(64), includedCount: 80, excludedCount: 0,
      region: [96.4, 4.2, 97.4, 5.0], rows,
    });
    const pages = pdfPageTexts(pdf);
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) expect(page).toContain('MODE SIMULASI');
    const all = pages.join('\n');
    for (const r of rows) expect(all).toContain(r.plot.plot_code);
    expect(all).toContain('f'.repeat(64));
  });

  it('PDF menandai model pra-rilis di setiap halaman, dan tidak menandai model resmi', async () => {
    const build = (model_version: string) =>
      buildExportPdfBuffer({
        cooperativeName: 'Koperasi Uji', lotCode: 'LOT-01', harvestSeason: '2026/2027',
        run: { ...run, mode: 'live', model_version },
        isSimulation: false, sha256Geojson: 'f'.repeat(64), includedCount: 1, excludedCount: 0,
        region: [96.4, 4.2, 97.4, 5.0],
        rows: Array.from({ length: 80 }, (_, i) => ({ plot: { ...plot, id: `plt_${i}` }, check, included: true })),
      });
    const pages = pdfPageTexts(await build('pra_rilis_ai_20261215'));
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) expect(page).toContain('MODEL PRA-RILIS');
    expect(pdfPageTexts(await build('xgb_gayo_20261231')).join('')).not.toContain('PRA-RILIS');
  });

  it('PDF menyebut FDP Coffee hanya bila datanya dipakai, dan memuat atribusi data satelit', async () => {
    const build = (c: CheckRow) =>
      buildExportPdfBuffer({
        cooperativeName: 'Koperasi Uji', lotCode: 'LOT-01', harvestSeason: '2026/2027',
        run: { ...run, mode: 'cache', model_version: 'pra_rilis_x' },
        isSimulation: false, sha256Geojson: 'f'.repeat(64), includedCount: 1, excludedCount: 0,
        region: [96.4, 4.2, 97.4, 5.0], rows: [{ plot, check: c, included: true }],
      });
    const flat = async (c: CheckRow) =>
      pdfPageTexts(await build(c)).join(' ').replace(/\s+/g, ' ');
    const tanpa = await flat({ ...check, coffee_p_base: null, coffee_p_cur: null });
    expect(tanpa).not.toContain('FDP');
    expect(tanpa).toContain('produced by Google and Google DeepMind');
    expect(await flat(check)).toContain('FDP Coffee (2020 vs 2024)');
  });

  it('laporan PDF: nomor halaman, kebun Merah lebih dahulu, dan status paket per kebun', async () => {
    const row = (code: string, light: 'GREEN' | 'RED' | null, reason: string, included: boolean) => ({
      plot: { ...plot, id: code, plot_code: code },
      check: light ? { ...check, light, reason_code: reason } : undefined,
      included,
    });
    const pdf = await buildExportPdfBuffer({
      cooperativeName: 'Koperasi Uji', lotCode: 'LOT-01', harvestSeason: '2026/2027', run,
      isSimulation: true, sha256Geojson: 'f'.repeat(64), includedCount: 1, excludedCount: 2,
      region: [96.4, 4.2, 97.4, 5.0],
      rows: [
        row('KBN-HIJAU', 'GREEN', 'STABLE_SHADE_COFFEE', true),
        row('KBN-MERAH', 'RED', 'COVER_CHANGE_POST2020', false),
        row('KBN-KOSONG', null, '', false),
      ],
    });
    const pages = pdfPageTexts(pdf);
    pages.forEach((page, i) => expect(page).toContain(`Halaman ${i + 1} dari ${pages.length}`));
    const all = pages.join('\n');
    const daftar = all.slice(all.indexOf('Daftar kebun'));
    expect(daftar.indexOf('KBN-MERAH')).toBeGreaterThan(0);
    expect(daftar.indexOf('KBN-MERAH')).toBeLessThan(daftar.indexOf('KBN-HIJAU'));
    expect(daftar.indexOf('KBN-HIJAU')).toBeLessThan(daftar.indexOf('KBN-KOSONG'));
    expect(daftar).toMatch(/KBN-HIJAU[\s\S]*?Masuk/);
    expect(daftar).toMatch(/KBN-MERAH[\s\S]*?Tidak/);
    expect(daftar).toContain('Belum dicek');
    // Setiap alasan dijelaskan sekali, dengan kode yang sama seperti di GeoJSON
    expect(all.split('COVER_CHANGE_POST2020')).toHaveLength(2);
    expect(all.replace(/\s+/g, ' ')).toContain('Wajib cek lapangan sebelum kopi dijual');
  });
});
