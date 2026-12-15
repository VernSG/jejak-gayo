import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import * as turf from '@turf/turf';
import { NextResponse } from 'next/server';
import { errorJson, newRequestId, requireSession } from '@/lib/api-utils';
import { db } from '@/lib/db/connection';
import { insertAuditLog } from '@/lib/db/queries/audit';
import { findUserById } from '@/lib/db/queries/auth';
import { findLotById, findLotByIdAnyCoop } from '@/lib/db/queries/lots';
import { plotsForLot } from '@/lib/db/queries/plots';
import { findCheckRunById, listChecksForRun } from '@/lib/db/queries/runs';
import { buildExportGeojson } from '@/lib/export/geojson';
import { sha256Buffer } from '@/lib/export/hash';
import type { Bbox } from '@/lib/export/minimap';
import { buildExportPdfBuffer } from '@/lib/export/pdf';
import { loadDistrictBoundary } from '@/lib/geo/boundary';
import { ExportSchema } from '@/lib/validation/schemas';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const reqId = newRequestId();
  const auth = await requireSession();
  if (auth.error) return auth.error;

  if (auth.session.role !== 'PENGURUS') {
    return errorJson(
      403,
      'FORBIDDEN',
      'Hanya pengurus yang dapat mengekspor paket bukti.',
      undefined,
      reqId,
    );
  }

  const { id } = await context.params;
  const anyLot = findLotByIdAnyCoop(id);
  if (!anyLot) {
    return errorJson(404, 'LOT_NOT_FOUND', 'Lot tidak ditemukan.', undefined, reqId);
  }
  const lot = findLotById(id, auth.session.cooperativeId);
  if (!lot) {
    return errorJson(403, 'FORBIDDEN', 'Lot milik koperasi lain.', undefined, reqId);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorJson(400, 'BAD_JSON', 'JSON tidak dapat diurai.', undefined, reqId);
  }

  const parsed = ExportSchema.safeParse(body);
  if (!parsed.success) {
    return errorJson(
      422,
      'VALIDATION_ERROR',
      'Parameter ekspor tidak valid.',
      parsed.error.issues.map((i) => ({ field: i.path.join('.'), issue: i.message })),
      reqId,
    );
  }

  const run = findCheckRunById(parsed.data.run_id, lot.id);
  if (!run || run.state !== 'DONE') {
    return errorJson(
      422,
      'RUN_NOT_DONE',
      'Run pemeriksaan belum selesai atau tidak ditemukan.',
      undefined,
      reqId,
    );
  }

  const plots = plotsForLot(lot.id, auth.session.cooperativeId);
  const checks = listChecksForRun(run.id);
  const checkByPlot = new Map(checks.map((c) => [c.plot_id, c]));
  const includeSet = new Set(parsed.data.include);

  const includedEntries: Array<{ plot: (typeof plots)[number]; check: NonNullable<ReturnType<typeof checkByPlot.get>> }> = [];
  const excluded: Array<{ plot_id: string; plot_code: string; reason: string }> = [];

  for (const plot of plots) {
    const chk = checkByPlot.get(plot.id);
    if (!chk || !chk.light) {
      excluded.push({ plot_id: plot.id, plot_code: plot.plot_code, reason: 'BELUM_DICEK' });
      continue;
    }
    if (plot.consent_status !== 'GRANTED') {
      excluded.push({ plot_id: plot.id, plot_code: plot.plot_code, reason: 'CONSENT_MISSING' });
      continue;
    }
    if (!includeSet.has(chk.light)) {
      excluded.push({ plot_id: plot.id, plot_code: plot.plot_code, reason: `STATUS_${chk.light}` });
      continue;
    }
    includedEntries.push({ plot, check: chk });
  }

  if (includedEntries.length === 0) {
    return errorJson(
      422,
      'NO_PLOTS_TO_EXPORT',
      'Tidak ada kebun yang memenuhi syarat untuk diekspor.',
      undefined,
      reqId,
    );
  }

  // K-02: Jika include_producer_name diminta, cek apakah ada petani di includedEntries tanpa name_consent
  if (parsed.data.include_producer_name) {
    const withoutNameConsent = includedEntries.filter(
      (e) => e.plot.name_consent !== 1,
    );
    if (withoutNameConsent.length > 0) {
      return errorJson(
        422,
        'NAME_CONSENT_MISSING',
        `${withoutNameConsent.length} petani belum memberi izin pencantuman nama pada ekspor.`,
        withoutNameConsent.map((e) => ({
          field: e.plot.plot_code,
          issue: 'name_consent=0',
        })),
        reqId,
      );
    }
  }

  const user = findUserById(auth.session.userId);
  const isSimulation =
    run.mode === 'mock' ||
    includedEntries.some((e) => e.check.data_source === 'MOCK');
  const checkDate = run.finished_at ?? new Date().toISOString();

  const geojsonStr = buildExportGeojson({
    lotCode: lot.lot_code,
    district: user?.cooperative_district ?? 'ACEH_TENGAH',
    checkDate,
    isSimulation,
    includeProducerName: parsed.data.include_producer_name,
    entries: includedEntries,
  });
  const shaGeojson = sha256Buffer(geojsonStr);

  const includedIds = new Set(includedEntries.map((e) => e.plot.id));
  const pdfBuf = await buildExportPdfBuffer({
    cooperativeName: user?.cooperative_name ?? auth.session.cooperativeCode,
    lotCode: lot.lot_code,
    harvestSeason: lot.harvest_season,
    run,
    isSimulation,
    sha256Geojson: shaGeojson,
    includedCount: includedEntries.length,
    excludedCount: excluded.length,
    region: turf.bbox(loadDistrictBoundary()) as Bbox,
    rows: plots.map((p) => ({
      plot: p,
      check: checkByPlot.get(p.id),
      included: includedIds.has(p.id),
    })),
  });
  const shaPdf = sha256Buffer(pdfBuf);

  const pkgId = `pkg_${crypto.randomUUID()}`;
  const evidenceDir = path.resolve(
    process.cwd(),
    process.env.EVIDENCE_DIR ?? './data/evidence',
  );
  fs.mkdirSync(evidenceDir, { recursive: true });
  const geojsonPath = path.join(evidenceDir, `${pkgId}.geojson`);
  const pdfPath = path.join(evidenceDir, `${pkgId}.pdf`);
  fs.writeFileSync(geojsonPath, geojsonStr, 'utf8');
  fs.writeFileSync(pdfPath, pdfBuf);

  db()
    .prepare(
      `INSERT INTO evidence_packages (
         id, lot_id, run_id, geojson_path, pdf_path, sha256_geojson, sha256_pdf, is_simulation, created_by
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      pkgId,
      lot.id,
      run.id,
      geojsonPath,
      pdfPath,
      shaGeojson,
      shaPdf,
      isSimulation ? 1 : 0,
      auth.session.userId,
    );

  insertAuditLog({
    actorId: auth.session.userId,
    action: 'EXPORT',
    entity: 'evidence_package',
    entityId: pkgId,
    meta: {
      lot_id: lot.id,
      run_id: run.id,
      included: includedEntries.length,
      excluded: excluded.length,
      is_simulation: isSimulation,
    },
  });

  return NextResponse.json(
    {
      package_id: pkgId,
      is_simulation: isSimulation,
      geojson_url: `/api/evidence/${pkgId}/geojson`,
      pdf_url: `/api/evidence/${pkgId}/pdf`,
      sha256: { geojson: shaGeojson, pdf: shaPdf },
      plots_included: includedEntries.length,
      plots_excluded: excluded,
    },
    { status: 201 },
  );
}
