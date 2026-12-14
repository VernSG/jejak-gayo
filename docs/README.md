# Indeks Dokumentasi JEJAK GAYO

Dokumentasi ini disusun agar tim dapat melanjutkan pengembangan end-to-end tanpa menebak.

## 1. Status & Backlog
- [BACKLOG.md](./status/BACKLOG.md) — Seluruh `TODO(JG-...)` terurut menurut prioritas P0 / P1 / P2.
- [STATUS_MODUL.md](./status/STATUS_MODUL.md) — Status implementasi per modul (`Selesai` / `Kerangka` / `Belum`).
- [RTM.md](./traceability/RTM.md) — Requirements Traceability Matrix v1.1 (`FR`/`NFR` → endpoint → modul → test case).

## 2. Runbook Operasional
- [setup-lokal.md](./runbook/setup-lokal.md) — Panduan setup lokal lintas OS (Windows PowerShell, macOS, Linux).
- [gee-setup.md](./runbook/gee-setup.md) — Setup Service Account Google Earth Engine, cek dataset, dan `MODEL_SHA256`.
- [training-pipeline.md](./runbook/training-pipeline.md) — Alur label → 196 fitur netral tahun → Spatial CV → model final → hash.
- [demo-day.md](./runbook/demo-day.md) — Runbook Demo 5 menit v1.1, label mode, jadwal beku, dan matriks fallback.
- [troubleshooting.md](./runbook/troubleshooting.md) — Penanganan galat umum.

## 3. Spesifikasi Fitur (F0–F6)
- [F0_Autentikasi_dan_Persetujuan.md](./features/F0_Autentikasi_dan_Persetujuan.md)
- [F1_Smart_Dual_Input.md](./features/F1_Smart_Dual_Input.md)
- [F2_Auto_Sanitizer.md](./features/F2_Auto_Sanitizer.md)
- [F3_Gayo_Tuned_AI_Verifier.md](./features/F3_Gayo_Tuned_AI_Verifier.md)
- [F4_Lampu_dan_Saran.md](./features/F4_Lampu_dan_Saran.md)
- [F5_Paket_Bukti.md](./features/F5_Paket_Bukti.md)
- [F6_Visual_Sentinel2.md](./features/F6_Visual_Sentinel2.md)

## 4. Keputusan Arsitektur (ADR)
- [Indeks ADR (ADR-001 s.d. ADR-019)](./decisions/README.md)

## 5. Dokumen Lomba v1.1 & Sumber
- [docs/lomba/CHANGELOG_dokumen.md](./lomba/CHANGELOG_dokumen.md) — Ringkasan pembaruan dokumen lomba ke v1.1.
- [docs/lomba/09_PRD_Lengkap_Teknis_JEJAK_GAYO_v1.1.md](./lomba/09_PRD_Lengkap_Teknis_JEJAK_GAYO_v1.1.md)
- [docs/lomba/03_Spesifikasi_Purwarupa_PoC_v1.1.md](./lomba/03_Spesifikasi_Purwarupa_PoC_v1.1.md)
- [docs/lomba/04_Arsitektur_Solusi_dan_BoM_v1.1.md](./lomba/04_Arsitektur_Solusi_dan_BoM_v1.1.md)
- [docs/lomba/05_Protokol_dan_Hasil_Pengujian_v1.1.md](./lomba/05_Protokol_dan_Hasil_Pengujian_v1.1.md)
