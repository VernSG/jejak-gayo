import crypto from 'node:crypto';
import { format6, normalizeGeometry, type SupportedGeometry } from './normalize';

/**
 * String kanonik (K-07):
 * - POINT|lon,lat
 * - POLYGON|lon,lat;lon,lat;... (cincin luar yang sudah dinormalisasi)
 * Setiap angka diformat tepat 6 desimal.
 */
export function canonicalGeometryString(geom: SupportedGeometry): string {
  const norm = normalizeGeometry(geom);
  if (norm.type === 'Point') {
    return `POINT|${format6(norm.coordinates[0])},${format6(norm.coordinates[1])}`;
  }
  const outer = norm.coordinates[0] ?? [];
  const pairs = outer.map(([lon, lat]) => `${format6(lon)},${format6(lat)}`);
  return `POLYGON|${pairs.join(';')}`;
}

export function computeGeomHash(geom: SupportedGeometry): string {
  const canonical = canonicalGeometryString(geom);
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export function computeCacheKey(params: {
  geomHash: string;
  bufferM: number;
  embeddingYear: number;
  coffeeYear: number;
  modelVersion: string;
}): string {
  const raw = `${params.geomHash}|${params.bufferM}|${params.embeddingYear}|${params.coffeeYear}|${params.modelVersion}`;
  return crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
}

export function computeThumbKey(geomHash: string, year: number): string {
  const raw = `${geomHash}|${year}|S2RGB|v1`;
  return crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
}
