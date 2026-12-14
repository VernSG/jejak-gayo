import { RULES } from '@/config/rules';
import type { SanitizerIssue } from '../sanitizer/codes';

export type Light = 'GREEN' | 'YELLOW' | 'RED';

export type ClassPred =
  | 'HUTAN_ALAMI'
  | 'KOPI_BERPELINDUNG'
  | 'LAHAN_BARU_DIBUKA'
  | 'NON_VEGETASI';

export interface AiResultInput {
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
  error: 'GEE_TIMEOUT' | 'GEE_AUTH' | 'NO_DATA_YEAR' | 'GEOMETRY_INVALID' | null;
}

export interface DecisionOutput {
  light: Light;
  reason_code: string;
}

export interface DecisionConfig {
  confidenceMin: number;
  cosChangeMin: number | null;
}

/**
 * Tabel keputusan lampu v1.1 (K-09, K-11):
 * Dievaluasi berurutan; aturan pertama yang cocok menang.
 * Catatan: aturan 5 (< CONFIDENCE_MIN) sebelum aturan 6 (LAHAN_BARU_DIBUKA),
 * sehingga pembukaan lahan berkeyakinan rendah menjadi Kuning (tetap tidak Hijau).
 */
export function decideTrafficLight(
  sanitizerIssues: SanitizerIssue[],
  aiResult: AiResultInput | null,
  cfg: DecisionConfig = {
    confidenceMin: RULES.decision.confidenceMin,
    cosChangeMin: RULES.decision.cosChangeMin,
  },
): DecisionOutput {
  // 1. Ada isu sanitizer ERROR (termasuk CONSENT_MISSING)
  const firstError = sanitizerIssues.find((i) => i.severity === 'ERROR');
  if (firstError) {
    return { light: 'YELLOW', reason_code: firstError.code };
  }

  // 2. Tidak ada hasil AI / GEE_TIMEOUT / GEE_AUTH / ai-service mati tanpa mock
  if (
    !aiResult ||
    aiResult.error === 'GEE_TIMEOUT' ||
    aiResult.error === 'GEE_AUTH'
  ) {
    return { light: 'YELLOW', reason_code: 'AI_UNAVAILABLE' };
  }

  // 3. NO_DATA_YEAR
  if (aiResult.error === 'NO_DATA_YEAR') {
    return { light: 'YELLOW', reason_code: 'AI_NO_DATA' };
  }

  // 4. GEOMETRY_INVALID
  if (aiResult.error === 'GEOMETRY_INVALID') {
    return { light: 'YELLOW', reason_code: 'AI_GEOMETRY_INVALID' };
  }

  const conf = aiResult.confidence ?? 0;
  const cls = aiResult.class_pred;

  // 5. Keyakinan < CONFIDENCE_MIN (0.80)
  if (!cls || conf < cfg.confidenceMin) {
    return { light: 'YELLOW', reason_code: 'LOW_CONFIDENCE' };
  }

  // 6. LAHAN_BARU_DIBUKA
  if (cls === 'LAHAN_BARU_DIBUKA') {
    return { light: 'RED', reason_code: 'COVER_CHANGE_POST2020' };
  }

  // 7-9. KOPI_BERPELINDUNG
  if (cls === 'KOPI_BERPELINDUNG') {
    if (cfg.cosChangeMin === null || !Number.isFinite(cfg.cosChangeMin)) {
      return { light: 'YELLOW', reason_code: 'THRESHOLD_UNCALIBRATED' };
    }
    const cosSim = aiResult.features?.cos_sim ?? -1;
    if (cosSim >= cfg.cosChangeMin) {
      return { light: 'GREEN', reason_code: 'STABLE_SHADE_COFFEE' };
    }
    return { light: 'YELLOW', reason_code: 'CHANGE_DETECTED' };
  }

  // 10. HUTAN_ALAMI
  if (cls === 'HUTAN_ALAMI') {
    return { light: 'YELLOW', reason_code: 'POINT_IN_FOREST' };
  }

  // 11. NON_VEGETASI
  return { light: 'YELLOW', reason_code: 'POINT_ON_NONVEG' };
}
