# `web/lib/decision/` — Keputusan Lampu Lalu Lintas Tunggal

## Tujuan
Menjadi satu-satunya tempat evaluasi lampu lalu lintas Hijau/Kuning/Merah (K-09) dengan 11 aturan berurutan dan fail-safe ambang `COS_CHANGE_MIN` (K-11).

## Kebutuhan yang ditangani
FR-11, FR-12, NFR-13; Risiko `T-01`, `T-02`.

## Posisi dalam arsitektur
Komponen **Decision Merger** (C4 L3) pada API Server, dipanggil oleh `lib/runs/runner.ts`.

## Kontrak
`decideTrafficLight(sanitizerIssues, aiResult, cfg)` → `{ light: 'GREEN'|'YELLOW'|'RED', reason_code: string }`.

## Aturan dan ambang
- `CONFIDENCE_MIN=0.80` (aturan #5 dievaluasi sebelum #6 `LAHAN_BARU_DIBUKA`).
- Jika `COS_CHANGE_MIN` kosong → `KOPI_BERPELINDUNG` menjadi Kuning `THRESHOLD_UNCALIBRATED`.

## Dependensi
`web/config/rules.ts`, `web/lib/sanitizer/codes.ts`.

## Cara menjalankan dan menguji
`npm test` (`web/tests/decision.test.ts`).

## Test case terkait
`TC-15`, `TC-18`..`TC-20`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `merge.ts` | Selesai |

## Langkah lanjutan
1. `TODO(JG-DEC-001)`: Isi `COS_CHANGE_MIN` di `web/.env` setelah kalibrasi `EXP-007`.

## Keputusan terkait
[ADR-014](../../../docs/decisions/ADR-014_keputusan_tunggal_dan_rules.md).
