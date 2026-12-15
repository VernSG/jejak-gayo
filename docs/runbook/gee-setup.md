# Runbook Setup Google Earth Engine (GEE) & Model Hash

> Dokumen ini dijalankan ketika tim sudah memiliki proyek Google Cloud terdaftar Earth Engine dan artefak model terlatih (`TODO(JG-AI-001)`, `TODO(JG-AI-002)`, `TODO(JG-TRN-004)`).

## 1. Membuat Service Account GEE
Sumber: [Earth Engine access](https://developers.google.com/earth-engine/guides/access), [Service Accounts](https://developers.google.com/earth-engine/guides/service_account), [Access control](https://developers.google.com/earth-engine/guides/access_control).

1. Buka [Google Cloud Console](https://console.cloud.google.com/projectcreate) dan buat proyek baru. Catat **Project ID**.
2. Buka [halaman pendaftaran Earth Engine](https://console.cloud.google.com/earth-engine/configuration). Aktifkan Earth Engine API bila diminta.
3. Daftarkan proyek. Jawab pertanyaan kelayakan sesuai keadaan sebenarnya. Untuk penggunaan nonkomersial, pilih **Community Tier** (150 EECU-jam per bulan, tanpa akun penagihan).
4. Buka **IAM & Admin → Service Accounts → Create service account**. Beri nama, misalnya `jejak-gayo-ai`.
5. Beri dua peran: **Earth Engine Resource Viewer** dan **Service Usage Consumer**. Tambah **Earth Engine Resource Writer** hanya bila perlu ekspor ke aset.
6. Klik menu akun itu → **Manage keys → Add key → Create new key → JSON**. Berkas terunduh satu kali.
7. Pindahkan berkas ke `ai-service/secrets/gee-key.json`. Git mengabaikan berkas ini. Jangan kirim kunci lewat chat atau email.
8. Isi `ai-service/.env`:
   - `GEE_SERVICE_ACCOUNT=<email-sa>@<project>.iam.gserviceaccount.com`
   - `GEE_KEY_FILE=./secrets/gee-key.json`
   - `GEE_PROJECT=<id-proyek-gcp>`

Bila kunci bocor, hapus kunci itu di halaman **Manage keys**, lalu buat kunci baru. Bila muncul `invalid_grant`, sinkronkan jam komputer. Bila tombol pembuatan kunci ditolak oleh kebijakan organisasi, hubungi admin akun kampus atau pakai proyek dari akun Google lain.

## 2. Verifikasi Ketersediaan Dataset & Tahun (K-01)
Jalankan skrip pengecekan:
```bash
cd ai-service
python scripts/check_datasets.py
```
- Pada 15 Desember 2026, katalog AlphaEarth mencantumkan data sampai 2025-01-01. Artinya, tahun 2025 mungkin belum ada. Baris "AlphaEarth Current" harus lebih dari 0 citra.
- Jika AlphaEarth 2025 belum tersedia di Aceh Tengah / Bener Meriah, turunkan `EMBEDDING_YEAR=2024` secara seragam di `web/.env` dan `ai-service/.env` (agar tidak terjadi `YEARS_MISMATCH`).
- Pastikan `COFFEE_YEAR=2024` (katalog FDP `model_2026a` hanya 2018–2024).

## 3. Verifikasi Integritas Model (`MODEL_SHA256`)
1. Letakkan model terlatih di `ai-service/models/xgboost_gayo.pkl`.
2. Hitung SHA-256:
   - **Windows PowerShell:** `(Get-FileHash .\models\xgboost_gayo.pkl -Algorithm SHA256).Hash.ToLower()`
   - **macOS:** `shasum -a 256 models/xgboost_gayo.pkl`
   - **Linux:** `sha256sum models/xgboost_gayo.pkl`
3. Salin nilai hash ke `MODEL_SHA256` pada `ai-service/.env`.
4. Jalankan ulang `uvicorn app.main:app` dan pastikan `/health` menjawab `"gee": "ok"`, `"model": "loaded"`.
