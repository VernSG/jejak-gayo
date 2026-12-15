# `web/lib/validation/` — Validasi Skema Zod

## Tujuan
Memvalidasi seluruh payload JSON masuk pada Next.js API Routes agar kesalahan format ditolak dengan HTTP 422 terstruktur.

## Kebutuhan yang ditangani
NFR-09, FR-01..FR-05, FR-13, FR-16, FR-18.

## Posisi dalam arsitektur
Komponen **Schema Validator** (C4 L3) pada API Server.

## Kontrak
Ekspor `LoginSchema`, `LotCreateSchema`, `FarmerCreateSchema`, `FarmerConsentPatchSchema`, `PlotCreateSchema`, `SyncSchema`, `CheckStartSchema`, `ExportSchema`.

## Aturan dan ambang
`SyncSchema`: maksimal 20 item; `PlotCreateSchema`: wajib `lot_id` dan `declared_area_ha > 0`.

## Dependensi
`zod`.

## Cara menjalankan dan menguji
`npm run typecheck` & `npm run smoke:e2e`.

## Test case terkait
`TC-01`..`TC-07`, `SEC-01`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `schemas.ts` | Selesai |

## Langkah lanjutan
1. Tidak ada P0 tersisa.

## Keputusan terkait
[ADR-009](../../../docs/decisions/ADR-009_kebun_lapangan_ke_lot.md).
