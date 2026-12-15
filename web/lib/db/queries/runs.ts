import crypto from 'node:crypto';
import { db } from '../connection';

export interface CheckRunRow {
  id: string;
  lot_id: string;
  state: 'RUNNING' | 'DONE' | 'FAILED';
  mode: 'live' | 'cache' | 'mock';
  baseline_year: number;
  embedding_year: number;
  coffee_year: number;
  model_version: string | null;
  total: number;
  done: number;
  error_code: string | null;
  started_by: string;
  started_at: string;
  finished_at: string | null;
}

export interface CheckRow {
  id: string;
  plot_id: string;
  lot_id: string;
  run_id: string;
  state: 'PENDING' | 'DONE' | 'FAILED';
  light: 'GREEN' | 'YELLOW' | 'RED' | null;
  reason_code: string | null;
  class_pred: string | null;
  probs_json: string | null;
  confidence: number | null;
  cos_sim: number | null;
  euclid_dist: number | null;
  coffee_p_base: number | null;
  coffee_p_cur: number | null;
  model_version: string | null;
  data_source: 'LIVE' | 'CACHE' | 'MOCK' | null;
  thumb_base_key: string | null;
  thumb_cur_key: string | null;
  thumb_bbox_json: string | null;
  latency_ms: number | null;
  created_at: string;
}

export function findRunningCheckRun(lotId: string): CheckRunRow | undefined {
  return db()
    .prepare("SELECT * FROM check_runs WHERE lot_id = ? AND state = 'RUNNING'")
    .get(lotId) as CheckRunRow | undefined;
}

export function findCheckRunById(
  runId: string,
  lotId: string,
): CheckRunRow | undefined {
  return db()
    .prepare('SELECT * FROM check_runs WHERE id = ? AND lot_id = ?')
    .get(runId, lotId) as CheckRunRow | undefined;
}

export function findLatestCheckRun(lotId: string): CheckRunRow | undefined {
  return db()
    .prepare('SELECT * FROM check_runs WHERE lot_id = ? ORDER BY started_at DESC, rowid DESC LIMIT 1')
    .get(lotId) as CheckRunRow | undefined;
}

export function createCheckRun(input: {
  lotId: string;
  mode: 'live' | 'cache' | 'mock';
  baselineYear: number;
  embeddingYear: number;
  coffeeYear: number;
  total: number;
  startedBy: string;
}): CheckRunRow {
  const id = `run_${crypto.randomUUID()}`;
  db()
    .prepare(
      `INSERT INTO check_runs (
         id, lot_id, state, mode, baseline_year, embedding_year, coffee_year, total, done, started_by
       ) VALUES (?, ?, 'RUNNING', ?, ?, ?, ?, ?, 0, ?)`,
    )
    .run(
      id,
      input.lotId,
      input.mode,
      input.baselineYear,
      input.embeddingYear,
      input.coffeeYear,
      input.total,
      input.startedBy,
    );
  return findCheckRunById(id, input.lotId)!;
}

export function updateCheckRunProgress(input: {
  runId: string;
  done: number;
  modelVersion?: string | null;
}): void {
  db()
    .prepare('UPDATE check_runs SET done = ?, model_version = COALESCE(?, model_version) WHERE id = ?')
    .run(input.done, input.modelVersion ?? null, input.runId);
}

export function finishCheckRun(input: {
  runId: string;
  state: 'DONE' | 'FAILED';
  done: number;
  modelVersion?: string | null;
  errorCode?: string | null;
}): void {
  db()
    .prepare(
      `UPDATE check_runs
       SET state = ?, done = ?, model_version = COALESCE(?, model_version),
           error_code = ?, finished_at = datetime('now')
       WHERE id = ?`,
    )
    .run(
      input.state,
      input.done,
      input.modelVersion ?? null,
      input.errorCode ?? null,
      input.runId,
    );
}

export function insertSanitizerIssues(
  issues: Array<{
    plotId: string;
    runId: string;
    code: string;
    severity: 'ERROR' | 'WARNING';
    detailJson: string;
  }>,
): void {
  if (issues.length === 0) return;
  const stmt = db().prepare(
    `INSERT INTO sanitizer_issues (plot_id, run_id, code, severity, detail_json)
     VALUES (?, ?, ?, ?, ?)`,
  );
  db().transaction((rows: typeof issues) => {
    for (const r of rows) {
      stmt.run(r.plotId, r.runId, r.code, r.severity, r.detailJson);
    }
  })(issues);
}

export function upsertCheckResult(row: {
  plotId: string;
  lotId: string;
  runId: string;
  state: 'PENDING' | 'DONE' | 'FAILED';
  light: 'GREEN' | 'YELLOW' | 'RED' | null;
  reasonCode: string | null;
  classPred: string | null;
  probsJson: string | null;
  confidence: number | null;
  cosSim: number | null;
  euclidDist: number | null;
  coffeePBase: number | null;
  coffeePCur: number | null;
  modelVersion: string | null;
  dataSource: 'LIVE' | 'CACHE' | 'MOCK' | null;
  thumbBaseKey: string | null;
  thumbCurKey: string | null;
  thumbBboxJson: string | null;
  latencyMs: number | null;
}): void {
  const id = `chk_${crypto.randomUUID()}`;
  db()
    .prepare(
      `INSERT INTO checks (
         id, plot_id, lot_id, run_id, state, light, reason_code, class_pred,
         probs_json, confidence, cos_sim, euclid_dist, coffee_p_base, coffee_p_cur,
         model_version, data_source, thumb_base_key, thumb_cur_key, thumb_bbox_json, latency_ms
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      row.plotId,
      row.lotId,
      row.runId,
      row.state,
      row.light,
      row.reasonCode,
      row.classPred,
      row.probsJson,
      row.confidence,
      row.cosSim,
      row.euclidDist,
      row.coffeePBase,
      row.coffeePCur,
      row.modelVersion,
      row.dataSource,
      row.thumbBaseKey,
      row.thumbCurKey,
      row.thumbBboxJson,
      row.latencyMs,
    );
}

export function listChecksForRun(runId: string): CheckRow[] {
  return db()
    .prepare('SELECT * FROM checks WHERE run_id = ? ORDER BY created_at ASC')
    .all(runId) as CheckRow[];
}

export function findLatestCheckForPlot(plotId: string): CheckRow | undefined {
  return db()
    .prepare('SELECT * FROM checks WHERE plot_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1')
    .get(plotId) as CheckRow | undefined;
}

export function listIssuesForPlotRun(plotId: string, runId: string) {
  return db()
    .prepare('SELECT * FROM sanitizer_issues WHERE plot_id = ? AND run_id = ?')
    .all(plotId, runId) as Array<{
    id: number;
    plot_id: string;
    run_id: string;
    code: string;
    severity: 'ERROR' | 'WARNING';
    detail_json: string;
  }>;
}
