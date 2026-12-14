# `web/lib/export/` — Generator Paket Bukti (GeoJSON, PDF, SHA-256)

## Tujuan
Menghasilkan berkas GeoJSON RFC 7946 tepat 6 desimal dan laporan ringkas PDF A4 (dengan peta mini vektor dan hash SHA-256) serta penanda simulasi untuk run mode `mock`.

## Kebutuhan yang ditangani
FR-13, FR-16, K-06, K-15; Risiko `R-02`, `R-03`.

## Posisi dalam arsitektur
Komponen **Evidence Generator** (C4 L3) pada API Server.

## Kontrak
- `buildExportGeojson(...)` (`geojson.ts`)
- `buildExportPdfBuffer(...)` (`pdf.ts`)
- `sha256Buffer(...)` / `sha256File(...)` (`hash.ts`)

## Aturan dan ambang
- Geometri diekspor sesuai tipe tersimpan; `producer_name` hanya diisi bila `GRANTED` dan `name_consent=1`.
- Mode `mock` menambahkan `"simulation": true` di GeoJSON dan watermark simulasi di PDF.

## Dependensi
`pdfkit`, `node:crypto`, `lib/geo/serialize.ts`.

## Cara menjalankan dan menguji
`npm test` (`web/tests/export.test.ts`) dan `npm run smoke:e2e`.

## Test case terkait
`TC-21`..`TC-23`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `geojson.ts`, `pdf.ts`, `hash.ts` | Selesai |

## Langkah lanjutan
1. Tidak ada P0 tersisa.

## Keputusan terkait
[ADR-012](../docs/decisions/ADR-012_label_mode_dan_simulasi.md), [ADR-018](../docs/decisions/ADR-018_ekspor_impor_dan_perbaikan_prd.md).
