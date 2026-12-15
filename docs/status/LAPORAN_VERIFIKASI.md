# Laporan Verifikasi Setup JEJAK GAYO
Tanggal: 14 Desember 2026 · Auditor: agen mode code · Commit/working tree: `f862c7f` (branch `claude/amazing-pascal-porjrq`, working tree bersih sebelum audit; satu-satunya file baru: laporan ini)

## Kesimpulan
☐ Siap dilanjutkan  ☑ Siap dengan catatan  ☐ Belum siap

Seluruh perintah setup berjalan hijau: `npm ci`, migrasi idempoten, seed, lint, typecheck, Vitest 17/17, pytest 8/8, `/health`, dan `npm run smoke:e2e` (3 varian). Uji API langsung mengonfirmasi keputusan terkunci yang paling berisiko: dengan `COS_CHANGE_MIN` kosong tidak ada satu pun Hijau (`THRESHOLD_UNCALIBRATED`), `live` tanpa ai-service memberi 0 Hijau (`AI_UNAVAILABLE`), lalu `YEARS_MISMATCH`, run ganda 409, pemulihan run yatim, lockout 423, pencabutan persetujuan, isolasi koperasi, dan ekspor 6 desimal dengan SHA-256 yang cocok. **Tidak ada temuan Critical.** Ada 6 temuan Major dan 18 Minor. Di kode: backoff sinkron offline belum ada, ambang WALK/4 ha di-hardcode di UI lapangan, dan ai-service memuat model tanpa cek hash bila `MODEL_SHA256` kosong. Di dokumen lomba v1.1 masih tersisa banyak isi v1.0 (DDL lama dengan `DRAW`/`coffee_p2025`/PRAGMA, `decision.py`, tabel lampu 8 aturan, label mock lama). Bagian yang butuh GEE, model terlatih, dan ponsel nyata belum bisa diuji.

## Rekap
| Kelompok | PASS | PARTIAL | FAIL | TIDAK BISA DIUJI |
| --- | --- | --- | --- | --- |
| V1 Struktur repo | 2 | 2 | 0 | 0 |
| V2 Setup & perintah | 8 | 2 | 0 | 0 |
| V3 Ujung ke ujung (mock) | 4 | 0 | 0 | 0 |
| V4 Skema basis data | 5 | 0 | 0 | 0 |
| V5 Kontrak API | 4 | 2 | 0 | 0 |
| V6 Keputusan K-01–K-18 | 11 | 4 | 0 | 1 |
| V7 Sanitizer | 2 | 1 | 0 | 0 |
| V8 Lampu & pesan | 2 | 2 | 0 | 0 |
| V9 Offline | 1 | 1 | 1 | 1 |
| V10 Keamanan & privasi | 6 | 2 | 0 | 0 |
| V11 Dokumentasi modular | 5 | 2 | 1 | 0 |
| V12 Dokumen lomba v1.1 | 2 | 2 | 2 | 0 |
| V13 Integritas data | 3 | 0 | 0 | 0 |
| **Total** | **55** | **20** | **4** | **2** |

## Temuan rinci
| ID | Item | Status | Bukti (perintah/keluaran atau file:baris) | Severity | Rekomendasi perbaikan |
| --- | --- | --- | --- | --- | --- |
| V1-01 | Folder & file wajib (`docs/*`, `shared/*`, `web/*`, `ai-service/*`) | PASS | `find . -type f` (lihat log): `docs/{README.md,source,lomba,decisions,features,runbook,traceability/RTM.md,status/BACKLOG.md,status/STATUS_MODUL.md}`, `shared/contracts/{openapi.yaml,reason-codes.md}`, `shared/fixtures/demo_results.json`, seluruh modul `web/lib/*`, `ai-service/app/*` ada | — | — |
| V1-02 | `docs/source/` tidak diubah | PASS | `sha256sum`: ke-10 file `docs/source/*` identik byte-per-byte dengan file asli di root (mis. `09_PRD…md` src=root=`5a17487667ac…`); `git log -- docs/source` hanya 1 commit (penambahan) | — | — |
| V1-03 | Kelengkapan & kerapian sumber | PARTIAL | `Format Proposal Peserta Hackathon Deeptech.docx` ada di root tetapi tidak disalin ke `docs/source/`; 11 file asli juga tetap ada di root (duplikat) | Minor | Salin template ke `docs/source/`; putuskan apakah salinan di root dihapus (cukup satu lokasi kanonik). |
| V1-04 | Artefak build ikut di-commit | PARTIAL | `git ls-files` → `web/tsconfig.tsbuildinfo`; file ini berubah setelah `npm run typecheck` (`git status`: ` M web/tsconfig.tsbuildinfo`; dikembalikan auditor) | Minor | Hapus dari repo dan tambahkan `*.tsbuildinfo` ke `.gitignore`. |
| V2-01 | `npm ci` | PASS | exit 0 (Node v22.23.5, npm 10.9.9) | — | — |
| V2-02 | `npm run db:migrate` 2× idempoten | PASS | Dua kali exit 0, keluaran sama `[ { version: 1, applied_at: '2026-12-14 19:49:21' } ]` (DB sementara) | — | — |
| V2-03 | `npm run db:seed` | PASS | exit 0 `Seed SINTETIS selesai untuk koperasi KOP-DEV (lot LOT-DEV-2026).` | — | — |
| V2-04 | `npm run lint`, `npm run typecheck` | PASS | keduanya exit 0 tanpa keluaran (`eslint . --max-warnings 0`, `tsc --noEmit`) | — | — |
| V2-05 | `npm test` | PASS | `Test Files 4 passed (4) · Tests 17 passed (17)` | — | — |
| V2-06 | venv + `pip install -r requirements.txt` + `pytest` | PASS | pip exit 0 (Python 3.13.18); `8 passed, 1 warning in 0.89s` | — | — |
| V2-07 | `uvicorn app.main:app` + `curl /health` | PASS | HTTP 200 `{"status":"ok","gee":"error","model":"missing",…,"years":{"baseline":2020,"embedding":2025,"coffee":2024}}` | — | — |
| V2-08 | Versi dependensi tersemat | PARTIAL | `requirements.txt` seluruhnya `==` (PASS). `web/package.json` memakai rentang caret (`"@turf/turf": "^7.2.0"`, `"better-sqlite3": "^11.7.0"`, dst.); hanya `next`/`eslint-config-next` yang eksak. Reproduksibilitas bergantung pada `package-lock.json` | Minor | Sematkan versi eksak (`--save-exact`) atau tetapkan kebijakan wajib `npm ci`. |
| V2-09 | `serverExternalPackages` untuk `better-sqlite3` | PASS | `web/next.config.mjs:3` `serverExternalPackages: ['better-sqlite3', 'pdfkit']` | — | — |
| V2-10 | Kebersihan skrip smoke | PARTIAL | `web/scripts/smoke-e2e.ts:88-89` hanya mengenali venv Windows (`.venv/Scripts/python.exe`), di Linux/macOS jatuh ke `python` di PATH. Setelah lulus, proses `next-server` yatim tetap hidup (PID 1355/1366, dihentikan auditor) karena `killProc` hanya mengirim SIGTERM ke `npx` (`:27-40`), dan file `web/data/evidence/pkg_*.{geojson,pdf}` tertinggal | Minor | Kenali juga `.venv/bin/python`; hentikan pohon proses (`detached` + `process.kill(-pid)`); arahkan `EVIDENCE_DIR` smoke ke folder sementara. |
| V3-01 | `smoke:e2e` lulus & memeriksa rantai penuh | PASS | exit 0, `SEMUA 3 VARIAN SMOKE E2E LULUS!`. Skrip memeriksa login→lot→impor (6)→cek 202→polling DONE→Hijau `STABLE_SHADE_COFFEE`, Merah `COVER_CHANGE_POST2020`, Kuning `LOW_CONFIDENCE`/`CONSENT_MISSING`/`GEOM_LATLON_SWAPPED`/`GEOM_POLYGON_REQUIRED`→compare 200→ekspor 201→SHA-256 dihitung ulang cocok→`"simulation":true` (`smoke-e2e.ts:193-243`) | — | Catatan: Hijau hanya muncul karena smoke menyuntikkan `COS_CHANGE_MIN: '0.85'` (`:124`). |
| V3-02 | ai-service mati + `AI_MODE=mock` → mock cadangan Next.js | PASS | Varian 2 lulus (`smoke-e2e.ts:246-254`); jalur kode `web/lib/ai/client.ts` (fallback `runLocalMockVerify` pada galat/koneksi). Label berasal dari `run.mode` → `AiModeBadge` "MODE SIMULASI — DATA CONTOH" (`web/components/AiModeBadge.tsx:12-14`); PDF memuat watermark `MODE SIMULASI — DATA CONTOH (BUKAN HASIL SATELIT / MODEL NYATA)` (`pdftotext`) | — | Tambahkan asersi `data_source === 'MOCK'` di varian 2. |
| V3-03 | ai-service mati + `AI_MODE=live` → semua Kuning `AI_UNAVAILABLE`, 0 Hijau | PASS | Varian 3 lulus (`smoke-e2e.ts:258-263`: `filter(GREEN).length === 0`, Hijau/Merah → `AI_UNAVAILABLE`) | — | — |
| V3-04 | Label CACHE vs MOCK berbeda di UI | PASS | `AiModeBadge.tsx:12-14`: mock → "MODE SIMULASI — DATA CONTOH", cache → "MODE DEMO — DATA TERSIMPAN", dengan warna berbeda | — | — |
| V4-01 | Tanpa PRAGMA di migrasi; WAL & FK di `connection.ts` | PASS | `grep PRAGMA 001_init.sql` → hanya komentar baris 2-3; `connection.ts:19-21` set `journal_mode=WAL`, `foreign_keys=ON`, `busy_timeout`; `pragma journal_mode` = `wal` | — | — |
| V4-02 | Kolom baru | PASS | `PRAGMA table_info` (DB hasil migrasi): `cooperatives.code`, `users.username/failed_pin_count/locked_until`, `farmers.name_consent`, `plots.geom_hash/capture_meta_json`, `checks.coffee_p_base/coffee_p_cur/thumb_base_key/thumb_cur_key`, `evidence_packages.is_simulation` = true semua | — | — |
| V4-03 | `plots.source` berisi `WALK`, tanpa `DRAW` | PASS | `001_init.sql:50` `CHECK (source IN ('CSV','GEOJSON','GPS','WALK'))`; uji regex atas `sqlite_master`: WALK=true, DRAW=false | — | — |
| V4-04 | `check_runs` + partial unique index | PASS | `001_init.sql:100-101`; insert RUNNING kedua untuk lot sama → `UNIQUE constraint failed: check_runs.lot_id` | — | — |
| V4-05 | Tanpa ORM; query berparameter | PASS | Tidak ada prisma/drizzle/sequelize/typeorm/knex di `package.json`; `grep '${'` di `web/lib/db/queries/` hanya untuk pembuatan ID (`frm_${uuid}` dst.), tidak ada penggabungan nilai ke SQL | — | — |
| V5-01 | Path OpenAPI ↔ handler | PASS | 17 path web di `openapi.yaml:131-247` ↔ 17 `route.ts` di `web/app/api`; 4 path ai-service (`/v1/verify`, `/v1/thumbs/{key}`, `/v1/warmup`, `/health`) ↔ `ai-service/app/main.py:46,65,225,234`; tidak ada yang yatim | — | — |
| V5-02 | Endpoint baru tersedia | PASS | auth login/logout/me (200), `GET /api/lots`, farmers GET/POST, `PATCH …/consent`, `GET /api/field/bootstrap` (200), proxy thumb, `GET /api/evidence/{packageId}/{kind}` (200 untuk pemilik) | — | — |
| V5-03 | `PlotCreate.lot_id` wajib; `VerifyResult` tanpa `light`/`reason_code`; `geom_hash` regex | PASS | `openapi.yaml:59` required berisi `lot_id`; sync tanpa `lot_id` → 422 `items.0.payload.lot_id Required`; `VerifyResult` (`:90-119`) tanpa light/reason; `pattern: "^[a-f0-9]{64}$"` (`:86,95`), runtime `geom_hash:"XYZ"` → 422 `string_pattern_mismatch` | — | — |
| V5-04 | `ErrorResponse` + `request_id`; 400 vs 422 (web) | PASS | `POST /api/lots` body `{bad` → 400 `BAD_JSON` + `request_id`; `{"lot_code":""}` → 422 `VALIDATION_ERROR` + `details[]`; sama untuk `/api/sync` dan `/consent` | — | — |
| V5-05 | Format galat ai-service | PARTIAL | ai-service memakai `{"detail":…}` FastAPI tanpa `request_id` (`security.py:12`, `main.py`); JSON rusak → **422** `json_invalid` (bukan 400) | Minor | Tambahkan exception handler: `RequestValidationError` dipetakan ke 400/422 sesuai jenisnya, dan bentuk `ErrorResponse` dengan `request_id`. |
| V5-06 | Kelengkapan deskripsi OpenAPI web | PARTIAL | Path web hanya mendeklarasikan respons sukses (mis. `openapi.yaml:230-247`); `{which}` tidak dibatasi enum, padahal handler hanya menerima `base`/`current` (`thumb/[which]/route.ts:16`; `cur` → 400) | Minor | Deklarasikan 400/401/403/404/409/422/423 dengan `ErrorResponse` serta enum `which`. |
| V6-K01 | Tahun terkonfigurasi, fitur netral tahun, teks peringatan | PASS | `grep coffee_p20\|p2025` di kode → 0 hasil; tahun dari env (`config/rules.ts:21-25`, `ai-service/app/settings.py:26-28`); UI `app/lots/[id]/page.tsx:213` "(pembukaan setelah {embedding} tidak terdeteksi)"; PDF `lib/export/pdf.ts:117` + `pdftotext`: "Pembukaan lahan setelah tahun data terakhir (2025) tidak terdeteksi." | — | — |
| V6-K02 | Cabut persetujuan & impor tidak menurunkan status | PASS | `PATCH /api/farmers/frm_dev_02/consent {REVOKED}` → 200 `deleted_plots:1`; DB: status `REVOKED`, sisa kebun 0; `audit_log`: `CONSENT_CHANGE {from:GRANTED,to:REVOKED}` + `DELETE {reason:CONSENT_REVOKED, plot_ids:[…]}` tanpa koordinat. Impor CSV `persetujuan=BELUM` untuk petani GRANTED → `CONSENT_CONFLICT … tetap GRANTED`, status tetap `GRANTED` | — | — |
| V6-K03 | `lot_id` wajib saat sinkron; bootstrap hanya koperasi sendiri | PASS | Sinkron tanpa `lot_id` → 422; `GET /api/field/bootstrap` → keys `fetched_at,lots,farmers`, tidak memuat `lot_lain_01` (lot KOP-LAIN) | — | — |
| V6-K04 | WALK: `watchPosition`, ambang dari `rules.ts`; tanpa `leaflet-draw` | PARTIAL | `watchPosition` ada (`app/lapangan/page.tsx:166`), Wake Lock ada, `leaflet-draw` tidak ada di `package.json`/lock. **Tetapi** ambang di-hardcode: `page.tsx:169` `if (acc > 20)`, `:175` `< 5`, `:46` `areaNum >= 4` (tidak membaca `RULES.walk.*` / `RULES.eudr.polygonRequiredHa`) | Major | Kirim ambang WALK & 4 ha ke klien (mis. lewat respons `/api/field/bootstrap` atau `NEXT_PUBLIC_*` yang dibaca `rules.ts`), lalu hapus literal dari halaman. |
| V6-K05 | Thumbnail Sentinel-2 + masker awan, parameter di `config.yaml` | PARTIAL | `ai-service/config.yaml` memuat `COPERNICUS/S2_SR_HARMONIZED`, `GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`, `cs_cdf`, bands B4/B3/B2; `app/thumbs.py:13-22` masih stub (`return None, None`, `TODO(JG-AI-003)`). Thumbnail mock tidak punya PNG → `GET /api/plots/{id}/thumb/base` 404 untuk pemilik | Minor | Selesaikan `JG-AI-003`; selama itu, UI sebaiknya menampilkan placeholder "visual belum tersedia". |
| V6-K05L | Komposit S2 nyata dari GEE | TIDAK BISA DIUJI | Butuh Service Account GEE | — | Lihat bagian "Tidak bisa diuji". |
| V6-K06 | Label CACHE/MOCK + penanda simulasi | PASS | Lihat V3-04; GeoJSON ekspor `"simulation":true` (`lib/export/geojson.ts:60`), `evidence_packages.is_simulation=1`, watermark PDF (`pdf.ts:31`) | — | — |
| V6-K07/K08 | `geom_hash` hanya di web; vektor uji; ai-service memakai `geom_hash`; fixture di `shared/` | PASS | `tests/geo.test.ts` "matches geom_hash test vectors" lulus; ai-service tidak menghitung `geom_hash` (hashlib hanya untuk kunci cache/thumb di `cache.py:15,20` dan hash model); kunci cache/thumb/mock memakai `p.geom_hash` (`main.py`); `shared/fixtures/demo_results.json` dikunci `by_geom_hash` (4 entri, `_warning: DATA SIMULASI SINTETIS…`) dan dibaca kedua mock (`web/lib/ai/mock.ts`) | — | — |
| V6-K09/10/11 | Lampu hanya di `merge.ts`; ambang hanya di `rules.ts`; fail-safe; `YEARS_MISMATCH` | PARTIAL | Lampu hanya diputuskan di `lib/decision/merge.ts` (tidak ada `decision.py` di ai-service). Run nyata dengan `COS_CHANGE_MIN` kosong → `green count: 0`, kebun kopi stabil `YELLOW/THRESHOLD_UNCALIBRATED`. Uji runner dengan `EMBEDDING_YEAR=2024` → `{"state":"FAILED","error_code":"YEARS_MISMATCH"}`. Kekurangan: ambang di luar `rules.ts` (lihat V6-K04), dan run `FAILED` (`YEARS_MISMATCH`/`SERVER_RESTARTED`) tidak ditampilkan di UI (`app/lots/[id]/page.tsx` tidak merender `error_code`; tidak ada pesan di `messages.id.ts`) | Major | Perbaiki V6-K04; tampilkan banner run gagal dengan kalimat Indonesia untuk `YEARS_MISMATCH`, `SERVER_RESTARTED`, dan `INTERNAL_RUN_ERROR`. |
| V6-K12 | Run ganda 409; run yatim FAILED; transisi status lot | PASS | POST check kedua → 409 `RUN_IN_PROGRESS`; DB dengan run RUNNING + lot CHECKING lalu `db()` dibuka ulang → `{"state":"FAILED","error_code":"SERVER_RESTARTED"}`, lot `DRAFT`; `check/route.ts:113` set `CHECKING`, setelah run `NEEDS_ACTION`, impor kebun baru → `DRAFT` (`queries/plots.ts:131-133`) | — | — |
| V6-K13 | Koordinat Gayo tertukar → `GEOM_LATLON_SWAPPED` | PASS | Vitest "GEOM_LATLON_SWAPPED untuk koordinat Gayo tertukar" (juga memastikan tidak ada `GEOM_LATLON_RANGE`); smoke `SMK-SWAP` & seed `KBN-SWAP-01` → `GEOM_LATLON_SWAPPED` | — | — |
| V6-K14 | 5 PIN salah → 423; PIN di-hash; sesi habis → antrean utuh | PASS | Percobaan 1-4 → 401 `INVALID_CREDENTIALS`, ke-5 & 6 → 423 `ACCOUNT_LOCKED`, PIN benar saat terkunci → 423; `pin_hash` = `$2a$10$…` (bcrypt); `lib/offline/sync.ts:43` return `AUTH_REQUIRED` sebelum `removeQueueItems` (`:67`) | — | Bagian antrean hanya terbukti lewat kode (lihat V9-03). |
| V6-K15 | Ekspor tipe geometri, 6 desimal, `PLOT_CODE_EXISTS`, MultiPolygon `-n` | PASS | Ekspor: tipe `Point`+`Polygon` dipertahankan; semua angka koordinat tepat 6 desimal, tanpa bilangan bulat; impor ulang → `PLOT_CODE_EXISTS`; impor MultiPolygon `MP` → `MP-1`, `MP-2` | — | — |
| V6-K16 | Empat perbaikan bug PRD | PASS | (a) tanpa PRAGMA di migrasi (V4-01); (b) sinkron dua item `plot_code` sama → `accepted:[…]`, `failed:[{code:PLOT_CODE_EXISTS}]` (bukan exception); (c) `serializeGeometry6` mempertahankan nol belakang (`tests/geo.test.ts`, K-16c); (d) properti hilang → `NaN`/`NO_DATA_YEAR` (`test_build_vector_missing_coffee_is_nan_not_keyerror`, `…_embedding_raises_no_data_year`) | — | — |
| V6-K17 | Start tanpa model; live 503; hash beda → start gagal | PARTIAL | `/health` `model:"missing"`; `/v1/verify` live → 503 `MODEL_NOT_LOADED`; file model palsu + hash beda → `RuntimeError: MODEL_HASH_MISMATCH … Application startup failed`. **Celah:** `model.py:16` `if expected_sha256 and …` → bila `MODEL_SHA256` kosong, model tetap dimuat **tanpa verifikasi** (uji: artefak joblib palsu dengan years cocok → `/health` `"model":"loaded","model_version":"unverified"`) | Major | Bila file model ada dan `MODEL_SHA256` kosong, tolak start (`MODEL_HASH_MISSING`). Tambah tes pytest-nya. |
| V6-K18 | Service Worker native & sesi HMAC | PASS | `web/public/sw.js` ada, tanpa `next-pwa`/`@serwist`; cookie palsu `jg_session=forged.sig` → 401 | — | — |
| V7-01 | Setiap kode sanitizer punya implementasi & tes lulus | PASS | `lib/sanitizer/codes.ts:3-21` (17 kode, termasuk `GEOM_LATLON_SWAPPED`); `tests/sanitizer.test.ts` mengasersi ke-17 kode (baris 29-269), 12 tes lulus | — | — |
| V7-02 | Urutan evaluasi | PASS | `lib/sanitizer/index.ts:66-122`: parse/tipe → SWAPPED→RANGE→OUT_OF_DISTRICT (`rules.ts:113-171`) → presisi → cincin/self-intersect → luas → GPS → persetujuan; relasi antarkebun (overlap, titik-dalam-poligon, titik ganda) sesudahnya; selaras ADR-016 | — | — |
| V7-03 | Cakupan tes per varian | PARTIAL | Belum ada tes untuk: `GEOM_PRECISION` severity WARNING (GeoJSON), `GEOM_RING_INVALID` karena cincin tidak tertutup / < 4 titik (hanya kasus berlubang), `GEOM_OUT_OF_DISTRICT` untuk poligon, pemecahan MultiPolygon saat impor (hanya terbukti di uji API) | Minor | Tambah tes varian tersebut. |
| V8-01 | Urutan 11 aturan `merge.ts` = tabel v1.1 | PASS | `merge.ts` aturan 1-11 identik urutannya dengan `shared/contracts/reason-codes.md` (Keputusan #2-#11) dan ADR-014; tes `evaluates all 11 rules in order` lulus | — | Tabel 11 aturan belum ada di dokumen lomba (V12-03). |
| V8-02 | Tes batas 0,79 vs 0,80; cosine tepat di ambang | PARTIAL | Tes hanya memakai 0,79 (`tests/decision.test.ts`); 0,80 dan `cos_sim == COS_CHANGE_MIN` tidak dites. Perilaku runtime benar (uji tsx): 0,80 → GREEN, cos 0,85 = ambang → GREEN, 0,8499 → `CHANGE_DETECTED` | Minor | Tambahkan ketiga kasus batas ke `decision.test.ts`. |
| V8-03 | Setiap `reason_code` (termasuk semua `GEOM_*`) punya kalimat + tes | PASS | `messages.id.ts` berisi 27 kunci (17 sanitizer + 10 keputusan); tes "has Indonesian message for every sanitizer code and decision reason_code" lulus | — | — |
| V8-04 | Pesan untuk kode galat run | PARTIAL | `YEARS_MISMATCH`, `SERVER_RESTARTED`, `INTERNAL_RUN_ERROR`, `RUN_IN_PROGRESS` tidak punya kalimat di `messages.id.ts` | Minor | Tambahkan bersama perbaikan V6-K09/10/11. |
| V9-01 | IndexedDB, `client_uuid`, 20/batch, hapus setelah accepted/duplicates, ulang → duplicates, 401 → `AUTH_REQUIRED` | PASS | `lib/offline/queue.ts:44` store `queue` keyPath `client_uuid` (lib `idb`, tidak ada `localStorage`); `sync.ts:27` `i += 20`; server `schemas.ts:53` `.max(20)` (21 item → 422); `sync.ts:67` hanya menghapus `accepted`+`duplicates`; kirim ulang → `duplicates:[uuid]`; `sync.ts:43` 401 → `AUTH_REQUIRED` | — | — |
| V9-02 | Backoff 5→10→20 s, maks 5 menit | FAIL | Tidak ada implementasi backoff (`grep backoff\|300000` → 0). Sinkron hanya dipicu event `online` dan `setInterval(…, 60_000)` (`app/lapangan/page.tsx:100-110`); kegagalan jaringan tidak dijadwalkan ulang | Major | Implementasikan backoff eksponensial 5→10→20 s… dibatasi 300 s, reset setelah sukses, lalu catat di `lib/offline/README.md`. |
| V9-03 | Tes otomatis modul offline | PARTIAL | Tidak ada tes untuk `lib/offline/*` (hanya 4 file tes: decision, export, geo, sanitizer) | Minor | Tambah tes Vitest dengan `fake-indexeddb` + mock `fetch` (401 → antrean utuh, accepted/duplicates dihapus, failed ditandai). |
| V9-04 | Perilaku offline nyata di ponsel (SW, IndexedDB, GPS/WALK) | TIDAK BISA DIUJI | Butuh peramban ponsel + HTTPS + GPS | — | Lihat bagian "Tidak bisa diuji". |
| V10-SEC01 | `' OR 1=1 --` tersimpan sebagai teks | PASS | `POST /api/lots {lot_code:"' OR 1=1 --"}` → 201; list lot memuat literal; DB `lot_code = "' OR 1=1 --"`; jumlah lot tetap 2 | — | — |
| V10-SEC02 | Akses lintas koperasi → 403 | PARTIAL | KOP-LAIN → `GET /api/lots/lot_dev_demo` 403, poll run 403, unduh evidence geojson/pdf 403, cek lot lain 403. **Tetapi** thumbnail & compare kebun koperasi lain → **404** `PLOT_NOT_FOUND` (`thumb/[which]/route.ts:23`, `compare/route.ts:21`); data tidak bocor, hanya status tidak sesuai spesifikasi. Cabut persetujuan petani koperasi lain → 404 | Minor | Bedakan "tidak ada" (404) dan "milik koperasi lain" (403) seperti pada route lot, atau tetapkan 404 sebagai kebijakan di ADR/OpenAPI. |
| V10-SEC03 | Payload `/v1/verify` tanpa nama/kode anggota/desa | PASS | Payload hanya `plot_id, geom_hash, input_mode, geometry, buffer_m` (`lib/runs/runner.ts:107-113`) + `request_id, mode, years` (`lib/ai/client.ts:270-275`). Bukti dari kode; payload tidak direkam lewat proxy | — | — |
| V10-SEC05 | Log membulatkan koordinat ke `LOG_COORD_PRECISION` | PARTIAL | Tidak ada log berisi koordinat (`console.*` hanya `runner.ts:191`), jadi tidak ada kebocoran. Namun helper `roundCoordLog` (`lib/api-utils.ts:41`) tidak dipakai di mana pun dan default `3`-nya tidak membaca `RULES.logging.coordPrecision`; ai-service tidak punya konfigurasi log terkait | Minor | Pakai `RULES.logging.coordPrecision` di helper dan gunakan untuk setiap log lokasi ke depan. |
| V10-SEC06 | Ekspor tercatat di `audit_log` | PASS | `audit_log`: `EXPORT evidence_package pkg_… {"lot_id":…,"run_id":…,"included":11,"excluded":1,"is_simulation":true}` | — | — |
| V10-SEC07 | `.gitignore` & tidak ada rahasia di pohon kerja | PASS | `.gitignore` memuat `.env`, `.env.*`, `ai-service/secrets/*`, `*.db`, `ai-service/cache/*`, `web/data/evidence/*`; `git ls-files` tidak memuat `.env`/`*.db`/kunci (hanya README & `.gitkeep`) | — | — |
| V10-KEY | `/v1/verify` tanpa `X-Internal-Key` → 401 | PASS | `curl` → 401 `{"detail":{"code":"UNAUTHORIZED",…}}`; pytest `test_verify_requires_internal_key` | — | — |
| V10-COOKIE | Cookie sesi httpOnly, sameSite=lax | PASS | `Set-Cookie: jg_session=…; Path=/; Max-Age=43200; HttpOnly; SameSite=lax` (`app/api/auth/login/route.ts:112-113`) | — | — |
| V11-01 | README modul dengan semua bagian template | PARTIAL | 22 README modul memuat 11 bagian (Tujuan … Keputusan terkait). Tanpa template: `shared/README.md` (0 bagian), `ai-service/cache/README.md`, `ai-service/secrets/README.md`, `ai-service/models/README.md` (hanya "Format Artefak"), `ai-service/training/labels/README.md`, `ai-service/training/experiments/README.md`, `docs/decisions/README.md` (indeks) | Minor | Lengkapi minimal `shared/README.md` (modul kontrak lintas layanan); folder data boleh tetap ringkas bila dinyatakan pengecualian. |
| V11-02 | `docs/features/F0–F6` lengkap + Gherkin | PASS | Ketujuh file memuat 11 bagian yang sama, masing-masing 1 blok ```mermaid``` dan 1 blok ```gherkin``` (1 skenario per fitur) | — | Tambah skenario negatif per fitur. |
| V11-03 | Diagram mermaid valid | FAIL | `mermaid.parse` (mermaid@11 + jsdom): F0, F3, F4, F5, F6 OK; **F1** `Parse error on line 8: …cates; tandai failed`, **F2** `Parse error on line 7: … tidak dikirim ke AI`. Penyebab: `;` di teks pesan sequenceDiagram dibaca sebagai pemisah pernyataan | Minor | Ganti `;` dengan `,` atau `#59;` di `F1_Smart_Dual_Input.md` dan `F2_Auto_Sanitizer.md`. |
| V11-04 | ADR-007+ format lengkap | PASS | ADR-007…ADR-019 memuat Status, Konteks, Keputusan, Alasan, Alternatif, Konsekuensi | — | Catatan Minor: ADR tidak menyebut ID K-xx secara eksplisit (`grep K-[0-9]{2} docs/decisions` → 0), sehingga ketertelusuran K→ADR harus disimpulkan. |
| V11-05 | Runbook setup Windows/macOS/Linux | PASS | `docs/runbook/setup-lokal.md:1,9-11,18,27,47,56` | — | — |
| V11-06 | Konsistensi `TODO(JG-…)` ↔ BACKLOG | PASS | 13 ID di kode = 13 ID di `BACKLOG.md`; tidak ada TODO tanpa ID (selain sampel hook `.git`) | — | Lihat bagian Konsistensi. |
| V11-07 | BACKLOG P0 memuat item wajib | PASS | P0: `JG-SEED-001` (koordinat demo), `JG-GEO-001` (boundary resmi), `JG-AI-001` (Service Account), `JG-AI-002` (tahun & band dataset), `JG-TRN-001` (sampel berlabel), `JG-TRN-004` (model + `MODEL_SHA256`), `JG-DEC-001` + `JG-TRN-002` (kalibrasi `COS_CHANGE_MIN`), `JG-AI-005` (warmup cache) | — | — |
| V11-08 | Akurasi `STATUS_MODUL.md` | PARTIAL | Menyatakan "Offline & Mode WALK — Selesai", padahal backoff belum ada (V9-02) dan ambang WALK di-hardcode (V6-K04); "Visual" bergantung pada stub thumbs | Minor | Perbarui status menjadi "Sebagian" plus tautan ke ID backlog baru. |
| V12-01 | Berkas lomba v1.1 & CHANGELOG & riwayat revisi | PASS | `docs/lomba/`: 03, 04, 05 (`.md`+`.docx`), 09 `.md`, `CHANGELOG_dokumen.md`; baris `v1.1` ada di riwayat revisi 03:32, 04:32, 05:32, 09:28 | — | — |
| V12-02 | Sisa istilah lama | FAIL | `coffee_p2025`: 03 (3×: `:427,:587,:866`), 09 (4×: `:736,:854,:1000,:1198`); `'DRAW'`: 03 `:375,:519`, 09 `:680,:827`; `leaflet-draw`: 09 (1×); "Gambar batas kebun": 09 `:562`; label mock lama "MODE DEMO — DATA TERSIMPAN" untuk mock: 09 `:1248,:1258`, 04 `:312` ("bila bukan live"); `decision.py`: 09 `:1226,:1334,:1419,:1540`, 04 `:205`; "gambar poligon": 09 `:1539` | Major | Revisi ulang bagian terkait agar sesuai K-01/K-04/K-06/K-09 (lihat "Selisih dokumen lomba ↔ kode"), lalu regenerasi `.docx`. |
| V12-03 | Isi dokumen lomba cocok dengan kode | FAIL | 09 §8.1 DDL masih v1.0: `PRAGMA foreign_keys/journal_mode` di dalam DDL, tanpa `check_runs`, tanpa `name_consent`/`geom_hash`/`username`/`is_simulation`; §8.2 tabel sanitizer tanpa baris `GEOM_LATLON_SWAPPED`, `GEOM_TYPE_UNSUPPORTED` "bukan Point/Polygon/MultiPolygon"; §9.4 tabel lampu 8 aturan (tanpa `AI_NO_DATA`, `AI_GEOMETRY_INVALID`, `THRESHOLD_UNCALIBRATED`); §9.2 thumbnail via `embedding(year).getThumbURL` (bukan S2); §9.2 mock membaca fixture "berdasarkan `plot_id`" (kode: `geom_hash`); §9.5 "kebun < 4 ha sebagai Point, ≥ 4 ha sebagai Polygon" (K-15: tipe tersimpan dipertahankan); 03 kamus data `source … 'DRAW'`. Tidak ada dokumen lomba yang memuat tabel 11 aturan | Major | Salin DDL `001_init.sql`, tabel `reason-codes.md`, dan `openapi.yaml` v1.1 ke 03/09; perbarui §9.2–9.5. |
| V12-04 | Kasus tertukar & jadwal beku | PASS | 05 TC-10 (`:311`) mengharapkan `GEOM_LATLON_SWAPPED`, tanpa ekspektasi `GEOM_OUT_OF_DISTRICT` untuk kasus tertukar; jadwal beku kode selaras: 03 `:891` "31 Des 2026 siang" = 09 `:1544` "Hari 3 — 31 Des · Siang" | — | — |
| V12-05 | Nomor sitasi mengikuti File 02 | PARTIAL | [1]–[18] tetap. Sitasi baru `[19]`, `[20]` (Sentinel-2, Cloud Score+) dipakai di 09 `:134`, tercatat di `CHANGELOG_dokumen.md:33-34` (K-05/ADR-011), tetapi belum ditambahkan ke Lampiran Referensi 09 (berakhir di [18]) maupun File 02 | Minor | Tambahkan [19], [20] ke lampiran 09 dan ke File 02 (versi berikutnya). |
| V12-06 | Kehilangan isi saat revisi 03 | PARTIAL | Checklist runbook demo di 03 v1.1 (`:889-892`) menggabungkan 5 baris v1.0 jadi 2; baris "T−2 jam: Jalankan TC P0 dari File 05; cek /health (gee=ok, model=loaded)" dan "T−1 jam: Uji mode cache dengan Wi-Fi dimatikan; siapkan laptop cadangan dan rekaman layar" hilang (jumlah placeholder 03: 16 → 13) | Minor | Pulihkan baris T−2 jam dan T−1 jam. |
| V13-01 | Placeholder `[Isi …]` tidak diganti angka | PASS | Jumlah `[Isi`: 04 41→41, 05 180→190 (bertambah karena TC baru), 09 11→11, 03 16→13 (karena baris digabung, lihat V12-06, bukan diisi angka); `[Isi saat uji]` di 05 tetap kosong | — | — |
| V13-02 | Tidak ada angka akurasi/harga/hasil uji karangan | PASS | Token persen/Rp/sitasi baru di 03/04/05 v1.1 dibanding sumber hanya lebar kolom CSS (`width: 13%/26%/32%/65%`); 05 tanpa token baru; fixture berlabel `_warning: DATA SIMULASI SINTETIS…` | — | — |
| V13-03 | Seed/fixture/boundary berlabel | PASS | Seed: koperasi "Koperasi Sintetis Gayo (DEV)", petani `SINTETIS-0x`; fixture `model_version: mock_simulasi_v1.1`; boundary `…DEV_PLACEHOLDER.geojson` `_warning: "BUKAN UNTUK DEMO RESMI ATAU PRODUKSI…"` | — | — |

## Pemblokir (Critical)
**Tidak ada temuan Critical.** Tidak ditemukan jalur Hijau palsu (fail-safe `THRESHOLD_UNCALIBRATED` dan `AI_UNAVAILABLE` terbukti saat runtime), tidak ada kebocoran identitas petani ke ai-service, dan demo mode simulasi berjalan.

Temuan Major berikut sebaiknya diselesaikan sebelum fase berikutnya, berurutan menurut risikonya:
1. **V6-K17. Model dimuat tanpa verifikasi hash bila `MODEL_SHA256` kosong.** Di `ai-service/app/model.py:16`, ganti syarat `if expected_sha256 and …` menjadi: bila file ada dan `expected_sha256` kosong, `raise RuntimeError("MODEL_HASH_MISSING")`. Tambah tes pytest. Ini yang paling dekat ke risiko Hijau palsu saat mode live aktif.
2. **V9-02. Backoff sinkron offline belum ada.** Di `web/app/lapangan/page.tsx` (atau `lib/offline/sync.ts`), jadwalkan ulang setelah `NETWORK_ERROR` dengan jeda 5→10→20→… s, maks 300 s, dan reset saat sukses. Tambah tes (V9-03).
3. **V6-K04 + V6-K09/10/11. Ambang di luar `rules.ts`.** Kirim `walk.maxAccuracyM`, `walk.minStepM`, `walk.minPoints`, dan `eudr.polygonRequiredHa` ke klien (mis. tambah `rules` di respons `/api/field/bootstrap` agar tersedia offline), lalu ganti literal di `page.tsx:46,169,175`. Tampilkan juga banner run `FAILED` dengan pesan untuk `YEARS_MISMATCH`/`SERVER_RESTARTED`/`INTERNAL_RUN_ERROR`.
4. **V12-02 + V12-03. Dokumen lomba v1.1 masih memuat isi v1.0.** Di `09_…_v1.1.md`, ganti §8.1 dengan `web/lib/db/migrations/001_init.sql` (tanpa PRAGMA), §8.2 dengan tabel sanitizer 17 kode + `GEOM_LATLON_SWAPPED`, §8.3 dengan `shared/contracts/openapi.yaml`, dan §9.2/§9.4 dengan tabel 11 aturan dari `reason-codes.md` (hapus cuplikan `decision.py`). Perbaiki label mock, thumbnail S2, aturan ekspor tipe geometri, dan sprint "gambar poligon"→WALK. Lakukan hal yang sama untuk 03 (DDL/kamus data/OpenAPI) dan 04 (`:205`, `:312`). Setelah itu regenerasi `.docx`.

## Konsistensi TODO ↔ BACKLOG
- **TODO di kode tanpa ID:** tidak ada (hanya sampel bawaan `.git/hooks/sendemail-validate.sample`).
- **ID di kode yang tidak ada di backlog:** tidak ada.
- **ID di backlog yang tidak ada di kode:** tidak ada. Ke-13 ID (`JG-AI-001/002/003/005`, `JG-AUTH-001`, `JG-DEC-001`, `JG-GEO-001`, `JG-OFF-001`, `JG-SEED-001`, `JG-TRN-001/002/003/004`) muncul di kode atau README modul **dan** di `BACKLOG.md`.
- Catatan: penomoran melompat (`JG-AI-004` tidak ada). Temuan baru di laporan ini (backoff, hash model wajib, ambang WALK di klien, banner run gagal, revisi dokumen lomba) belum punya ID backlog. Disarankan menambahkan `JG-OFF-002`, `JG-AI-006`, `JG-OFF-003`, `JG-UI-001`, dan `JG-DOC-001`.

## Selisih dokumen lomba ↔ kode
| Dokumen:lokasi | Isi dokumen v1.1 | Kenyataan di kode / keputusan |
| --- | --- | --- |
| 09 §8.1 (`:638-760`) | DDL v1.0 dengan `PRAGMA foreign_keys/journal_mode`, `source … 'DRAW'`, `coffee_p2020/coffee_p2025`; tanpa `check_runs`, `name_consent`, `geom_hash`, `username`, `is_simulation` | `001_init.sql`: tanpa PRAGMA, `WALK`, `coffee_p_base/coffee_p_cur`, semua kolom & tabel baru (K-01, K-12, K-16a) |
| 09 §8.1 (`:827,:854`) | Tipe TS `source: … 'DRAW'`, query `coffee_p2020, coffee_p2025` | `lib/db/queries/*` memakai `WALK` dan `coffee_p_base/cur` |
| 09 §8.2 (`:869-886`) | Tanpa `GEOM_LATLON_SWAPPED`; `GEOM_TYPE_UNSUPPORTED` = "bukan Point/Polygon/MultiPolygon" | `codes.ts` punya `GEOM_LATLON_SWAPPED` (dievaluasi pertama, ADR-016); sanitizer menolak MultiPolygon (dipecah saat impor) |
| 09 §8.3 (`:1000`) | `features.coffee_p2020/coffee_p2025` | `openapi.yaml:107-110` `coffee_p_base/coffee_p_cur` |
| 09 §9.2 (`:1198`, `:1226-1243`) | `features.py` mengembalikan `coffee_p2020/2025`; `ai-service/app/decision.py` memutuskan lampu | `features.py` netral tahun; lampu hanya di `web/lib/decision/merge.ts` (K-09) |
| 09 §9.2 (`:1248`) | Mock membaca fixture "berdasarkan `plot_id`", label "MODE DEMO — DATA TERSIMPAN" | Fixture dikunci `geom_hash` (K-08); label mock "MODE SIMULASI — DATA CONTOH" (K-06) |
| 09 §9.2 (thumbnail) | `embedding(year).getThumbURL(…)` 3 band embedding | ADR-011/K-05: komposit RGB Sentinel-2 + Cloud Score+ (`config.yaml`) |
| 09 §9.3 (`:1258`) | AI Service mati → mock, label "MODE DEMO — DATA TERSIMPAN" | Label "MODE SIMULASI — DATA CONTOH" |
| 09 §9.4 (`:1264-1275`) | 8 aturan | 11 aturan (`merge.ts`, `reason-codes.md`) termasuk `AI_NO_DATA`, `AI_GEOMETRY_INVALID`, `THRESHOLD_UNCALIBRATED` |
| 09 §9.4 penutup | "ambang cosine … disimpan di `ai-service/config.yaml`" | `COS_CHANGE_MIN` di `web/config/rules.ts`/env (K-10) |
| 09 §9.5 | "kebun < 4 ha sebagai `Point`, ≥ 4 ha sebagai `Polygon`"; contoh `model_version` tanpa `simulation` | K-15: tipe geometri tersimpan dipertahankan; ekspor mock menambah `simulation: true` |
| 09 §7.1 (`:562`), §11.4 (`:1539-1540`) | "Gambar batas kebun", "gambar poligon", `decision.py` | Mode WALK (K-04); tanpa `decision.py` |
| 09 §10 RTM (`:1334`), §11.1 (`:1419`) | FR-11 → `ai-service/app/decision.py` | Hanya `web/lib/decision/merge.ts` |
| 09 Lampiran | Berakhir di [18] | Badan teks mengutip [19], [20] |
| 03 (`:375`, `:427`, `:519`, `:587`, `:866`) | DDL/kamus data/OpenAPI dengan `DRAW`, `coffee_p2025` | Lihat baris 09 §8.1/§8.3 |
| 03 (`:889-892`) | Checklist demo 2 baris | Baris T−2 jam dan T−1 jam dari v1.0 hilang |
| 04 (`:205`) | Komponen "Decision Rules … `ai-service/app/decision.py`" | `web/lib/decision/merge.ts` + `web/config/rules.ts` |
| 04 (`:312`) | "UI wajib menampilkan 'MODE DEMO — DATA TERSIMPAN' bila bukan live" | Label berbeda untuk cache vs mock (K-06) |
| 05 | Sesuai (TC-10 SWAPPED, TC-27 label MOCK vs CACHE, placeholder hasil tetap kosong) | — |

## Perintah yang dijalankan
DB uji selalu berada di folder sementara (`/tmp/claude-0/s/…/scratchpad/{test,api,orph,yr}.db`), tidak pernah `web/data/jejak.db`.

| # | Perintah | Exit | Ringkasan keluaran |
| --- | --- | --- | --- |
| 1 | `sha256sum docs/source/* <root copies>`; `git log -- docs/source` | 0 | 10/10 identik; 1 commit |
| 2 | `cd web && npm ci` | 0 | terpasang |
| 3 | `python3 -m venv <tmp>/venv && pip install -r ai-service/requirements.txt` | 0 | terpasang |
| 4 | `DATABASE_PATH=<tmp>/test.db npm run db:migrate` (2×) | 0, 0 | `version: 1` sekali saja |
| 5 | `npm run db:seed` | 0 | Seed SINTETIS KOP-DEV |
| 6 | `npm run lint` / `npm run typecheck` | 0 / 0 | tanpa galat |
| 7 | `npm test` | 0 | 17/17 lulus |
| 8 | `pytest -q` (ai-service) | 0 | 8 passed |
| 9 | `uvicorn app.main:app --port 8077` + `curl /health`, `/v1/verify` tanpa kunci, live | 0 | 200 / 401 / 503 `MODEL_NOT_LOADED` |
| 10 | `PATH=<venv>/bin:$PATH npm run smoke:e2e` | 0 | 3 varian lulus (sisa proses `next-server` dihentikan auditor) |
| 11 | `pdftotext <evidence>.pdf` | 0 | watermark simulasi, metodologi, SHA-256 |
| 12 | Server uji: `uvicorn --port 8300` (`AI_INTERNAL_KEY=k`) + `next dev -p 3300` (`DATABASE_PATH=<tmp>/api.db`, `EVIDENCE_DIR=<tmp>/evidence`, `AI_MODE=mock`, `COS_CHANGE_MIN=` kosong) | — | dihentikan di akhir audit |
| 13 | `node <tmp>/apitest.mjs`, `api2.mjs`, `api3.mjs` | 0 | Hasil uji API (V5, V6, V10) seperti di tabel |
| 14 | `node <tmp>/db.cjs <tmp>/api.db` (`sqlite_master`, `PRAGMA table_info`, `audit_log`) | 0 | kolom, indeks, audit |
| 15 | `npx tsx <tmp>/orph.mts` (insert RUNNING ganda + restart) | 0 | UNIQUE gagal; run yatim → FAILED `SERVER_RESTARTED` |
| 16 | `EMBEDDING_YEAR=2024 npx tsx <tmp>/yr.mts` | 0 | `FAILED` / `YEARS_MISMATCH` |
| 17 | `npx tsx <tmp>/b.mts` (batas keputusan) | 0 | 0,80 → GREEN; cos = ambang → GREEN |
| 18 | `MODEL_PATH=<tmp>/fake.pkl MODEL_SHA256=000… uvicorn …` | 3 | `MODEL_HASH_MISMATCH`, startup gagal |
| 19 | `MODEL_PATH=<tmp>/fake2.pkl MODEL_SHA256= uvicorn …` + `curl /health` | 124 (timeout disengaja) | `"model":"loaded","model_version":"unverified"` |
| 20 | `curl /v1/verify` JSON rusak / `geom_hash` salah | 0 | 422 / 422 |
| 21 | `node <tmp>/mm/p.mjs` (mermaid@11 + jsdom, di folder sementara) | 0 | F1, F2 parse error |
| 22 | `grep`/`unzip -p … word/document.xml` (istilah lama, placeholder, sitasi, TODO) | 0 | lihat V11/V12/V13 |
| 23 | Pembersihan: hentikan server uji, hapus `web/data/evidence/pkg_*` (dibuat smoke), `web/.next`, `__pycache__`; pulihkan `web/tsconfig.tsbuildinfo` dari `git show HEAD:` | 0 | `git status`: hanya laporan ini (+ `web/node_modules` yang diabaikan git) |

## Tidak bisa diuji
| Item | Alasan | Cara mengujinya nanti |
| --- | --- | --- |
| Mode `live` (ekstraksi fitur GEE, inferensi model, cache tulis) | Tidak ada Service Account GEE (`/health` `gee:"error"`) dan tidak ada model terlatih (`JG-AI-001`, `JG-TRN-004`) | Pasang `secrets/gee-key.json`, jalankan `scripts/check_datasets.py`, latih model + isi `MODEL_SHA256`, lalu jalankan smoke dengan `AI_MODE=live` dan pastikan cache terisi. |
| Thumbnail Sentinel-2 + Cloud Score+ (K-05, F6) | `thumbs.py` masih stub; butuh GEE | Setelah `JG-AI-003`: `POST /v1/warmup` untuk kebun demo, cek PNG 256 px di `cache/` dan proxy `/api/plots/{id}/thumb/{base|current}` → 200 `image/png`. |
| Mode `cache` tanpa internet | Cache kosong (warmup belum diimplementasikan, `JG-AI-005`) | Isi cache, putuskan jaringan, jalankan cek `mode=cache` dan pastikan label "MODE DEMO — DATA TERSIMPAN". |
| Mode lapangan di ponsel (GPS, WALK `watchPosition`, Wake Lock, Service Worker offline, IndexedDB, sinkron setelah online, sesi habis) | Butuh peramban ponsel dengan HTTPS dan GPS | `npm run dev:https`, buka `/lapangan` di ponsel, rekam kebun dalam mode pesawat, nyalakan jaringan, verifikasi `accepted`/`duplicates`, lalu ulangi dengan cookie kedaluwarsa (harus `AUTH_REQUIRED`, antrean utuh). |
| Kalibrasi `COS_CHANGE_MIN` & ambang WALK | Butuh sampel berlabel dan uji lapangan (`JG-TRN-002`, `JG-DEC-001`, `JG-OFF-001`) | Ikuti `docs/runbook/training-pipeline.md`; catat EXP-007 di File 08. |
| Kesesuaian `.docx` v1.1 dengan `.md` v1.1 secara visual | Hanya jumlah placeholder yang dibandingkan (sama), bukan tata letak | Buka di Word/LibreOffice dan bandingkan tabel utama. |

## Tindak lanjut (15 Desember 2026)

Bagian ini ditambahkan setelah audit. Temuan auditor di atas tidak diubah. Nomor baris di atas mengacu pada kode saat audit.

| Temuan | Severity | Status | Tindakan |
| --- | --- | --- | --- |
| V6-K04 | Major | Ditutup | Halaman lapangan membaca ambang dari bootstrap, dan bootstrap membaca `rules.ts`. |
| V6-K09/10/11 | Major | Ditutup | Run yang gagal tampil di dashboard dengan alasan Bahasa Indonesia. |
| V6-K17 | Major | Ditutup | Model ditolak dengan `MODEL_HASH_MISSING` atau `MODEL_HASH_MISMATCH`. |
| V9-02 | Major | Ditutup | Backoff 5 s → 10 s → 20 s, maksimal 5 menit. |
| V12-02, V12-03 | Major | Ditutup | File 03, 04, 05, dan 09 selaras dengan repo. Gambar 03 dan 04 digambar ulang. |
| V1-03 | Minor | Sebagian | Template proposal disalin ke `docs/source/`. Duplikat di root belum dihapus; tim harus memutuskan. |
| V1-04 | Minor | Ditutup | `tsconfig.tsbuildinfo` keluar dari indeks git dan diabaikan. |
| V2-08 | Minor | Ditutup | Versi di `web/package.json` sekarang eksak. |
| V2-10 | Minor | Ditutup | Smoke test mengenali venv macOS/Linux dan menghentikan seluruh grup proses. |
| V5-05, V5-06 | Minor | Ditutup | AI Service memakai `ErrorResponse`. `openapi.yaml` memuat respons galat dan lulus `openapi-spec-validator`. |
| V6-K05 | Minor | Kode selesai | Belum diuji dengan GEE nyata (`JG-AI-003`). |
| V7-03, V8-02, V9-03 | Minor | Ditutup | Tes varian sanitizer, nilai batas, dan modul offline ditambahkan. |
| V8-04 | Minor | Ditutup | Kode galat run punya kalimat di `messages.id.ts`. |
| V10-SEC02 | Minor | Ditutup | Status 404 untuk kebun koperasi lain ditetapkan di [ADR-020](../decisions/ADR-020_status_akses_lintas_koperasi.md). |
| V10-SEC05 | Minor | Ditutup | Pembulatan koordinat membaca `RULES.logging.coordPrecision`. Uji SEC-05 tidak menemukan koordinat di log. |
| V11-01 | Minor | Sebagian | `shared/README.md` memakai template lengkap. README folder data (`cache`, `secrets`, `models`, `labels`) tetap singkat. |
| V11-03 | Minor | Ditutup | Diagram F1 dan F2 valid. |
| V11-08 | Minor | Ditutup | `STATUS_MODUL.md` membedakan kode selesai dan uji nyata. |
| V12-05 | Minor | Ditutup | [19] dan [20] ada di File 02 v1.1 dan File 09. |
| V12-06 | Minor | Ditutup | Baris T−2 jam dan T−1 jam dipulihkan di File 03. |

Hasil uji ulang: lint, typecheck, dan build lulus; Vitest 43/43; pytest 25/25; smoke 3 varian lulus; uji penerimaan 30 PASS, 0 FAIL. Bagian "Tidak bisa diuji" tetap berlaku untuk GEE nyata, model nyata, dan ponsel.

### Tambahan: model pra-rilis (15 Desember 2026)

**Pembaruan:** model demo sekarang `pra_rilis_peta_20261215` dengan label peta terbuka ([hasil](../hasil/Model_Pra_Rilis_Peta_20261215.md)). Paragraf berikut mencatat model pertama.

Model `pra_rilis_ai_20261215` dilatih dengan label AI dan data satelit terbuka ([ADR-021](../decisions/ADR-021_data_terbuka_dan_model_pra_rilis.md), [hasil](../hasil/Model_Pra_Rilis_AI_20261215.md)). Uji ulang: Vitest 48/48; pytest 38/38; smoke 3 varian lulus; uji penerimaan 30 PASS, 0 FAIL. GEE, label manusia, dan ponsel tetap belum diuji.
