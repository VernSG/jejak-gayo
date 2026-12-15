import fs from 'node:fs';
import type { SupportedGeometry } from '../geo/normalize';
import { computeMiniMapExtent, type Bbox } from './minimap';
import { GRID, INK, MUTED, RULE, SHEET, assetPath, drawLamp, lightStyle, type Doc, type Light } from './pdfTheme';

/** Kontur dan danau dari Copernicus DEM. Dibuat oleh ai-service/scripts/buat_peta_survei.py. */
interface BaseMap {
  west: number;
  north: number;
  kx: number;
  unit: number;
  kontur: string;
  konturIndeks: string;
  danau: string;
}

const KM_PER_DEG = 110.574;
/** Rentang lintang terkecil (sekitar 3 km), agar satu kebun pun tampil bersama bentang alamnya. */
const MIN_SPAN_DEG = 0.03;
const MAX_LABELS = 8;
const DRAW_ORDER = { GREEN: 0, PENDING: 1, YELLOW: 2, RED: 3 } as const;

let baseCache: BaseMap | null = null;
const baseMap = () =>
  (baseCache ??= JSON.parse(fs.readFileSync(assetPath('peta-dasar.json'), 'utf8')) as BaseMap);

const deg = (v: number, digits: number) => v.toFixed(digits).replace('.', ',');
const niceStep = (target: number, steps: number[]) => steps.find((s) => s >= target) ?? steps[steps.length - 1];

/** Menggambar peta kebun berskala benar. Mengembalikan jumlah kebun yang tidak dapat digambar. */
export function drawPlotMap(
  doc: Doc,
  box: { x: number; y: number; w: number; h: number },
  plots: Array<{ code: string; geometryJson: string; light: Light }>,
  region: Bbox,
): number {
  const extent = computeMiniMapExtent(plots.map((p) => p.geometryJson), region);
  const [west, south, east, north] = extent.bbox;
  const lon0 = (west + east) / 2;
  const lat0 = (south + north) / 2;
  const kx = Math.cos((lat0 * Math.PI) / 180);
  const scale = Math.min(
    box.w / Math.max((east - west) * kx, MIN_SPAN_DEG),
    box.h / Math.max(north - south, MIN_SPAN_DEG),
  );
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const toPage = ([lon, lat]: [number, number]): [number, number] => [
    cx + (lon - lon0) * kx * scale,
    cy + (lat0 - lat) * scale,
  ];

  doc.save();
  doc.roundedRect(box.x, box.y, box.w, box.h, 6).clip();
  doc.rect(box.x, box.y, box.w, box.h).fill('#f9f6f0');

  const base = baseMap();
  const [ox, oy] = toPage([base.west, base.north]);
  const k = scale / base.unit;
  doc.save().transform((kx / base.kx) * k, 0, 0, k, ox, oy);
  doc.path(base.kontur).lineWidth(0.3 / k).stroke('#dccbbb');
  doc.path(base.konturIndeks).lineWidth(0.55 / k).stroke('#c9ab93');
  doc.path(base.danau).lineWidth(0.6 / k).fillAndStroke('#d3e2ea', '#628699');
  doc.restore();

  drawGraticule(doc, box, { lon0, lat0, kx, scale, cx, cy });

  const placed: Array<[number, number, number, number]> = [];
  const order = [...extent.geometries].sort(
    (a, b) =>
      DRAW_ORDER[plots[a.index].light ?? 'PENDING'] - DRAW_ORDER[plots[b.index].light ?? 'PENDING'],
  );
  const anchors = order.map(({ index, geometry }) => {
    const { light, code } = plots[index];
    const at = drawGeometry(doc, geometry, light, toPage);
    return { at, light, code };
  });

  // Hanya kebun Merah yang diberi nama: itulah yang harus didatangi.
  doc.font('medium').fontSize(7);
  for (const { at: [x, y], code } of anchors.filter((a) => a.light === 'RED').slice(0, MAX_LABELS)) {
    const w = doc.widthOfString(code) + 8;
    const lx = x + 8 + w > box.x + box.w - 4 ? x - 8 - w : x + 8;
    const rect: [number, number, number, number] = [lx, y - 6.5, w, 13];
    const collides = placed.some(
      (p) => lx < p[0] + p[2] && p[0] < lx + w && rect[1] < p[1] + p[3] && p[1] < rect[1] + 13,
    );
    if (collides) continue;
    placed.push(rect);
    doc.roundedRect(...rect, 3).lineWidth(0.5).fillAndStroke(SHEET, lightStyle('RED').ink);
    doc.fillColor(INK).text(code, lx + 4, y - 4.6, { lineBreak: false });
  }

  drawScaleBar(doc, box, scale);
  doc.restore();
  doc.roundedRect(box.x, box.y, box.w, box.h, 6).lineWidth(0.75).stroke(INK);
  return extent.skipped;
}

/** Poligon yang terlalu kecil pada skala ini ditandai dengan bentuk lampu, sama seperti titik. */
function drawGeometry(
  doc: Doc,
  geometry: SupportedGeometry,
  light: Light,
  toPage: (c: [number, number]) => [number, number],
): [number, number] {
  if (geometry.type === 'Point') {
    const at = toPage(geometry.coordinates as [number, number]);
    drawLamp(doc, ...at, 3.8, light, true);
    return at;
  }
  const ring = (geometry.coordinates[0] as Array<[number, number]>).map(toPage);
  const xs = ring.map((p) => p[0]);
  const ys = ring.map((p) => p[1]);
  const span = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const at: [number, number] = [(span[0] + span[1]) / 2, (span[2] + span[3]) / 2];
  if (Math.max(span[1] - span[0], span[3] - span[2]) < 12) {
    drawLamp(doc, ...at, 3.8, light, true);
  } else {
    const { mark } = lightStyle(light);
    doc.save().polygon(...ring).lineWidth(1).fillOpacity(0.35).fillAndStroke(mark, INK).restore();
  }
  return at;
}

function drawGraticule(
  doc: Doc,
  box: { x: number; y: number; w: number; h: number },
  v: { lon0: number; lat0: number; kx: number; scale: number; cx: number; cy: number },
): void {
  const halfLon = box.w / 2 / v.scale / v.kx;
  const halfLat = box.h / 2 / v.scale;
  const step = niceStep((halfLat * 2) / 4, [0.01, 0.02, 0.05, 0.1, 0.2, 0.5]);
  const digits = step < 0.1 ? 2 : 1;
  doc.font('body').fontSize(6.5);
  const tag = (text: string, x: number, y: number) => {
    doc.save().fillOpacity(0.85).rect(x - 2, y - 1, doc.widthOfString(text) + 4, 10).fill('#f9f6f0').restore();
    doc.fillColor(MUTED).text(text, x, y, { lineBreak: false });
  };
  for (let i = Math.ceil((v.lon0 - halfLon) / step); i * step < v.lon0 + halfLon; i++) {
    const x = v.cx + (i * step - v.lon0) * v.kx * v.scale;
    doc.moveTo(x, box.y).lineTo(x, box.y + box.h).lineWidth(0.4).stroke(GRID);
    const text = `${deg(i * step, digits)}° BT`;
    if (x > box.x + 40 && x + 40 < box.x + box.w) tag(text, x + 3, box.y + 3);
  }
  for (let i = Math.ceil((v.lat0 - halfLat) / step); i * step < v.lat0 + halfLat; i++) {
    const y = v.cy + (v.lat0 - i * step) * v.scale;
    doc.moveTo(box.x, y).lineTo(box.x + box.w, y).lineWidth(0.4).stroke(GRID);
    if (y > box.y + 18 && y + 14 < box.y + box.h) tag(`${deg(i * step, digits)}° LU`, box.x + 4, y + 2);
  }
}

function drawScaleBar(doc: Doc, box: { x: number; y: number; w: number; h: number }, scale: number): void {
  const kmPerPt = KM_PER_DEG / scale;
  const km = [50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1].find((s) => s / kmPerPt <= 110) ?? 0.1;
  const w = km / kmPerPt;
  const label = km >= 1 ? `${km} km` : `${km * 1000} m`;
  const x = box.x + box.w - w - 18;
  const y = box.y + box.h - 26;
  doc.roundedRect(x - 8, y - 2, w + 16, 20, 3).lineWidth(0.5).fillAndStroke(SHEET, RULE);
  doc.font('medium').fontSize(7).fillColor(INK).text(label, x, y, { width: w, align: 'center', lineBreak: false });
  doc.moveTo(x, y + 10).lineTo(x, y + 14).lineTo(x + w, y + 14).lineTo(x + w, y + 10).lineWidth(0.9).stroke(INK);
}
