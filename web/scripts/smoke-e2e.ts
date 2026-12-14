import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const WEB_PORT = 3199;
const AI_PORT = 8199;
const WEB_URL = `http://127.0.0.1:${WEB_PORT}`;
const AI_URL = `http://127.0.0.1:${AI_PORT}`;
const INTERNAL_KEY = 'smoke-test-internal-key';

async function waitForHttp(url: string, timeoutMs = 30000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok || r.status < 500) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timeout menunggu ${url}`);
}

function killProc(proc: ChildProcess | null) {
  if (!proc || proc.killed || !proc.pid) return;
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    } else {
      proc.kill('SIGTERM');
    }
  } catch {
    // ignore
  }
}

async function runCheckAndWait(
  lotId: string,
  cookie: string,
  mode: 'mock' | 'live',
) {
  const res = await fetch(`${WEB_URL}/api/lots/${lotId}/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ mode }),
  });
  assert.equal(res.status, 202, `POST /check (${mode}) harus 202`);
  const { run_id } = (await res.json()) as { run_id: string };

  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 300));
    const poll = await fetch(`${WEB_URL}/api/lots/${lotId}/check/${run_id}`, {
      headers: { Cookie: cookie },
    });
    assert.equal(poll.status, 200);
    const data = (await poll.json()) as {
      state: string;
      results: Array<{
        plot_id: string;
        plot_code: string;
        light: string;
        reason_code: string;
        data_source: string | null;
      }>;
    };
    if (data.state === 'DONE' || data.state === 'FAILED') {
      return { run_id, ...data };
    }
  }
  throw new Error(`Timeout polling run ${run_id}`);
}

async function main() {
  const smokeDb = path.resolve(process.cwd(), 'data/smoke_e2e.db');
  for (const ext of ['', '-wal', '-shm']) {
    if (fs.existsSync(smokeDb + ext)) {
      fs.unlinkSync(smokeDb + ext);
    }
  }

  const rootDir = path.resolve(process.cwd(), '..');
  const aiDir = path.join(rootDir, 'ai-service');
  const pyExe = path.join(aiDir, '.venv', 'Scripts', 'python.exe');
  const pythonBin = fs.existsSync(pyExe) ? pyExe : 'python';

  console.log('1. Memulai ai-service pada port', AI_PORT);
  const aiProc = spawn(
    pythonBin,
    ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', String(AI_PORT)],
    {
      cwd: aiDir,
      env: {
        ...process.env,
        AI_INTERNAL_KEY: INTERNAL_KEY,
        AI_MODE_DEFAULT: 'mock',
      },
      stdio: 'pipe',
    },
  );

  let webProc: ChildProcess | null = null;

  try {
    await waitForHttp(`${AI_URL}/health`, 25000);
    const healthRes = await fetch(`${AI_URL}/health`);
    const healthJson = (await healthRes.json()) as { model: string; status: string };
    assert.equal(healthJson.status, 'ok');
    console.log('   ai-service /health OK:', healthJson.model);

    console.log('2. Memulai Next.js (web) pada port', WEB_PORT);
    const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    webProc = spawn(npxCmd, ['next', 'dev', '-p', String(WEB_PORT)], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        AI_SERVICE_URL: AI_URL,
        AI_INTERNAL_KEY: INTERNAL_KEY,
        AI_MODE: 'mock',
        COS_CHANGE_MIN: '0.85',
        DATABASE_PATH: './data/smoke_e2e.db',
        EVIDENCE_DIR: './data/evidence',
      },
      stdio: 'pipe',
      shell: process.platform === 'win32',
    });

    await waitForHttp(`${WEB_URL}/login`, 60000);
    console.log('   Next.js siap.');

    // Seed database smoke_e2e.db lewat tsx dengan DATABASE_PATH=./data/smoke_e2e.db
    const seedProc = spawn(npxCmd, ['tsx', 'scripts/seed.ts'], {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_PATH: './data/smoke_e2e.db' },
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    await new Promise<void>((resolve, reject) =>
      seedProc.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`seed exit ${code}`)))),
    );

    // Login
    const loginRes = await fetch(`${WEB_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cooperative_code: 'KOP-DEV',
        username: 'pengurus',
        pin: '123456',
      }),
    });
    assert.equal(loginRes.status, 200, 'Login harus 200');
    const rawCookie = loginRes.headers.get('set-cookie');
    assert.ok(rawCookie, 'Cookie sesi harus diset');
    const cookie = rawCookie.split(';')[0];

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
      sha256: { geojson: string };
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
    console.log('   Varian 1 LULUS.');

    // VARIAN 2: Matikan ai-service, jalankan mode mock (fallback Next.js)
    console.log('4. Varian 2: Mematikan ai-service, cek fallback mock Next.js...');
    killProc(aiProc);
    await new Promise((r) => setTimeout(r, 800));
    const v2 = await runCheckAndWait(lot.id, cookie, 'mock');
    assert.equal(v2.state, 'DONE');
    const v2Map = new Map(v2.results.map((r) => [r.plot_code, r]));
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
    const smokeDb = path.resolve(process.cwd(), 'data/smoke_e2e.db');
    for (const ext of ['', '-wal', '-shm']) {
      if (fs.existsSync(smokeDb + ext)) {
        try {
          fs.unlinkSync(smokeDb + ext);
        } catch {
          // ignore
        }
      }
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('SMOKE E2E GAGAL:', err);
    process.exit(1);
  });
