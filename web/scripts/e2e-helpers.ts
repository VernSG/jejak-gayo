import assert from 'node:assert/strict';
import { spawn, spawnSync, type ChildProcess, type StdioOptions } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const WEB_PORT = 3199;
export const AI_PORT = 8199;
export const WEB_URL = `http://127.0.0.1:${WEB_PORT}`;
export const AI_URL = `http://127.0.0.1:${AI_PORT}`;
export const INTERNAL_KEY = 'smoke-test-internal-key';

const isWindows = process.platform === 'win32';

export async function waitForHttp(url: string, timeoutMs = 30000): Promise<void> {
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

export function killProc(proc: ChildProcess | null) {
  if (!proc || proc.killed || !proc.pid) return;
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    } else {
      // Proses dimulai dengan detached: true, sehingga PID negatif menghentikan seluruh grupnya.
      process.kill(-proc.pid, 'SIGTERM');
    }
  } catch {
    // ignore
  }
}

export async function runCheckAndWait(
  lotId: string,
  cookie: string,
  mode: 'mock' | 'cache' | 'live',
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

export async function login(cooperativeCode: string, username: string, pin: string): Promise<string> {
  const res = await fetch(`${WEB_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cooperative_code: cooperativeCode, username, pin }),
  });
  assert.equal(res.status, 200, 'Login harus 200');
  return res.headers.get('set-cookie')!.split(';')[0];
}

/** detached: killProc menghentikan seluruh grup proses, termasuk anak dari npx. */
export function startAi(env: Record<string, string> = {}, stdio: StdioOptions = 'ignore') {
  const aiDir = path.resolve(process.cwd(), '../ai-service');
  const pythonBin =
    [
      path.join(aiDir, '.venv', 'Scripts', 'python.exe'),
      path.join(aiDir, '.venv', 'bin', 'python'),
    ].find((p) => fs.existsSync(p)) ?? 'python';
  return spawn(
    pythonBin,
    ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', String(AI_PORT)],
    {
      cwd: aiDir,
      env: {
        ...process.env,
        AI_INTERNAL_KEY: INTERNAL_KEY,
        AI_MODE_DEFAULT: 'mock',
        // Uji mode mock tidak memuat model dan sumber data dari .env lokal.
        MODEL_PATH: './models/tidak-dipakai-saat-uji.pkl',
        DATA_SOURCE: 'gee',
        ...env,
      },
      stdio,
      detached: !isWindows,
    },
  );
}

export function startWeb(env: Record<string, string>, stdio: StdioOptions = 'ignore') {
  return spawn(isWindows ? 'npx.cmd' : 'npx', ['next', 'dev', '-p', String(WEB_PORT)], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      AI_SERVICE_URL: AI_URL,
      AI_INTERNAL_KEY: INTERNAL_KEY,
      AI_MODE: 'mock',
      ...env,
    },
    stdio,
    detached: !isWindows,
    shell: isWindows,
  });
}

export function seedDatabase(databasePath: string) {
  const res = spawnSync(isWindows ? 'npx.cmd' : 'npx', ['tsx', 'scripts/seed.ts'], {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_PATH: databasePath },
    stdio: 'inherit',
    shell: isWindows,
  });
  assert.equal(res.status, 0, 'Seed harus berhasil');
}
