import PDFDocument from 'pdfkit';
import { getReasonTitle } from '@/components/reasonTitles';
import type { PlotWithFarmerRow } from '../db/queries/plots';
import type { CheckRow, CheckRunRow } from '../db/queries/runs';
import { isPrereleaseModel } from '../ai/prerelease';
import { getReasonMessage } from '../messages.id';
import type { Bbox } from './minimap';
import { drawPlotMap } from './pdfMap';
import {
  ACCENT,
  INK,
  LIGHTS,
  MUTED,
  RULE,
  SHEET,
  drawLamp,
  lightStyle,
  registerFonts,
  type FontName,
  type Light,
} from './pdfTheme';

export interface ReportInput {
  cooperativeName: string;
  lotCode: string;
  harvestSeason: string;
  run: CheckRunRow;
  isSimulation: boolean;
  sha256Geojson: string;
  includedCount: number;
  excludedCount: number;
  /** Batas wilayah kerja; kebun di luar batas ini tidak digambar di peta. */
  region: Bbox;
  /** `included`: kebun ini ada di berkas GeoJSON pada paket yang sama. */
  rows: Array<{ plot: PlotWithFarmerRow; check: CheckRow | undefined; included: boolean }>;
}

const PAGE = { w: 595.28, h: 841.89 };
const M = 44;
const W = PAGE.w - 2 * M;
const BOTTOM = PAGE.h - 52;
const SEVERITY: Light[] = ['RED', 'YELLOW', 'GREEN', null];

const MODE_LABEL: Record<string, string> = {
  live: 'Langsung dari data satelit (live)',
  cache: 'Hasil satelit tersimpan (cache)',
  mock: 'Data contoh (mock)',
};

const severityOf = (light: Light) => SEVERITY.indexOf(light);

/** Tanggal Indonesia di zona WIB. SQLite menyimpan UTC tanpa penanda zona. */
function formatDate(value: string | Date | null): string {
  const date =
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)
      ? new Date(`${value.replace(' ', 'T')}Z`)
      : new Date(value ?? NaN);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(date);
}

const formatArea = (ha: number | null) =>
  ha == null ? '-' : `${ha.toLocaleString('id-ID', { maximumFractionDigits: 2 })} ha`;

export async function buildExportPdfBuffer(input: ReportInput): Promise<Buffer> {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 0,
    autoFirstPage: false,
    bufferPages: true,
    lang: 'id-ID',
    displayTitle: true,
    info: {
      Title: `Laporan pra-pemeriksaan EUDR ${input.lotCode}`,
      Author: input.cooperativeName,
      Creator: 'Jejak Gayo',
    },
  });
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
  registerFonts(doc);

  const rows = input.rows
    .map((r) => ({ ...r, light: (r.check?.light ?? null) as Light }))
    .sort((a, b) => severityOf(a.light) - severityOf(b.light));

  // K-06 & ADR-021: penanda di setiap halaman untuk simulasi atau model pra-rilis
  const marker = input.isSimulation
    ? 'MODE SIMULASI — DATA CONTOH (BUKAN HASIL SATELIT / MODEL NYATA)'
    : isPrereleaseModel(input.run.model_version)
      ? 'MODEL PRA-RILIS — BELUM DIVERIFIKASI DI LAPANGAN, BUKAN UNTUK KEPUTUSAN RESMI'
      : null;

  let y = 0;

  const setFont = (font: FontName, size: number, color: string = INK) =>
    doc.font(font).fontSize(size).fillColor(color);
  const line = (text: string, x: number, top: number, options: PDFKit.Mixins.TextOptions = {}) =>
    doc.text(text, x, top, { lineBreak: false, ...options });
  const lineRight = (text: string, right: number, top: number) =>
    line(text, right - doc.widthOfString(text), top);
  const rule = (top: number, color: string = RULE, width = 0.6) =>
    doc.moveTo(M, top).lineTo(M + W, top).lineWidth(width).stroke(color);

  const newPage = () => {
    doc.addPage();
    y = 28;
    if (marker) {
      doc.roundedRect(M, y, W, 20, 4).fill(LIGHTS.RED.soft);
      setFont('medium', 7.6, LIGHTS.RED.ink);
      line(marker, M + (W - doc.widthOfString(marker)) / 2, y + 5);
    }
    y = marker ? 66 : 48;
  };
  const ensure = (height: number): boolean => {
    if (y + height <= BOTTOM) return false;
    newPage();
    return true;
  };
  const heading = (text: string, keepWith: number) => {
    ensure(26 + keepWith);
    setFont('display', 14);
    line(text, M, y, { characterSpacing: -0.25 });
    y += 24;
  };

  newPage();

  // Kepala laporan
  setFont('display', 13);
  line('Jejak Gayo', M, y, { characterSpacing: -0.3 });
  setFont('body', 9, MUTED);
  lineRight(`Diekspor ${formatDate(new Date())}`, M + W, y + 3);
  y += 24;
  rule(y, INK, 0.9);
  doc.moveTo(M, y).lineTo(M + 54, y).lineWidth(3).stroke(ACCENT);
  y += 22;
  setFont('display', 26);
  line('Laporan pra-pemeriksaan EUDR', M, y, { characterSpacing: -0.8 });
  y += 40;

  // Identitas lot
  const facts: Array<[string, string]> = [
    ['Koperasi', input.cooperativeName],
    ['Lot', input.lotCode],
    ['Musim panen', input.harvestSeason],
    ['Tanggal diperiksa', formatDate(input.run.finished_at)],
    ['Data satelit', `${input.run.baseline_year} dan ${input.run.embedding_year}`],
  ];
  const factWidths = [0.28, 0.22, 0.15, 0.19, 0.16].map((f) => f * W);
  let factX = M;
  let factH = 0;
  facts.forEach(([label, value], i) => {
    const width = factWidths[i] - 10;
    setFont('body', 8, MUTED);
    line(label, factX, y);
    setFont('medium', 9.5);
    doc.text(value, factX, y + 12, { width });
    factH = Math.max(factH, doc.heightOfString(value, { width }));
    factX += factWidths[i];
  });
  y += 12 + factH + 18;

  // Hasil lampu
  const shown = SEVERITY.filter((l) => l !== null || rows.some((r) => r.light === null));
  const cellW = W / shown.length;
  const cellH = 70;
  doc.save().roundedRect(M, y, W, cellH, 6).clip();
  shown.forEach((light, i) => {
    const s = lightStyle(light);
    const x = M + i * cellW;
    doc.rect(x, y, cellW, cellH).fill(s.soft);
    if (i > 0) doc.moveTo(x, y).lineTo(x, y + cellH).lineWidth(0.75).stroke(INK);
    drawLamp(doc, x + 17, y + 18, 4.5, light);
    setFont('medium', 10, s.ink);
    line(s.label, x + 28, y + 11);
    setFont('display', 25, s.ink);
    lineRight(String(rows.filter((r) => r.light === light).length), x + cellW - 12, y + 6);
    setFont('body', 8, s.ink);
    doc.text(s.action, x + 12, y + 46, { width: cellW - 20 });
  });
  doc.restore();
  doc.roundedRect(M, y, W, cellH, 6).lineWidth(0.75).stroke(INK);
  y += cellH + 12;
  setFont('medium', 10);
  const total = `Dari ${rows.length} kebun, ${input.includedCount} masuk berkas GeoJSON dan ${input.excludedCount} dikecualikan.`;
  line(total, M, y);
  y += 30;

  // Peta
  const mapH = 236;
  heading('Peta kebun', mapH + 16);
  let legendX = M + W;
  for (const light of [...shown].reverse()) {
    const { label } = lightStyle(light);
    setFont('body', 8.5, INK);
    legendX -= doc.widthOfString(label);
    line(label, legendX, y - 19);
    legendX -= 10;
    drawLamp(doc, legendX, y - 13.5, 3.4, light, true);
    legendX -= 16;
  }
  const skipped = drawPlotMap(
    doc,
    { x: M, y, w: W, h: mapH },
    rows.map((r) => ({ code: r.plot.plot_code, geometryJson: r.plot.geometry_geojson, light: r.light })),
    input.region,
  );
  y += mapH + 7;
  if (skipped > 0) {
    setFont('body', 8, MUTED);
    line(`${skipped} kebun tidak digambar karena koordinat di luar wilayah kerja.`, M, y);
    y += 12;
  }
  y += 18;

  // Satu penjelasan per alasan, agar daftar kebun tidak mengulang kalimat yang sama
  const reasons = new Map<string, { light: Light; code: string | null; count: number }>();
  for (const r of rows) {
    const code = r.check?.reason_code ?? null;
    const key = `${r.light}|${code}`;
    const entry = reasons.get(key) ?? { light: r.light, code, count: 0 };
    entry.count += 1;
    reasons.set(key, entry);
  }
  const reasonTextX = M + 196;
  const reasonTextW = W - 196 - 62;
  const reasonHeight = (code: string | null) => {
    setFont('body', 9);
    return Math.max(37, doc.heightOfString(getReasonMessage(code), { width: reasonTextW }) + 16);
  };
  const reasonList = [...reasons.values()].sort(
    (a, b) => severityOf(a.light) - severityOf(b.light) || b.count - a.count,
  );
  heading('Alasan dan tindakan', 8 + (reasonList[0] ? reasonHeight(reasonList[0].code) : 0));
  rule(y, INK, 0.9);
  for (const { light, code, count } of reasonList) {
    const h = reasonHeight(code);
    if (ensure(h)) rule(y, INK, 0.9);
    drawLamp(doc, M + 6, y + 14, 4, light);
    setFont('medium', 9.5);
    line(getReasonTitle(code), M + 20, y + 8);
    if (code) {
      setFont('mono', 7, MUTED);
      line(code, M + 20, y + 21);
    }
    setFont('body', 9);
    doc.text(getReasonMessage(code), reasonTextX, y + 8, { width: reasonTextW });
    setFont('medium', 9.5);
    lineRight(`${count} kebun`, M + W, y + 8);
    y += h;
    rule(y);
  }
  y += 28;

  // Daftar kebun
  type Row = (typeof rows)[number];
  const columns: Array<{ label: string; w: number; right?: boolean; font?: FontName; value: (r: Row) => string }> = [
    { label: 'Kode kebun', w: 88, font: 'medium', value: (r) => r.plot.plot_code },
    { label: 'Desa', w: 86, value: (r) => r.plot.village || '-' },
    { label: 'Lokasi', w: 46, value: (r) => (r.plot.input_mode === 'POLYGON' ? 'Batas' : 'Titik') },
    { label: 'Luas', w: 48, right: true, value: (r) => formatArea(r.plot.computed_area_ha ?? r.plot.declared_area_ha) },
    { label: 'Lampu', w: 72, value: (r) => lightStyle(r.light).label },
    { label: 'Alasan', w: 130, value: (r) => (r.light ? getReasonTitle(r.check?.reason_code) : '-') },
    { label: 'Paket', w: W - 470, right: true, value: (r) => (r.included ? 'Masuk' : 'Tidak') },
  ];
  const LAMP_COL = 4;
  const tableHead = () => {
    setFont('body', 8, MUTED);
    let x = M;
    columns.forEach((c, i) => {
      if (c.right) lineRight(c.label, x + c.w - (i === columns.length - 1 ? 0 : 14), y);
      else line(c.label, x, y);
      x += c.w;
    });
    y += 14;
    rule(y, INK, 0.9);
  };
  heading('Daftar kebun', 60);
  tableHead();
  for (const r of rows) {
    const cells = columns.map((c) => {
      setFont(c.font ?? 'body', 9);
      const text = c.value(r);
      return { text, h: c.right ? 0 : doc.heightOfString(text, { width: c.w - 10 }) };
    });
    const h = Math.max(...cells.map((c) => c.h)) + 10;
    if (ensure(h)) tableHead();
    let x = M;
    columns.forEach((c, i) => {
      const isLamp = i === LAMP_COL;
      setFont(isLamp ? 'medium' : (c.font ?? 'body'), 9, isLamp ? lightStyle(r.light).ink : INK);
      if (isLamp) drawLamp(doc, x + 4, y + 11, 3.4, r.light);
      if (c.right) lineRight(cells[i].text, x + c.w - (i === columns.length - 1 ? 0 : 14), y + 5);
      else doc.text(cells[i].text, x + (isLamp ? 13 : 0), y + 5, { width: c.w - (isLamp ? 13 : 10) });
      x += c.w;
    });
    y += h;
    rule(y);
  }
  y += 28;

  // Metode, sumber, dan pengesahan
  const { run } = input;
  const usesFdp = rows.some((r) => r.check?.coffee_p_cur != null);
  const notes: Array<[string, string, FontName?]> = [
    [
      'Status laporan',
      'Hasil ini adalah pra-pemeriksaan untuk membantu koperasi. Uji tuntas EUDR tetap menjadi tanggung jawab operator.',
    ],
    [
      'Metode',
      `Embedding AlphaEarth (${run.baseline_year} vs ${run.embedding_year})${usesFdp ? ` dan FDP Coffee (${run.baseline_year} vs ${run.coffee_year})` : ''}. Pembukaan lahan setelah tahun data terakhir (${run.embedding_year}) tidak terdeteksi.`,
    ],
    [
      'Sumber data',
      `The AlphaEarth Foundations Satellite Embedding dataset is produced by Google and Google DeepMind (CC BY 4.0). Memuat data Copernicus Sentinel ${run.baseline_year} dan ${run.embedding_year}. Kontur peta: Copernicus DEM GLO-90, © DLR e.V. 2010–2014 dan © Airbus Defence and Space GmbH 2014–2018, disediakan oleh Uni Eropa dan ESA.`,
    ],
    ['Mode hasil', MODE_LABEL[run.mode] ?? run.mode],
    ['Versi model', run.model_version ?? '-', 'mono'],
    ['Nomor pemeriksaan', run.id, 'mono'],
    ['SHA-256 GeoJSON', input.sha256Geojson, 'mono'],
  ];
  const noteX = M + 116;
  const noteHeight = ([, text, font]: (typeof notes)[number]) => {
    setFont(font ?? 'body', font ? 8 : 8.5);
    return doc.heightOfString(text, { width: W - 116, lineGap: 1 }) + 11;
  };
  heading('Metode dan sumber', noteHeight(notes[0]) + noteHeight(notes[1]));
  rule(y, INK, 0.9);
  for (const note of notes) {
    const h = noteHeight(note);
    if (ensure(h)) rule(y, INK, 0.9);
    setFont('medium', 8.5);
    line(note[0], M, y + 5);
    setFont(note[2] ?? 'body', note[2] ? 8 : 8.5);
    doc.text(note[1], noteX, y + 5, { width: W - 116, lineGap: 1 });
    y += h;
    rule(y);
  }
  y += 28;

  const signH = 92;
  ensure(signH);
  doc.roundedRect(M, y, W, signH, 6).lineWidth(0.75).fillAndStroke(SHEET, INK);
  setFont('medium', 9.5);
  line('Mengetahui, pengurus koperasi', M + 14, y + 12);
  const slot = (W - 28 - 32) / 3;
  ['Nama', 'Tanda tangan', 'Tanggal'].forEach((label, i) => {
    const x = M + 14 + i * (slot + 16);
    doc.moveTo(x, y + 68).lineTo(x + slot, y + 68).lineWidth(0.6).stroke(MUTED);
    setFont('body', 8, MUTED);
    line(label, x, y + 73);
  });

  // Kaki halaman ditulis terakhir, setelah jumlah halaman diketahui
  const { count } = doc.bufferedPageRange();
  for (let i = 0; i < count; i++) {
    doc.switchToPage(i);
    rule(PAGE.h - 38);
    setFont('body', 8, MUTED);
    line(`Jejak Gayo, laporan ${input.lotCode}`, M, PAGE.h - 31);
    lineRight(`Halaman ${i + 1} dari ${count}`, M + W, PAGE.h - 31);
  }

  doc.end();
  return done;
}
