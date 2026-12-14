# `web/data/boundaries/` — Batas Wilayah Kabupaten

## Tujuan
Menyimpan GeoJSON batas gabungan **Aceh Tengah ∪ Bener Meriah** untuk aturan `GEOM_OUT_OF_DISTRICT` dan `GEOM_LATLON_SWAPPED`.

## Kebutuhan yang ditangani
FR-06.

## Posisi dalam arsitektur
Dibaca oleh `web/lib/geo/boundary.ts` saat sanitizer berjalan.

## Kontrak
`FeatureCollection<Polygon | MultiPolygon>` dalam CRS WGS84.

## Aturan dan ambang
Saat ini menggunakan `aceh_tengah_bener_meriah.DEV_PLACEHOLDER.geojson` (kotak pendekatan untuk pengembangan saja, **bukan untuk demo resmi**).

## Dependensi
`web/lib/geo/boundary.ts`.

## Cara menjalankan dan menguji
`npm test` (`web/tests/sanitizer.test.ts`).

## Test case terkait
`TC-10` (`GEOM_LATLON_SWAPPED`).

## Status implementasi
| Bagian | Status |
| --- | --- |
| Placeholder DEV | Selesai |
| Batas resmi berlisensi | Belum (`TODO(JG-GEO-001)`) |

## Langkah lanjutan
1. `TODO(JG-GEO-001)`: Ganti file placeholder dengan batas administratif resmi Aceh Tengah & Bener Meriah serta catat sumber dan lisensinya di sini.

## Keputusan terkait
Hasil `/grill-me` #2.
