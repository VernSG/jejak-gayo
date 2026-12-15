# `web/lib/geo/` — Normalisasi, `geom_hash`, & Serializer 6 Desimal

## Tujuan
Menormalisasi geometri WGS84, menghitung `geom_hash` kanonik tunggal di Next.js (K-07), menserialisasi koordinat tepat 6 desimal tanpa membuang nol di belakang koma (K-15, K-16c), serta memuat batas kabupaten.

## Kebutuhan yang ditangani
FR-02, FR-06, FR-13, NFR-13.

## Posisi dalam arsitektur
Digunakan oleh `app/api/lots/[id]/import`, `app/api/plots`, `lib/sanitizer/`, dan `lib/export/`.

## Kontrak
- `normalizeGeometry(geom)` (`normalize.ts`)
- `canonicalGeometryString(geom)` & `computeGeomHash(geom)` (`hash.ts`)
- `serializeGeometry6(geom)` & `serializeFeatureCollection6(name, features)` (`serialize.ts`)
- `loadDistrictBoundary(customPath?)` (`boundary.ts`)

## Aturan dan ambang
Presisi koordinat tetap 6 desimal (`toFixed(6)`).

## Dependensi
`@turf/turf`, `node:crypto`, `node:fs`.

## Cara menjalankan dan menguji
`npm test` (`web/tests/geo.test.ts` dengan `tests/fixtures/geom_hash_vectors.json`).

## Test case terkait
`TC-21`, uji test vector `geom_hash`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `normalize.ts`, `hash.ts`, `serialize.ts` | Selesai |
| `boundary.ts` | Selesai (memakai boundary placeholder DEV) |

## Langkah lanjutan
1. `TODO(JG-GEO-001)`: Ganti boundary placeholder dengan batas resmi berlisensi.

## Keputusan terkait
[ADR-013](../../../docs/decisions/ADR-013_geom_hash_dan_mock_ganda.md), [ADR-018](../../../docs/decisions/ADR-018_ekspor_impor_dan_perbaikan_prd.md).
