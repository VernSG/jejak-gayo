# `web/lib/runs/` — Job Runner In-Process & Status Lot

## Tujuan
Menjalankan proses verifikasi AI secara asinkron di dalam proses Node persisten, memperbarui progres `check_runs`, dan menghitung status lot (`DRAFT`/`CHECKING`/`READY`/`NEEDS_ACTION`).

## Kebutuhan yang ditangani
FR-07, FR-08, FR-20, NFR-06, NFR-07.

## Posisi dalam arsitektur
Dipanggil oleh `POST /api/lots/{id}/check` setelah sanitasi sinkron selesai.

## Kontrak
`executeCheckRunInBackground({ runId, lotId, mode, plots, issuesByPlot })`.

## Aturan dan ambang
- Hanya 1 run `RUNNING` per lot (`uq_one_running_per_lot`).
- Jika tahun web ≠ `/health` ai-service → `FAILED` dengan `YEARS_MISMATCH`.

## Dependensi
`lib/ai/client.ts`, `lib/decision/merge.ts`, `lib/db/queries/runs.ts`.

## Cara menjalankan dan menguji
`npm run smoke:e2e`.

## Test case terkait
`TC-14`, `TC-15`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `runner.ts` | Selesai |

## Langkah lanjutan
1. Tidak ada P0 tersisa.

## Keputusan terkait
[ADR-015](../../../docs/decisions/ADR-015_check_runs_dan_job.md).
