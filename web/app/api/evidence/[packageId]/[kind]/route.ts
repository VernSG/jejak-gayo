import fs from 'node:fs';
import { NextResponse } from 'next/server';
import { errorJson, newRequestId, requireSession } from '@/lib/api-utils';
import { db } from '@/lib/db/connection';

export async function GET(
  _req: Request,
  context: { params: Promise<{ packageId: string; kind: string }> },
) {
  const reqId = newRequestId();
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const { packageId, kind } = await context.params;
  if (kind !== 'geojson' && kind !== 'pdf') {
    return errorJson(400, 'INVALID_KIND', 'Gunakan geojson atau pdf.', undefined, reqId);
  }

  const pkg = db()
    .prepare(
      `SELECT ep.*, l.cooperative_id, l.lot_code
       FROM evidence_packages ep
       JOIN lots l ON l.id = ep.lot_id
       WHERE ep.id = ?`,
    )
    .get(packageId) as
    | {
        id: string;
        cooperative_id: string;
        lot_code: string;
        geojson_path: string;
        pdf_path: string;
      }
    | undefined;

  if (!pkg) {
    return errorJson(404, 'PACKAGE_NOT_FOUND', 'Paket bukti tidak ditemukan.', undefined, reqId);
  }
  if (pkg.cooperative_id !== auth.session.cooperativeId) {
    return errorJson(403, 'FORBIDDEN', 'Paket bukti milik koperasi lain.', undefined, reqId);
  }

  const filePath = kind === 'geojson' ? pkg.geojson_path : pkg.pdf_path;
  if (!fs.existsSync(filePath)) {
    return errorJson(404, 'FILE_NOT_FOUND', 'Berkas bukti tidak ditemukan di disk.', undefined, reqId);
  }

  const buf = fs.readFileSync(filePath);
  const contentType =
    kind === 'geojson' ? 'application/geo+json; charset=utf-8' : 'application/pdf';
  const ext = kind === 'geojson' ? 'geojson' : 'pdf';

  return new NextResponse(buf, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `attachment; filename="JEJAK_GAYO_${pkg.lot_code}.${ext}"`,
    },
  });
}
