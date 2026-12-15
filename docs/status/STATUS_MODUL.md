# Status Implementasi per Modul

Diperbarui: 15 Desember 2026. "Selesai" berarti kode selesai dan lulus uji dengan data SINTETIS. Bukti ada di [docs/hasil/](../hasil/README.md).

| Modul | Lokasi | Status | Catatan |
| --- | --- | --- | --- |
| Konfigurasi & Aturan | `web/config/rules.ts` | Selesai | Sumber tunggal aturan; `COS_CHANGE_MIN` menunggu kalibrasi `EXP-007` |
| Database & Migrasi | `web/lib/db/` | Selesai | SQLite WAL, `001_init.sql` dan `002_thumb_bbox.sql` tanpa PRAGMA, `check_runs`, orphan recovery |
| Autentikasi & Sesi | `web/lib/auth/` | Selesai | Login koperasi+username+PIN (`bcryptjs`), lockout, cookie HMAC-SHA256 |
| Validasi Skema | `web/lib/validation/` | Selesai | Zod v1.1 lengkap |
| Geospasial & `geom_hash` | `web/lib/geo/` | Selesai (Placeholder) | Normalisasi, `geom_hash`, serializer 6 desimal; boundary masih placeholder DEV |
| Auto-Sanitizer | `web/lib/sanitizer/` | Selesai | 17 aturan murni + `GEOM_LATLON_SWAPPED` + tolak lubang |
| AI Client & Mock Cadangan | `web/lib/ai/` | Selesai | Batching, cek `/health` years, fallback `shared/fixtures/demo_results.json` |
| Keputusan Lampu | `web/lib/decision/` | Selesai | 11 aturan berurutan + `THRESHOLD_UNCALIBRATED` |
| Job Runner & Status Lot | `web/lib/runs/` | Selesai | In-process runner + update `check_runs` & `lots.status` |
| Generator Ekspor | `web/lib/export/` | Selesai | GeoJSON 6 desimal (`simulation: true`), PDF (`pdfkit`), SHA-256 |
| Offline & Mode WALK | `web/lib/offline/`, `public/sw.js` | Selesai | IndexedDB `queue` & `bootstrap`, backoff 5–300 s, bagian "Perlu Perbaikan", SW native; uji ponsel belum (`JG-OFF-001`) |
| UI & API Routes | `web/app/`, `web/components/` | Selesai | Seluruh layar & endpoint v1.1 berjalan |
| AI Service Core & Mock | `ai-service/app/` | Selesai (GEE belum diuji; sumber terbuka sudah diuji) | FastAPI, security, schemas, mock, cache, model loader, warmup, dan thumbs lengkap. Jalur GEE hanya diuji dengan GEE tiruan |
| Pipeline Training | `ai-service/training/` | Kode selesai; model pra-rilis ada | Skrip `01..04` lulus uji dengan data sintetis. Model demo memakai label peta terbuka ([hasil](../hasil/Model_Pra_Rilis_Peta_20261215.md)). Label manusia dan model resmi belum ada |
