# Shared (`shared/`)

Folder ini menyimpan kontrak dan fixture bersama antara `web/` (Next.js) dan `ai-service/` (FastAPI) agar tidak terjadi penyimpangan skema maupun hasil simulasi.

- `contracts/openapi.yaml` — Kontrak OpenAPI 3.1 tunggal versi 1.1 untuk kedua layanan.
- `contracts/reason-codes.md` — Daftar seluruh `reason_code` resmi dan saran Bahasa Indonesia.
- `fixtures/demo_results.json` — Fixture deterministik berlabel `SIMULASI` dikunci dengan `geom_hash` kanonik (dibaca oleh `ai-service` mode mock dan fallback Next.js).
