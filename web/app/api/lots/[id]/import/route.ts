import crypto from 'node:crypto';
import Papa from 'papaparse';
import { NextResponse } from 'next/server';
import { errorJson, newRequestId, requireSession } from '@/lib/api-utils';
import { db } from '@/lib/db/connection';
import { insertAuditLog } from '@/lib/db/queries/audit';
import {
  createFarmer,
  findFarmerByMemberCode,
  type ConsentStatus,
} from '@/lib/db/queries/farmers';
import { findLotById, findLotByIdAnyCoop } from '@/lib/db/queries/lots';
import { insertPlotAndLinkLot } from '@/lib/db/queries/plots';
import { computeGeomHash } from '@/lib/geo/hash';
import {
  computeCentroidAndArea,
  findGeometryProblem,
  normalizeGeometry,
  type SupportedGeometry,
} from '@/lib/geo/normalize';
import { serializeGeometry6 } from '@/lib/geo/serialize';
import { getReasonMessage } from '@/lib/messages.id';

const REQUIRED_CSV_COLS = [
  'kode_anggota',
  'nama_petani',
  'desa',
  'kode_kebun',
  'lat',
  'lon',
  'luas_ha',
  'persetujuan',
  'izin_nama',
];

function parseConsent(val: string | undefined): ConsentStatus | null {
  const v = (val ?? '').trim().toUpperCase();
  if (v === 'YA' || v === 'GRANTED') return 'GRANTED';
  if (v === 'BELUM' || v === 'PENDING') return 'PENDING';
  if (v === 'TIDAK' || v === 'REVOKED') return 'REVOKED';
  return null;
}

function parseNameConsent(val: string | undefined): boolean {
  const v = (val ?? '').trim().toUpperCase();
  return v === 'YA' || v === 'TRUE' || v === '1';
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const reqId = newRequestId();
  const auth = await requireSession();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const anyLot = findLotByIdAnyCoop(id);
  if (!anyLot) {
    return errorJson(404, 'LOT_NOT_FOUND', 'Lot tidak ditemukan.', undefined, reqId);
  }
  const lot = findLotById(id, auth.session.cooperativeId);
  if (!lot) {
    return errorJson(403, 'FORBIDDEN', 'Lot milik koperasi lain.', undefined, reqId);
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return errorJson(400, 'BAD_MULTIPART', 'FormData tidak valid.', undefined, reqId);
  }

  const file = formData.get('file');
  if (!file || !(file instanceof File)) {
    return errorJson(400, 'FILE_MISSING', 'File CSV atau GeoJSON wajib diunggah.', undefined, reqId);
  }
  if (file.size > 5 * 1024 * 1024) {
    return errorJson(422, 'FILE_TOO_LARGE', 'Ukuran file maksimal 5 MB.', undefined, reqId);
  }

  const fileName = file.name.toLowerCase();
  const text = await file.text();
  const issues: Array<{ row: number; code: string; message: string }> = [];
  let imported = 0;
  let rejected = 0;

  const processRow = (opts: {
    rowNum: number;
    memberCode: string;
    fullName: string;
    village: string;
    plotCode: string;
    geometry: SupportedGeometry;
    rawPreserved?: boolean;
    declaredHa: number | null;
    consentRaw: string | undefined;
    nameConsentRaw: string | undefined;
    source: 'CSV' | 'GEOJSON';
    rawCoordsText?: Array<{ lat: string; lon: string }>;
  }) => {
    const problem = findGeometryProblem(opts.geometry);
    if (problem) {
      rejected += 1;
      issues.push({
        row: opts.rowNum,
        code: problem,
        message: `Kebun ${opts.plotCode} ditolak: ${getReasonMessage(problem)}`,
      });
      return;
    }

    const consent = parseConsent(opts.consentRaw);
    if (!consent) {
      rejected += 1;
      issues.push({
        row: opts.rowNum,
        code: 'CONSENT_INVALID',
        message: 'Nilai persetujuan harus YA, BELUM, atau TIDAK.',
      });
      return;
    }

    const nameConsent = parseNameConsent(opts.nameConsentRaw);
    let farmer = findFarmerByMemberCode(auth.session.cooperativeId, opts.memberCode);

    if (!farmer) {
      farmer = createFarmer({
        cooperativeId: auth.session.cooperativeId,
        memberCode: opts.memberCode,
        fullName: opts.fullName,
        village: opts.village,
        consentStatus: consent,
        nameConsent,
      });
    } else {
      // K-02 / §6.2: Impor hanya boleh menaikkan PENDING -> GRANTED; tidak pernah menurunkan
      if (farmer.consent_status === 'PENDING' && consent === 'GRANTED') {
        db()
          .prepare(
            "UPDATE farmers SET consent_status = 'GRANTED', consent_at = datetime('now') WHERE id = ?",
          )
          .run(farmer.id);
        farmer = { ...farmer, consent_status: 'GRANTED' };
      } else if (farmer.consent_status !== consent) {
        issues.push({
          row: opts.rowNum,
          code: 'CONSENT_CONFLICT',
          message: `Status persetujuan petani ${opts.memberCode} tetap ${farmer.consent_status} (tidak diturunkan saat impor).`,
        });
      }
    }

    // K-02: Baris persetujuan=TIDAK tidak menyimpan kebun
    if (consent === 'REVOKED' || farmer.consent_status === 'REVOKED') {
      rejected += 1;
      issues.push({
        row: opts.rowNum,
        code: 'CONSENT_REVOKED',
        message: `Kebun ${opts.plotCode} tidak disimpan karena persetujuan TIDAK/REVOKED.`,
      });
      return;
    }

    const geomToSave = opts.rawPreserved
      ? opts.geometry
      : normalizeGeometry(opts.geometry);
    const geomHash = opts.rawPreserved
      ? crypto
          .createHash('sha256')
          .update(JSON.stringify(geomToSave))
          .digest('hex')
      : computeGeomHash(geomToSave);
    const { centroidLat, centroidLon, computedAreaHa } =
      computeCentroidAndArea(geomToSave);
    const geometryGeojson = serializeGeometry6(geomToSave);

    const res = insertPlotAndLinkLot({
      lotId: lot.id,
      farmerId: farmer.id,
      plotCode: opts.plotCode,
      inputMode: geomToSave.type === 'Point' ? 'POINT' : 'POLYGON',
      source: opts.source,
      geometryGeojson,
      geomHash,
      centroidLat,
      centroidLon,
      declaredAreaHa: opts.declaredHa,
      computedAreaHa,
      gpsAccuracyM: null,
      captureMetaJson: opts.rawCoordsText
        ? JSON.stringify({ raw_coords_text: opts.rawCoordsText })
        : null,
      clientUuid: null,
    });

    if (res.status === 'plot_code_exists') {
      rejected += 1;
      issues.push({
        row: opts.rowNum,
        code: 'PLOT_CODE_EXISTS',
        message: `Kode kebun ${opts.plotCode} sudah ada untuk anggota ${opts.memberCode}.`,
      });
      return;
    }

    imported += 1;
  };

  if (fileName.endsWith('.csv')) {
    const parsed = Papa.parse<Record<string, string>>(text, {
      header: true,
      skipEmptyLines: true,
    });
    const fields = parsed.meta.fields ?? [];
    const missing = REQUIRED_CSV_COLS.filter((c) => !fields.includes(c));
    if (missing.length > 0) {
      return errorJson(
        422,
        'CSV_MISSING_COLUMN',
        `Kolom wajib CSV hilang: ${missing.join(', ')}`,
        missing.map((m) => ({ field: m, issue: 'missing column' })),
        reqId,
      );
    }

    parsed.data.forEach((row, idx) => {
      const rowNum = idx + 2;
      const lat = Number(row.lat);
      const lon = Number(row.lon);
      const luas = Number(row.luas_ha);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        rejected += 1;
        issues.push({
          row: rowNum,
          code: 'GEOM_PARSE',
          message: 'Kolom lat/lon bukan angka valid.',
        });
        return;
      }

      const outOfRange = lat < -90 || lat > 90 || lon < -180 || lon > 180;
      processRow({
        rowNum,
        memberCode: (row.kode_anggota ?? '').trim(),
        fullName: (row.nama_petani ?? '').trim(),
        village: (row.desa ?? '').trim(),
        plotCode: (row.kode_kebun ?? '').trim(),
        geometry: { type: 'Point', coordinates: [lon, lat] },
        rawPreserved: outOfRange,
        declaredHa: Number.isFinite(luas) ? luas : null,
        consentRaw: row.persetujuan,
        nameConsentRaw: row.izin_nama,
        source: 'CSV',
        rawCoordsText: [{ lat: (row.lat ?? '').trim(), lon: (row.lon ?? '').trim() }],
      });
    });
  } else if (fileName.endsWith('.geojson') || fileName.endsWith('.json')) {
    let fc: { type?: string; features?: Array<{ geometry?: { type?: string; coordinates?: unknown }; properties?: Record<string, unknown> }> };
    try {
      fc = JSON.parse(text);
    } catch {
      return errorJson(400, 'BAD_GEOJSON', 'GeoJSON tidak dapat diurai.', undefined, reqId);
    }
    if (fc.type !== 'FeatureCollection' || !Array.isArray(fc.features)) {
      return errorJson(422, 'INVALID_GEOJSON', 'GeoJSON harus berupa FeatureCollection.', undefined, reqId);
    }

    fc.features.forEach((feat, idx) => {
      const rowNum = idx + 1;
      const props = feat.properties ?? {};
      const g = feat.geometry;
      if (!g || !g.type) {
        rejected += 1;
        issues.push({ row: rowNum, code: 'GEOM_PARSE', message: 'Geometri kosong.' });
        return;
      }

      const baseCode = String(props.kode_kebun ?? `GJ-${rowNum}`).trim();
      const memberCode = String(props.kode_anggota ?? '').trim();
      const fullName = String(props.nama_petani ?? '').trim();
      const village = String(props.desa ?? '').trim();
      const luas = Number(props.luas_ha);

      if (!memberCode || !fullName) {
        rejected += 1;
        issues.push({
          row: rowNum,
          code: 'VALIDATION_ERROR',
          message: 'Properti kode_anggota dan nama_petani wajib ada.',
        });
        return;
      }

      if (g.type === 'MultiPolygon') {
        const polys = (Array.isArray(g.coordinates) ? g.coordinates : []) as [number, number][][][];
        if (polys.length === 0) {
          rejected += 1;
          issues.push({ row: rowNum, code: 'GEOM_PARSE', message: getReasonMessage('GEOM_PARSE') });
        }
        polys.forEach((coords, pIdx) => {
          if (Array.isArray(coords) && coords.length > 1) {
            rejected += 1;
            issues.push({
              row: rowNum,
              code: 'GEOM_RING_INVALID',
              message: `Poligon berlubang pada ${baseCode}-${pIdx + 1} ditolak di MVP.`,
            });
            return;
          }
          processRow({
            rowNum,
            memberCode,
            fullName,
            village,
            plotCode: `${baseCode}-${pIdx + 1}`,
            geometry: { type: 'Polygon', coordinates: coords },
            declaredHa: Number.isFinite(luas) ? luas : null,
            consentRaw: String(props.persetujuan ?? 'BELUM'),
            nameConsentRaw: String(props.izin_nama ?? 'TIDAK'),
            source: 'GEOJSON',
          });
        });
      } else if (g.type === 'Polygon') {
        const coords = g.coordinates as [number, number][][];
        if (Array.isArray(coords) && coords.length > 1) {
          rejected += 1;
          issues.push({
            row: rowNum,
            code: 'GEOM_RING_INVALID',
            message: `Poligon berlubang pada ${baseCode} ditolak di MVP.`,
          });
          return;
        }
        processRow({
          rowNum,
          memberCode,
          fullName,
          village,
          plotCode: baseCode,
          geometry: { type: 'Polygon', coordinates: coords },
          declaredHa: Number.isFinite(luas) ? luas : null,
          consentRaw: String(props.persetujuan ?? 'BELUM'),
          nameConsentRaw: String(props.izin_nama ?? 'TIDAK'),
          source: 'GEOJSON',
        });
      } else if (g.type === 'Point') {
        processRow({
          rowNum,
          memberCode,
          fullName,
          village,
          plotCode: baseCode,
          geometry: {
            type: 'Point',
            coordinates: g.coordinates as [number, number],
          },
          declaredHa: Number.isFinite(luas) ? luas : null,
          consentRaw: String(props.persetujuan ?? 'BELUM'),
          nameConsentRaw: String(props.izin_nama ?? 'TIDAK'),
          source: 'GEOJSON',
        });
      } else {
        rejected += 1;
        issues.push({
          row: rowNum,
          code: 'GEOM_TYPE_UNSUPPORTED',
          message: `Tipe geometri ${g.type} tidak didukung.`,
        });
      }
    });
  } else {
    return errorJson(400, 'UNSUPPORTED_EXTENSION', 'Gunakan file .csv atau .geojson.', undefined, reqId);
  }

  insertAuditLog({
    actorId: auth.session.userId,
    action: 'IMPORT',
    entity: 'lot',
    entityId: lot.id,
    meta: { imported, rejected },
  });

  return NextResponse.json({ imported, rejected, issues });
}
