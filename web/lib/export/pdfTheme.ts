import fs from 'node:fs';
import path from 'node:path';

export type Doc = PDFKit.PDFDocument;
export type Light = 'GREEN' | 'YELLOW' | 'RED' | null;

/** Warna sama dengan app/tokens.css, ditulis heksadesimal karena pdfkit tidak mengenal oklch. */
export const INK = '#14110f';
export const MUTED = '#58514c';
export const RULE = '#dbd7ce';
export const GRID = '#e2ddd4';
export const ACCENT = '#fc6b33';
export const SHEET = '#fffdfa';

export const LIGHTS = {
  RED: { label: 'Merah', ink: '#9e1421', soft: '#ffdfdf', mark: '#bb0522', action: 'Cek lapangan. Tidak diekspor.' },
  YELLOW: { label: 'Kuning', ink: '#6d4b04', soft: '#fcebb6', mark: '#f0c630', action: 'Perbaiki data, lalu cek ulang.' },
  GREEN: { label: 'Hijau', ink: '#10602d', soft: '#d3edd7', mark: '#1d7d3e', action: 'Siap masuk paket bukti.' },
  PENDING: { label: 'Belum dicek', ink: MUTED, soft: '#e9e4d9', mark: MUTED, action: 'Jalankan cek lot.' },
} as const;

export const lightStyle = (light: Light) => LIGHTS[light ?? 'PENDING'];

export const assetPath = (name: string) => path.resolve(process.cwd(), 'assets/laporan', name);

const FONTS = {
  body: 'RedHatText-Regular.ttf',
  medium: 'RedHatText-Medium.ttf',
  display: 'RedHatDisplay-SemiBold.ttf',
  mono: 'RedHatMono-Regular.ttf',
} as const;
export type FontName = keyof typeof FONTS;

let fontCache: Array<[string, Buffer]> | null = null;

export function registerFonts(doc: Doc): void {
  fontCache ??= Object.entries(FONTS).map(([name, file]) => [name, fs.readFileSync(assetPath(file))]);
  for (const [name, data] of fontCache) doc.registerFont(name, data);
}

/** Bentuk lampu sama dengan di aplikasi, agar tetap terbaca pada cetakan hitam putih. */
export function drawLamp(doc: Doc, x: number, y: number, r: number, light: Light, outline = false): void {
  const { mark } = lightStyle(light);
  doc.save();
  if (light === 'GREEN') doc.circle(x, y, r);
  else if (light === 'YELLOW') doc.polygon([x, y - r * 1.1], [x + r * 1.15, y + r * 0.9], [x - r * 1.15, y + r * 0.9]);
  else if (light === 'RED') doc.polygon([x, y - r * 1.25], [x + r * 1.25, y], [x, y + r * 1.25], [x - r * 1.25, y]);
  else doc.circle(x, y, r * 0.85);

  if (light === null) doc.lineWidth(1.2).fillAndStroke(SHEET, mark);
  else if (outline) doc.lineWidth(0.7).lineJoin('round').fillAndStroke(mark, INK);
  else doc.fill(light === 'YELLOW' ? lightStyle(light).ink : mark);
  doc.restore();
}
