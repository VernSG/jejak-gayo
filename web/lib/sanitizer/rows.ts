import type { PlotWithFarmerRow } from '../db/queries/plots';
import { loadDistrictBoundary } from '../geo/boundary';
import { sanitizeLot } from './index';

/** Sanitizer untuk baris kebun dari basis data. Dipakai oleh cek lot dan warmup. */
export function sanitizePlotRows(plots: PlotWithFarmerRow[]) {
  const boundary = loadDistrictBoundary();
  const sanitizerInputs = plots.map((p) => {
    const meta = p.capture_meta_json
      ? (JSON.parse(p.capture_meta_json) as {
          raw_coords_text?: Array<{ lat: string; lon: string }>;
        })
      : null;
    return {
      id: p.id,
      farmer_id: p.farmer_id,
      plot_code: p.plot_code,
      input_mode: p.input_mode,
      source: p.source,
      geometry: JSON.parse(p.geometry_geojson),
      raw_coords_text: meta?.raw_coords_text,
      declared_area_ha: p.declared_area_ha,
      gps_accuracy_m: p.gps_accuracy_m,
      consent_status: p.consent_status,
    };
  });

  return sanitizeLot(sanitizerInputs, boundary);
}
