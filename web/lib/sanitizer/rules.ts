import * as turf from '@turf/turf';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import type { DistrictBoundaryFC } from '../geo/boundary';
import type { SanitizerIssue } from './codes';

export interface SanitizerPlotInput {
  id: string;
  farmer_id: string;
  plot_code: string;
  input_mode: 'POINT' | 'POLYGON';
  source: 'CSV' | 'GEOJSON' | 'GPS' | 'WALK';
  geometry: {
    type: string;
    coordinates: unknown;
  } | null;
  raw_coords_text?: Array<{ lat: string; lon: string }>;
  declared_area_ha: number | null;
  gps_accuracy_m: number | null;
  consent_status: 'PENDING' | 'GRANTED' | 'REVOKED';
}

export interface SanitizerConfig {
  polygonRequiredHa: number;
  minCoordDecimals: number;
  areaMinHa: number;
  areaMaxHa: number;
  areaMismatchRatio: number;
  overlapMinM2: number;
  dupPointM: number;
  gpsAccuracyWarnM: number;
}

function countDecimals(val: number | string): number {
  const s = typeof val === 'number' ? String(val) : val.trim();
  const idx = s.indexOf('.');
  if (idx < 0) return 0;
  return s.slice(idx + 1).length;
}

export function isPointInBoundary(
  lon: number,
  lat: number,
  boundary: DistrictBoundaryFC,
): boolean {
  const bbox = turf.bbox(boundary);
  if (lon < bbox[0] || lon > bbox[2] || lat < bbox[1] || lat > bbox[3]) {
    return false;
  }
  const pt = turf.point([lon, lat]);
  return boundary.features.some((feat) =>
    turf.booleanPointInPolygon(pt, feat as Feature<Polygon | MultiPolygon>),
  );
}

function extractPoints(geom: { type: string; coordinates: unknown }): [number, number][] {
  if (geom.type === 'Point') {
    const c = geom.coordinates as unknown[];
    if (Array.isArray(c) && c.length >= 2) {
      return [[Number(c[0]), Number(c[1])]];
    }
    return [];
  }
  if (geom.type === 'Polygon') {
    const rings = geom.coordinates as unknown[][];
    if (!Array.isArray(rings) || rings.length === 0) return [];
    const outer = rings[0];
    if (!Array.isArray(outer)) return [];
    return outer.map((p) => {
      const pair = p as unknown[];
      return [Number(pair[0]), Number(pair[1])];
    });
  }
  return [];
}

export function checkParseAndType(plot: SanitizerPlotInput): SanitizerIssue | null {
  if (!plot.geometry || typeof plot.geometry !== 'object') {
    return {
      plot_id: plot.id,
      code: 'GEOM_PARSE',
      severity: 'ERROR',
      detail: { reason: 'Geometri kosong atau tidak dapat diurai' },
    };
  }
  if (plot.geometry.type !== 'Point' && plot.geometry.type !== 'Polygon') {
    return {
      plot_id: plot.id,
      code: 'GEOM_TYPE_UNSUPPORTED',
      severity: 'ERROR',
      detail: { type: plot.geometry.type },
    };
  }
  const pts = extractPoints(plot.geometry);
  if (
    pts.length === 0 ||
    pts.some(([lon, lat]) => !Number.isFinite(lon) || !Number.isFinite(lat))
  ) {
    return {
      plot_id: plot.id,
      code: 'GEOM_PARSE',
      severity: 'ERROR',
      detail: { reason: 'Koordinat bukan angka valid' },
    };
  }
  return null;
}

/**
 * K-13: Evaluasi GEOM_LATLON_SWAPPED sebelum GEOM_LATLON_RANGE dan GEOM_OUT_OF_DISTRICT.
 * Jika koordinat asli [lon, lat] di luar rentang atau di luar batas kabupaten,
 * tetapi jika ditukar [lat, lon] jatuh di dalam batas kabupaten -> GEOM_LATLON_SWAPPED.
 */
export function checkLatLonSwappedAndRangeAndDistrict(
  plot: SanitizerPlotInput,
  boundary: DistrictBoundaryFC,
): SanitizerIssue | null {
  if (!plot.geometry) return null;
  const pts = extractPoints(plot.geometry);
  if (pts.length === 0) return null;

  const outOfRange = pts.some(
    ([lon, lat]) => lat < -90 || lat > 90 || lon < -180 || lon > 180,
  );
  const outOfDistrict = pts.some(
    ([lon, lat]) =>
      !outOfRange && !isPointInBoundary(lon, lat, boundary),
  );

  if (outOfRange || outOfDistrict) {
    // Cek apakah jika [lon, lat] ditukar menjadi [lat, lon] semuanya valid & masuk batas
    const swappedAllInside = pts.every(([origLon, origLat]) => {
      const candLon = origLat;
      const candLat = origLon;
      if (candLat < -90 || candLat > 90 || candLon < -180 || candLon > 180) {
        return false;
      }
      return isPointInBoundary(candLon, candLat, boundary);
    });

    if (swappedAllInside) {
      const [origLon, origLat] = pts[0];
      return {
        plot_id: plot.id,
        code: 'GEOM_LATLON_SWAPPED',
        severity: 'ERROR',
        detail: {
          original: { lat: origLat, lon: origLon },
          suggested: { lat: origLon, lon: origLat },
        },
      };
    }

    if (outOfRange) {
      return {
        plot_id: plot.id,
        code: 'GEOM_LATLON_RANGE',
        severity: 'ERROR',
        detail: { first_coord: pts[0] },
      };
    }

    return {
      plot_id: plot.id,
      code: 'GEOM_OUT_OF_DISTRICT',
      severity: 'ERROR',
      detail: { first_coord: pts[0] },
    };
  }

  return null;
}

export function checkPrecision(
  plot: SanitizerPlotInput,
  minDecimals: number,
): SanitizerIssue | null {
  // Aplikasi lapangan selalu merekam 6 desimal. JSON membuang nol di akhir angka,
  // sehingga hitungan desimal tidak berlaku untuk GPS dan WALK.
  if (plot.source === 'GPS' || plot.source === 'WALK') return null;
  const severity = plot.source === 'CSV' ? 'ERROR' : 'WARNING';
  if (plot.raw_coords_text && plot.raw_coords_text.length > 0) {
    const low = plot.raw_coords_text.find(
      (c) => countDecimals(c.lat) < minDecimals || countDecimals(c.lon) < minDecimals,
    );
    if (low) {
      return {
        plot_id: plot.id,
        code: 'GEOM_PRECISION',
        severity,
        detail: { min_decimals: minDecimals, sample: low },
      };
    }
    return null;
  }

  if (!plot.geometry) return null;
  const pts = extractPoints(plot.geometry);
  const lowPt = pts.find(
    ([lon, lat]) => countDecimals(lon) < minDecimals || countDecimals(lat) < minDecimals,
  );
  if (lowPt) {
    return {
      plot_id: plot.id,
      code: 'GEOM_PRECISION',
      severity,
      detail: { min_decimals: minDecimals, sample: lowPt },
    };
  }
  return null;
}

/**
 * K-15: Cincin < 4 titik, tidak tertutup, atau poligon berlubang (rings.length > 1) -> GEOM_RING_INVALID.
 */
export function checkRingAndSelfIntersect(
  plot: SanitizerPlotInput,
): SanitizerIssue | null {
  if (!plot.geometry || plot.geometry.type !== 'Polygon') return null;
  const rings = plot.geometry.coordinates as [number, number][][];
  if (!Array.isArray(rings) || rings.length === 0) {
    return {
      plot_id: plot.id,
      code: 'GEOM_RING_INVALID',
      severity: 'ERROR',
      detail: { reason: 'Cincin poligon kosong' },
    };
  }
  if (rings.length > 1) {
    return {
      plot_id: plot.id,
      code: 'GEOM_RING_INVALID',
      severity: 'ERROR',
      detail: { reason: 'Poligon berlubang (interior ring) tidak didukung di MVP' },
    };
  }
  const outer = rings[0];
  if (!Array.isArray(outer) || outer.length < 4) {
    return {
      plot_id: plot.id,
      code: 'GEOM_RING_INVALID',
      severity: 'ERROR',
      detail: { reason: 'Cincin poligon minimal 4 titik' },
    };
  }
  const first = outer[0];
  const last = outer[outer.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    return {
      plot_id: plot.id,
      code: 'GEOM_RING_INVALID',
      severity: 'ERROR',
      detail: { reason: 'Cincin poligon tidak tertutup' },
    };
  }

  const poly = turf.polygon(rings);
  const kinks = turf.kinks(poly);
  if (kinks.features.length > 0) {
    return {
      plot_id: plot.id,
      code: 'GEOM_SELF_INTERSECT',
      severity: 'ERROR',
      detail: { kink_count: kinks.features.length },
    };
  }

  return null;
}

export function checkAreaRules(
  plot: SanitizerPlotInput,
  cfg: SanitizerConfig,
): SanitizerIssue[] {
  const issues: SanitizerIssue[] = [];
  if (
    plot.input_mode === 'POINT' &&
    plot.declared_area_ha !== null &&
    plot.declared_area_ha >= cfg.polygonRequiredHa
  ) {
    issues.push({
      plot_id: plot.id,
      code: 'GEOM_POLYGON_REQUIRED',
      severity: 'ERROR',
      detail: {
        declared_area_ha: plot.declared_area_ha,
        required_ha: cfg.polygonRequiredHa,
      },
    });
  }

  if (plot.geometry?.type === 'Polygon') {
    const rings = plot.geometry.coordinates as [number, number][][];
    if (Array.isArray(rings) && rings.length === 1 && rings[0].length >= 4) {
      const areaHa = turf.area(turf.polygon(rings)) / 10000;
      if (areaHa < cfg.areaMinHa) {
        issues.push({
          plot_id: plot.id,
          code: 'GEOM_AREA_TOO_SMALL',
          severity: 'ERROR',
          detail: { computed_area_ha: Number(areaHa.toFixed(4)), min_ha: cfg.areaMinHa },
        });
      } else if (areaHa > cfg.areaMaxHa) {
        issues.push({
          plot_id: plot.id,
          code: 'GEOM_AREA_TOO_LARGE',
          severity: 'WARNING',
          detail: { computed_area_ha: Number(areaHa.toFixed(4)), max_ha: cfg.areaMaxHa },
        });
      }

      if (plot.declared_area_ha !== null && areaHa > 0) {
        const diffRatio = Math.abs(plot.declared_area_ha - areaHa) / areaHa;
        if (diffRatio > cfg.areaMismatchRatio) {
          issues.push({
            plot_id: plot.id,
            code: 'GEOM_AREA_MISMATCH',
            severity: 'WARNING',
            detail: {
              declared_area_ha: plot.declared_area_ha,
              computed_area_ha: Number(areaHa.toFixed(4)),
              ratio: Number(diffRatio.toFixed(2)),
            },
          });
        }
      }
    }
  }

  return issues;
}

export function checkGpsAccuracy(
  plot: SanitizerPlotInput,
  warnM: number,
): SanitizerIssue | null {
  if (plot.gps_accuracy_m !== null && plot.gps_accuracy_m > warnM) {
    return {
      plot_id: plot.id,
      code: 'GEOM_GPS_ACCURACY',
      severity: 'WARNING',
      detail: { gps_accuracy_m: plot.gps_accuracy_m, max_m: warnM },
    };
  }
  return null;
}

export function checkConsent(plot: SanitizerPlotInput): SanitizerIssue | null {
  if (plot.consent_status !== 'GRANTED') {
    return {
      plot_id: plot.id,
      code: 'CONSENT_MISSING',
      severity: 'ERROR',
      detail: { consent_status: plot.consent_status },
    };
  }
  return null;
}
