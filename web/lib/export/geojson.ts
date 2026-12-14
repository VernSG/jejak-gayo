import { RULES } from '@/config/rules';
import { serializeFeatureCollection6 } from '../geo/serialize';
import type { SupportedGeometry } from '../geo/normalize';
import type { PlotWithFarmerRow } from '../db/queries/plots';
import type { CheckRow } from '../db/queries/runs';
import type { Light } from '../decision/merge';

export interface ExportFeatureEntry {
  plot: PlotWithFarmerRow;
  check: CheckRow;
}

/**
 * K-15 & K-06:
 * - Geometri diekspor sesuai tipe tersimpan (Point tetap Point, Polygon tetap Polygon)
 * - area_ha = computed_area_ha untuk Polygon, declared_area_ha untuk Point
 * - Koordinat tepat 6 desimal via serializeFeatureCollection6
 * - Jika run mode === 'mock' -> simulation: true
 * - producer_name hanya diisi jika includeProducerName && consent_status === 'GRANTED' && name_consent === 1
 */
export function buildExportGeojson(input: {
  lotCode: string;
  district: string;
  checkDate: string;
  isSimulation: boolean;
  includeProducerName: boolean;
  entries: ExportFeatureEntry[];
}): string {
  const dateCompact = input.checkDate.replace(/-/g, '').slice(0, 8);
  const name = `JEJAK_GAYO_${input.lotCode}_${dateCompact}`;

  const features = input.entries.map(({ plot, check }) => {
    const geom = JSON.parse(plot.geometry_geojson) as SupportedGeometry;
    const areaHa =
      plot.input_mode === 'POLYGON'
        ? plot.computed_area_ha ?? plot.declared_area_ha ?? 0
        : plot.declared_area_ha ?? 0;

    const producerName =
      input.includeProducerName &&
      plot.consent_status === 'GRANTED' &&
      plot.name_consent === 1
        ? plot.full_name
        : null;

    const props: Record<string, unknown> = {
      plot_ref: plot.plot_code,
      country: 'ID',
      production_place: `${plot.village ?? '-'}, ${input.district}`,
      area_ha: Number(areaHa.toFixed(4)),
      input_mode: plot.input_mode,
      check_status: check.light as Light,
      check_date: input.checkDate.slice(0, 10),
      cutoff_date: RULES.eudr.cutoffDate,
      model_version: check.model_version ?? 'unknown',
      producer_name: producerName,
    };

    if (input.isSimulation) {
      props.simulation = true;
    }

    return { geometry: geom, properties: props };
  });

  return serializeFeatureCollection6(name, features);
}
