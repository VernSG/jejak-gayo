# Runbook Demo Day 5 Menit (v1.1 — Selaras Sprint)

## 1. Jadwal Persiapan & Pembekuan (K-18)
- **31 Des 2026 pagi:** Uji E2E + `SEC-01..07` + `EXP-HO` hold-out & benchmark.
- **31 Des 2026 siang:** Bekukan kode (`demo-day`), deploy ke VPS + HTTPS, jalankan `npm run warmup` untuk kebun demo, salin `ai-service/cache/` ke flashdisk, dan lakukan gladi resik 2× ≤ 5 menit dengan mode `cache` (Wi-Fi dimatikan).
- **31 Des 2026 sore:** Demo Day.

## 2. Label Mode (K-06)
- `AI_MODE=cache` → UI menampilkan **"MODE DEMO — DATA TERSIMPAN"**.
- `AI_MODE=mock` → UI menampilkan **"MODE SIMULASI — DATA CONTOH"**; ekspor PDF memiliki watermark simulasi dan GeoJSON memiliki `"simulation": true`.

## 3. Alur 5 Menit
1. **0:00–0:40** — Buka dashboard lot (`LOT-DEV-2026` atau lot demo resmi); jelaskan kewajiban EUDR.
2. **0:40–1:30** — Mode `/lapangan`: matikan Wi-Fi, catat 1 titik GPS (atau WALK), nyalakan Wi-Fi, tunjukkan antrean tersinkron otomatis.
3. **1:30–2:20** — Unggah CSV kasus Kuning: tunjukkan `GEOM_OVERLAP` dan **`GEOM_LATLON_SWAPPED`** beserta saran koordinat usulan (K-13).
4. **2:20–3:00** — Jalankan cek; buka kebun **Hijau** (`STABLE_SHADE_COFFEE`).
5. **3:00–3:50** — Buka kebun **Merah** (`COVER_CHANGE_POST2020`), tunjukkan panel detail & visual Sentinel-2 2020 vs saat ini (K-05).
6. **3:50–4:30** — Ekspor paket bukti (hanya Hijau + `GRANTED`), tunjukkan GeoJSON 6 desimal, PDF 1 halaman, dan SHA-256.
7. **4:30–5:00** — Tutup dengan metrik uji dari File 05.
