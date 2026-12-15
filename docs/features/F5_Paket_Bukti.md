# F5 — Generator Paket Bukti (GeoJSON + PDF + SHA-256)

## Ringkasan dan nilai bagi pengguna
Menghasilkan paket bukti siap kirim untuk pembeli/eksportir berupa GeoJSON RFC 7946 tepat 6 desimal dan laporan ringkas PDF A4 beserta hash integritas SHA-256.

## User story dan persona
- **P1 — Pengurus:** Ingin mengekspor hanya kebun Hijau berizin `GRANTED` dan mengunduh bukti SHA-256 dalam satu modal.

## Alur ujung ke ujung
```mermaid
sequenceDiagram
  participant UI as Modal Ekspor
  participant API as POST /api/lots/{id}/export
  participant EXP as lib/export/
  UI->>API: {run_id, include, include_producer_name}
  API->>EXP: buildExportGeojson() + buildExportPdfBuffer() + sha256Buffer()
  API-->>UI: 201 {geojson_url, pdf_url, sha256, is_simulation}
```

## Modul yang terlibat
- [web/lib/export/README.md](../../web/lib/export/README.md)
- [web/lib/geo/README.md](../../web/lib/geo/README.md)

## Layar dan state UI
- **Empty:** Tombol ekspor nonaktif sebelum ada run `DONE`.
- **Error:** 422 `NO_PLOTS_TO_EXPORT` atau `NAME_CONSENT_MISSING`.
- **Success:** Tautan unduh GeoJSON & PDF + tampilan SHA-256 + penanda `MODE SIMULASI` jika dari run `mock`.

## API dan data
- `POST /api/lots/{id}/export`, `GET /api/evidence/{packageId}/{kind}`
- Tabel: `evidence_packages` (`sha256_geojson`, `sha256_pdf`, `is_simulation`).

## Kriteria penerimaan
```gherkin
Feature: Ekspor Paket Bukti
  Scenario: Ekspor dari run MOCK
    Given run terakhir menggunakan mode mock
    When pengurus mengekspor paket bukti
    Then GeoJSON memuat properti "simulation": true
    And PDF memuat penanda MODE SIMULASI
```

## Definisi selesai
- Serializer 6 desimal mempertahankan nol di belakang koma, `producer_name` patuh `name_consent`, SHA-256 cocok saat dihitung ulang.

## Rencana implementasi lanjutan
- Tidak ada tugas P0 tersisa untuk generator ekspor.

## Pengujian
- `TC-21` s.d. `TC-23`, `TC-26`, `TC-27`, `web/tests/export.test.ts`, `web/scripts/smoke-e2e.ts`.
- Hasil: [F5_HASIL.md](../hasil/F5_HASIL.md).

## Risiko dan batasan
- Dokumen PDF menyatakan ini alat pra-pemeriksaan; uji tuntas EUDR tetap menjadi tanggung jawab operator.
