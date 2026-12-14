import { describe, expect, it } from 'vitest';
import { decideTrafficLight, type AiResultInput } from '@/lib/decision/merge';
import { REASON_MESSAGES_ID } from '@/lib/messages.id';
import { SANITIZER_CODES } from '@/lib/sanitizer/codes';

function ai(overrides: Partial<AiResultInput> = {}): AiResultInput {
  return {
    data_source: 'MOCK',
    class_pred: 'KOPI_BERPELINDUNG',
    probs: { KOPI_BERPELINDUNG: 0.92 },
    confidence: 0.92,
    features: {
      cos_sim: 0.94,
      euclid_dist: 0.2,
      coffee_p_base: 0.85,
      coffee_p_cur: 0.86,
    },
    error: null,
    ...overrides,
  };
}

describe('decision merge v1.1 & messages.id completeness', () => {
  it('evaluates all 11 rules in order', () => {
    // 1. Sanitizer ERROR
    expect(
      decideTrafficLight(
        [{ plot_id: 'p1', code: 'GEOM_OVERLAP', severity: 'ERROR', detail: {} }],
        ai(),
      ),
    ).toEqual({ light: 'YELLOW', reason_code: 'GEOM_OVERLAP' });

    // 2. AI_UNAVAILABLE
    expect(decideTrafficLight([], null)).toEqual({
      light: 'YELLOW',
      reason_code: 'AI_UNAVAILABLE',
    });

    // 3. NO_DATA_YEAR
    expect(decideTrafficLight([], ai({ error: 'NO_DATA_YEAR' }))).toEqual({
      light: 'YELLOW',
      reason_code: 'AI_NO_DATA',
    });

    // 4. GEOMETRY_INVALID
    expect(decideTrafficLight([], ai({ error: 'GEOMETRY_INVALID' }))).toEqual({
      light: 'YELLOW',
      reason_code: 'AI_GEOMETRY_INVALID',
    });

    // 5. LOW_CONFIDENCE (even if class is LAHAN_BARU_DIBUKA)
    expect(
      decideTrafficLight(
        [],
        ai({ class_pred: 'LAHAN_BARU_DIBUKA', confidence: 0.79 }),
        { confidenceMin: 0.8, cosChangeMin: 0.85 },
      ),
    ).toEqual({ light: 'YELLOW', reason_code: 'LOW_CONFIDENCE' });

    // 6. LAHAN_BARU_DIBUKA -> RED
    expect(
      decideTrafficLight(
        [],
        ai({ class_pred: 'LAHAN_BARU_DIBUKA', confidence: 0.89 }),
        { confidenceMin: 0.8, cosChangeMin: 0.85 },
      ),
    ).toEqual({ light: 'RED', reason_code: 'COVER_CHANGE_POST2020' });

    // 7. THRESHOLD_UNCALIBRATED when COS_CHANGE_MIN is null (K-11)
    expect(
      decideTrafficLight([], ai(), { confidenceMin: 0.8, cosChangeMin: null }),
    ).toEqual({ light: 'YELLOW', reason_code: 'THRESHOLD_UNCALIBRATED' });

    // 8. STABLE_SHADE_COFFEE -> GREEN
    expect(
      decideTrafficLight([], ai(), { confidenceMin: 0.8, cosChangeMin: 0.85 }),
    ).toEqual({ light: 'GREEN', reason_code: 'STABLE_SHADE_COFFEE' });

    // 9. CHANGE_DETECTED -> YELLOW
    expect(
      decideTrafficLight(
        [],
        ai({
          features: {
            cos_sim: 0.6,
            euclid_dist: 0.9,
            coffee_p_base: 0.8,
            coffee_p_cur: 0.5,
          },
        }),
        { confidenceMin: 0.8, cosChangeMin: 0.85 },
      ),
    ).toEqual({ light: 'YELLOW', reason_code: 'CHANGE_DETECTED' });

    // 10. HUTAN_ALAMI
    expect(
      decideTrafficLight([], ai({ class_pred: 'HUTAN_ALAMI' }), {
        confidenceMin: 0.8,
        cosChangeMin: 0.85,
      }),
    ).toEqual({ light: 'YELLOW', reason_code: 'POINT_IN_FOREST' });

    // 11. NON_VEGETASI
    expect(
      decideTrafficLight([], ai({ class_pred: 'NON_VEGETASI' }), {
        confidenceMin: 0.8,
        cosChangeMin: 0.85,
      }),
    ).toEqual({ light: 'YELLOW', reason_code: 'POINT_ON_NONVEG' });
  });

  it('has Indonesian message for every sanitizer code and decision reason_code', () => {
    const decisionCodes = [
      'AI_UNAVAILABLE',
      'AI_NO_DATA',
      'AI_GEOMETRY_INVALID',
      'LOW_CONFIDENCE',
      'COVER_CHANGE_POST2020',
      'THRESHOLD_UNCALIBRATED',
      'STABLE_SHADE_COFFEE',
      'CHANGE_DETECTED',
      'POINT_IN_FOREST',
      'POINT_ON_NONVEG',
    ];
    for (const code of [...SANITIZER_CODES, ...decisionCodes]) {
      expect(REASON_MESSAGES_ID[code]).toBeTruthy();
      expect(REASON_MESSAGES_ID[code].length).toBeGreaterThan(10);
    }
  });
});
