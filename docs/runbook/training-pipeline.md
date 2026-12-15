# Runbook Pipeline Pelatihan Model (`ai-service/training/`)

1. **Siapkan Sampel Berlabel (`TODO(JG-TRN-001)`):**
   - Simpan di `ai-service/training/labels/samples_v1.csv` (`id, lat, lon, label, labeler_a, labeler_b, block_id`).
   - Ikuti [pengumpulan-sampel.md](./pengumpulan-sampel.md).
   - Sisihkan minimal 1 blok spasial khusus hold-out (`EXP-HO`) yang tidak pernah disentuh saat tuning.
2. **Ekstraksi Fitur (`01_extract_features.py`):**
   - Mengambil 196 fitur netral tahun (`e_base_00..63`, `e_cur_00..63`, `d_00..63`, `cos_sim`, `euclid_dist`, `coffee_p_base`, `coffee_p_cur`) dari GEE.
3. **Spatial Cross-Validation (`02_spatial_cv.py`):**
   - 5-fold CV berbasis `block_id`, membandingkan **XGBoost** vs **Random Forest**.
   - Kalibrasi `COS_CHANGE_MIN` (EXP-007) lalu isi `COS_CHANGE_MIN` di `web/.env` (ADR-014).
4. **Benchmark Hold-Out (`03_benchmark_whisp.py`):**
   - Bandingkan FPR kopi berpelindung dan recall pembukaan lahan vs peta hutan global dan `openforis-whisp` (EXP-HO).
5. **Model Final & Hash (`04_train_final.py`):**
   - Simpan dict artefak `{model, feature_names, classes, version, trained_at, metrics, years}` ke `ai-service/models/xgboost_gayo.pkl`.
   - Catat `MODEL_SHA256` dan metrik ke File 05 & File 08.

## Perintah

Jalankan dari folder `ai-service/` dengan venv aktif. Lihat semua argumen dengan `--help`.

```bash
python training/01_extract_features.py
python training/02_spatial_cv.py --folds 5
python training/03_benchmark_whisp.py --benchmark <berkas.csv>
python training/04_train_final.py --version <versi>
```

- Berkas `--benchmark` memakai kolom `id,whisp_risk,global_map_risk`.
- Tambahkan `--quick` pada skrip 02 hanya untuk uji coba. Jangan laporkan angka dari mode itu.
- Jalankan skrip 03 satu kali saja. Blok hold-out tidak boleh dipakai untuk penyetelan.
