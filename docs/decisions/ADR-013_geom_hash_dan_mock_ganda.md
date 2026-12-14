# ADR-013 — Kunci `geom_hash` Kanonik Tunggal di Next.js & Mock Ganda

- **Status:** Diterima
- **Konteks:** Mengunci cache dan fixture mock dengan `plot_id` gagal ketika lot baru dibuat atau kebun diimpor ulang dengan ID acak baru.
- **Keputusan:** Next.js menghitung `geom_hash = sha256(string_kanonik)` saat geometri disimpan dan mengirimkannya ke `ai-service`. Cache, thumbnail, dan fixture `shared/fixtures/demo_results.json` dikunci oleh `geom_hash`. Baik `ai-service` (mode `mock`) maupun fallback Next.js membaca fixture yang sama.
- **Alasan:** Deterministik lintas lot dan mencegah duplikasi perhitungan untuk geometri identik.
- **Alternatif:** Mengunci dengan `plot_id` (ditolak).
- **Konsekuensi:** (+) Mock berjalan konsisten baik saat `ai-service` hidup maupun mati; (−) normalisasi geometri wajib konsisten (diuji dengan test vector).
