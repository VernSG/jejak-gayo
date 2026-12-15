# `web/data/seed/` — Data Dev SINTETIS

> **PERINGATAN:** Seluruh koordinat dan identitas di folder ini bersifat **SINTETIS** (buatan untuk pengembangan & uji mode mock), **bukan** data kebun atau petani nyata.

## Kredensial Dev Lokal
- **Kode Koperasi:** `KOP-DEV`
- **Pengurus:** username `pengurus`, PIN `123456`
- **Petugas:** username `petugas`, PIN `123456`
- *(Koperasi pembanding untuk uji isolasi: `KOP-LAIN`, username `pengurus`, PIN `123456`)*

## Tujuan
Menyediakan seed awal (`LOT-DEV-2026`) yang mencakup kasus Hijau, Merah, overlap dua petani, lintang–bujur tertukar, keyakinan rendah (`0.79`), persetujuan `PENDING`, titik `≥ 4 ha`, dan kebun `WALK`.

## Kebutuhan yang ditangani
FR-01, FR-02, FR-06, FR-15, FR-18, FR-19.

## Posisi dalam arsitektur
Dimuat oleh `web/scripts/seed.ts` dan disinkronkan dengan `shared/fixtures/demo_results.json` oleh `web/scripts/gen-mock-fixtures.ts`.

## Kontrak
Lihat `web/data/seed/demo_lot.csv` dan `web/data/templates/template_kebun.csv`.

## Aturan dan ambang
Koordinat berada di dalam kotak placeholder Gayo (`lon` 96.45..97.35, `lat` 4.25..4.95).

## Dependensi
`web/scripts/seed.ts`.

## Cara menjalankan dan menguji
```bash
npm run db:seed
npm run fixtures:mock
```

## Test case terkait
`TC-01`..`TC-24`, `smoke-e2e.ts`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| Data dev SINTETIS | Selesai |
| Koordinat demo dari set uji berlabel | Belum (`TODO(JG-SEED-001)`) |

## Langkah lanjutan
1. `TODO(JG-SEED-001)`: Ganti koordinat SINTETIS dengan koordinat demo dari set uji berlabel sebelum Demo Day.

## Keputusan terkait
[ADR-013](../../../docs/decisions/ADR-013_geom_hash_dan_mock_ganda.md).

## `demo_points.json`
Lokasi `LOT-DEMO-CITRA`. Koordinatnya **nyata** dan dipilih acak dari blok uji peta terbuka [Zenodo 20509111](https://zenodo.org/records/20509111) (CC BY 4.0). Titik ini **bukan** kebun petani. Nama petani, desa, dan luas dibuat oleh `npm run db:seed:demo`.
