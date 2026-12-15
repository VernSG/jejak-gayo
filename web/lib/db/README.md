# `web/lib/db/` — SQLite Native (`better-sqlite3`), Migrasi, & Kamus Data v1.1

## Tujuan
Mengelola koneksi SQLite mode WAL, migrasi `.sql` bernomor (`001_init.sql`), pemulihan `check_runs` yatim saat restart, serta query SQL terparameterisasi tanpa ORM.

## Kebutuhan yang ditangani
FR-01..FR-20, NFR-09, NFR-10, NFR-14; Risiko `S-04`.

## Posisi dalam arsitektur
Lapisan persistensi **Database** (C4 L2/L3). Hanya diimpor di kode server.

## Kontrak & Kamus Data v1.1
- `cooperatives`: tambah `code` (UNIQUE) untuk login.
- `users`: tambah `username`, `failed_pin_count`, `locked_until`, `UNIQUE(cooperative_id, username)`.
- `farmers`: tambah `name_consent` (`0`/`1`) terpisah dari `consent_status`.
- `plots`: `source IN ('CSV','GEOJSON','GPS','WALK')`, tambah `geom_hash`, `capture_meta_json`.
- `check_runs`: `id, lot_id, state ('RUNNING'|'DONE'|'FAILED'), mode, baseline_year, embedding_year, coffee_year, model_version, total, done, error_code, started_by, started_at, finished_at` + `uq_one_running_per_lot`.
- `checks`: `run_id` FK ke `check_runs`, kolom netral tahun `coffee_p_base`, `coffee_p_cur`, `thumb_base_key`, `thumb_cur_key`, `data_source` boleh NULL.
- `evidence_packages`: `run_id` FK ke `check_runs`, tambah `is_simulation`.

## Aturan dan ambang
PRAGMA `journal_mode = WAL`, `foreign_keys = ON`, `busy_timeout = 5000` diset di `connection.ts`, bukan di `001_init.sql` (K-16a).

## Dependensi
`better-sqlite3`.

## Cara menjalankan dan menguji
`npm run db:migrate` (aman dijalankan berulang kali).

## Test case terkait
`SEC-01`, `SEC-04`, `SEC-06`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `connection.ts`, `migrate.ts`, `001_init.sql`, `002_thumb_bbox.sql`, `queries/*` | Selesai |

## Langkah lanjutan
1. Tidak ada P0 tersisa.

## Keputusan terkait
[ADR-001](../../../docs/decisions/ADR-001_006_ringkasan.md), [ADR-015](../../../docs/decisions/ADR-015_check_runs_dan_job.md), [ADR-018](../../../docs/decisions/ADR-018_ekspor_impor_dan_perbaikan_prd.md).
