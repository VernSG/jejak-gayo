# `web/lib/sanitizer/` — Auto-Sanitizer Geospasial (Turf.js)

## Tujuan
Menjalankan 17 aturan validasi geospasial dan persetujuan secara deterministik sebagai fungsi murni sebelum kebun dikirim ke AI Service.

## Kebutuhan yang ditangani
FR-06, FR-07, FR-16, NFR-13.

## Posisi dalam arsitektur
Komponen **Auto-Sanitizer** (C4 L3) pada API Server, dipanggil sinkron di `POST /api/lots/{id}/check`.

## Kontrak
- `sanitizeLot(plots, boundary, config)` → `SanitizerIssue[]`
- Setiap kode galat di `codes.ts` memiliki fungsi murni di `rules.ts`.

## Aturan dan ambang
- `GEOM_LATLON_SWAPPED` dievaluasi sebelum `GEOM_LATLON_RANGE` dan `GEOM_OUT_OF_DISTRICT` (K-13).
- Poligon berlubang ditolak dengan `GEOM_RING_INVALID` (K-15).
- `POLYGON_REQUIRED_HA=4`, `AREA_MIN_HA=0.05`, `AREA_MAX_HA=20`, `OVERLAP_MIN_M2=100`, `DUP_POINT_M=20`, `GPS_ACCURACY_WARN_M=30`.

## Dependensi
`@turf/turf`, `geojson-rbush`.

## Cara menjalankan dan menguji
`npm test` (`web/tests/sanitizer.test.ts`).

## Test case terkait
`TC-08`..`TC-13`, `web/tests/sanitizer.test.ts` (16 tes).

## Status implementasi
| Bagian | Status |
| --- | --- |
| `codes.ts`, `rules.ts`, `index.ts` | Selesai |

## Langkah lanjutan
1. Kalibrasi ambang luas & jarak bersama koperasi saat problem-owner clinic.

## Keputusan terkait
[ADR-002](../../../docs/decisions/ADR-001_006_ringkasan.md), [ADR-016](../../../docs/decisions/ADR-016_deteksi_latlon_swapped.md).
