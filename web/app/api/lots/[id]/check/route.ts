import { NextResponse } from 'next/server';
import { RULES, type AiMode } from '@/config/rules';
import { errorJson, newRequestId, requireSession } from '@/lib/api-utils';
import { insertAuditLog } from '@/lib/db/queries/audit';
import { findLotById, findLotByIdAnyCoop, updateLotStatus } from '@/lib/db/queries/lots';
import { plotsForLot } from '@/lib/db/queries/plots';
import { createCheckRun, findRunningCheckRun } from '@/lib/db/queries/runs';
import { loadDistrictBoundary } from '@/lib/geo/boundary';
import { executeCheckRunInBackground } from '@/lib/runs/runner';
import { sanitizeLot } from '@/lib/sanitizer';
import type { SanitizerIssue } from '@/lib/sanitizer/codes';
import { CheckStartSchema } from '@/lib/validation/schemas';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const reqId = newRequestId();
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const anyLot = findLotByIdAnyCoop(id);
  if (!anyLot) {
    return errorJson(404, 'LOT_NOT_FOUND', 'Lot tidak ditemukan.', undefined, reqId);
  }
  const lot = findLotById(id, auth.session.cooperativeId);
  if (!lot) {
    return errorJson(403, 'FORBIDDEN', 'Lot milik koperasi lain.', undefined, reqId);
  }

  let mode: AiMode = RULES.ai.modeDefault;
  try {
    const text = await req.text();
    if (text.trim()) {
      const parsed = CheckStartSchema.safeParse(JSON.parse(text));
      if (!parsed.success) {
        return errorJson(422, 'VALIDATION_ERROR', 'Mode cek tidak valid.', undefined, reqId);
      }
      if (parsed.data.mode) mode = parsed.data.mode;
    }
  } catch {
    return errorJson(400, 'BAD_JSON', 'JSON tidak dapat diurai.', undefined, reqId);
  }

  const running = findRunningCheckRun(lot.id);
  if (running) {
    return errorJson(
      409,
      'RUN_IN_PROGRESS',
      'Pemeriksaan untuk lot ini sedang berjalan.',
      undefined,
      reqId,
    );
  }

  const plots = plotsForLot(lot.id, auth.session.cooperativeId);
  if (plots.length === 0) {
    return errorJson(
      422,
      'LOT_EMPTY',
      'Lot belum memiliki kebun untuk diperiksa.',
      undefined,
      reqId,
    );
  }

  // K-12 & §6.2: Sanitizer sinkron sebelum 202
  const boundary = loadDistrictBoundary();
  const sanitizerInputs = plots.map((p) => {
    const meta = p.capture_meta_json
      ? (JSON.parse(p.capture_meta_json) as {
          raw_coords_text?: Array<{ lat: string; lon: string }>;
        })
      : null;
    return {
      id: p.id,
      farmer_id: p.farmer_id,
      plot_code: p.plot_code,
      input_mode: p.input_mode,
      source: p.source,
      geometry: JSON.parse(p.geometry_geojson),
      raw_coords_text: meta?.raw_coords_text,
      declared_area_ha: p.declared_area_ha,
      gps_accuracy_m: p.gps_accuracy_m,
      consent_status: p.consent_status,
    };
  });

  const allIssues = sanitizeLot(sanitizerInputs, boundary);
  const issuesByPlot = new Map<string, SanitizerIssue[]>();
  for (const iss of allIssues) {
    const arr = issuesByPlot.get(iss.plot_id) ?? [];
    arr.push(iss);
    issuesByPlot.set(iss.plot_id, arr);
  }

  let run;
  try {
    run = createCheckRun({
      lotId: lot.id,
      mode,
      baselineYear: RULES.years.baseline,
      embeddingYear: RULES.years.embedding,
      coffeeYear: RULES.years.coffee,
      total: plots.length,
      startedBy: auth.session.userId,
    });
  } catch {
    return errorJson(409, 'RUN_IN_PROGRESS', 'Pemeriksaan sedang berjalan.', undefined, reqId);
  }

  updateLotStatus(lot.id, 'CHECKING');
  insertAuditLog({
    actorId: auth.session.userId,
    action: 'CHECK',
    entity: 'lot',
    entityId: lot.id,
    meta: { run_id: run.id, mode, total: plots.length },
  });

  // Jalankan AI asinkron di proses Node (K-12)
  void executeCheckRunInBackground({
    runId: run.id,
    lotId: lot.id,
    mode,
    plots,
    issuesByPlot,
  });

  return NextResponse.json({ run_id: run.id }, { status: 202 });
}
