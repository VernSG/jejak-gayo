# `web/` — Aplikasi Web & API Server JEJAK GAYO

## Tujuan
Menyediakan antarmuka web (Next.js App Router), API Routes, penyimpanan SQLite lokal (`better-sqlite3` tanpa ORM), validasi geospasial (Turf.js), keputusan lampu lalu lintas, serta ekspor paket bukti EUDR.

## Kebutuhan yang ditangani
FR-01..FR-07, FR-11..FR-18, FR-20, NFR-01..NFR-16; Risiko `O-01`, `O-02`, `S-01..S-04`.

## Posisi dalam arsitektur
Kontainer **Web App** dan **API Server** (C4 L2). Menerima permintaan browser dengan cookie sesi `jg_session`, memanggil SQLite & `EVIDENCE_DIR`, serta memanggil `ai-service` (`X-Internal-Key`) tanpa mengirim identitas petani.

## Kontrak
Lihat [shared/contracts/openapi.yaml](../shared/contracts/openapi.yaml).

## Aturan dan ambang
Seluruh ambang dipusatkan di [config/rules.ts](./config/rules.ts) dan `.env`.

## Dependensi
`next`, `react`, `react-dom`, `better-sqlite3`, `@turf/turf`, `geojson-rbush`, `zod`, `papaparse`, `pdfkit`, `leaflet`, `idb`, `bcryptjs`, `lucide-react`.

## Cara menjalankan dan menguji
```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
npm test
npm run smoke:e2e
```

## Test case terkait
`TC-01`..`TC-33`, `SEC-01`..`SEC-08` (`web/tests/*.test.ts`, `web/scripts/smoke-e2e.ts`, `web/scripts/uji-penerimaan.ts`).

## Status implementasi
| Bagian | Status |
| --- | --- |
| API Routes v1.1 & SQLite | Selesai |
| UI Dashboard, Input, Peta, Anggota, /lapangan | Selesai |
| Integrasi AI Live | Kerangka siap (mode bawaan `mock`) |

## Langkah lanjutan
1. Ganti boundary placeholder (`TODO(JG-GEO-001)`).
2. Isi koordinat demo asli (`TODO(JG-SEED-001)`).
3. Isi `COS_CHANGE_MIN` hasil kalibrasi (`TODO(JG-DEC-001)`).

## Keputusan terkait
[ADR-001..006](../docs/decisions/ADR-001_006_ringkasan.md), [ADR-007..020](../docs/decisions/README.md).
