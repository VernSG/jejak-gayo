import * as turf from '@turf/turf';
import rbush from 'geojson-rbush';
import type { Feature, Polygon } from 'geojson';
import { RULES } from '@/config/rules';
import type { DistrictBoundaryFC } from '../geo/boundary';
import type { SanitizerIssue } from './codes';
import {
  checkAreaRules,
  checkConsent,
  checkGpsAccuracy,
  checkLatLonSwappedAndRangeAndDistrict,
  checkParseAndType,
  checkPrecision,
  checkRingAndSelfIntersect,
  type SanitizerConfig,
  type SanitizerPlotInput,
} from './rules';

export function defaultSanitizerConfig(): SanitizerConfig {
  return {
    polygonRequiredHa: RULES.eudr.polygonRequiredHa,
    minCoordDecimals: RULES.eudr.minCoordDecimals,
    areaMinHa: RULES.sanitizer.areaMinHa,
    areaMaxHa: RULES.sanitizer.areaMaxHa,
    areaMismatchRatio: RULES.sanitizer.areaMismatchRatio,
    overlapMinM2: RULES.sanitizer.overlapMinM2,
    dupPointM: RULES.sanitizer.dupPointM,
    gpsAccuracyWarnM: RULES.sanitizer.gpsAccuracyWarnM,
  };
}

/**
 * Fungsi murni sanitizeLot(plots, boundary, config).
 * Urutan: validasi per kebun -> batas wilayah -> luas -> relasi antarkebun -> persetujuan.
 */
export function sanitizeLot(
  plots: SanitizerPlotInput[],
  boundary: DistrictBoundaryFC,
  config: SanitizerConfig = defaultSanitizerConfig(),
): SanitizerIssue[] {
  const issues: SanitizerIssue[] = [];
  const validPolygons: Array<{ plot: SanitizerPlotInput; feature: Feature<Polygon> }> = [];
  const validPoints: Array<{ plot: SanitizerPlotInput; coord: [number, number] }> = [];

  for (const plot of plots) {
    const parseErr = checkParseAndType(plot);
    if (parseErr) {
      issues.push(parseErr);
      const consentErr = checkConsent(plot);
      if (consentErr) issues.push(consentErr);
      continue;
    }

    const locErr = checkLatLonSwappedAndRangeAndDistrict(plot, boundary);
    if (locErr) {
      issues.push(locErr);
    }

    const precIssue = checkPrecision(plot, config.minCoordDecimals);
    if (precIssue) {
      issues.push(precIssue);
    }

    let ringValid = true;
    if (plot.geometry?.type === 'Polygon') {
      const ringErr = checkRingAndSelfIntersect(plot);
      if (ringErr) {
        issues.push(ringErr);
        ringValid = false;
      }
    }

    for (const areaIssue of ringValid ? checkAreaRules(plot, config) : []) {
      issues.push(areaIssue);
    }

    const gpsWarn = checkGpsAccuracy(plot, config.gpsAccuracyWarnM);
    if (gpsWarn) issues.push(gpsWarn);

    const consentErr = checkConsent(plot);
    if (consentErr) issues.push(consentErr);

    if (!locErr && plot.geometry?.type === 'Polygon' && ringValid) {
      const rings = plot.geometry.coordinates as [number, number][][];
      validPolygons.push({
        plot,
        feature: turf.polygon(rings, { plot_id: plot.id }),
      });
    } else if (!locErr && plot.geometry?.type === 'Point') {
      const c = plot.geometry.coordinates as [number, number];
      validPoints.push({ plot, coord: [Number(c[0]), Number(c[1])] });
    }
  }

  // Relasi antarkebun: overlap poligon via geojson-rbush
  if (validPolygons.length > 1) {
    const tree = rbush();
    for (const item of validPolygons) {
      tree.insert(item.feature);
    }

    for (let i = 0; i < validPolygons.length; i++) {
      const a = validPolygons[i];
      const candidates = tree.search(a.feature) as GeoJSON.FeatureCollection;
      for (const cand of candidates.features) {
        const otherId = cand.properties?.plot_id as string | undefined;
        if (!otherId || otherId <= a.plot.id) continue;
        const b = validPolygons.find((p) => p.plot.id === otherId);
        if (!b || b.plot.farmer_id === a.plot.farmer_id) continue;

        if (turf.booleanIntersects(a.feature, b.feature)) {
          const inter = turf.intersect(
            turf.featureCollection([a.feature, b.feature]),
          );
          if (inter) {
            const overlapM2 = turf.area(inter);
            if (overlapM2 >= config.overlapMinM2) {
              const roundedM2 = Number(overlapM2.toFixed(1));
              issues.push({
                plot_id: a.plot.id,
                code: 'GEOM_OVERLAP',
                severity: 'ERROR',
                detail: { other_plot_id: b.plot.id, overlap_m2: roundedM2 },
              });
              issues.push({
                plot_id: b.plot.id,
                code: 'GEOM_OVERLAP',
                severity: 'ERROR',
                detail: { other_plot_id: a.plot.id, overlap_m2: roundedM2 },
              });
            }
          }
        }
      }
    }
  }

  // Titik petani A di dalam poligon petani B
  for (const pt of validPoints) {
    const turfPt = turf.point(pt.coord);
    for (const poly of validPolygons) {
      if (pt.plot.farmer_id === poly.plot.farmer_id) continue;
      if (turf.booleanPointInPolygon(turfPt, poly.feature)) {
        issues.push({
          plot_id: pt.plot.id,
          code: 'GEOM_POINT_IN_OTHER_POLYGON',
          severity: 'ERROR',
          detail: { other_plot_id: poly.plot.id },
        });
      }
    }
  }

  // Dua titik petani berbeda < dupPointM
  for (let i = 0; i < validPoints.length; i++) {
    for (let j = i + 1; j < validPoints.length; j++) {
      const a = validPoints[i];
      const b = validPoints[j];
      if (a.plot.farmer_id === b.plot.farmer_id) continue;
      const dist = turf.distance(turf.point(a.coord), turf.point(b.coord), {
        units: 'meters',
      });
      if (dist < config.dupPointM) {
        const roundedDist = Number(dist.toFixed(1));
        issues.push({
          plot_id: a.plot.id,
          code: 'GEOM_DUPLICATE_POINT',
          severity: 'WARNING',
          detail: { other_plot_id: b.plot.id, distance_m: roundedDist },
        });
        issues.push({
          plot_id: b.plot.id,
          code: 'GEOM_DUPLICATE_POINT',
          severity: 'WARNING',
          detail: { other_plot_id: a.plot.id, distance_m: roundedDist },
        });
      }
    }
  }

  return issues;
}
