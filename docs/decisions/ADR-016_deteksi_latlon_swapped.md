# ADR-016 — Deteksi Lintang–Bujur Tertukar (`GEOM_LATLON_SWAPPED`)

- **Status:** Diterima
- **Konteks:** Kesalahan umum pada CSV petani adalah menukar kolom `lat` (~4,6) dan `lon` (~96,8). Pada PRD v1.0, kasus ini terdeteksi sebagai `GEOM_OUT_OF_DISTRICT` atau `GEOM_LATLON_RANGE` sehingga kurang informatif.
- **Keputusan:** Kode `GEOM_LATLON_SWAPPED` (ERROR) dievaluasi sebelum `GEOM_LATLON_RANGE` dan `GEOM_OUT_OF_DISTRICT`. Jika koordinat asli di luar rentang atau di luar batas kabupaten tetapi koordinat yang ditukar `[lat, lon]` jatuh di dalam batas Aceh Tengah ∪ Bener Meriah, keluarkan `GEOM_LATLON_SWAPPED` beserta koordinat usulan.
- **Alasan:** Memberi saran perbaikan yang langsung dapat ditindaklanjuti pengurus.
- **Alternatif:** Hanya mengandalkan `GEOM_OUT_OF_DISTRICT` (ditolak).
- **Konsekuensi:** (+) Memperjelas TC-10, Gherkin FR-06, dan langkah demo 3.
