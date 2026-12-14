# Runbook Setup Google Earth Engine (GEE) & Model Hash

> Dokumen ini dijalankan ketika tim sudah memiliki proyek Google Cloud terdaftar Earth Engine dan artefak model terlatih (`TODO(JG-AI-001)`, `TODO(JG-AI-002)`, `TODO(JG-TRN-004)`).

## 1. Membuat Service Account GEE
1. Buka Google Cloud Console pada proyek yang sudah terdaftar di Google Earth Engine (penggunaan riset/non-komersial).
2. Buat Service Account baru dan beri peran **Earth Engine Resource Writer** / pengguna Earth Engine.
3. Unduh kunci JSON Service Account dan simpan ke `ai-service/secrets/gee-key.json` (otomatis diabaikan `.gitignore`).
4. Isi `ai-service/.env`:
   - `GEE_SERVICE_ACCOUNT=<email-sa>@<project>.iam.gserviceaccount.com`
   - `GEE_KEY_FILE=./secrets/gee-key.json`
   - `GEE_PROJECT=<id-proyek-gcp>`

## 2. Verifikasi Ketersediaan Dataset & Tahun (K-01)
Jalankan skrip pengecekan:
```bash
cd ai-service
python scripts/check_datasets.py
```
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
