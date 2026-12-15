# Runbook Demo Day 5 Menit (v1.1 — Selaras Sprint)

## 1. Jadwal Persiapan & Pembekuan (K-18)
- **31 Des 2026 pagi:** Uji E2E + `SEC-01..08` + `EXP-HO` hold-out & benchmark.
- **31 Des 2026 siang:** Bekukan kode (`demo-day`), deploy ke VPS + HTTPS, jalankan `npm run warmup` untuk kebun demo, salin `ai-service/cache/` ke flashdisk, dan lakukan gladi resik 2× ≤ 5 menit dengan mode `cache` (Wi-Fi dimatikan).
- **31 Des 2026 sore:** Demo Day.

## 2. Label Mode (K-06)
- `AI_MODE=cache` → UI menampilkan **"MODE DEMO — DATA TERSIMPAN"**.
- `AI_MODE=mock` → UI menampilkan **"MODE SIMULASI — DATA CONTOH"**; ekspor PDF memiliki watermark simulasi dan GeoJSON memiliki `"simulation": true`.
- Dengan `COS_CHANGE_MIN` kosong, tidak ada kebun Hijau. Untuk latihan mode mock, isi `COS_CHANGE_MIN=0.85` di `web/.env`. Untuk demo resmi, isi nilai hasil kalibrasi `EXP-007`.

## 2a. Menjalankan demo
1. Jalankan `./jalankan_demo.sh` di folder utama. Skrip ini memeriksa berkas, membangun aplikasi, dan menyalakan kedua layanan. Pakai `./jalankan_demo.sh --ulang` untuk mengosongkan hasil cek sebelum gladi.
2. Buka `http://localhost:3000`. Halaman depan tampil. Klik **Buka aplikasi**, masuk (`KOP-DEV`, `pengurus`, `123456`), lalu buka `LOT-DEMO-CITRA`.
   Chrome dapat menampilkan peringatan sandi karena PIN demo mudah ditebak. Tutup peringatan itu, atau pakai jendela penyamaran.
3. Internet tidak diperlukan: hasil dan citra dibaca dari `ai-service/cache/`. Hanya gambar latar pada Peta Lampu yang kosong tanpa internet; titik kebun tetap tampil.
4. Untuk laptop lain, salin juga `ai-service/models/xgboost_gayo.pkl`, isi `ai-service/cache/`, dan kedua `.env`. Berkas itu tidak masuk git.
5. Bila cache hilang atau model diganti: nyalakan layanan AI dengan internet, lalu di `web/` jalankan `npm run warmup -- lot_demo_citra`. Hasil model selesai dalam beberapa menit. Citra hanya diunduh ulang bila berkas PNG hilang, dan itu dapat memakan waktu sekitar satu jam.

## 3. Alur 5 Menit (`LOT-DEMO-CITRA`)
1. **0:00–0:40** — Buka lot. Jelaskan kewajiban EUDR. Sebutkan bahwa petani di lot ini sintetis, sedangkan lokasi dan citranya nyata.
2. **0:40–1:30** — Buka Mode Lapangan: matikan Wi-Fi, catat 1 titik GPS, nyalakan Wi-Fi, tunjukkan antrean tersinkron.
3. **1:30–2:10** — Tekan **Jalankan Cek**. Hasil: 11 Hijau, 3 Merah, 11 Kuning.
4. **2:10–2:50** — Tunjukkan kesalahan data yang tertangkap: `DEMO-25` (lintang-bujur tertukar), `DEMO-23` dan `DEMO-24` (tumpang tindih), `DEMO-22` (belum setuju).
5. **2:50–3:50** — Buka `DEMO-16` (Merah): citra 2025 jelas memperlihatkan lahan dan jalan baru. Lalu buka satu kebun Hijau, misalnya `DEMO-01`.
6. **3:50–4:30** — Ekspor paket bukti: 11 kebun Hijau masuk, 14 kebun tertahan. Tunjukkan GeoJSON, PDF, dan SHA-256.
7. **4:30–5:00** — Tutup dengan angka dan [kalimat yang benar untuk juri](../hasil/Model_Pra_Rilis_Peta_20261215.md).

