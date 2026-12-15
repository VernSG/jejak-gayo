import type { SupportedGeometry } from '../geo/normalize';

export type Bbox = [number, number, number, number];

/**
 * Menghitung bingkai peta mini PDF. Geometri di luar `region` (misalnya lintang dan
 * bujur tertukar) tidak digambar, karena geometri itu merusak skala peta.
 */
export function computeMiniMapExtent(
  geometryJsons: string[],
  region: Bbox,
): {
  geometries: Array<{ index: number; geometry: SupportedGeometry }>;
  skipped: number;
  bbox: Bbox;
} {
  const geometries: Array<{ index: number; geometry: SupportedGeometry }> = [];
  const bbox: Bbox = [Infinity, Infinity, -Infinity, -Infinity];

  geometryJsons.forEach((json, index) => {
    const geometry = JSON.parse(json) as SupportedGeometry;
    const pts = geometry.type === 'Point' ? [geometry.coordinates] : geometry.coordinates[0];
    const inside = pts.every(
      ([lon, lat]) =>
        lon >= region[0] && lon <= region[2] && lat >= region[1] && lat <= region[3],
    );
    if (!inside) return;
    for (const [lon, lat] of pts) {
      bbox[0] = Math.min(bbox[0], lon);
      bbox[1] = Math.min(bbox[1], lat);
      bbox[2] = Math.max(bbox[2], lon);
      bbox[3] = Math.max(bbox[3], lat);
    }
    geometries.push({ index, geometry });
  });

  const skipped = geometryJsons.length - geometries.length;
  if (geometries.length === 0) return { geometries, skipped, bbox: region };

  const padLon = Math.max((bbox[2] - bbox[0]) * 0.05, 0.002);
  const padLat = Math.max((bbox[3] - bbox[1]) * 0.05, 0.002);
  return {
    geometries,
    skipped,
    bbox: [bbox[0] - padLon, bbox[1] - padLat, bbox[2] + padLon, bbox[3] + padLat],
  };
}
