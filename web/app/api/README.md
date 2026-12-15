# `web/app/api/` — Next.js API Route Handlers

## Tujuan
Menyediakan endpoint HTTP terautentikasi untuk manajemen lot, anggota & persetujuan, impor CSV/GeoJSON, sinkronisasi offline, pemeriksaan lot, proxy thumbnail, dan unduh paket bukti.

## Kebutuhan yang ditangani
FR-01..FR-20, NFR-08..NFR-10.

## Posisi dalam arsitektur
Kontainer **API Server** (C4 L2). Memvalidasi input via Zod (`lib/validation`), memeriksa kepemilikan `cooperative_id`, mengakses SQLite (`lib/db`), dan memicu `lib/runs/runner.ts`.

## Kontrak
Lihat spesifikasi lengkap pada [shared/contracts/openapi.yaml](../../../shared/contracts/openapi.yaml). Seluruh galat mengembalikan amplop `{ request_id, error: { code, message, details? } }`.

## Aturan dan ambang
Ukuran unggah maksimal 5 MB; sinkronisasi maksimal 20 item per permintaan; cek kepemilikan `cooperative_id` di setiap route.

## Dependensi
`next/server`, `zod`, `papaparse`, `better-sqlite3`.

## Cara menjalankan dan menguji
`npm run smoke:e2e`.

## Test case terkait
`SEC-01`..`SEC-08`, `TC-01`..`TC-33`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| 17 endpoint v1.1 | Selesai |

## Langkah lanjutan
1. Tidak ada P0 tersisa di lapisan API.

## Keputusan terkait
[ADR-008](../../../docs/decisions/ADR-008_persetujuan_dan_izin_nama.md), [ADR-015](../../../docs/decisions/ADR-015_check_runs_dan_job.md), [ADR-018](../../../docs/decisions/ADR-018_ekspor_impor_dan_perbaikan_prd.md).
