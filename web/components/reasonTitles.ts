export const REASON_TITLES: Record<string, string> = {
  // Keputusan AI & tutupan lahan
  COVER_CHANGE_POST2020: 'Lahan dibuka setelah 2020',
  LOW_CONFIDENCE: 'AI belum yakin',
  STABLE_SHADE_COFFEE: 'Kopi stabil sejak 2020',
  CHANGE_DETECTED: 'Ada perubahan di kebun',
  POINT_IN_FOREST: 'Titik berada di hutan',
  POINT_ON_NONVEG: 'Titik bukan di kebun',
  AI_UNAVAILABLE: 'Layanan satelit belum tersedia',
  AI_NO_DATA: 'Data satelit belum tersedia',
  AI_GEOMETRY_INVALID: 'Batas ditolak layanan satelit',
  THRESHOLD_UNCALIBRATED: 'Ambang perubahan belum diatur',

  // Sanitasi geometri & persetujuan
  CONSENT_MISSING: 'Persetujuan petani belum ada',
  GEOM_LATLON_SWAPPED: 'Lintang dan bujur tertukar',
  GEOM_OVERLAP: 'Batas kebun tumpang tindih',
  GEOM_POLYGON_REQUIRED: 'Perlu batas kebun',
  GEOM_PARSE: 'Koordinat tidak bisa dibaca',
  GEOM_TYPE_UNSUPPORTED: 'Bentuk lokasi tidak didukung',
  GEOM_LATLON_RANGE: 'Koordinat di luar rentang',
  GEOM_PRECISION: 'Koordinat kurang rinci',
  GEOM_RING_INVALID: 'Batas kebun belum tertutup',
  GEOM_SELF_INTERSECT: 'Garis batas saling memotong',
  GEOM_OUT_OF_DISTRICT: 'Lokasi di luar wilayah Gayo',
  GEOM_AREA_TOO_SMALL: 'Luas kebun terlalu kecil',
  GEOM_AREA_TOO_LARGE: 'Luas kebun terlalu besar',
  GEOM_AREA_MISMATCH: 'Luas berbeda dengan batas',
  GEOM_POINT_IN_OTHER_POLYGON: 'Titik di dalam kebun lain',
  GEOM_DUPLICATE_POINT: 'Titik terlalu dekat kebun lain',
  GEOM_GPS_ACCURACY: 'Akurasi GPS kurang baik',

  // Impor & sinkronisasi
  CONSENT_INVALID: 'Nilai persetujuan tidak valid',
  CONSENT_CONFLICT: 'Status persetujuan berbeda',
  CONSENT_REVOKED: 'Persetujuan petani dicabut',
  PLOT_CODE_EXISTS: 'Kode kebun sudah dipakai',
  VALIDATION_ERROR: 'Data baris belum lengkap',
};

export function getReasonTitle(code: string | null | undefined): string {
  if (!code) return 'Belum dicek';
  return REASON_TITLES[code] ?? 'Perlu diperiksa';
}

const IMPORT_FIX_HINTS: Record<string, string> = {
  GEOM_PARSE: 'Pastikan kolom lintang (lat) dan bujur (lon) berisi angka desimal dengan tanda titik.',
  GEOM_TYPE_UNSUPPORTED: 'Gunakan tipe lokasi Point, Polygon, atau MultiPolygon pada berkas GeoJSON.',
  GEOM_LATLON_RANGE: 'Periksa angka lintang (-90 sampai 90) dan bujur (-180 sampai 180).',
  GEOM_RING_INVALID: 'Pastikan poligon punya minimal 4 titik, titik awal dan akhir sama, serta tidak berlubang.',
  CONSENT_INVALID: 'Isi kolom persetujuan dengan YA, BELUM, atau TIDAK.',
  CONSENT_CONFLICT: 'Ubah status persetujuan petani lewat halaman Anggota jika memang perlu diubah.',
  CONSENT_REVOKED: 'Data kebun tidak dapat diimpor selama persetujuan petani dicabut.',
  PLOT_CODE_EXISTS: 'Gunakan kode kebun yang berbeda atau hapus baris ganda di berkas.',
  VALIDATION_ERROR: 'Lengkapi kolom kode_anggota dan nama_petani pada baris tersebut.',
};

export function getImportFixHint(code: string): string {
  return IMPORT_FIX_HINTS[code] ?? 'Periksa ulang isi baris pada berkas lalu unggah kembali.';
}
