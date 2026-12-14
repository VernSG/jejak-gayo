import { format6, type SupportedGeometry } from './normalize';

/**
 * Serializer khusus koordinat 6 desimal (K-15 & K-16c):
 * JSON.stringify + toFixed(6) tidak boleh kehilangan nol di belakang koma.
 */
export function serializeGeometry6(geom: SupportedGeometry): string {
  if (geom.type === 'Point') {
    const [lon, lat] = geom.coordinates;
    return `{"type":"Point","coordinates":[${format6(lon)},${format6(lat)}]}`;
  }
  const rings = geom.coordinates
    .map((ring) => {
      const pts = ring
        .map(([lon, lat]) => `[${format6(lon)},${format6(lat)}]`)
        .join(',');
      return `[${pts}]`;
    })
    .join(',');
  return `{"type":"Polygon","coordinates":[${rings}]}`;
}

export function serializeFeatureCollection6(
  name: string,
  features: Array<{
    geometry: SupportedGeometry;
    properties: Record<string, unknown>;
  }>,
): string {
  const featStrings = features.map((f) => {
    const geomStr = serializeGeometry6(f.geometry);
    const propsStr = JSON.stringify(f.properties);
    return `    {"type":"Feature","geometry":${geomStr},"properties":${propsStr}}`;
  });

  return `{\n  "type": "FeatureCollection",\n  "name": ${JSON.stringify(name)},\n  "features": [\n${featStrings.join(',\n')}\n  ]\n}\n`;
}
