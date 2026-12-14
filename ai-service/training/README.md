# `ai-service/training/` — Pipeline Pelatihan & Evaluasi Model

## Tujuan
Menyediakan alur pelatihan model 4 kelas berbasis sampel berlabel Aceh Tengah & Bener Meriah dengan Spatial Cross-Validation (5-fold blok spasial) dan benchmark terhadap peta hutan global serta `openforis-whisp`.

## Kebutuhan yang ditangani
FR-09, FR-10, KPI-01..KPI-03; Risiko `T-01`, `T-02`.

## Posisi dalam arsitektur
Pipeline offline untuk menghasilkan artefak `ai-service/models/xgboost_gayo.pkl`.

## Kontrak
- `01_extract_features.py` — Ekstraksi 196 fitur netral tahun dari GEE
- `02_spatial_cv.py` — Spatial CV XGBoost vs Random Forest & kalibrasi `COS_CHANGE_MIN`
- `03_benchmark_whisp.py` — Benchmark FPR & recall pada blok hold-out (`EXP-HO`)
- `04_train_final.py` — Pelatihan final, simpan `.pkl` + `years` + SHA-256

## Aturan dan ambang
Blok hold-out (`EXP-HO`) tidak pernah dipakai selama tuning hiperparameter.

## Dependensi
`xgboost`, `scikit-learn`, `pandas`, `numpy`, `joblib`, `earthengine-api`.

## Cara menjalankan dan menguji
Lihat [docs/runbook/training-pipeline.md](../../docs/runbook/training-pipeline.md).

## Test case terkait
`EXP-001`..`EXP-HO` (File 05 & File 08).

## Status implementasi
| Bagian | Status |
| --- | --- |
| Kerangka skrip `01..04` | Kerangka |
| Sampel berlabel & model terlatih | Belum |

## Langkah lanjutan
1. `TODO(JG-TRN-001)` s.d. `TODO(JG-TRN-004)`.

## Keputusan terkait
[ADR-004](../docs/decisions/ADR-001_006_ringkasan.md), [ADR-007](../docs/decisions/ADR-007_tahun_data.md).
