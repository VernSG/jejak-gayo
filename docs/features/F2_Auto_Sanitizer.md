# F2 — Auto-Sanitizer Geospasial

## Ringkasan dan nilai bagi pengguna
Menemukan kesalahan data geospasial dan persetujuan secara otomatis sebelum analisis satelit sehingga kuota AI/GEE tidak terbuang dan pengurus mendapat saran perbaikan yang spesifik.

## User story dan persona
- **P1 — Pengurus:** Ingin langsung tahu kebun yang tumpang tindih, koordinat tertukar, atau belum berizin sebelum mengirim ke AI.

## Alur ujung ke ujung
```mermaid
sequenceDiagram
  participant API as POST /api/lots/{id}/check
  participant SAN as sanitizeLot() (Turf.js)
  participant DB as SQLite
  API->>SAN: Jalankan sinkron untuk semua kebun di lot
  SAN-->>API: Daftar SanitizerIssue (ERROR / WARNING)
  API->>DB: Simpan sanitizer_issues, kebun ERROR tidak dikirim ke AI
```

## Modul yang terlibat
- [web/lib/sanitizer/README.md](../../web/lib/sanitizer/README.md)
- [web/lib/geo/README.md](../../web/lib/geo/README.md)

## Layar dan state UI
- **Empty:** Tidak ada temuan sanitasi.
- **Error:** Kebun berstatus Kuning dengan kode `GEOM_*` atau `CONSENT_MISSING` dan detail di panel detail.
- **Success:** Kebun bersih lolos ke tahap verifikasi AI.

## API dan data
- Dipanggil sinkron di `POST /api/lots/{id}/check`
- Tabel: `sanitizer_issues` (`plot_id`, `run_id`, `code`, `severity`, `detail_json`).

## Kriteria penerimaan
```gherkin
Feature: Deteksi Lintang-Bujur Tertukar (K-13)
  Scenario: Koordinat Gayo tertukar
    Given titik tercatat [4.612345, 96.823456]
    When sanitizer dijalankan
    Then keluarkan GEOM_LATLON_SWAPPED (ERROR) sebelum GEOM_OUT_OF_DISTRICT
    And sertakan koordinat usulan pada detail
```

## Definisi selesai
- Seluruh 17 kode sanitizer merupakan fungsi murni dengan uji unit Vitest (`web/tests/sanitizer.test.ts`).

## Rencana implementasi lanjutan
- Ganti boundary placeholder dengan batas resmi Aceh Tengah ∪ Bener Meriah berlisensi (`TODO(JG-GEO-001)`, P0).

## Pengujian
- `TC-08` s.d. `TC-13`, `web/tests/sanitizer.test.ts`, `web/tests/geo.test.ts`, `npm run uji:penerimaan`.
- Hasil: [F2_HASIL.md](../hasil/F2_HASIL.md).

## Risiko dan batasan
- Selama menggunakan boundary placeholder kotak, akurasi pengecekan batas kabupaten bersifat pendekatan kasar.
