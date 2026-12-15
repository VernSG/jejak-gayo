# Shared (`shared/`)

## Tujuan
Folder ini menyimpan kontrak dan fixture bersama untuk `web/` dan `ai-service/`. Tujuannya adalah satu skema dan satu hasil simulasi.

## Kebutuhan yang ditangani
`FR-08`, `FR-12`, `FR-15`, `NFR-08`.

## Posisi dalam arsitektur
`web/lib/ai/` dan `ai-service/app/` mengikuti kontrak di folder ini. Kedua layanan membaca fixture yang sama pada mode `mock`.

## Kontrak
- `contracts/openapi.yaml` — OpenAPI 3.1 untuk kedua layanan.
- `contracts/reason-codes.md` — semua `reason_code` dan teks saran.
- `fixtures/demo_results.json` — hasil berlabel `SIMULASI` dengan kunci `geom_hash`.

## Aturan dan ambang
- AI Service tidak mengirim lampu dan tidak menerima identitas petani.
- Folder ini tidak menyimpan ambang. Ambang ada di `web/config/rules.ts`.
- Jangan mengubah fixture secara manual. Buat ulang dengan skrip.

## Dependensi
Tidak ada dependensi runtime.

## Cara menjalankan dan menguji
Fixture dibuat oleh `web/scripts/gen-mock-fixtures.ts`. Periksa kontrak dengan `openapi-spec-validator shared/contracts/openapi.yaml`.

## Test case terkait
`TC-27`, `TC-31`, `web/tests/geo.test.ts`, `ai-service/tests/`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| Kontrak OpenAPI, reason code, fixture | Selesai |

## Langkah lanjutan
1. Salin ulang §8.3 File 09 bila `openapi.yaml` berubah.

## Keputusan terkait
[ADR-013](../docs/decisions/ADR-013_geom_hash_dan_mock_ganda.md), [ADR-014](../docs/decisions/ADR-014_keputusan_tunggal_dan_rules.md).
