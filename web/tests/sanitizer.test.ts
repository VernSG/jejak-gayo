import { describe, expect, it } from 'vitest';
import { loadDistrictBoundary } from '@/lib/geo/boundary';
import { defaultSanitizerConfig, sanitizeLot } from '@/lib/sanitizer';
import type { SanitizerPlotInput } from '@/lib/sanitizer/rules';

const boundary = loadDistrictBoundary(
  './data/boundaries/aceh_tengah_bener_meriah.DEV_PLACEHOLDER.geojson',
);
const cfg = defaultSanitizerConfig();

function basePlot(overrides: Partial<SanitizerPlotInput> = {}): SanitizerPlotInput {
  return {
    id: 'plt_1',
    farmer_id: 'frm_1',
    plot_code: 'KBN-1',
    input_mode: 'POINT',
    source: 'GEOJSON',
    geometry: { type: 'Point', coordinates: [96.823456, 4.612345] },
    declared_area_ha: 1.4,
    gps_accuracy_m: null,
    consent_status: 'GRANTED',
    ...overrides,
  };
}

describe('sanitizer: semua kode galat & peringatan', () => {
  it('GEOM_PARSE saat geometri null atau NaN', () => {
    const issues = sanitizeLot([basePlot({ geometry: null })], boundary, cfg);
    expect(issues.some((i) => i.code === 'GEOM_PARSE')).toBe(true);
  });

  it('GEOM_TYPE_UNSUPPORTED saat tipe bukan Point/Polygon', () => {
    const issues = sanitizeLot(
      [basePlot({ geometry: { type: 'LineString', coordinates: [[96.8, 4.6], [96.9, 4.7]] } })],
      boundary,
      cfg,
    );
    expect(issues.some((i) => i.code === 'GEOM_TYPE_UNSUPPORTED')).toBe(true);
  });

  it('GEOM_LATLON_SWAPPED untuk koordinat Gayo tertukar (K-13)', () => {
    const issues = sanitizeLot(
      [basePlot({ geometry: { type: 'Point', coordinates: [4.612345, 96.823456] } })],
      boundary,
      cfg,
    );
    const swapped = issues.find((i) => i.code === 'GEOM_LATLON_SWAPPED');
    expect(swapped).toBeDefined();
    expect(swapped?.severity).toBe('ERROR');
    expect(swapped?.detail).toHaveProperty('suggested');
    expect(issues.some((i) => i.code === 'GEOM_LATLON_RANGE')).toBe(false);
  });

  it('GEOM_LATLON_RANGE saat di luar rentang dan bukan swap Gayo', () => {
    const issues = sanitizeLot(
      [basePlot({ geometry: { type: 'Point', coordinates: [250.123456, 120.123456] } })],
      boundary,
      cfg,
    );
    expect(issues.some((i) => i.code === 'GEOM_LATLON_RANGE')).toBe(true);
  });

  it('GEOM_OUT_OF_DISTRICT saat koordinat valid tetapi di luar Gayo', () => {
    const issues = sanitizeLot(
      [basePlot({ geometry: { type: 'Point', coordinates: [106.823456, -6.212345] } })],
      boundary,
      cfg,
    );
    expect(issues.some((i) => i.code === 'GEOM_OUT_OF_DISTRICT')).toBe(true);
  });

  it('GEOM_PRECISION ERROR untuk CSV < 6 desimal', () => {
    const issues = sanitizeLot(
      [
        basePlot({
          source: 'CSV',
          raw_coords_text: [{ lat: '4.6123', lon: '96.823456' }],
        }),
      ],
      boundary,
      cfg,
    );
    const prec = issues.find((i) => i.code === 'GEOM_PRECISION');
    expect(prec?.severity).toBe('ERROR');
  });

  it('GEOM_RING_INVALID untuk poligon berlubang (K-15)', () => {
    const issues = sanitizeLot(
      [
        basePlot({
          input_mode: 'POLYGON',
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [96.9, 4.7],
                [96.91, 4.7],
                [96.91, 4.71],
                [96.9, 4.71],
                [96.9, 4.7],
              ],
              [
                [96.902, 4.702],
                [96.904, 4.702],
                [96.904, 4.704],
                [96.902, 4.704],
                [96.902, 4.702],
              ],
            ],
          },
        }),
      ],
      boundary,
      cfg,
    );
    expect(issues.some((i) => i.code === 'GEOM_RING_INVALID')).toBe(true);
  });

  it('GEOM_SELF_INTERSECT untuk poligon menyilang diri', () => {
    const issues = sanitizeLot(
      [
        basePlot({
          input_mode: 'POLYGON',
          geometry: {
            type: 'Polygon',
            coordinates: [[
              [96.900000, 4.700000],
              [96.902000, 4.702000],
              [96.902000, 4.700000],
              [96.900000, 4.702000],
              [96.900000, 4.700000],
            ]],
          },
        }),
      ],
      boundary,
      cfg,
    );
    expect(issues.some((i) => i.code === 'GEOM_SELF_INTERSECT')).toBe(true);
  });

  it('GEOM_POLYGON_REQUIRED untuk titik dengan luas >= 4 ha', () => {
    const issues = sanitizeLot(
      [basePlot({ input_mode: 'POINT', declared_area_ha: 4.0 })],
      boundary,
      cfg,
    );
    expect(issues.some((i) => i.code === 'GEOM_POLYGON_REQUIRED')).toBe(true);
  });

  it('GEOM_AREA_TOO_SMALL, GEOM_AREA_TOO_LARGE, dan GEOM_AREA_MISMATCH', () => {
    const small = sanitizeLot(
      [
        basePlot({
          input_mode: 'POLYGON',
          declared_area_ha: 0.01,
          geometry: {
            type: 'Polygon',
            coordinates: [[
              [96.900000, 4.700000],
              [96.900050, 4.700000],
              [96.900050, 4.700050],
              [96.900000, 4.700050],
              [96.900000, 4.700000],
            ]],
          },
        }),
      ],
      boundary,
      cfg,
    );
    expect(small.some((i) => i.code === 'GEOM_AREA_TOO_SMALL')).toBe(true);

    const largeAndMismatch = sanitizeLot(
      [
        basePlot({
          input_mode: 'POLYGON',
          declared_area_ha: 5.0,
          geometry: {
            type: 'Polygon',
            coordinates: [[
              [96.900000, 4.700000],
              [96.910000, 4.700000],
              [96.910000, 4.710000],
              [96.900000, 4.710000],
              [96.900000, 4.700000],
            ]],
          },
        }),
      ],
      boundary,
      cfg,
    );
    expect(largeAndMismatch.some((i) => i.code === 'GEOM_AREA_TOO_LARGE')).toBe(true);
    expect(largeAndMismatch.some((i) => i.code === 'GEOM_AREA_MISMATCH')).toBe(true);
  });

  it('GEOM_OVERLAP antara dua poligon petani berbeda', () => {
    const p1 = basePlot({
      id: 'plt_a',
      farmer_id: 'frm_a',
      input_mode: 'POLYGON',
      declared_area_ha: 4.9,
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [96.900000, 4.700000],
          [96.902000, 4.700000],
          [96.902000, 4.702000],
          [96.900000, 4.702000],
          [96.900000, 4.700000],
        ]],
      },
    });
    const p2 = basePlot({
      id: 'plt_b',
      farmer_id: 'frm_b',
      input_mode: 'POLYGON',
      declared_area_ha: 4.9,
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [96.901000, 4.701000],
          [96.903000, 4.701000],
          [96.903000, 4.703000],
          [96.901000, 4.703000],
          [96.901000, 4.701000],
        ]],
      },
    });
    const issues = sanitizeLot([p1, p2], boundary, cfg);
    expect(issues.filter((i) => i.code === 'GEOM_OVERLAP').length).toBe(2);
  });

  it('GEOM_POINT_IN_OTHER_POLYGON, GEOM_DUPLICATE_POINT, GEOM_GPS_ACCURACY, CONSENT_MISSING', () => {
    const poly = basePlot({
      id: 'plt_poly',
      farmer_id: 'frm_poly',
      input_mode: 'POLYGON',
      declared_area_ha: 4.9,
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [96.900000, 4.700000],
          [96.902000, 4.700000],
          [96.902000, 4.702000],
          [96.900000, 4.702000],
          [96.900000, 4.700000],
        ]],
      },
    });
    const ptInside = basePlot({
      id: 'plt_in',
      farmer_id: 'frm_in',
      geometry: { type: 'Point', coordinates: [96.901000, 4.701000] },
      gps_accuracy_m: 45,
      consent_status: 'PENDING',
    });
    const ptNear = basePlot({
      id: 'plt_near',
      farmer_id: 'frm_near',
      geometry: { type: 'Point', coordinates: [96.901010, 4.701010] },
    });

    const issues = sanitizeLot([poly, ptInside, ptNear], boundary, cfg);
    expect(issues.some((i) => i.code === 'GEOM_POINT_IN_OTHER_POLYGON')).toBe(true);
    expect(issues.some((i) => i.code === 'GEOM_DUPLICATE_POINT')).toBe(true);
    expect(issues.some((i) => i.code === 'GEOM_GPS_ACCURACY')).toBe(true);
    expect(issues.some((i) => i.code === 'CONSENT_MISSING')).toBe(true);
  });

  const ring = (coords: [number, number][], source: 'GEOJSON' | 'WALK' = 'GEOJSON') =>
    sanitizeLot(
      [
        basePlot({
          input_mode: 'POLYGON',
          source,
          geometry: { type: 'Polygon', coordinates: [coords] },
        }),
      ],
      boundary,
      cfg,
    );

  it('GEOM_PRECISION hanya WARNING untuk GeoJSON', () => {
    const issues = sanitizeLot(
      [basePlot({ geometry: { type: 'Point', coordinates: [96.82, 4.61] } })],
      boundary,
      cfg,
    );
    expect(issues.find((i) => i.code === 'GEOM_PRECISION')?.severity).toBe('WARNING');
  });

  it('GEOM_RING_INVALID untuk cincin terbuka dan cincin < 4 titik', () => {
    const open = ring([[96.9, 4.7], [96.91, 4.7], [96.91, 4.71], [96.9, 4.71]]);
    expect(open.some((i) => i.code === 'GEOM_RING_INVALID')).toBe(true);
    const short = ring([[96.9, 4.7], [96.91, 4.7], [96.9, 4.7]]);
    expect(short.some((i) => i.code === 'GEOM_RING_INVALID')).toBe(true);
  });

  it('GEOM_OUT_OF_DISTRICT untuk poligon dengan satu verteks di luar batas', () => {
    const issues = ring([[96.45, 4.3], [96.44, 4.3], [96.45, 4.31], [96.45, 4.3]]);
    expect(issues.some((i) => i.code === 'GEOM_OUT_OF_DISTRICT')).toBe(true);
  });

  it('GEOM_PRECISION tidak muncul untuk titik GPS dengan nol di akhir', () => {
    // Aplikasi selalu merekam GPS dengan 6 desimal; JSON membuang nol di akhir.
    const issues = sanitizeLot(
      [basePlot({ source: 'GPS', geometry: { type: 'Point', coordinates: [96.82345, 4.6123] } })],
      boundary,
      cfg,
    );
    expect(issues).toEqual([]);
  });
});
