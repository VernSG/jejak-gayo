import { RULES, type AiMode } from '@/config/rules';
import {
  runLocalMockVerify,
  type AiVerifyPlotPayload,
  type AiVerifyResultItem,
} from './mock';

export interface AiHealthResponse {
  status: string;
  gee: string;
  model: 'loaded' | 'missing';
  model_version: string | null;
  mode_default: string;
  years: {
    baseline: number;
    embedding: number;
    coffee: number;
  };
}

export async function fetchAiHealth(): Promise<AiHealthResponse | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(`${RULES.ai.serviceUrl}/health`, {
      signal: ctrl.signal,
      cache: 'no-store',
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as AiHealthResponse;
  } catch {
    return null;
  }
}

export function yearsMatch(health: AiHealthResponse): boolean {
  return (
    health.years?.baseline === RULES.years.baseline &&
    health.years?.embedding === RULES.years.embedding &&
    health.years?.coffee === RULES.years.coffee
  );
}

/**
 * Mengirim batch ke ai-service /v1/verify (tanpa identitas petani).
 * K-08: Bila ai-service mati & mode === 'mock', fallback ke mock Next.js
 * membaca shared/fixtures/demo_results.json.
 * Bila mode !== 'mock' dan ai-service mati/gagal -> kembalikan GEE_TIMEOUT/null agar jadi AI_UNAVAILABLE.
 */
export async function verifyBatchWithAi(input: {
  requestId: string;
  mode: AiMode;
  plots: AiVerifyPlotPayload[];
}): Promise<{
  model_version: string | null;
  results: AiVerifyResultItem[];
  serviceUnavailable?: boolean;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), RULES.ai.timeoutMs);

  try {
    const res = await fetch(`${RULES.ai.serviceUrl}/v1/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Key': RULES.ai.internalKey,
      },
      body: JSON.stringify({
        request_id: input.requestId,
        mode: input.mode,
        years: RULES.years,
        plots: input.plots,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      if (input.mode === 'mock') {
        return runLocalMockVerify(input.plots);
      }
      return {
        model_version: null,
        serviceUnavailable: true,
        results: input.plots.map((p) => ({
          plot_id: p.plot_id,
          geom_hash: p.geom_hash,
          data_source: input.mode === 'cache' ? 'CACHE' : 'LIVE',
          class_pred: null,
          probs: null,
          confidence: null,
          features: null,
          thumbs: null,
          latency_ms: 0,
          error: 'GEE_TIMEOUT',
        })),
      };
    }

    const data = (await res.json()) as {
      model_version: string;
      results: AiVerifyResultItem[];
    };
    return data;
  } catch {
    clearTimeout(timeout);
    if (input.mode === 'mock') {
      return runLocalMockVerify(input.plots);
    }
    return {
      model_version: null,
      serviceUnavailable: true,
      results: input.plots.map((p) => ({
        plot_id: p.plot_id,
        geom_hash: p.geom_hash,
        data_source: input.mode === 'cache' ? 'CACHE' : 'LIVE',
        class_pred: null,
        probs: null,
        confidence: null,
        features: null,
        thumbs: null,
        latency_ms: 0,
        error: 'GEE_TIMEOUT',
      })),
    };
  }
}
