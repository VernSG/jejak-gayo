import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closeDb, db } from '@/lib/db/connection';
import {
  createCheckRun,
  findLatestCheckForPlot,
  findLatestCheckRun,
  finishCheckRun,
  upsertCheckResult,
} from '@/lib/db/queries/runs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jejak-db-'));

beforeAll(() => {
  process.env.DATABASE_PATH = path.join(dir, 't.db');
  db().exec(`
    INSERT INTO cooperatives (id, code, name, district) VALUES ('c1','K1','K','ACEH_TENGAH');
    INSERT INTO users (id, cooperative_id, username, display_name, role, pin_hash) VALUES ('u1','c1','u','U','PENGURUS','x');
    INSERT INTO lots (id, cooperative_id, lot_code, harvest_season) VALUES ('l1','c1','L1','2026/2027');
    INSERT INTO farmers (id, cooperative_id, member_code, full_name) VALUES ('f1','c1','M1','F');
    INSERT INTO plots (id, farmer_id, plot_code, input_mode, source, geometry_geojson, geom_hash, centroid_lat, centroid_lon)
      VALUES ('p1','f1','KBN','POINT','CSV','{"type":"Point","coordinates":[96.8,4.6]}','h',4.6,96.8);
  `);
});
afterAll(() => {
  closeDb();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('run terbaru pada detik yang sama', () => {
  it('memilih run dan cek yang dibuat terakhir', () => {
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      const run = createCheckRun({
        lotId: 'l1', mode: 'mock', baselineYear: 2020, embeddingYear: 2025,
        coffeeYear: 2024, total: 1, startedBy: 'u1',
      });
      ids.push(run.id);
      upsertCheckResult({
        plotId: 'p1', lotId: 'l1', runId: run.id, state: 'DONE', light: 'YELLOW',
        reasonCode: 'AI_NO_DATA', classPred: null, probsJson: null, confidence: null,
        cosSim: null, euclidDist: null, coffeePBase: null, coffeePCur: null,
        modelVersion: null, dataSource: 'MOCK', thumbBaseKey: null, thumbCurKey: null,
        thumbBboxJson: '[96.79,4.59,96.81,4.61]', latencyMs: null,
      });
      finishCheckRun({ runId: run.id, state: 'DONE', done: 1 });
      expect(findLatestCheckRun('l1')?.id).toBe(run.id);
      expect(findLatestCheckForPlot('p1')?.run_id).toBe(run.id);
    }
    expect(new Set(ids).size).toBe(5);
    expect(findLatestCheckForPlot('p1')?.thumb_bbox_json).toBe('[96.79,4.59,96.81,4.61]');
  });
});
