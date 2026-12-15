import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { canonicalGeometryString, computeGeomHash } from '@/lib/geo/hash';
import { findGeometryProblem, type SupportedGeometry } from '@/lib/geo/normalize';
import { googleEarthLinks } from '@/lib/geo/google-earth';
import { projectToBox } from '@/lib/geo/project';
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

  it('findGeometryProblem menolak geometri rusak sebelum normalisasi', () => {
    const a = [96.9, 4.7];
    const b = [96.91, 4.7];
    const c = [96.91, 4.71];
    const poly = (ring: unknown) => ({ type: 'Polygon', coordinates: [ring] });
    expect(findGeometryProblem({ type: 'Point', coordinates: a })).toBeNull();
    expect(findGeometryProblem(poly([a, b, c, a]))).toBeNull();
    // Cincin terbuka ditutup oleh normalizeGeometry
    expect(findGeometryProblem(poly([a, b, c]))).toBeNull();
    expect(findGeometryProblem(poly([a, b, a]))).toBe('GEOM_RING_INVALID');
    expect(findGeometryProblem({ type: 'Polygon', coordinates: [] })).toBe('GEOM_RING_INVALID');
    expect(findGeometryProblem({ type: 'Polygon', coordinates: [[a, b, c, a], [a, b, c, a]] })).toBe(
      'GEOM_RING_INVALID',
    );
    expect(findGeometryProblem({ type: 'Point', coordinates: [] })).toBe('GEOM_PARSE');
    expect(findGeometryProblem({ type: 'Point', coordinates: ['x', 4.7] })).toBe('GEOM_PARSE');
    expect(findGeometryProblem(poly([a, null, c, a]))).toBe('GEOM_PARSE');
    expect(findGeometryProblem({ type: 'LineString', coordinates: [a, b] })).toBe(
      'GEOM_TYPE_UNSUPPORTED',
    );
  });

  it('projectToBox menempatkan utara di atas', () => {
    const bbox: [number, number, number, number] = [96, 4, 98, 6];
    expect(projectToBox([96, 6], bbox, 100, 50)).toEqual([0, 0]);
    expect(projectToBox([98, 4], bbox, 100, 50)).toEqual([100, 50]);
    expect(projectToBox([97, 5], bbox, 100, 50)).toEqual([50, 25]);
  });
});

describe('geo: tautan Google Earth', () => {
  const point: SupportedGeometry = { type: 'Point', coordinates: [97.029235, 4.766311] };

  it('tautan penanda memakai derajat-menit-detik tanpa posisi kamera', () => {
    expect(googleEarthLinks(point, 2020)?.pin).toBe(
      'https://earth.google.com/web/search/4%C2%B045%2758.72%22N%2097%C2%B001%2745.25%22E/',
    );
  });

  it('tautan riwayat memuat penanda dan akhir tahun acuan', () => {
    const { pin, history } = googleEarthLinks(point, 2020)!;
    const [place, data] = history.split('data=');
    expect(place).toBe(pin);
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const inner = bytes.slice(2, 2 + bytes[1]);
    expect(String.fromCharCode(...inner)).toContain('2020-12-31');
    // Google Earth membuang seluruh data bila panjang pesan salah: kolom berikutnya harus 0x3a.
    expect(bytes[2 + bytes[1]]).toBe(0x3a);
  });

  it('detik yang dibulatkan ke 60 naik menjadi menit, dan belahan selatan memakai S', () => {
    const url = googleEarthLinks({ type: 'Point', coordinates: [96.9999999, -4.5] }, 2020)!.pin;
    expect(decodeURIComponent(url)).toContain(`4°30'00.00"S 97°00'00.00"E`);
  });

  it('poligon memakai titik tengah', () => {
    const url = googleEarthLinks(
      {
        type: 'Polygon',
        coordinates: [[[96.9, 4.7], [96.902, 4.7], [96.902, 4.702], [96.9, 4.702], [96.9, 4.7]]],
      },
      2020,
    )!.pin;
    expect(decodeURIComponent(url)).toContain(`4°42'03.60"N 96°54'03.60"E`);
  });

  it('tidak membuat tautan untuk lintang yang mustahil (koordinat tertukar)', () => {
    expect(googleEarthLinks({ type: 'Point', coordinates: [4.656789, 96.86789] }, 2020)).toBeNull();
  });
});
