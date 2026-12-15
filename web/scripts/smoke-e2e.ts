import assert from 'node:assert/strict';
import type { ChildProcess } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AI_PORT,
  AI_URL,
  killProc,
  login,
  runCheckAndWait,
  seedDatabase,
  startAi,
  startWeb,
  waitForHttp,
  WEB_PORT,
  WEB_URL,
} from './e2e-helpers';

/** Poligon rusak harus ditolak per kebun, bukan menjatuhkan API dengan 500. */
async function checkBrokenGeometry(cookie: string) {
  const boot = (await (
    await fetch(`${WEB_URL}/api/field/bootstrap`, { headers: { Cookie: cookie } })
  ).json()) as {
    rules: { polygon_required_ha: number };
    lots: Array<{ id: string }>;
    farmers: Array<{ id: string }>;
  };
  assert.equal(boot.rules.polygon_required_ha, 4);

  const make = (plotCode: string, geometry: unknown, areaHa: number) => {
    const clientUuid = crypto.randomUUID();
    return {
      client_uuid: clientUuid,
      type: 'PLOT_CREATE',
      payload: {
        client_uuid: clientUuid,
        lot_id: boot.lots[0].id,
        farmer_id: boot.farmers[0].id,
        plot_code: plotCode,
        source: 'WALK',
        geometry,
        declared_area_ha: areaHa,
      },
    };
  };
  const a = [96.9, 4.7];
  const b = [96.902, 4.7];
  const c = [96.902, 4.702];
  const good = make('SMK-WALK', { type: 'Polygon', coordinates: [[a, b, c, a]] }, 4.2);
  const broken = make('SMK-RUSAK', { type: 'Polygon', coordinates: [[a, b, a]] }, 4.2);
  const send = async () => {
    const res = await fetch(`${WEB_URL}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ items: [good, broken] }),
    });
    assert.equal(res.status, 200);
    return (await res.json()) as {
      accepted: string[];
      duplicates: string[];
      failed: Array<{ client_uuid: string; code: string }>;
    };
  };
  const first = await send();
  assert.deepEqual(first.accepted, [good.client_uuid]);
  assert.deepEqual(first.failed, [{ client_uuid: broken.client_uuid, code: 'GEOM_RING_INVALID' }]);
  assert.deepEqual((await send()).duplicates, [good.client_uuid], 'Kirim ulang harus idempoten');
}

/** ADR-020: kebun dan citra koperasi lain dijawab 404, lot koperasi lain 403. */
async function checkOtherCooperative(lotId: string, plotId: string) {
  const other = await login('KOP-LAIN', 'pengurus', '123456');
  for (const [url, status] of [
    [`/api/lots/${lotId}`, 403],
    [`/api/plots/${plotId}/compare`, 404],
    [`/api/plots/${plotId}/thumb/base`, 404],
  ] as const) {
    const res = await fetch(`${WEB_URL}${url}`, { headers: { Cookie: other } });
    assert.equal(res.status, status, url);
  }
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jejak-smoke-'));
  const databasePath = path.join(tmpDir, 'smoke.db');

  console.log('1. Memulai ai-service pada port', AI_PORT);
  const aiProc = startAi();
  let webProc: ChildProcess | null = null;

  try {
    await waitForHttp(`${AI_URL}/health`, 25000);
    const healthJson = (await (await fetch(`${AI_URL}/health`)).json()) as {
      model: string;
      status: string;
    };
    assert.equal(healthJson.status, 'ok');
    console.log('   ai-service /health OK:', healthJson.model);

    console.log('2. Memulai Next.js (web) pada port', WEB_PORT);
    webProc = startWeb({
      COS_CHANGE_MIN: '0.85',
      DATABASE_PATH: databasePath,
      EVIDENCE_DIR: path.join(tmpDir, 'evidence'),
    });
    await waitForHttp(`${WEB_URL}/login`, 60000);
    console.log('   Next.js siap.');

    seedDatabase(databasePath);
    const cookie = await login('KOP-DEV', 'pengurus', '123456');

    // Buat lot
    const lotCode = `LOT-SMK-${Date.now()}`;
    const lotRes = await fetch(`${WEB_URL}/api/lots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ lot_code: lotCode, harvest_season: '2026/2027' }),
    });
    assert.equal(lotRes.status, 201);
    const { lot } = (await lotRes.json()) as { lot: { id: string } };

    // Impor CSV sintetis (memakai koordinat yg ada di shared/fixtures/demo_results.json)
    const csvContent = [
      'kode_anggota,nama_petani,desa,kode_kebun,lat,lon,luas_ha,persetujuan,izin_nama',
      'SMK-01,Petani Smoke 1,Desa A,SMK-HIJAU,4.612345,96.823456,1.40,YA,YA',
      'SMK-02,Petani Smoke 2,Desa B,SMK-MERAH,4.623456,96.834567,1.80,YA,TIDAK',
      'SMK-03,Petani Smoke 3,Desa C,SMK-LOWCONF,4.634567,96.845678,1.20,YA,YA',
      'SMK-04,Petani Smoke 4,Desa D,SMK-PENDING,4.645678,96.856789,1.50,BELUM,TIDAK',
      'SMK-05,Petani Smoke 5,Desa E,SMK-SWAP,96.867890,4.656789,1.10,YA,TIDAK',
      'SMK-06,Petani Smoke 6,Desa F,SMK-BIGPT,4.667890,96.878901,4.50,YA,YA',
    ].join('\n');

    const fd = new FormData();
    fd.append('file', new File([csvContent], 'smoke.csv', { type: 'text/csv' }));
    const impRes = await fetch(`${WEB_URL}/api/lots/${lot.id}/import`, {
      method: 'POST',
      headers: { Cookie: cookie },
      body: fd,
    });
    assert.equal(impRes.status, 200);
    const impJson = (await impRes.json()) as { imported: number; rejected: number };
    assert.equal(impJson.imported, 6);

    // VARIAN 1: Mode mock via ai-service
    console.log('3. Varian 1: Cek mode mock via ai-service...');
    const v1 = await runCheckAndWait(lot.id, cookie, 'mock');
    assert.equal(v1.state, 'DONE');
    const byCode = new Map(v1.results.map((r) => [r.plot_code, r]));
    assert.equal(byCode.get('SMK-HIJAU')?.light, 'GREEN');
    assert.equal(byCode.get('SMK-HIJAU')?.reason_code, 'STABLE_SHADE_COFFEE');
    assert.equal(byCode.get('SMK-MERAH')?.light, 'RED');
    assert.equal(byCode.get('SMK-MERAH')?.reason_code, 'COVER_CHANGE_POST2020');
    assert.equal(byCode.get('SMK-LOWCONF')?.light, 'YELLOW');
    assert.equal(byCode.get('SMK-LOWCONF')?.reason_code, 'LOW_CONFIDENCE');
    assert.equal(byCode.get('SMK-PENDING')?.reason_code, 'CONSENT_MISSING');
    assert.equal(byCode.get('SMK-SWAP')?.reason_code, 'GEOM_LATLON_SWAPPED');
    assert.equal(byCode.get('SMK-BIGPT')?.reason_code, 'GEOM_POLYGON_REQUIRED');

    // Compare
    const hijauId = byCode.get('SMK-HIJAU')!.plot_id;
    const cmpRes = await fetch(`${WEB_URL}/api/plots/${hijauId}/compare`, {
      headers: { Cookie: cookie },
    });
    assert.equal(cmpRes.status, 200);

    // Export (hanya Hijau + GRANTED)
    const expRes = await fetch(`${WEB_URL}/api/lots/${lot.id}/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        run_id: v1.run_id,
        include: ['GREEN'],
        include_producer_name: true,
      }),
    });
    assert.equal(expRes.status, 201);
    const expJson = (await expRes.json()) as {
      geojson_url: string;
      pdf_url: string;
      sha256: { geojson: string; pdf: string };
      plots_included: number;
      is_simulation: boolean;
    };
    assert.equal(expJson.plots_included, 1);
    assert.equal(expJson.is_simulation, true);

    const gjRes = await fetch(`${WEB_URL}${expJson.geojson_url}`, {
      headers: { Cookie: cookie },
    });
    assert.equal(gjRes.status, 200);
    const gjText = await gjRes.text();
    const actualSha = crypto.createHash('sha256').update(gjText, 'utf8').digest('hex');
    assert.equal(actualSha, expJson.sha256.geojson, 'SHA-256 GeoJSON harus cocok');
    assert.ok(gjText.includes('"simulation":true'), 'Penanda simulation:true wajib ada');
    const pdfRes = await fetch(`${WEB_URL}${expJson.pdf_url}`, { headers: { Cookie: cookie } });
    const pdfBytes = Buffer.from(await pdfRes.arrayBuffer());
    assert.equal(
      crypto.createHash('sha256').update(pdfBytes).digest('hex'),
      expJson.sha256.pdf,
      'SHA-256 PDF harus cocok',
    );
    console.log('   Varian 1 LULUS.');

    console.log('   Cek geometri rusak dan akses lintas koperasi...');
    await checkBrokenGeometry(cookie);
    await checkOtherCooperative(lot.id, hijauId);

    // VARIAN 2: Matikan ai-service, jalankan mode mock (fallback Next.js)
    console.log('4. Varian 2: Mematikan ai-service, cek fallback mock Next.js...');
    killProc(aiProc);
    await new Promise((r) => setTimeout(r, 800));
    const v2 = await runCheckAndWait(lot.id, cookie, 'mock');
    assert.equal(v2.state, 'DONE');
    const v2Map = new Map(v2.results.map((r) => [r.plot_code, r]));
    assert.equal(v2Map.get('SMK-HIJAU')?.data_source, 'MOCK');
    assert.equal(v2Map.get('SMK-HIJAU')?.light, 'GREEN');
    assert.equal(v2Map.get('SMK-MERAH')?.light, 'RED');
    console.log('   Varian 2 LULUS.');

    // VARIAN 3: Mode live tanpa ai-service/GEE -> semua lolos sanitasi menjadi Kuning AI_UNAVAILABLE, 0 Hijau
    console.log('5. Varian 3: Cek mode live tanpa ai-service/GEE...');
    const v3 = await runCheckAndWait(lot.id, cookie, 'live');
    assert.equal(v3.state, 'DONE');
    assert.equal(v3.results.filter((r) => r.light === 'GREEN').length, 0);
    const v3Map = new Map(v3.results.map((r) => [r.plot_code, r]));
    assert.equal(v3Map.get('SMK-HIJAU')?.reason_code, 'AI_UNAVAILABLE');
    assert.equal(v3Map.get('SMK-MERAH')?.reason_code, 'AI_UNAVAILABLE');
    console.log('   Varian 3 LULUS.');

    console.log('SEMUA 3 VARIAN SMOKE E2E LULUS!');
  } finally {
    killProc(webProc);
    killProc(aiProc);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('SMOKE E2E GAGAL:', err);
    process.exit(1);
  });
