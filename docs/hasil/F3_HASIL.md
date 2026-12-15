# Hasil F3 — Gayo-Tuned AI Verifier

Spesifikasi: [F3](../features/F3_Gayo_Tuned_AI_Verifier.md) · Status: **Selesai; berjalan dengan [model pra-rilis](./Model_Pra_Rilis_Peta_20261215.md) dan data satelit terbuka. GEE belum diuji**

## Yang dikerjakan
- Model tanpa `MODEL_SHA256` ditolak dengan `MODEL_HASH_MISSING`.
- Mode live memakai cache bila GEE gagal. Bila cache kosong, hasil memuat `GEE_AUTH` atau `GEE_TIMEOUT`, dan kebun menjadi Kuning.
- `/v1/warmup` mengisi cache hasil dan citra.
- Semua galat memakai bentuk `ErrorResponse`. JSON rusak menjawab 400.
- Skrip pelatihan `01` s.d. `04` selesai. Skrip itu mengukur Spatial CV, menghitung usulan `COS_CHANGE_MIN`, menjalankan benchmark hold-out satu kali, dan menyimpan model dengan hash.
- `xgboost` naik dari 2.1.3 ke 2.1.4, karena versi lama tidak cocok dengan `scikit-learn` 1.6.0.

## Bukti uji
| ID | Cara | Hasil nyata |
| --- | --- | --- |
| TC-15 | `uji:penerimaan` | ai-service mati: semua Kuning; 0 Hijau |
| TC-16 | Jaringan layanan AI diblokir, mode live | 8 hasil dari CACHE; label "DATA TERSIMPAN" tampil |
| TC-17 | `uji:penerimaan` | Tanpa kunci internal: 401 |
| TC-32 | `uji:penerimaan` | Run FAILED dengan `YEARS_MISMATCH` |
| TC-33 | `pytest` | Hash berbeda menghentikan start |
| SEC-03 | `uji:penerimaan` | Payload tanpa nama, NIK, atau kode anggota |

`pytest` memakai GEE tiruan untuk menguji live, cache, warmup, dan citra. Tes pelatihan memakai data sintetis. Angka dari tes itu **tidak boleh** dilaporkan sebagai akurasi.

## Temuan laporan yang ditutup
V5-05, V6-K17.

## Sisa
- TC-14 membutuhkan GEE. Pada sumber terbuka, pemeriksaan langsung satu lot dapat melewati batas waktu 90 detik, jadi demo memakai cache.
- `JG-AI-001`, `JG-AI-002`, `JG-AI-005`, `JG-TRN-001` s.d. `JG-TRN-004`. Langkahnya ada di [gee-setup.md](../runbook/gee-setup.md) dan [training-pipeline.md](../runbook/training-pipeline.md).
