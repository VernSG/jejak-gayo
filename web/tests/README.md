# `web/tests/` — Suite Uji Unit Vitest

## Tujuan
Menguji fungsi murni geospasial, setiap kode Auto-Sanitizer, 11 aturan keputusan lampu, kelengkapan pesan Bahasa Indonesia, dan generator ekspor GeoJSON 6 desimal.

## Kebutuhan yang ditangani
FR-06, FR-11, FR-12, FR-13, NFR-13.

## Posisi dalam arsitektur
Menjalankan uji unit terisolasi terhadap `web/lib/`.

## Kontrak
- `geo.test.ts` — Test vector `geom_hash` (`fixtures/geom_hash_vectors.json`) & serializer 6 desimal
- `sanitizer.test.ts` — 12 skenario seluruh kode `GEOM_*` & `CONSENT_MISSING`
- `decision.test.ts` — 11 aturan keputusan & kelengkapan `messages.id.ts`
- `export.test.ts` — GeoJSON 6 desimal, `simulation: true`, `name_consent`, SHA-256

## Aturan dan ambang
Menggunakan `aceh_tengah_bener_meriah.DEV_PLACEHOLDER.geojson`.

## Dependensi
`vitest`.

## Cara menjalankan dan menguji
```bash
npm test
```

## Test case terkait
`TC-08`..`TC-13`, `TC-18`..`TC-23`, `TC-30`, `TC-31`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| 8 file tes (48 tes) | Selesai (100% lulus) |

## Langkah lanjutan
1. Tambah uji regresi jika aturan sanitizer baru ditambahkan saat pilot.

## Keputusan terkait
[ADR-014](../../docs/decisions/ADR-014_keputusan_tunggal_dan_rules.md), [ADR-016](../../docs/decisions/ADR-016_deteksi_latlon_swapped.md).
