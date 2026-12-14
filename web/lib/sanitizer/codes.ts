export type SanitizerSeverity = 'ERROR' | 'WARNING';

export const SANITIZER_CODES = [
  'GEOM_PARSE',
  'GEOM_TYPE_UNSUPPORTED',
  'GEOM_LATLON_SWAPPED',
  'GEOM_LATLON_RANGE',
  'GEOM_PRECISION',
  'GEOM_RING_INVALID',
  'GEOM_SELF_INTERSECT',
  'GEOM_OUT_OF_DISTRICT',
  'GEOM_POLYGON_REQUIRED',
  'GEOM_AREA_TOO_SMALL',
  'GEOM_AREA_TOO_LARGE',
  'GEOM_AREA_MISMATCH',
  'GEOM_OVERLAP',
  'GEOM_POINT_IN_OTHER_POLYGON',
  'GEOM_DUPLICATE_POINT',
  'GEOM_GPS_ACCURACY',
  'CONSENT_MISSING',
] as const;

export type SanitizerCode = (typeof SANITIZER_CODES)[number];

export interface SanitizerIssue {
  plot_id: string;
  code: SanitizerCode;
  severity: SanitizerSeverity;
  detail: Record<string, unknown>;
}
