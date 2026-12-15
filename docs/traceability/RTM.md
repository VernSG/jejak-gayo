# Requirements Traceability Matrix (RTM v1.1)

| Req. ID | Nama Kebutuhan | API Endpoint | Modul / Berkas | Test Case / Uji |
| --- | --- | --- | --- | --- |
| FR-01 | Membuat & melihat lot | `GET/POST /api/lots` | `web/app/api/lots/route.ts`, `lib/db/queries/lots.ts` | `smoke-e2e.ts` |
| FR-02 | Impor CSV/GeoJSON | `POST /api/lots/{id}/import` | `web/app/api/lots/[id]/import/route.ts` | `TC-01`, `TC-02`, `smoke-e2e.ts` |
| FR-03 | Ambil titik GPS | `POST /api/plots` | `web/app/lapangan/page.tsx` | `TC-03` |
| FR-04 | Mode WALK ≥ 4 ha | `POST /api/plots`, `/api/sync` | `web/app/lapangan/page.tsx`, `lib/sanitizer/rules.ts` | `TC-04`, `sanitizer.test.ts` |
| FR-05 | Antrean offline + `lot_id` + bootstrap | `GET /api/field/bootstrap`, `POST /api/sync` | `web/lib/offline/*`, `public/sw.js` | `TC-05..07`, `TC-30` |
| FR-06 | Auto-Sanitizer (termasuk `GEOM_LATLON_SWAPPED`, lubang) | `POST /api/lots/{id}/check` | `web/lib/sanitizer/*`, `lib/geo/*` | `TC-08..13`, `sanitizer.test.ts`, `TC-31` |
| FR-07 | Gerbang sebelum AI | `POST /api/lots/{id}/check` | `web/lib/runs/runner.ts` | `TC-14`, `smoke-e2e.ts` |
| FR-08 | Panggilan AI per batch | `POST /v1/verify` | `web/lib/ai/client.ts`, `ai-service/app/security.py` | `TC-14`, `TC-17`, `test_ai_service.py` |
| FR-09 | Fitur satelit netral tahun | `POST /v1/verify` | `ai-service/app/features.py`, `gee_client.py` | `test_ai_service.py`, `EXP-HO`, `TC-32` |
| FR-10 | Integritas model & tahun | `GET /health` | `ai-service/app/model.py` | `test_ai_service.py`, `TC-33` |
| FR-11 | Keputusan lampu tunggal + fail-safe | `GET /api/lots/{id}/check/{runId}` | `web/lib/decision/merge.ts`, `config/rules.ts` | `TC-15`, `TC-18..20`, `decision.test.ts`, `TC-28` |
| FR-12 | Teks saran Bahasa Indonesia | `GET /api/lots/{id}` | `web/lib/messages.id.ts` | `decision.test.ts` |
| FR-13 | Paket bukti GeoJSON 6 desimal + PDF | `POST /api/lots/{id}/export`, `GET /api/evidence/...` | `web/lib/export/*`, `lib/geo/serialize.ts` | `TC-21..23`, `export.test.ts`, `smoke-e2e.ts`, `TC-26` |
| FR-14 | Visual Sentinel-2 + proxy | `GET /api/plots/{id}/thumb/{which}`, `/v1/thumbs/{key}` | `ai-service/app/thumbs.py`, `app/api/plots/[id]/thumb/` | `TC-24` |
| FR-15 | Mode AI (`live`/`cache`/`mock`) & label | `POST /api/lots/{id}/check` | `web/components/AiModeBadge.tsx`, `lib/ai/*` | `TC-16`, `smoke-e2e.ts`, `TC-27` |
| FR-16 | Manajemen persetujuan & `name_consent` | `GET/POST /api/farmers`, `PATCH /api/farmers/{id}/consent` | `web/lib/db/queries/farmers.ts`, `app/anggota/page.tsx` | `SEC-04`, `TC-25`, `TC-26` |
| FR-17 | Jejak audit | semua mutasi sensitif | `web/lib/db/queries/audit.ts` | `SEC-06` |
| FR-18 | Login koperasi + PIN + lockout | `POST /api/auth/login` | `web/lib/auth/*` | `SEC-02`, `TC-29`, `SEC-08` |
| FR-19 | Warmup cache | `POST /v1/warmup` | `ai-service/app/main.py`, `web/scripts/warmup.ts` | Gladi resik |
| FR-20 | Ringkasan lot & polling `check_runs` | `GET /api/lots/{id}` | `web/app/lots/[id]/page.tsx`, `lib/db/queries/runs.ts` | `smoke-e2e.ts` |
| FR-21 | Bootstrap lapangan (petani, lot, ambang) | `GET /api/field/bootstrap` | `web/app/api/field/bootstrap/route.ts`, `lib/offline/*` | `TC-05`, `TC-30` |
| NFR-08 | Privasi tanpa identitas ke AI | `POST /v1/verify` | `web/lib/ai/client.ts` | `SEC-03`, `SEC-05` |
| NFR-09 | SQL terparameterisasi & `.gitignore` | semua query | `web/lib/db/queries/*`, `.gitignore` | `SEC-01`, `SEC-07` |
| NFR-13 | Fungsi murni & satu file aturan | — | `web/config/rules.ts`, `lib/sanitizer/*`, `lib/decision/*` | `npm test`, `pytest` |

Jalankan `npm run uji:penerimaan` di `web/` untuk 30 test case otomatis. Hasil ada di [docs/hasil/](../hasil/README.md).
