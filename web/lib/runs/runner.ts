import { RULES, type AiMode } from '@/config/rules';
import {
  fetchAiHealth,
  verifyBatchWithAi,
  yearsMatch,
} from '../ai/client';
import type {
  AiVerifyPlotPayload,
  AiVerifyResultItem,
} from '../ai/mock';
import {
  finishCheckRun,
  insertSanitizerIssues,
  updateCheckRunProgress,
  upsertCheckResult,
} from '../db/queries/runs';
import { updateLotStatus } from '../db/queries/lots';
import type { PlotWithFarmerRow } from '../db/queries/plots';
import { decideTrafficLight } from '../decision/merge';
import type { SanitizerIssue } from '../sanitizer/codes';

export async function executeCheckRunInBackground(input: {
  runId: string;
  lotId: string;
  mode: AiMode;
  plots: PlotWithFarmerRow[];
  issuesByPlot: Map<string, SanitizerIssue[]>;
}): Promise<void> {
  try {
    // 1. Cek /health ai-service untuk sinkronisasi tahun (K-10: YEARS_MISMATCH)
    const health = await fetchAiHealth();
    if (health && !yearsMatch(health)) {
      finishCheckRun({
        runId: input.runId,
        state: 'FAILED',
        done: 0,
        errorCode: 'YEARS_MISMATCH',
      });
      updateLotStatus(input.lotId, 'DRAFT');
      return;
    }

    // 2. Simpan semua isu sanitizer
    const allIssues: Array<{
      plotId: string;
      runId: string;
      code: string;
      severity: 'ERROR' | 'WARNING';
      detailJson: string;
    }> = [];
    for (const [plotId, issues] of input.issuesByPlot.entries()) {
      for (const issue of issues) {
        allIssues.push({
          plotId,
          runId: input.runId,
          code: issue.code,
          severity: issue.severity,
          detailJson: JSON.stringify(issue.detail),
        });
      }
    }
    insertSanitizerIssues(allIssues);

    // 3. Pisahkan kebun yang lolos gerbang sanitizer (tanpa ERROR) vs gagal sanitasi
    const cleanPlots: PlotWithFarmerRow[] = [];
    let doneCount = 0;

    for (const plot of input.plots) {
      const issues = input.issuesByPlot.get(plot.id) ?? [];
      const hasError = issues.some((i) => i.severity === 'ERROR');
      if (hasError) {
        const decision = decideTrafficLight(issues, null);
        upsertCheckResult({
          plotId: plot.id,
          lotId: input.lotId,
          runId: input.runId,
          state: 'DONE',
          light: decision.light,
          reasonCode: decision.reason_code,
          classPred: null,
          probsJson: null,
          confidence: null,
          cosSim: null,
          euclidDist: null,
          coffeePBase: null,
          coffeePCur: null,
          modelVersion: null,
          dataSource: null,
          thumbBaseKey: null,
          thumbCurKey: null,
          thumbBboxJson: null,
          latencyMs: null,
        });
        doneCount += 1;
      } else {
        cleanPlots.push(plot);
      }
    }
    updateCheckRunProgress({ runId: input.runId, done: doneCount });

    // 4. Kirim kebun bersih ke AI per batch (tanpa identitas petani)
    let modelVersion: string | null = null;
    let hasYellowOrRed = doneCount > 0; // kebun gagal sanitasi adalah Kuning
    const batchSize = RULES.ai.batchSize;

    for (let i = 0; i < cleanPlots.length; i += batchSize) {
      const batch = cleanPlots.slice(i, i + batchSize);
      const payload: AiVerifyPlotPayload[] = batch.map((p) => ({
        plot_id: p.id,
        geom_hash: p.geom_hash,
        input_mode: p.input_mode,
        geometry: JSON.parse(p.geometry_geojson),
        buffer_m: RULES.ai.defaultBufferM,
      }));

      const aiResp = await verifyBatchWithAi({
        requestId: `${input.runId}_b${i}`,
        mode: input.mode,
        plots: payload,
      });

      if (aiResp.model_version) {
        modelVersion = aiResp.model_version;
      }

      const byPlotId = new Map<string, AiVerifyResultItem>();
      for (const r of aiResp.results) {
        byPlotId.set(r.plot_id, r);
      }

      for (const plot of batch) {
        const aiItem = byPlotId.get(plot.id) ?? null;
        const issues = input.issuesByPlot.get(plot.id) ?? [];
        const decision = decideTrafficLight(
          issues,
          aiItem
            ? {
                data_source: aiItem.data_source,
                class_pred: aiItem.class_pred,
                probs: aiItem.probs,
                confidence: aiItem.confidence,
                features: aiItem.features,
                error: aiItem.error,
              }
            : null,
        );

        if (decision.light !== 'GREEN') {
          hasYellowOrRed = true;
        }

        upsertCheckResult({
          plotId: plot.id,
          lotId: input.lotId,
          runId: input.runId,
          state: 'DONE',
          light: decision.light,
          reasonCode: decision.reason_code,
          classPred: aiItem?.class_pred ?? null,
          probsJson: aiItem?.probs ? JSON.stringify(aiItem.probs) : null,
          confidence: aiItem?.confidence ?? null,
          cosSim: aiItem?.features?.cos_sim ?? null,
          euclidDist: aiItem?.features?.euclid_dist ?? null,
          coffeePBase: aiItem?.features?.coffee_p_base ?? null,
          coffeePCur: aiItem?.features?.coffee_p_cur ?? null,
          modelVersion: modelVersion,
          dataSource: aiItem?.data_source ?? null,
          thumbBaseKey: aiItem?.thumbs?.base_key ?? null,
          thumbCurKey: aiItem?.thumbs?.cur_key ?? null,
          thumbBboxJson: aiItem?.thumbs?.bbox ? JSON.stringify(aiItem.thumbs.bbox) : null,
          latencyMs: aiItem?.latency_ms ?? null,
        });
        doneCount += 1;
      }

      updateCheckRunProgress({
        runId: input.runId,
        done: doneCount,
        modelVersion,
      });
    }

    finishCheckRun({
      runId: input.runId,
      state: 'DONE',
      done: doneCount,
      modelVersion,
    });

    // K-12: READY bila semua kebun Hijau, NEEDS_ACTION bila ada Kuning/Merah
    updateLotStatus(input.lotId, hasYellowOrRed ? 'NEEDS_ACTION' : 'READY');
  } catch (err) {
    console.error('Check run failed:', err);
    finishCheckRun({
      runId: input.runId,
      state: 'FAILED',
      done: 0,
      errorCode: 'INTERNAL_RUN_ERROR',
    });
    updateLotStatus(input.lotId, 'DRAFT');
  }
}
