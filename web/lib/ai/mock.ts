import fs from 'node:fs';
import path from 'node:path';
import type { ClassPred } from '../decision/merge';

export interface AiVerifyPlotPayload {
  plot_id: string;
  geom_hash: string;
  input_mode: 'POINT' | 'POLYGON';
  geometry: { type: 'Point' | 'Polygon'; coordinates: unknown };
  buffer_m: number;
}

export interface AiVerifyResultItem {
  plot_id: string;
  geom_hash: string;
  data_source: 'LIVE' | 'CACHE' | 'MOCK';
  class_pred: ClassPred | null;
  probs: Record<string, number> | null;
  confidence: number | null;
  features: {
    cos_sim: number | null;
    euclid_dist: number | null;
    coffee_p_base: number | null;
    coffee_p_cur: number | null;
  } | null;
  thumbs: {
    base_key: string | null;
    cur_key: string | null;
    bbox: number[] | null;
  } | null;
  latency_ms: number;
  error: 'GEE_TIMEOUT' | 'GEE_AUTH' | 'NO_DATA_YEAR' | 'GEOMETRY_INVALID' | null;
}

interface MockFixtureFile {
  model_version: string;
  by_geom_hash: Record<
    string,
    {
      class_pred: ClassPred;
      probs: Record<string, number>;
      confidence: number;
      features: {
        cos_sim: number;
        euclid_dist: number;
        coffee_p_base: number;
        coffee_p_cur: number;
      };
      thumbs?: {
        base_key?: string;
        cur_key?: string;
        bbox?: number[];
      };
    }
  >;
}

export function runLocalMockVerify(plots: AiVerifyPlotPayload[]): {
  model_version: string;
  results: AiVerifyResultItem[];
} {
  const fixturePath = path.resolve(
    process.cwd(),
    '../shared/fixtures/demo_results.json',
  );
  const raw = fs.readFileSync(fixturePath, 'utf8');
  const fixture = JSON.parse(raw) as MockFixtureFile;

  const results: AiVerifyResultItem[] = plots.map((p) => {
    const entry = fixture.by_geom_hash[p.geom_hash];
    if (!entry) {
      return {
        plot_id: p.plot_id,
        geom_hash: p.geom_hash,
        data_source: 'MOCK',
        class_pred: null,
        probs: null,
        confidence: null,
        features: null,
        thumbs: null,
        latency_ms: 5,
        error: 'NO_DATA_YEAR',
      };
    }
    return {
      plot_id: p.plot_id,
      geom_hash: p.geom_hash,
      data_source: 'MOCK',
      class_pred: entry.class_pred,
      probs: entry.probs,
      confidence: entry.confidence,
      features: entry.features,
      thumbs: entry.thumbs
        ? {
            base_key: entry.thumbs.base_key ?? null,
            cur_key: entry.thumbs.cur_key ?? null,
            bbox: entry.thumbs.bbox ?? null,
          }
        : null,
      latency_ms: 12,
      error: null,
    };
  });

  return {
    model_version: fixture.model_version ?? 'mock_simulasi_v1.1',
    results,
  };
}
