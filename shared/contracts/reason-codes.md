# Daftar `reason_code` dan Saran Aksi (v1.1)

Semua `reason_code` dipetakan satu-ke-satu ke kalimat Bahasa Indonesia di `web/lib/messages.id.ts`.

| Kode | Lampu / Sumber | Kalimat Saran (Bahasa Indonesia) |
| --- | --- | --- |
| `GEOM_PARSE` | Kuning (Sanitizer ERROR) | Baris atau geometri tidak dapat diurai; pastikan koordinat berupa angka yang valid. |
| `GEOM_TYPE_UNSUPPORTED` | Kuning (Sanitizer ERROR) | Tipe geometri tidak didukung; gunakan Point, Polygon, atau MultiPolygon. |
| `GEOM_LATLON_SWAPPED` | Kuning (Sanitizer ERROR) | Lintang dan bujur tampak tertukar; periksa ulang urutan koordinat yang disarankan. |
| `GEOM_LATLON_RANGE` | Kuning (Sanitizer ERROR) | Koordinat berada di luar rentang lintang (-90..90) atau bujur (-180..180). |
| `GEOM_PRECISION` | Kuning (Sanitizer ERROR/WARNING) | Koordinat memiliki kurang dari 6 angka di belakang koma; lengkapi presisi sesuai standar EUDR. |
| `GEOM_RING_INVALID` | Kuning (Sanitizer ERROR) | Batas poligon tidak valid (kurang dari 4 titik, tidak tertutup, atau memiliki lubang). |
| `GEOM_SELF_INTERSECT` | Kuning (Sanitizer ERROR) | Garis batas poligon memotong dirinya sendiri; ukur ulang batas kebun. |
| `GEOM_OUT_OF_DISTRICT` | Kuning (Sanitizer ERROR) | Lokasi kebun berada di luar batas wilayah Aceh Tengah dan Bener Meriah. |
| `GEOM_POLYGON_REQUIRED` | Kuning (Sanitizer ERROR) | Kebun dengan luas 4 ha atau lebih wajib dicatat sebagai poligon batas kebun. |
| `GEOM_AREA_TOO_SMALL` | Kuning (Sanitizer ERROR) | Luas poligon lebih kecil dari batas minimum yang diizinkan. |
| `GEOM_AREA_TOO_LARGE` | Catatan (Sanitizer WARNING) | Luas kebun melebihi batas wajar kebun petani; periksa ulang luas atau batasnya. |
| `GEOM_AREA_MISMATCH` | Catatan (Sanitizer WARNING) | Selisih luas deklarasi dan luas hitung poligon melebihi batas wajar. |
| `GEOM_OVERLAP` | Kuning (Sanitizer ERROR) | Batas kebun bertumpuk dengan kebun anggota lain; selesaikan tumpang tindih di lapangan. |
| `GEOM_POINT_IN_OTHER_POLYGON` | Kuning (Sanitizer ERROR) | Titik kebun jatuh di dalam poligon milik anggota lain. |
| `GEOM_DUPLICATE_POINT` | Catatan (Sanitizer WARNING) | Jarak titik terlalu dekat dengan titik kebun anggota lain; pastikan tidak ganda. |
| `GEOM_GPS_ACCURACY` | Catatan (Sanitizer WARNING) | Akurasi GPS kurang baik; pertimbangkan ambil ulang titik di area terbuka kebun. |
| `CONSENT_MISSING` | Kuning (Sanitizer ERROR) | Petani belum memberikan persetujuan pemrosesan data; lengkapi persetujuan terlebih dahulu. |
| `AI_UNAVAILABLE` | Kuning (Keputusan #2) | Pemeriksaan satelit tertunda karena layanan AI atau GEE tidak tersedia. Coba lagi nanti. |
| `AI_NO_DATA` | Kuning (Keputusan #3) | Data satelit untuk tahun acuan belum tersedia di lokasi kebun ini. |
| `AI_GEOMETRY_INVALID` | Kuning (Keputusan #4) | Geometri ditolak oleh layanan satelit; periksa ulang batas kebun. |
| `LOW_CONFIDENCE` | Kuning (Keputusan #5) | Hasil AI belum cukup yakin. Foto kebun dan ambil ulang titik di tengah kebun. |
| `COVER_CHANGE_POST2020` | Merah (Keputusan #6) | Ada tanda pembukaan lahan setelah 2020. Wajib cek lapangan sebelum kopi dijual ke pembeli Eropa. |
| `THRESHOLD_UNCALIBRATED` | Kuning (Keputusan #7) | Ambang perubahan tutupan belum dikalibrasi; kebun ditahan sementara di status Kuning. |
| `STABLE_SHADE_COFFEE` | Hijau (Keputusan #8) | Aman. Kopi berpelindung stabil; kebun siap masuk paket bukti. |
| `CHANGE_DETECTED` | Kuning (Keputusan #9) | Ada perubahan tutupan pada kebun kopi. Cek ringan: peremajaan kopi atau pembukaan baru? |
| `POINT_IN_FOREST` | Kuning (Keputusan #10) | Titik jatuh di tutupan hutan alami. Pastikan titik diambil di dalam kebun kopi. |
| `POINT_ON_NONVEG` | Kuning (Keputusan #11) | Titik jatuh di area non-vegetasi (rumah/jalan). Ambil ulang titik di dalam kebun. |
