# ADR-014 — Keputusan Lampu Tunggal, Satu File Aturan, & Fail-Safe Ambang

- **Status:** Diterima
- **Konteks:** Pada PRD v1.0, aturan keputusan terduplikasi di `ai-service/app/decision.py` dan `web/lib/decision/merge.ts`, dan nilai `COS_CHANGE_MIN` kosong berisiko menimbulkan galat atau Hijau palsu.
- **Keputusan:** Keputusan lampu hanya dihitung di `web/lib/decision/merge.ts` (11 aturan berurutan). `ai-service` hanya mengembalikan kelas, probabilitas, keyakinan, fitur, error, dan latensi. Seluruh ambang sanitizer, keputusan, tahun, WALK, dan login disatukan di `web/config/rules.ts`. Bila tahun di web ≠ `/health` ai-service, run gagal dengan `YEARS_MISMATCH`. Selama `COS_CHANGE_MIN` kosong, kelas `KOPI_BERPELINDUNG` menjadi Kuning `THRESHOLD_UNCALIBRATED` (tidak ada Hijau).
- **Alasan:** Sumber kebenaran tunggal mencegah perbedaan status antara dua layanan dan menjamin fail-safe sebelum kalibrasi.
- **Alternatif:** Mempertahankan `decision.py` di `ai-service` (ditolak karena duplikasi logika).
- **Konsekuensi:** (+) Tidak ada Hijau sebelum ambang dikalibrasi; (−) `ai-service` tidak memiliki `light`/`reason_code` di `/v1/verify`.
