import * as turf from '@turf/turf';

export interface GeoPoint {
  type: 'Point';
  coordinates: [number, number];
}

export interface GeoPolygon {
  type: 'Polygon';
  coordinates: [number, number][][];
}

export type SupportedGeometry = GeoPoint | GeoPolygon;

export function round6(n: number): number {
  return Number(n.toFixed(6));
}

export function format6(n: number): string {
  return round6(n).toFixed(6);
}

export type GeometryProblem = 'GEOM_PARSE' | 'GEOM_RING_INVALID' | 'GEOM_TYPE_UNSUPPORTED';

/**
 * Memeriksa masukan yang belum dipercaya sebelum normalizeGeometry. Turf melempar
 * exception pada geometri rusak, jadi semua API harus memanggil fungsi ini dahulu.
 */
export function findGeometryProblem(geom: {
  type: string;
  coordinates?: unknown;
}): GeometryProblem | null {
  const isCoord = (c: unknown): c is [number, number] =>
    Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1]);

  if (geom.type === 'Point') return isCoord(geom.coordinates) ? null : 'GEOM_PARSE';
  if (geom.type !== 'Polygon') return 'GEOM_TYPE_UNSUPPORTED';

  const rings = geom.coordinates;
  if (!Array.isArray(rings) || rings.length !== 1 || !Array.isArray(rings[0])) {
    return 'GEOM_RING_INVALID';
  }
  const ring = rings[0] as unknown[];
  if (!ring.every(isCoord)) return 'GEOM_PARSE';
  const distinct = new Set(ring.map(([lon, lat]) => `${round6(lon)},${round6(lat)}`));
  return distinct.size < 3 ? 'GEOM_RING_INVALID' : null;
}

/**
 * Normalisasi geometri sesuai K-07 & K-15:
 * - WGS84 [lon, lat], dibulatkan 6 desimal
 * - Untuk Polygon: cincin tertutup dan luar berlawanan jarum jam (turf.rewind)
 */
export function normalizeGeometry(geom: SupportedGeometry): SupportedGeometry {
  if (geom.type === 'Point') {
    const [lon, lat] = geom.coordinates;
    return {
      type: 'Point',
      coordinates: [round6(lon), round6(lat)],
    };
  }

  const rings = geom.coordinates.map((ring) => {
    const rounded: [number, number][] = ring.map(([lon, lat]) => [
      round6(lon),
      round6(lat),
    ]);
    if (rounded.length > 0) {
      const first = rounded[0];
      const last = rounded[rounded.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) {
        rounded.push([first[0], first[1]]);
      }
    }
    return rounded;
  });

  const feature = turf.polygon(rings);
  const rewound = turf.rewind(feature, { reverse: false }) as GeoJSON.Feature<GeoJSON.Polygon>;
  return {
    type: 'Polygon',
    coordinates: rewound.geometry.coordinates.map((ring) =>
      ring.map(([lon, lat]) => [round6(lon), round6(lat)] as [number, number]),
    ),
  };
}

export function computeCentroidAndArea(geom: SupportedGeometry): {
  centroidLat: number;
  centroidLon: number;
  computedAreaHa: number | null;
} {
  if (geom.type === 'Point') {
    return {
      centroidLon: round6(geom.coordinates[0]),
      centroidLat: round6(geom.coordinates[1]),
      computedAreaHa: null,
    };
  }
  const poly = turf.polygon(geom.coordinates);
  const c = turf.centroid(poly);
  const areaM2 = turf.area(poly);
  return {
    centroidLon: round6(c.geometry.coordinates[0]),
    centroidLat: round6(c.geometry.coordinates[1]),
    computedAreaHa: Number((areaM2 / 10000).toFixed(4)),
  };
}
