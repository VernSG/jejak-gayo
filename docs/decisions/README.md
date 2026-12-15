# Daftar Architecture Decision Records (ADR)

- [ADR-001 s.d. ADR-006 (Ringkasan File 04)](./ADR-001_006_ringkasan.md)
- [ADR-007 — Tahun Data Terkonfigurasi & Penamaan Fitur Netral Tahun](./ADR-007_tahun_data.md)
- [ADR-008 — Manajemen Persetujuan Petani & Izin Nama Terpisah](./ADR-008_persetujuan_dan_izin_nama.md)
- [ADR-009 — Kebun Lapangan Masuk Lot Saat Dicatat & Bootstrap Cache Offline](./ADR-009_kebun_lapangan_ke_lot.md)
- [ADR-010 — Mode Jalan Keliling (WALK) untuk Kebun >= 4 ha](./ADR-010_mode_walk.md)
- [ADR-011 — Visual 2020 vs Saat Ini Menggunakan Komposit RGB Sentinel-2](./ADR-011_visual_sentinel2.md)
- [ADR-012 — Pembedaan Label Mode CACHE vs MOCK & Penanda Simulasi](./ADR-012_label_mode_dan_simulasi.md)
- [ADR-013 — Kunci `geom_hash` Kanonik Tunggal di Next.js & Mock Ganda](./ADR-013_geom_hash_dan_mock_ganda.md)
- [ADR-014 — Keputusan Lampu Tunggal, Satu File Aturan, & Fail-Safe Ambang](./ADR-014_keputusan_tunggal_dan_rules.md)
- [ADR-015 — Tabel `check_runs`, Status Lot, & Job In-Process](./ADR-015_check_runs_dan_job.md)
- [ADR-016 — Deteksi Lintang–Bujur Tertukar (`GEOM_LATLON_SWAPPED`)](./ADR-016_deteksi_latlon_swapped.md)
- [ADR-017 — Login Kode Koperasi + Username + PIN (`bcryptjs`) & Lockout](./ADR-017_login_dan_lockout.md)
- [ADR-018 — Aturan Ekspor/Impor & Perbaikan Bug Cuplikan PRD](./ADR-018_ekspor_impor_dan_perbaikan_prd.md)
- [ADR-019 — Service Worker Native & Sesi Cookie HMAC-SHA256](./ADR-019_sw_dan_sesi.md)
- [ADR-020 — Status HTTP untuk Akses Lintas Koperasi](./ADR-020_status_akses_lintas_koperasi.md)
- [ADR-021 — Sumber Data Satelit Terbuka dan Model Pra-Rilis](./ADR-021_data_terbuka_dan_model_pra_rilis.md)

## Pemetaan keputusan terkunci (K) ke ADR

| Keputusan | Topik | ADR |
| --- | --- | --- |
| K-01 | Tahun data terkonfigurasi | [ADR-007](./ADR-007_tahun_data.md) |
| K-02 | Persetujuan dan izin nama | [ADR-008](./ADR-008_persetujuan_dan_izin_nama.md) |
| K-03 | `lot_id` wajib, bootstrap offline | [ADR-009](./ADR-009_kebun_lapangan_ke_lot.md) |
| K-04 | Mode WALK | [ADR-010](./ADR-010_mode_walk.md) |
| K-05 | Visual Sentinel-2 | [ADR-011](./ADR-011_visual_sentinel2.md) |
| K-06 | Label CACHE dan MOCK | [ADR-012](./ADR-012_label_mode_dan_simulasi.md) |
| K-07, K-08 | `geom_hash` dan mock ganda | [ADR-013](./ADR-013_geom_hash_dan_mock_ganda.md) |
| K-09, K-10, K-11 | Keputusan lampu tunggal, satu file aturan, fail-safe | [ADR-014](./ADR-014_keputusan_tunggal_dan_rules.md) |
| K-12 | `check_runs` dan status lot | [ADR-015](./ADR-015_check_runs_dan_job.md) |
| K-13 | Koordinat tertukar | [ADR-016](./ADR-016_deteksi_latlon_swapped.md) |
| K-14 | Login dan lockout | [ADR-017](./ADR-017_login_dan_lockout.md) |
| K-15, K-16 | Ekspor, impor, perbaikan PRD | [ADR-018](./ADR-018_ekspor_impor_dan_perbaikan_prd.md) |
| K-17 | Start tanpa model, integritas model | [ADR-007](./ADR-007_tahun_data.md) |
| K-18 | Service worker dan sesi; jadwal beku demo ada di [runbook](../runbook/demo-day.md) | [ADR-019](./ADR-019_sw_dan_sesi.md) |
