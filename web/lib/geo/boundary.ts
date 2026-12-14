import fs from 'node:fs';
import path from 'node:path';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';

export type DistrictBoundaryFC = FeatureCollection<Polygon | MultiPolygon>;

let cachedBoundary: DistrictBoundaryFC | null = null;

export function loadDistrictBoundary(customPath?: string): DistrictBoundaryFC {
  if (cachedBoundary && !customPath) return cachedBoundary;
  const rel =
    customPath ??
    process.env.BOUNDARY_GEOJSON ??
    './data/boundaries/aceh_tengah_bener_meriah.DEV_PLACEHOLDER.geojson';
  const abs = path.resolve(process.cwd(), rel);
  const raw = fs.readFileSync(abs, 'utf8');
  const parsed = JSON.parse(raw) as DistrictBoundaryFC | Feature<Polygon | MultiPolygon>;
  const fc: DistrictBoundaryFC =
    parsed.type === 'FeatureCollection'
      ? parsed
      : { type: 'FeatureCollection', features: [parsed] };
  if (!customPath) cachedBoundary = fc;
  return fc;
}

export function clearBoundaryCache(): void {
  cachedBoundary = null;
}
