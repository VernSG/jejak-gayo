# `web/lib/ai/` — Klien AI Service & Mock Cadangan

## Tujuan
Mengirim batch kebun bersih (tanpa identitas petani) ke `ai-service` `/v1/verify`, mengecek sinkronisasi tahun `/health`, serta menyediakan mock cadangan Next.js saat `ai-service` mati dan `AI_MODE=mock` (K-08).

## Kebutuhan yang ditangani
FR-08, FR-15, NFR-06, NFR-08; Risiko `T-03`.

## Posisi dalam arsitektur
Komponen **AI Client** (C4 L3) pada API Server.

## Kontrak
- `fetchAiHealth()`, `yearsMatch(health)`, `verifyBatchWithAi({ requestId, mode, plots })` (`client.ts`)
- `runLocalMockVerify(plots)` (`mock.ts`)

## Aturan dan ambang
`AI_BATCH_SIZE=25`, `AI_TIMEOUT_MS=90000`, `DEFAULT_BUFFER_M=30`.

## Dependensi
`shared/fixtures/demo_results.json`, `web/config/rules.ts`.

## Cara menjalankan dan menguji
`npm run smoke:e2e` (menguji varian 1 mock ai-service, varian 2 fallback mock Next.js, varian 3 live tanpa ai-service).

## Test case terkait
`TC-14`..`TC-17`, `SEC-03`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `client.ts`, `mock.ts` | Selesai |

## Langkah lanjutan
1. Tidak ada P0 tersisa di klien Next.js.

## Keputusan terkait
[ADR-003](../../../docs/decisions/ADR-001_006_ringkasan.md), [ADR-013](../../../docs/decisions/ADR-013_geom_hash_dan_mock_ganda.md).
