// Kalimat di sini harus sama dengan shared/contracts/reason-codes.md (diuji di tests/decision.test.ts).
export const REASON_MESSAGES_ID: Record<string, string> = {
  // Sanitizer (GEOM_* & CONSENT_MISSING)
  GEOM_PARSE:
    'Baris atau geometri tidak dapat diurai; pastikan koordinat berupa angka yang valid.',
  GEOM_TYPE_UNSUPPORTED:
    'Tipe geometri tidak didukung; gunakan Point, Polygon, atau MultiPolygon.',
  GEOM_LATLON_SWAPPED:
    'Lintang dan bujur tampak tertukar; periksa ulang urutan koordinat yang disarankan.',
  GEOM_LATLON_RANGE:
    'Koordinat berada di luar rentang lintang (-90..90) atau bujur (-180..180).',
  GEOM_PRECISION:
    'Koordinat memiliki kurang dari 6 angka di belakang koma; lengkapi presisi sesuai standar EUDR.',
  GEOM_RING_INVALID:
    'Batas poligon tidak valid (kurang dari 4 titik, tidak tertutup, atau memiliki lubang).',
  GEOM_SELF_INTERSECT:
    'Garis batas poligon memotong dirinya sendiri; ukur ulang batas kebun.',
  GEOM_OUT_OF_DISTRICT:
    'Lokasi kebun berada di luar batas wilayah Aceh Tengah dan Bener Meriah.',
  GEOM_POLYGON_REQUIRED:
    'Kebun dengan luas 4 ha atau lebih wajib dicatat sebagai poligon batas kebun.',
  GEOM_AREA_TOO_SMALL:
    'Luas poligon lebih kecil dari batas minimum yang diizinkan.',
  GEOM_AREA_TOO_LARGE:
    'Luas kebun melebihi batas wajar kebun petani; periksa ulang luas atau batasnya.',
  GEOM_AREA_MISMATCH:
    'Selisih luas deklarasi dan luas hitung poligon melebihi batas wajar.',
  GEOM_OVERLAP:
    'Batas kebun bertumpuk dengan kebun anggota lain; selesaikan tumpang tindih di lapangan.',
  GEOM_POINT_IN_OTHER_POLYGON:
    'Titik kebun jatuh di dalam poligon milik anggota lain.',
  GEOM_DUPLICATE_POINT:
    'Jarak titik terlalu dekat dengan titik kebun anggota lain; pastikan tidak ganda.',
  GEOM_GPS_ACCURACY:
    'Akurasi GPS kurang baik; pertimbangkan ambil ulang titik di area terbuka kebun.',
  CONSENT_MISSING:
    'Petani belum memberikan persetujuan pemrosesan data; lengkapi persetujuan terlebih dahulu.',

  // Decision / AI
  AI_UNAVAILABLE:
    'Pemeriksaan satelit tertunda karena layanan AI atau GEE tidak tersedia. Coba lagi nanti.',
  AI_NO_DATA:
    'Data satelit untuk tahun acuan belum tersedia di lokasi kebun ini.',
  AI_GEOMETRY_INVALID:
    'Geometri ditolak oleh layanan satelit; periksa ulang batas kebun.',
  LOW_CONFIDENCE:
    'Hasil AI belum cukup yakin. Foto kebun dan ambil ulang titik di tengah kebun.',
  COVER_CHANGE_POST2020:
    'Ada tanda pembukaan lahan setelah 2020. Wajib cek lapangan sebelum kopi dijual ke pembeli Eropa.',
  THRESHOLD_UNCALIBRATED:
    'Ambang perubahan tutupan belum dikalibrasi; kebun ditahan sementara di status Kuning.',
  STABLE_SHADE_COFFEE:
    'Aman. Kopi berpelindung stabil; kebun siap masuk paket bukti.',
  CHANGE_DETECTED:
    'Ada perubahan tutupan pada kebun kopi. Cek ringan: peremajaan kopi atau pembukaan baru?',
  POINT_IN_FOREST:
    'Titik jatuh di tutupan hutan alami. Pastikan titik diambil di dalam kebun kopi.',
  POINT_ON_NONVEG:
    'Titik jatuh di area non-vegetasi (rumah/jalan). Ambil ulang titik di dalam kebun.',
};

export function getReasonMessage(code: string | null | undefined): string {
  if (!code) return 'Belum diperiksa.';
  return (
    REASON_MESSAGES_ID[code] ??
    `Kode status (${code}): periksa detail kebun untuk tindakan lanjutan.`
  );
}

const RUN_ERROR_MESSAGES_ID: Record<string, string> = {
  YEARS_MISMATCH:
    'Tahun data di web dan layanan AI berbeda. Samakan BASELINE_YEAR, EMBEDDING_YEAR, dan COFFEE_YEAR, lalu jalankan cek lagi.',
  SERVER_RESTARTED:
    'Server berhenti saat pemeriksaan berjalan. Jalankan cek lagi.',
  INTERNAL_RUN_ERROR:
    'Pemeriksaan berhenti karena galat di server. Jalankan cek lagi. Jika galat berulang, hubungi admin.',
};

export function getRunErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  return RUN_ERROR_MESSAGES_ID[code] ?? 'Pemeriksaan gagal. Jalankan cek lagi.';
}

/** Mengubah detail temuan sanitasi menjadi kalimat yang dapat dipakai pengurus. */
export function describeIssueDetail(
  code: string,
  detail: Record<string, unknown>,
  plotCodeOf: (plotId: string) => string = (id) => id,
): string | null {
  const num = (k: string) => detail[k] as number;
  const other = () => `Kebun lawan: ${plotCodeOf(String(detail.other_plot_id))}.`;
  switch (code) {
    case 'GEOM_LATLON_SWAPPED': {
      const s = detail.suggested as { lat: number; lon: number };
      return `Usulan: lintang ${s.lat.toFixed(6)}, bujur ${s.lon.toFixed(6)}.`;
    }
    case 'GEOM_OVERLAP':
      return `${other()} Luas irisan: ${num('overlap_m2')} m².`;
    case 'GEOM_POINT_IN_OTHER_POLYGON':
      return other();
    case 'GEOM_DUPLICATE_POINT':
      return `${other()} Jarak: ${num('distance_m')} m.`;
    case 'GEOM_AREA_MISMATCH':
      return `Luas deklarasi: ${num('declared_area_ha')} ha. Luas hitung: ${num('computed_area_ha')} ha.`;
    case 'GEOM_AREA_TOO_SMALL':
    case 'GEOM_AREA_TOO_LARGE':
      return `Luas hitung: ${num('computed_area_ha')} ha.`;
    case 'GEOM_GPS_ACCURACY':
      return `Akurasi: ${num('gps_accuracy_m')} m. Batas: ${num('max_m')} m.`;
    case 'GEOM_RING_INVALID':
      return typeof detail.reason === 'string' ? `${detail.reason}.` : null;
    default:
      return null;
  }
}

const SYNC_ERROR_MESSAGES_ID: Record<string, string> = {
  PLOT_CODE_EXISTS: 'Kode kebun sudah dipakai oleh anggota ini. Ganti kode, lalu kirim ulang.',
  LOT_NOT_FOUND: 'Lot tujuan tidak ditemukan. Hapus data ini, lalu catat ulang pada lot lain.',
  FARMER_NOT_FOUND: 'Anggota tidak ditemukan. Hubungi pengurus, lalu kirim ulang.',
  CONSENT_REVOKED: 'Anggota mencabut persetujuan. Hapus data ini dari perangkat.',
  VALIDATION_ERROR: 'Data tidak lengkap atau tidak valid. Periksa kode kebun, lalu kirim ulang.',
};

export function getSyncErrorMessage(code: string | undefined): string {
  return SYNC_ERROR_MESSAGES_ID[code ?? ''] ?? getReasonMessage(code);
}
