/** Proyeksi linear [lon, lat] ke kotak gambar. Utara berada di atas (y = 0). */
export function projectToBox(
  [lon, lat]: [number, number],
  [minLon, minLat, maxLon, maxLat]: [number, number, number, number],
  width: number,
  height: number,
): [number, number] {
  return [
    ((lon - minLon) / (maxLon - minLon)) * width,
    ((maxLat - lat) / (maxLat - minLat)) * height,
  ];
}
