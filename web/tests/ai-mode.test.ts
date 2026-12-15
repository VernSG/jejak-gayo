import { describe, expect, it } from 'vitest';
import { displayMode } from '@/lib/ai/mode';
import { isPrereleaseModel } from '@/lib/ai/prerelease';

describe('label mode AI', () => {
  it('run live yang memakai hasil cache ditampilkan sebagai cache (TC-16)', () => {
    expect(displayMode('live', ['LIVE', 'CACHE', null])).toBe('cache');
  });

  it('run live murni, cache, dan mock tidak berubah', () => {
    expect(displayMode('live', ['LIVE', null])).toBe('live');
    expect(displayMode('cache', ['CACHE'])).toBe('cache');
    expect(displayMode('mock', ['MOCK'])).toBe('mock');
  });

  it('hanya versi berawalan pra_rilis yang dianggap pra-rilis', () => {
    expect(isPrereleaseModel('pra_rilis_ai_20261215')).toBe(true);
    expect(isPrereleaseModel('xgb_gayo_v1')).toBe(false);
    expect(isPrereleaseModel(null)).toBe(false);
  });
});
