# CHANGELOG Pembaruan Dokumen Lomba (v1.0 → v1.1)

Tanggal: 15 Desember 2026

## 1. Dokumen yang Diperbarui ke v1.1 (`docs/lomba/`)

### `09_PRD_Lengkap_Teknis_JEJAK_GAYO_v1.1.md`
- **FR-03/04:** Kebun ≥ 4 ha di lapangan memakai mode jalan keliling (`WALK`) berbasis `watchPosition`; `leaflet-draw` dikeluarkan dari MVP (K-04).
- **FR-05 & FR-21:** `lot_id` wajib di `PlotCreate` dan `/api/sync`; tambah `GET /api/field/bootstrap` (K-03).
- **FR-06 & Gherkin:** Tambah `GEOM_LATLON_SWAPPED` sebelum `GEOM_LATLON_RANGE`/`GEOM_OUT_OF_DISTRICT` (K-13) serta penolakan poligon berlubang `GEOM_RING_INVALID` (K-15).
- **FR-09 & FR-10:** Tahun terkonfigurasi (Baseline 2020, Embedding 2025/2024, FDP 2020 vs 2024), fitur netral tahun, model boleh start `missing`, tolak `MODEL_HASH_MISMATCH` & `MODEL_YEARS_MISMATCH` (K-01, K-17).
- **FR-11:** Keputusan lampu tunggal di `web/lib/decision/merge.ts` (11 aturan) + `THRESHOLD_UNCALIBRATED` saat `COS_CHANGE_MIN` kosong (K-09, K-11).
- **FR-14 & FR-15:** Visual Sentinel-2 RGB + Cloud Score+ (`[19]`, `[20]`), pembedaan label CACHE vs MOCK + penanda simulasi (K-05, K-06).
- **FR-16 & FR-18:** Halaman `/anggota`, `PATCH /api/farmers/{id}/consent`, `name_consent`, login kode koperasi + username + PIN (`bcryptjs`) + lockout (K-02, K-14).
- **ADR-007..019:** Ringkasan keputusan v1.1 dan hasil `/grill-me` (K-01..K-18).

### `03_Spesifikasi_Purwarupa_PoC_v1.1.md`
- Pembaruan Tabel 2.1, alur F1–F6, tabel keputusan tunggal, jadwal beku demo selaras sprint (31 Des 2026 siang, K-18), langkah demo 3 (`GEOM_LATLON_SWAPPED`), dan label `MODE SIMULASI — DATA CONTOH` vs `MODE DEMO — DATA TERSIMPAN`.

### `04_Arsitektur_Solusi_dan_BoM_v1.1.md`
- Pembaruan komponen C4 (keputusan lampu hanya di Next.js `merge.ts`; diagram C4 digambar ulang, lihat bagian 2), C-06, ADR-007..019, serta SBOM v1.1 (hapus `leaflet-draw`; tambah `bcryptjs`, `lucide-react`, dataset Sentinel-2 `[19]` & Cloud Score+ `[20]`).

### `05_Protokol_dan_Hasil_Pengujian_v1.1.md`
- Pembaruan Model Card (196 fitur netral tahun), `TC-04` (WALK), `TC-10` (`GEOM_LATLON_SWAPPED`), serta penambahan `TC-25`..`TC-33` dan `SEC-08` beserta rekap Tabel 6.2.

---

## 2. Revisi setelah F0–F6 selesai (15 Desember 2026)

| File | Isi revisi |
|---|---|
| 02 `.docx` | Tambah pustaka pendukung [19] dan [20] di §2.2 dan Tabel 3.1. |
| 03 `.md` + `.docx` | Tabel lampu 11 aturan, kode sanitizer, DDL, kamus data (`check_runs`), dan kontrak API disalin dari repo. Baris T−2 jam dan T−1 jam dipulihkan. |
| 04 `.md` + `.docx` | Decision Rules dihapus dari AI Service. Versi SBOM diambil dari `package-lock.json` dan `requirements.txt`. Gambar 3.2–3.5 digambar ulang. |
| 05 `.md` + `.docx` | Hasil uji internal diisi: 35 Pass, 0 Fail, 6 Blocked. Defect log memuat 7 temuan yang sudah diperbaiki. Tabel 3.4a memuat hasil model demo. Angka resmi model, OPS, dan SUS tetap kosong. |
| 06 `.docx` | T-04: cadangan tahun 2025 → 2024. Risiko baru T-07: tutupan awan. |
| 07 `.docx` | Slide 6–8: mode WALK dan visual Sentinel-2. |
| 08 `.docx` | Nama fitur netral tahun. Kolom tahun dataset di log eksperimen. |
| 09 `.md` | DDL, kode galat, OpenAPI, dan RTM disalin dari repo. |

File 01 tidak diubah. File asli v1.0 di `docs/source/` tidak diubah. Gambar ada di `media/`, dan sumbernya ada di `media/README.md`.

**Periksa di Microsoft Word sebelum pengumpulan:** perbarui Daftar Isi (klik kanan → Update Field) pada File 03, 04, 05; lalu periksa pemisah halaman dan lebar kolom. Tata letak baru diperiksa dengan Quick Look macOS, belum dengan Word.
