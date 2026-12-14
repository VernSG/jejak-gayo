# ADR-018 — Aturan Ekspor/Impor & Perbaikan Bug Cuplikan PRD

- **Status:** Diterima
- **Konteks:** Ditemukan beberapa celah pada cuplikan PRD v1.0 (PRAGMA WAL di dalam transaksi migrasi, `JSON.stringify` membuang nol di belakang koma pada 6 desimal, exception pada konflik `UNIQUE(farmer_id, plot_code)` saat sync, serta `KeyError` pada `extract()`).
- **Keputusan:** (1) Geometri diekspor sesuai tipe tersimpan; `area_ha` = luas hitung (Polygon) / deklarasi (Point); serializer khusus 6 desimal (`serializeGeometry6`); impor ulang `(farmer, plot_code)` ditolak per baris (`PLOT_CODE_EXISTS`); MultiPolygon dipecah `-1`, `-2`; poligon berlubang ditolak `GEOM_RING_INVALID`. (2) PRAGMA dihapus dari `001_init.sql` (cukup di `connection.ts`), konflik sync dipetakan ke `failed[]`, dan properti hilang di `ai-service` menghasilkan `NaN`/`NO_DATA_YEAR`.
- **Alasan:** Memastikan kepatuhan EUDR 6 desimal dan stabilitas migrasi serta sinkronisasi.
- **Alternatif:** Membiarkan `JSON.stringify` bawaan (ditolak karena melanggar presisi 6 desimal EUDR).
- **Konsekuensi:** (+) Output GeoJSON deterministik dan lolos uji unit.
