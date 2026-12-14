import { NextResponse } from 'next/server';
import { RULES } from '@/config/rules';
import { errorJson, newRequestId, requireSession } from '@/lib/api-utils';
import { findPlotByIdForCoop } from '@/lib/db/queries/plots';
import { findLatestCheckForPlot } from '@/lib/db/queries/runs';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string; which: string }> },
) {
  const reqId = newRequestId();
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const { id, which } = await context.params;
  if (which !== 'base' && which !== 'current') {
    return errorJson(400, 'INVALID_THUMB_WHICH', 'Gunakan base atau current.', undefined, reqId);
  }

  // Cek kepemilikan koperasi sebelum proxy
  const plot = findPlotByIdForCoop(id, auth.session.cooperativeId);
  if (!plot) {
    return errorJson(404, 'PLOT_NOT_FOUND', 'Kebun tidak ditemukan.', undefined, reqId);
  }

  const check = findLatestCheckForPlot(plot.id);
  const key = which === 'base' ? check?.thumb_base_key : check?.thumb_cur_key;
  if (!key) {
    return errorJson(404, 'THUMB_NOT_AVAILABLE', 'Thumbnail belum tersedia.', undefined, reqId);
  }

  try {
    const resp = await fetch(`${RULES.ai.serviceUrl}/v1/thumbs/${encodeURIComponent(key)}`, {
      headers: { 'X-Internal-Key': RULES.ai.internalKey },
    });
    if (!resp.ok) {
      return errorJson(404, 'THUMB_NOT_FOUND', 'Thumbnail tidak ditemukan di AI Service.', undefined, reqId);
    }
    const buf = await resp.arrayBuffer();
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch {
    return errorJson(502, 'AI_SERVICE_UNREACHABLE', 'Gagal menghubungi layanan thumbnail.', undefined, reqId);
  }
}
