import { NextResponse } from 'next/server';
import { errorJson, newRequestId, requireSession } from '@/lib/api-utils';
import { findPlotByIdForCoop } from '@/lib/db/queries/plots';
import {
  findCheckRunById,
  findLatestCheckForPlot,
  listIssuesForPlotRun,
} from '@/lib/db/queries/runs';
import { describeIssueDetail, getReasonMessage } from '@/lib/messages.id';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const reqId = newRequestId();
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const plot = findPlotByIdForCoop(id, auth.session.cooperativeId);
  if (!plot) {
    return errorJson(404, 'PLOT_NOT_FOUND', 'Kebun tidak ditemukan.', undefined, reqId);
  }

  const check = findLatestCheckForPlot(plot.id);
  const issues = check ? listIssuesForPlotRun(plot.id, check.run_id) : [];

  const run = check ? findCheckRunById(check.run_id, check.lot_id) : undefined;
  const plotCodeOf = (id: string) =>
    findPlotByIdForCoop(id, auth.session.cooperativeId)?.plot_code ?? id;

  return NextResponse.json({
    plot: {
      id: plot.id,
      plot_code: plot.plot_code,
      farmer_name: plot.full_name,
      member_code: plot.member_code,
      village: plot.village,
      consent_status: plot.consent_status,
      input_mode: plot.input_mode,
      source: plot.source,
      declared_area_ha: plot.declared_area_ha,
      computed_area_ha: plot.computed_area_ha,
      gps_accuracy_m: plot.gps_accuracy_m,
      geom_hash: plot.geom_hash,
      geometry: JSON.parse(plot.geometry_geojson),
    },
    thumb_base_url: check?.thumb_base_key
      ? `/api/plots/${plot.id}/thumb/base`
      : null,
    thumb_cur_url: check?.thumb_cur_key
      ? `/api/plots/${plot.id}/thumb/current`
      : null,
    thumb_bbox: check?.thumb_bbox_json ? JSON.parse(check.thumb_bbox_json) : null,
    years: run ? { baseline: run.baseline_year, current: run.embedding_year } : null,
    issues: issues.map((i) => ({
      code: i.code,
      severity: i.severity,
      detail: JSON.parse(i.detail_json),
      message: getReasonMessage(i.code),
      detail_text: describeIssueDetail(i.code, JSON.parse(i.detail_json), plotCodeOf),
    })),
    check: check
      ? {
          run_id: check.run_id,
          light: check.light,
          reason_code: check.reason_code,
          reason_message: getReasonMessage(check.reason_code),
          class_pred: check.class_pred,
          probs: check.probs_json ? JSON.parse(check.probs_json) : null,
          confidence: check.confidence,
          cos_sim: check.cos_sim,
          euclid_dist: check.euclid_dist,
          coffee_p_base: check.coffee_p_base,
          coffee_p_cur: check.coffee_p_cur,
          model_version: check.model_version,
          data_source: check.data_source,
          latency_ms: check.latency_ms,
        }
      : null,
  });
}
