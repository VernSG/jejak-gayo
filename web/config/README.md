# `web/config/` — Pusat Aturan dan Ambang (`rules.ts`)

## Tujuan
Menjadi satu-satunya sumber kebenaran untuk ambang sanitizer, aturan keputusan lampu, tahun data, aturan EUDR, parameter WALK, dan kebijakan login (K-10).

## Kebutuhan yang ditangani
FR-04, FR-06, FR-09, FR-11, FR-18, NFR-13, NFR-14; Risiko `R-01`, `T-04`.

## Posisi dalam arsitektur
Diimpor oleh `lib/sanitizer/`, `lib/decision/`, `lib/ai/`, `lib/runs/`, `lib/auth/`, dan `app/api/`.

## Kontrak
Ekspor objek `RULES` bertipe konstan dari `config/rules.ts`.

## Aturan dan ambang
- `POLYGON_REQUIRED_HA`: `4`
- `BASELINE_YEAR`: `2020`, `EMBEDDING_YEAR`: `2025`, `COFFEE_YEAR`: `2024`
- `CONFIDENCE_MIN`: `0.80`, `COS_CHANGE_MIN`: `null` (fail-safe `THRESHOLD_UNCALIBRATED` sampai dikalibrasi)
- `WALK_MAX_ACCURACY_M`: `20`, `WALK_MIN_STEP_M`: `5`
- `LOGIN_MAX_FAILED`: `5`, `LOGIN_LOCK_MINUTES`: `15`

## Dependensi
`process.env` (Node.js).

## Cara menjalankan dan menguji
Diuji secara tidak langsung oleh `npm test` (`decision.test.ts`, `sanitizer.test.ts`).

## Test case terkait
`TC-04`, `TC-18`..`TC-20`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `rules.ts` | Selesai |
| Kalibrasi `COS_CHANGE_MIN` | Belum (`null` by default) |

## Langkah lanjutan
1. `TODO(JG-DEC-001)`: Isi `COS_CHANGE_MIN` di `web/.env` setelah `EXP-007`.

## Keputusan terkait
[ADR-014](../../docs/decisions/ADR-014_keputusan_tunggal_dan_rules.md).
