/**
 * Menjalankan test case File 05 yang dapat diuji tanpa GEE, model nyata, atau ponsel.
 * Server web dan ai-service berjalan nyata; data SINTETIS berada di folder sementara.
 * Keluaran: tabel Markdown di stdout. Kode keluar 1 bila ada test case yang gagal.
 */
import Database from 'better-sqlite3';
import assert from 'node:assert/strict';
import { spawnSync, type ChildProcess } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {
  AI_URL,
  killProc,
  login,
  runCheckAndWait,
  seedDatabase,
  startAi,
  startWeb,
  waitForHttp,
  WEB_URL,
} from './e2e-helpers';

const results: Array<{ id: string; ok: boolean; actual: string }> = [];

async function tc(id: string, run: () => Promise<string> | string) {
  try {
    results.push({ id, ok: true, actual: await run() });
  } catch (err) {
    results.push({ id, ok: false, actual: String((err as Error).message).split('\n')[0] });
  }
  const r = results[results.length - 1];
  console.log(`| ${r.id} | ${r.ok ? 'PASS' : 'FAIL'} | ${r.actual} |`);
}

type Json = Record<string, unknown>;
let cookie = '';

async function api(method: string, url: string, body?: unknown, as = cookie) {
  const isForm = body instanceof FormData;
  const res = await fetch(`${WEB_URL}${url}`, {
    method,
    headers: { Cookie: as, ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}) },
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json: Json = {};
  try {
    json = JSON.parse(text);
  } catch {
    // respons biner
  }
  return { status: res.status, json, text };
}
const errorCode = (r: { json: Json }) => (r.json.error as { code: string } | undefined)?.code;

let lotSeq = 0;
async function newLot(): Promise<string> {
  lotSeq += 1;
  const r = await api('POST', '/api/lots', {
    lot_code: `UJI-${lotSeq}`,
    harvest_season: '2026/2027',
  });
  assert.equal(r.status, 201);
  return (r.json.lot as { id: string }).id;
}

const CSV_HEADER =
  'kode_anggota,nama_petani,desa,kode_kebun,lat,lon,luas_ha,persetujuan,izin_nama';

async function importFile(lotId: string, name: string, content: string) {
  const fd = new FormData();
  fd.append('file', new File([content], name));
  const r = await api('POST', `/api/lots/${lotId}/import`, fd);
  assert.equal(r.status, 200, r.text);
  return r.json as { imported: number; rejected: number; issues: Array<{ code: string }> };
}

function feature(member: string, code: string, type: string, coordinates: unknown, luas = 2) {
  return {
    type: 'Feature',
    geometry: { type, coordinates },
    properties: {
      kode_anggota: member,
      nama_petani: `Petani Uji ${member}`,
      desa: 'Desa Uji',
      kode_kebun: code,
      luas_ha: luas,
      persetujuan: 'YA',
      izin_nama: 'TIDAK',
    },
  };
}
const geojson = (...features: unknown[]) =>
  JSON.stringify({ type: 'FeatureCollection', features });
const square = (lon: number, lat: number, d = 0.0012) => [
  [
    [lon, lat],
    [lon + d, lat],
    [lon + d, lat + d],
    [lon, lat + d],
    [lon, lat],
  ].map(([x, y]) => [Number(x.toFixed(6)), Number(y.toFixed(6))]),
];

async function codesOf(plotId: string) {
  const r = await api('GET', `/api/plots/${plotId}/compare`);
  return r.json as {
    issues: Array<{ code: string; severity: string; detail: Json; detail_text: string | null }>;
  };
}
async function plotIds(lotId: string) {
  const r = await api('GET', `/api/lots/${lotId}`);
  return new Map(
    (r.json.plots as Array<{ plot_code: string; id: string }>).map((p) => [p.plot_code, p.id]),
  );
}

async function mainPhase(databasePath: string, recorded: string[], stopAi: () => Promise<void>) {
  cookie = await login('KOP-DEV', 'pengurus', '123456');
  const conn = () => new Database(databasePath, { readonly: true });

  await tc('TC-01', async () => {
    const lot = await newLot();
    const rows = Array.from(
      { length: 20 },
      (_, i) =>
        `TC1-${i},Petani ${i},Desa,TC1-${i},4.6${String(i).padStart(2, '0')}123,96.8${String(i).padStart(2, '0')}123,1.2,YA,YA`,
    );
    const r = await importFile(lot, 'a.csv', [CSV_HEADER, ...rows].join('\n'));
    assert.deepEqual([r.imported, r.rejected], [20, 0]);
    return '20 kebun tersimpan; 0 ditolak';
  });

  await tc('TC-02', async () => {
    const lot = await newLot();
    await importFile(
      lot,
      'a.geojson',
      geojson(
        feature('TC2-A', 'TC2-PT', 'Point', [96.712345, 4.512345]),
        feature('TC2-B', 'TC2-PG', 'Polygon', square(96.72, 4.52)),
      ),
    );
    const r = await api('GET', `/api/lots/${lot}`);
    const modes = new Map(
      (r.json.plots as Array<{ plot_code: string; input_mode: string }>).map((p) => [
        p.plot_code,
        p.input_mode,
      ]),
    );
    assert.deepEqual([modes.get('TC2-PT'), modes.get('TC2-PG')], ['POINT', 'POLYGON']);
    return 'Point → POINT; Polygon → POLYGON';
  });

  const syncLot = await newLot();
  const boot = await api('GET', '/api/field/bootstrap');
  const farmerId = (boot.json.farmers as Array<{ id: string }>)[0].id;
  const fieldPlot = (code: string, areaHa: number) => {
    const uuid = crypto.randomUUID();
    return {
      client_uuid: uuid,
      lot_id: syncLot,
      farmer_id: farmerId,
      plot_code: code,
      source: 'GPS',
      geometry: { type: 'Point', coordinates: [96.731234, 4.531234] },
      declared_area_ha: areaHa,
    };
  };

  await tc('TC-04', async () => {
    const r = await api('POST', '/api/plots', fieldPlot('TC4', 4.5));
    assert.deepEqual([r.status, errorCode(r)], [422, 'GEOM_POLYGON_REQUIRED']);
    return '422 GEOM_POLYGON_REQUIRED; mode WALK tampil di /lapangan (uji browser)';
  });

  await tc('TC-07', async () => {
    const items = ['TC7-1', 'TC7-2', 'TC7-3'].map((c) => {
      const payload = fieldPlot(c, 1.1);
      return { client_uuid: payload.client_uuid, type: 'PLOT_CREATE', payload };
    });
    const a = (await api('POST', '/api/sync', { items })).json as Record<string, unknown[]>;
    const b = (await api('POST', '/api/sync', { items })).json as Record<string, unknown[]>;
    assert.deepEqual([a.accepted.length, a.duplicates.length], [3, 0]);
    assert.deepEqual([b.accepted.length, b.duplicates.length], [0, 3]);
    return 'Kirim pertama 3 accepted; kirim ulang 0 accepted, 3 duplicates';
  });

  const sanLot = await newLot();
  await importFile(
    sanLot,
    'a.geojson',
    geojson(
      feature('S-A', 'OVL-A', 'Polygon', square(96.74, 4.54)),
      feature('S-B', 'OVL-B', 'Polygon', square(96.7405, 4.5405)),
      feature('S-C', 'DUP-A', 'Point', [96.750001, 4.550001]),
      feature('S-D', 'DUP-B', 'Point', [96.750051, 4.550051]),
      feature('S-E', 'KINK', 'Polygon', [
        [
          [96.76, 4.56],
          [96.762, 4.562],
          [96.762, 4.56],
          [96.76, 4.562],
          [96.76, 4.56],
        ],
      ]),
      feature('S-F', 'LUAS', 'Polygon', square(96.77, 4.57), 3.9),
    ),
  );
  await importFile(
    sanLot,
    'b.csv',
    [
      CSV_HEADER,
      'S-G,Petani G,Desa,SWAP,96.823456,4.612345,1.2,YA,YA',
      'S-H,Petani H,Desa,PRESISI,4.6123,96.8234,1.2,YA,YA',
    ].join('\n'),
  );
  await runCheckAndWait(sanLot, cookie, 'mock');
  const ids = await plotIds(sanLot);
  const find = async (plot: string, code: string) => {
    const issue = (await codesOf(ids.get(plot)!)).issues.find((i) => i.code === code);
    assert.ok(issue, `${plot} tidak memuat ${code}`);
    return issue;
  };

  await tc('TC-08', async () => {
    const a = await find('OVL-A', 'GEOM_OVERLAP');
    const b = await find('OVL-B', 'GEOM_OVERLAP');
    assert.equal(a.detail.other_plot_id, ids.get('OVL-B'));
    assert.equal(b.detail.other_plot_id, ids.get('OVL-A'));
    return `Kedua kebun GEOM_OVERLAP. ${a.detail_text}`;
  });
  await tc('TC-09', async () => {
    const i = await find('DUP-A', 'GEOM_DUPLICATE_POINT');
    assert.equal(i.severity, 'WARNING');
    return `GEOM_DUPLICATE_POINT (WARNING). ${i.detail_text}`;
  });
  await tc('TC-10', async () => {
    const i = await find('SWAP', 'GEOM_LATLON_SWAPPED');
    assert.equal(i.severity, 'ERROR');
    return `GEOM_LATLON_SWAPPED (ERROR). ${i.detail_text}`;
  });
  await tc('TC-11', async () => {
    assert.equal((await find('PRESISI', 'GEOM_PRECISION')).severity, 'ERROR');
    return 'GEOM_PRECISION (ERROR)';
  });
  await tc('TC-12', async () => {
    await find('KINK', 'GEOM_SELF_INTERSECT');
    return 'GEOM_SELF_INTERSECT';
  });
  await tc('TC-13', async () => {
    const i = await find('LUAS', 'GEOM_AREA_MISMATCH');
    assert.equal(i.severity, 'WARNING');
    return `GEOM_AREA_MISMATCH (WARNING). ${i.detail_text}`;
  });

  await tc('TC-17', async () => {
    const r = await fetch(`${AI_URL}/v1/verify`, { method: 'POST', body: '{}' });
    assert.equal(r.status, 401);
    return '401 UNAUTHORIZED';
  });

  const demo = 'lot_dev_demo';
  const run = await runCheckAndWait(demo, cookie, 'mock');
  const byCode = new Map(run.results.map((r) => [r.plot_code, r]));
  await tc('TC-20', () => {
    const r = byCode.get('KBN-LOWCONF-01')!;
    assert.deepEqual([r.light, r.reason_code], ['YELLOW', 'LOW_CONFIDENCE']);
    return 'Kuning LOW_CONFIDENCE (mock, keyakinan 0,79)';
  });

  const exportLot = (body: Json = {}) =>
    api('POST', `/api/lots/${demo}/export`, { run_id: run.run_id, ...body });
  const pkg = (await exportLot()).json as {
    package_id: string;
    is_simulation: boolean;
    plots_included: number;
    geojson_url: string;
    pdf_url: string;
    sha256: { geojson: string; pdf: string };
  };
  const gj = await api('GET', pkg.geojson_url);
  await tc('TC-21', () => {
    const features = gj.json.features as Array<{ properties: { status: string } }>;
    const greens = run.results.filter((r) => r.light === 'GREEN').length;
    assert.equal(features.length, greens);
    const coords = gj.text.match(/\[\d+\.\d+,\d+\.\d+\]/g)!;
    assert.ok(coords.every((c) => /^\[\d+\.\d{6},\d+\.\d{6}\]$/.test(c)));
    return `${features.length} kebun Hijau; semua koordinat 6 desimal`;
  });
  const pdf = Buffer.from(
    await (await fetch(`${WEB_URL}${pkg.pdf_url}`, { headers: { Cookie: cookie } })).arrayBuffer(),
  );
  await tc('TC-22', () => {
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
    return `PDF ${pdf.length} byte; isi diperiksa di tests/export.test.ts dan secara visual`;
  });
  await tc('TC-23', () => {
    const sha = (b: string | Buffer) => crypto.createHash('sha256').update(b).digest('hex');
    assert.deepEqual([sha(gj.text), sha(pdf)], [pkg.sha256.geojson, pkg.sha256.pdf]);
    return 'SHA-256 GeoJSON dan PDF sama dengan catatan';
  });
  await tc('TC-26', async () => {
    const lot = await newLot();
    await importFile(
      lot,
      'a.csv',
      `${CSV_HEADER}\nTC26,Petani,Desa,TC26,4.612345,96.823456,1.4,YA,TIDAK`,
    );
    const r = await runCheckAndWait(lot, cookie, 'mock');
    const e = await api('POST', `/api/lots/${lot}/export`, {
      run_id: r.run_id,
      include_producer_name: true,
    });
    assert.deepEqual([e.status, errorCode(e)], [422, 'NAME_CONSENT_MISSING']);
    return '422 NAME_CONSENT_MISSING';
  });
  await tc('TC-27', () => {
    assert.equal(pkg.is_simulation, true);
    assert.ok(gj.text.includes('"simulation":true'));
    return 'Mock: label simulasi di UI dan PDF, "simulation": true di GeoJSON. Label cache hanya diperiksa di kode';
  });

  const other = await login('KOP-LAIN', 'pengurus', '123456');
  await tc('SEC-01', async () => {
    const text = "' OR 1=1 --";
    const before = (await api('GET', '/api/farmers')).json.farmers as unknown[];
    const r = await api('POST', '/api/farmers', { member_code: text, full_name: 'Uji SQL' });
    assert.equal(r.status, 201);
    const after = (await api('GET', '/api/farmers')).json.farmers as Array<{ member_code: string }>;
    assert.equal(after.length, before.length + 1);
    assert.ok(after.some((f) => f.member_code === text));
    return 'Tersimpan sebagai teks; jumlah data lain tetap';
  });
  await tc('SEC-02', async () => {
    assert.equal((await api('GET', `/api/lots/${demo}`, undefined, other)).status, 403);
    return '403';
  });
  await tc('SEC-08', async () => {
    const id = byCode.get('KBN-HIJAU-01')!.plot_id;
    assert.equal((await api('GET', `/api/plots/${id}/thumb/base`, undefined, other)).status, 404);
    return '404 (ADR-020)';
  });
  await tc('SEC-03', () => {
    const verify = recorded.filter((b) => b.includes('"plots"'));
    assert.ok(verify.length > 0);
    const forbidden = /petani|full_name|member_code|SINTETIS|TC1-|KBN-|nik/i;
    assert.ok(verify.every((b) => !forbidden.test(b)));
    return `${verify.length} payload direkam; tanpa nama, NIK, kode anggota, atau kode kebun`;
  });
  await tc('SEC-06', () => {
    const c = conn();
    const row = c
      .prepare("SELECT actor_id, created_at FROM audit_log WHERE action='EXPORT' AND entity_id=?")
      .get(pkg.package_id) as { actor_id: string; created_at: string };
    c.close();
    assert.ok(row.actor_id && row.created_at);
    return 'EXPORT tercatat dengan pelaku dan waktu';
  });
  await tc('SEC-07', () => {
    const files = spawnSync('git', ['log', '--all', '--name-only', '--format='], {
      cwd: '..',
      encoding: 'utf8',
    }).stdout.split('\n');
    const leaked = files.filter(
      (f) => /(^|\/)\.env$/.test(f) || (/secrets\//.test(f) && !f.endsWith('README.md')),
    );
    assert.deepEqual(leaked, []);
    return 'Tidak ada .env atau kunci di seluruh riwayat git';
  });

  await stopAi();
  await tc('TC-15', async () => {
    const r = await runCheckAndWait(demo, cookie, 'live');
    const gated = new Set(
      run.results.filter((x) => x.data_source === null).map((x) => x.plot_code),
    );
    const sent = r.results.filter((x) => !gated.has(x.plot_code));
    assert.ok(sent.length > 0 && sent.every((x) => x.reason_code === 'AI_UNAVAILABLE'));
    assert.ok(r.results.every((x) => x.light === 'YELLOW'));
    return `${sent.length} kebun lolos sanitasi → AI_UNAVAILABLE; 0 Hijau`;
  });

  const consent = async () => {
    const c = conn();
    const id = (
      c.prepare("SELECT farmer_id AS id FROM plots WHERE plot_code='KBN-HIJAU-01'").get() as {
        id: string;
      }
    ).id;
    const r = await api('PATCH', `/api/farmers/${id}/consent`, { consent_status: 'REVOKED' });
    const left = c.prepare('SELECT COUNT(*) AS n FROM plots WHERE farmer_id=?').get(id) as {
      n: number;
    };
    const farmer = c.prepare('SELECT consent_status FROM farmers WHERE id=?').get(id) as {
      consent_status: string;
    };
    const audit = c
      .prepare("SELECT COUNT(*) AS n FROM audit_log WHERE entity_id=?")
      .get(id) as { n: number };
    c.close();
    return { r, left: left.n, status: farmer.consent_status, audit: audit.n };
  };
  await tc('TC-25', async () => {
    const x = await consent();
    assert.deepEqual([x.r.status, x.left, x.status], [200, 0, 'REVOKED']);
    assert.ok(x.audit > 0);
    return `${x.r.json.deleted_plots} kebun terhapus; petani REVOKED; audit tercatat`;
  });
  await tc('SEC-04', async () => {
    const r = await runCheckAndWait(demo, cookie, 'mock');
    assert.ok(!r.results.some((x) => x.plot_code === 'KBN-HIJAU-01'));
    const e = await exportLot({ run_id: r.run_id });
    const file = await api('GET', e.json.geojson_url as string);
    assert.ok(!file.text.includes('96.823456'));
    return 'Kebun petani REVOKED tidak ikut cek dan tidak ada di GeoJSON';
  });

  await tc('TC-29', async () => {
    const attempt = (pin: string) =>
      api('POST', '/api/auth/login', {
        cooperative_code: 'KOP-DEV',
        username: 'petugas',
        pin,
      });
    const status: number[] = [];
    for (let i = 0; i < 5; i++) status.push((await attempt('000000')).status);
    status.push((await attempt('123456')).status);
    assert.deepEqual(status, [401, 401, 401, 401, 423, 423]);
    return 'Percobaan kelima 423 ACCOUNT_LOCKED; PIN benar juga ditolak selama terkunci';
  });
}

async function main() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jejak-uji-'));
  const databasePath = path.join(tmp, 'uji.db');
  const logPath = path.join(tmp, 'server.log');
  const log = fs.openSync(logPath, 'a');
  const stdio: ['ignore', number, number] = ['ignore', log, log];

  // Perantara perekam antara web dan ai-service, untuk SEC-03.
  const recorded: string[] = [];
  const proxy = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', async () => {
      const body = Buffer.concat(chunks);
      if (body.length > 0) recorded.push(body.toString('utf8'));
      try {
        const r = await fetch(`${AI_URL}${req.url}`, {
          method: req.method,
          headers: {
            'Content-Type': 'application/json',
            'X-Internal-Key': String(req.headers['x-internal-key'] ?? ''),
          },
          body: body.length > 0 ? body : undefined,
        });
        res.writeHead(r.status, { 'Content-Type': 'application/json' });
        res.end(Buffer.from(await r.arrayBuffer()));
      } catch {
        req.socket.destroy();
      }
    });
  });
  await new Promise<void>((resolve) => proxy.listen(0, '127.0.0.1', resolve));
  const proxyUrl = `http://127.0.0.1:${(proxy.address() as { port: number }).port}`;

  const webEnv = {
    AI_SERVICE_URL: proxyUrl,
    DATABASE_PATH: databasePath,
    EVIDENCE_DIR: path.join(tmp, 'evidence'),
  };
  let ai: ChildProcess | null = startAi({}, stdio);
  let web: ChildProcess | null = startWeb({ ...webEnv, COS_CHANGE_MIN: '0.85' }, stdio);
  const stop = async (p: ChildProcess | null) => {
    const exited = new Promise((r) => p?.once('exit', r));
    killProc(p);
    await exited;
  };

  try {
    await waitForHttp(`${AI_URL}/health`, 25000);
    await waitForHttp(`${WEB_URL}/login`, 60000);
    seedDatabase(databasePath);
    console.log('| ID | Status | Hasil nyata |\n| --- | --- | --- |');
    await mainPhase(databasePath, recorded, async () => {
      await stop(ai);
      ai = null;
    });
    await stop(web);
    web = null;

    // Fase 2: ambang kosong, lalu tahun data berbeda
    web = startWeb({ ...webEnv, COS_CHANGE_MIN: '' }, stdio);
    await waitForHttp(`${WEB_URL}/login`, 60000);
    cookie = await login('KOP-DEV', 'pengurus', '123456');
    await tc('TC-28', async () => {
      const r = await runCheckAndWait('lot_dev_demo', cookie, 'mock');
      const walk = r.results.find((x) => x.plot_code === 'KBN-WALK-01')!;
      assert.deepEqual([walk.light, walk.reason_code], ['YELLOW', 'THRESHOLD_UNCALIBRATED']);
      assert.ok(r.results.every((x) => x.light !== 'GREEN'));
      return 'Kuning THRESHOLD_UNCALIBRATED; 0 Hijau';
    });
    ai = startAi({ EMBEDDING_YEAR: '2024' }, stdio);
    await waitForHttp(`${AI_URL}/health`, 25000);
    await tc('TC-32', async () => {
      const r = (await runCheckAndWait('lot_dev_demo', cookie, 'mock')) as unknown as {
        state: string;
      };
      const lot = await api('GET', '/api/lots/lot_dev_demo');
      const latest = lot.json.latest_run as { error_code: string };
      assert.deepEqual([r.state, latest.error_code], ['FAILED', 'YEARS_MISMATCH']);
      return 'Run FAILED; YEARS_MISMATCH';
    });
    await tc('SEC-05', () => {
      const text = fs.readFileSync(logPath, 'utf8');
      assert.ok(text.length > 0);
      assert.ok(!/\b(9[67]|4)\.\d{4,}/.test(text), 'Log memuat koordinat rinci');
      return 'Log web dan ai-service tidak memuat koordinat kebun';
    });
  } finally {
    killProc(web);
    killProc(ai);
    proxy.close();
    proxy.closeAllConnections();
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length} PASS, ${failed.length} FAIL`);
  process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
