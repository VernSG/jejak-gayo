import type { SupportedGeometry } from './normalize';

/** 4.766311 → 4°45'58.72"N. Penanda merah hanya muncul dengan format ini. */
function toDms(value: number, positive: string, negative: string): string {
  const hundredths = Math.round(Math.abs(value) * 360_000);
  const degrees = Math.floor(hundredths / 360_000);
  const minutes = Math.floor((hundredths % 360_000) / 6_000);
  const seconds = ((hundredths % 6_000) / 100).toFixed(2).padStart(5, '0');
  return `${degrees}°${String(minutes).padStart(2, '0')}'${seconds}"${value < 0 ? negative : positive}`;
}

/**
 * Tautan untuk melihat lokasi kebun. Citra Google tidak diunduh atau dipakai model.
 * Keduanya menandai kebun dengan titik merah: `pin` membuka citra terbaru, `history` membuka
 * citra terakhir sampai 31 Desember tahun acuan.
 */
export function googleEarthLinks(
  geometry: SupportedGeometry,
  baselineYear: number,
): { pin: string; history: string } | null {
  const points = geometry.type === 'Point' ? [geometry.coordinates] : geometry.coordinates[0];
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
  const lon = middle(points.map((p) => p[0]));
  const lat = middle(points.map((p) => p[1]));
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;

  // Parameter `data` adalah protobuf: mode citra historis aktif dengan tanggal YYYY-MM-DD.
  const data = btoa(
    `\x0a\x16\x2a\x10\x08\x01\x12\x0a${baselineYear}-12-31\x18\x01\x42\x02\x08\x01\x3a\x03\x0a\x01\x30\x42\x02\x08\x00`,
  ).replace(/=+$/, '');
  const dms = encodeURIComponent(`${toDms(lat, 'N', 'S')} ${toDms(lon, 'E', 'W')}`).replace(/'/g, '%27');
  const pin = `https://earth.google.com/web/search/${dms}/`;
  return { pin, history: `${pin}data=${data}` };
}
