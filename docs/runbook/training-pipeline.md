# Runbook Pipeline Pelatihan Model (`ai-service/training/`)

1. **Siapkan Sampel Berlabel (`TODO(JG-TRN-001)`):**
   - Simpan di `ai-service/training/labels/samples_v1.csv` (`id, lat, lon, label, labeler_a, labeler_b, block_id`).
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
