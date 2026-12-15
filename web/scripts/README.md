# `web/scripts/` — Skrip CLI Operasional & Smoke E2E

## Tujuan
Menyediakan skrip migrasi, seed data SINTETIS, pembangkit fixture mock berbasis `geom_hash`, warmup cache, serta pengujian smoke E2E 3 varian.

## Kebutuhan yang ditangani
FR-15, FR-19, NFR-13.

## Posisi dalam arsitektur
Dijalankan dari CLI `web/` melalui `npm run <script>`.

## Kontrak
- `migrate.ts` (`npm run db:migrate`)
- `seed.ts` (`npm run db:seed`)
- `gen-mock-fixtures.ts` (`npm run fixtures:mock`)
- `warmup.ts` (`npm run warmup`)
- `smoke-e2e.ts` (`npm run smoke:e2e`)

## Aturan dan ambang
`smoke-e2e.ts` menguji 3 varian: (1) mock via `ai-service`, (2) fallback mock Next.js saat `ai-service` mati, (3) mode `live` tanpa `ai-service` → `AI_UNAVAILABLE` (0 Hijau).

## Dependensi
`tsx`, `better-sqlite3`.

## Cara menjalankan dan menguji
```bash
npm run db:migrate
npm run db:seed
npm run smoke:e2e
```

## Test case terkait
`TC-14`, `TC-15`, `TC-21`..`TC-23`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `migrate.ts`, `seed.ts`, `gen-mock-fixtures.ts`, `smoke-e2e.ts`, `uji-penerimaan.ts`, `e2e-helpers.ts`, `warmup.ts` | Selesai |

## Langkah lanjutan
1. Jalankan `npm run warmup` saat GEE & model final aktif (`TODO(JG-AI-005)`).

## Keputusan terkait
[ADR-013](../../docs/decisions/ADR-013_geom_hash_dan_mock_ganda.md).
