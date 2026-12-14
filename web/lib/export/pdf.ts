import PDFDocument from 'pdfkit';
import type { PlotWithFarmerRow } from '../db/queries/plots';
import type { CheckRow, CheckRunRow } from '../db/queries/runs';
import { getReasonMessage } from '../messages.id';

export async function buildExportPdfBuffer(input: {
  cooperativeName: string;
  lotCode: string;
  harvestSeason: string;
  run: CheckRunRow;
  isSimulation: boolean;
  sha256Geojson: string;
  includedCount: number;
  excludedCount: number;
  rows: Array<{ plot: PlotWithFarmerRow; check: CheckRow | undefined }>;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // K-06: Watermark / penanda simulasi jika run berasal dari MOCK
    if (input.isSimulation) {
      doc
        .save()
        .fillColor('#b91c1c')
        .fontSize(11)
        .text(
          'MODE SIMULASI — DATA CONTOH (BUKAN HASIL SATELIT / MODEL NYATA)',
          40,
          20,
          { align: 'center' },
        )
        .restore();
    }

    doc.moveDown(0.5);
    doc
      .fillColor('#111827')
      .fontSize(16)
      .text('JEJAK GAYO — Laporan Pra-Pemeriksaan Lot EUDR', { align: 'left' });

    doc
      .fontSize(10)
      .fillColor('#374151')
      .text(`Koperasi: ${input.cooperativeName}`)
      .text(`Lot: ${input.lotCode} · Musim Panen: ${input.harvestSeason}`)
      .text(
        `Run ID: ${input.run.id} · Mode: ${input.run.mode.toUpperCase()} · Tahun Data: ${input.run.baseline_year} vs ${input.run.embedding_year} (FDP ${input.run.coffee_year})`,
      )
      .text(`Tanggal Ekspor: ${new Date().toISOString().slice(0, 10)}`);

    doc.moveDown(0.8);
    const green = input.rows.filter((r) => r.check?.light === 'GREEN').length;
    const yellow = input.rows.filter((r) => r.check?.light === 'YELLOW').length;
    const red = input.rows.filter((r) => r.check?.light === 'RED').length;

    doc
      .fontSize(11)
      .fillColor('#111827')
      .text(
        `Ringkasan: Total ${input.rows.length} kebun | Hijau: ${green} | Kuning: ${yellow} | Merah: ${red} | Masuk GeoJSON: ${input.includedCount} | Dikecualikan: ${input.excludedCount}`,
      );

    // Peta mini vektor sederhana (bingkai bbox)
    doc.moveDown(0.6);
    const boxX = 40;
    const boxY = doc.y;
    const boxW = 515;
    const boxH = 95;
    doc.rect(boxX, boxY, boxW, boxH).stroke('#9ca3af');
    const lons = input.rows.map((r) => r.plot.centroid_lon);
    const lats = input.rows.map((r) => r.plot.centroid_lat);
    const minLon = Math.min(...lons, 96.5);
    const maxLon = Math.max(...lons, 97.2);
    const minLat = Math.min(...lats, 4.3);
    const maxLat = Math.max(...lats, 4.9);
    const spanLon = Math.max(maxLon - minLon, 0.01);
    const spanLat = Math.max(maxLat - minLat, 0.01);

    for (const r of input.rows) {
      const px = boxX + 15 + ((r.plot.centroid_lon - minLon) / spanLon) * (boxW - 30);
      const py =
        boxY + boxH - 15 - ((r.plot.centroid_lat - minLat) / spanLat) * (boxH - 30);
      if (px >= boxX && px <= boxX + boxW && py >= boxY && py <= boxY + boxH) {
        const color =
          r.check?.light === 'GREEN'
            ? '#16a34a'
            : r.check?.light === 'RED'
              ? '#dc2626'
              : '#ca8a04';
        doc.circle(px, py, 3.5).fill(color);
      }
    }
    doc.y = boxY + boxH + 10;

    // Tabel kebun ringkas
    doc.fillColor('#111827').fontSize(11).text('Daftar Kebun dalam Lot:', 40);
    doc.moveDown(0.3);
    doc.fontSize(8.5).fillColor('#1f2937');
    for (const r of input.rows.slice(0, 35)) {
      const light = r.check?.light ?? 'PENDING';
      const code = r.check?.reason_code ?? '-';
      const msg = getReasonMessage(r.check?.reason_code);
      doc.text(
        `• ${r.plot.plot_code} | ${r.plot.village ?? '-'} | ${r.plot.input_mode} | ${light} (${code}) — ${msg}`,
      );
    }

    doc.moveDown(0.8);
    doc
      .fontSize(9)
      .fillColor('#374151')
      .text(
        `Metodologi: Embedding AlphaEarth (${input.run.baseline_year} vs ${input.run.embedding_year}) & FDP Coffee (${input.run.baseline_year} vs ${input.run.coffee_year}). Pembukaan lahan setelah tahun data terakhir (${input.run.embedding_year}) tidak terdeteksi.`,
      )
      .moveDown(0.4)
      .text(
        'Pernyataan: Hasil ini adalah pra-pemeriksaan untuk membantu koperasi. Uji tuntas EUDR tetap menjadi tanggung jawab operator.',
      )
      .moveDown(0.4)
      .text(`SHA-256 GeoJSON: ${input.sha256Geojson}`)
      .moveDown(1.0)
      .text('Mengetahui, Pengurus Koperasi: ____________________________');

    doc.end();
  });
}
