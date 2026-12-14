import { NextResponse } from 'next/server';
import { errorJson, newRequestId, requireSession } from '@/lib/api-utils';
import { findLotById, findLotByIdAnyCoop } from '@/lib/db/queries/lots';
import { plotsForLot } from '@/lib/db/queries/plots';
import { findCheckRunById, listChecksForRun } from '@/lib/db/queries/runs';
import { getReasonMessage } from '@/lib/messages.id';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string; runId: string }> },
) {
  const reqId = newRequestId();
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const { id, runId } = await context.params;
  const anyLot = findLotByIdAnyCoop(id);
  if (!anyLot) {
    return errorJson(404, 'LOT_NOT_FOUND', 'Lot tidak ditemukan.', undefined, reqId);
  }
  const lot = findLotById(id, auth.session.cooperativeId);
  if (!lot) {
    return errorJson(403, 'FORBIDDEN', 'Lot milik koperasi lain.', undefined, reqId);
  }

  const run = findCheckRunById(runId, lot.id);
  if (!run) {
    return errorJson(404, 'RUN_NOT_FOUND', 'Run pemeriksaan tidak ditemukan.', undefined, reqId);
  }

  const plots = plotsForLot(lot.id, auth.session.cooperativeId);
  const plotMap = new Map(plots.map((p) => [p.id, p]));
  const checks = listChecksForRun(run.id);

  const results = checks.map((c) => {
    const p = plotMap.get(c.plot_id);
    return {
      plot_id: c.plot_id,
      plot_code: p?.plot_code ?? c.plot_id,
      light: c.light,
      reason_code: c.reason_code,
      reason_message: c.reason_code ? getReasonMessage(c.reason_code) : null,
      data_source: c.data_source,
    };
  });

  return NextResponse.json({
    run_id: run.id,
    state: run.state,
    mode: run.mode,
    years: {
      baseline: run.baseline_year,
      embedding: run.embedding_year,
      coffee: run.coffee_year,
    },
    model_version: run.model_version,
    done: run.done,
    total: run.total,
    error_code: run.error_code,
    results,
  });
}
