import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { canonicalGeometryString, computeGeomHash } from '@/lib/geo/hash';
import type { SupportedGeometry } from '@/lib/geo/normalize';
import { serializeFeatureCollection6, serializeGeometry6 } from '@/lib/geo/serialize';

describe('geo: canonical geom_hash & 6-decimal serializer', () => {
  it('matches geom_hash test vectors', () => {
    const raw = fs.readFileSync(
      path.resolve(process.cwd(), 'tests/fixtures/geom_hash_vectors.json'),
      'utf8',
    );
    const { vectors } = JSON.parse(raw) as {
      vectors: Array<{ name: string; geometry: SupportedGeometry; canonical: string }>;
    };

    for (const v of vectors) {
      expect(canonicalGeometryString(v.geometry)).toBe(v.canonical);
      const expectedHash = crypto
        .createHash('sha256')
        .update(v.canonical, 'utf8')
        .digest('hex');
      expect(computeGeomHash(v.geometry)).toBe(expectedHash);
    }
  });

  it('preserves trailing zeros to exactly 6 decimals (K-16c)', () => {
    const s = serializeGeometry6({
      type: 'Point',
      coordinates: [96.8, 4.65],
    });
    expect(s).toBe('{"type":"Point","coordinates":[96.800000,4.650000]}');

    const fc = serializeFeatureCollection6('TEST', [
      {
        geometry: { type: 'Point', coordinates: [96.8, 4.65] },
        properties: { plot_ref: 'P-1' },
      },
    ]);
    expect(fc).toContain('[96.800000,4.650000]');
  });
});
