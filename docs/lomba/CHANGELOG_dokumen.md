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
- Pembaruan komponen C4 (keputusan lampu hanya di Next.js `merge.ts`; catatan bahwa diagram gambar C4 L2/L3 perlu diperbarui), C-06, ADR-007..019, serta SBOM v1.1 (hapus `leaflet-draw`; tambah `bcryptjs`, `lucide-react`, dataset Sentinel-2 `[19]` & Cloud Score+ `[20]`).

### `05_Protokol_dan_Hasil_Pengujian_v1.1.md`
- Pembaruan Model Card (196 fitur netral tahun), `TC-04` (WALK), `TC-10` (`GEOM_LATLON_SWAPPED`), serta penambahan `TC-25`..`TC-33` dan `SEC-08` beserta rekap Tabel 6.2.
- *Catatan: hasil konversi `.docx` (`03/04/05_..._v1.1.docx`) dibuat otomatis via `pandoc`; tata letak Word perlu dicek manual oleh operator.*

---

## 2. Catatan Pembaruan Manual untuk Dokumen Lain (`01, 02, 06, 07, 08`)

- **File 01 (`01_Proposal_JEJAK_GAYO_POLIVEN_2026.docx`):** Tidak diubah; bila perlu penyesuaian kecil saat finalisasi, pastikan deskripsi input batas kebun di lapangan menyebut mode jalan keliling (WALK) dan tahun data satelit bersifat terkonfigurasi.
- **File 02 (`02_Master_Daftar_Pustaka_OpenCite.docx`):** Sesuai keputusan `/grill-me` #3, tambahkan pustaka pendukung pada **§2.2** (tidak masuk daftar pustaka proposal):
  - **`[19]`** European Space Agency (ESA) / Copernicus, *"Harmonized Sentinel-2 MSI: MultiSpectral Instrument, Level-2A (SR),"* Google Earth Engine Data Catalog (`COPERNICUS/S2_SR_HARMONIZED`).
  - **`[20]`** Google, *"Cloud Score+ S2_HARMONIZED,"* Google Earth Engine Data Catalog (`GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`).
  - Perbarui pula nomor slide di Matriks Keterlacakan Bukti bila urutan slide pitch deck berubah.
- **File 06 (`06_Kerangka_Biaya_dan_Analisis_Risiko.docx`):** Perbarui `T-04` untuk mencerminkan fallback tahun 2025 → 2024 serta tambahkan risiko tutupan awan pada visual komposit Sentinel-2 (F6).
- **File 07 (`07_BMC_dan_Outline_Pitch_Deck.docx`):** Sesuaikan slide 6–8 agar menyebut mode WALK (bukan gambar poligon di peta) dan visual Sentinel-2 2020 vs tahun saat ini.
- **File 08 (`08_Logbook_Harian_dan_Eksperimen_AI.docx`):** Ganti nama fitur pada Tabel 3.2 dari `coffee_p2025` menjadi `coffee_p_cur` dan tambahkan kolom/catatan tahun dataset (`baseline_year`, `embedding_year`, `coffee_year`) pada log eksperimen.
