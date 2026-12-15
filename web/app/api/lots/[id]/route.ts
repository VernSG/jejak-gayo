import { NextResponse } from 'next/server';
import { displayMode } from '@/lib/ai/mode';
import { errorJson, newRequestId, requireSession } from '@/lib/api-utils';
import { findLotById, findLotByIdAnyCoop } from '@/lib/db/queries/lots';
import { plotsForLot } from '@/lib/db/queries/plots';
import {
  findLatestCheckRun,
  findRunningCheckRun,
  listChecksForRun,
} from '@/lib/db/queries/runs';
import { getReasonMessage, getRunErrorMessage } from '@/lib/messages.id';

export async function GET(
  _req: Request,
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
    return errorJson(403, 'FORBIDDEN', 'Akses ditolak: lot milik koperasi lain.', undefined, reqId);
  }

  const plots = plotsForLot(lot.id, auth.session.cooperativeId);
  const runningRun = findRunningCheckRun(lot.id);
  const latestRun = runningRun ?? findLatestCheckRun(lot.id) ?? null;
  const checks = latestRun ? listChecksForRun(latestRun.id) : [];
  const checkByPlot = new Map(checks.map((c) => [c.plot_id, c]));

  let green = 0;
  let yellow = 0;
  let red = 0;
  let pending = 0;

  const plotSummaries = plots.map((p) => {
    const c = checkByPlot.get(p.id);
    if (!c || !c.light) pending += 1;
    else if (c.light === 'GREEN') green += 1;
    else if (c.light === 'YELLOW') yellow += 1;
    else if (c.light === 'RED') red += 1;

    return {
      id: p.id,
      plot_code: p.plot_code,
      farmer_id: p.farmer_id,
      farmer: p.full_name,
      member_code: p.member_code,
      village: p.village,
      consent_status: p.consent_status,
      name_consent: p.name_consent === 1,
      input_mode: p.input_mode,
      source: p.source,
      area_ha:
        p.input_mode === 'POLYGON'
          ? p.computed_area_ha ?? p.declared_area_ha
          : p.declared_area_ha,
      centroid_lat: p.centroid_lat,
      centroid_lon: p.centroid_lon,
      geometry: JSON.parse(p.geometry_geojson),
      light: c?.light ?? null,
      reason_code: c?.reason_code ?? null,
      reason_message: c?.reason_code ? getReasonMessage(c.reason_code) : null,
      data_source: c?.data_source ?? null,
    };
  });

  // Urut default: Merah -> Kuning -> Hijau -> Belum dicek
  const order: Record<string, number> = { RED: 0, YELLOW: 1, GREEN: 2 };
  plotSummaries.sort(
    (a, b) => (order[a.light ?? ''] ?? 3) - (order[b.light ?? ''] ?? 3),
  );

  return NextResponse.json({
    lot,
    latest_run: latestRun
      ? {
          id: latestRun.id,
          state: latestRun.state,
          mode: displayMode(latestRun.mode, checks.map((c) => c.data_source)),
          model_version: latestRun.model_version,
          years: {
            baseline: latestRun.baseline_year,
            embedding: latestRun.embedding_year,
            coffee: latestRun.coffee_year,
          },
          total: latestRun.total,
          done: latestRun.done,
          error_code: latestRun.error_code,
          error_message: getRunErrorMessage(latestRun.error_code),
        }
      : null,
    counts: { green, yellow, red, pending, total: plots.length },
    plots: plotSummaries,
  });
}
