# Artefak Model (`ai-service/models/`)

Letakkan artefak model terlatih `xgboost_gayo.pkl` di sini.

## Format Artefak (`joblib.dump`)
```python
{
  "model": clf,                # XGBClassifier terlatih
  "feature_names": [...],      # 196 nama fitur netral tahun: e_base_00..63, e_cur_00..63, d_00..63, cos_sim, euclid_dist, coffee_p_base, coffee_p_cur
  "classes": ["HUTAN_ALAMI", "KOPI_BERPELINDUNG", "LAHAN_BARU_DIBUKA", "NON_VEGETASI"],
  "version": "xgb_gayo_v1.0",
  "trained_at": "2026-12-...",
  "metrics": {...},
  "years": {"baseline": 2020, "embedding": 2025, "coffee": 2024}
}
```

- Saat berkas belum ada, `ai-service` tetap start dengan `model="missing"` dan mode `mock` tetap berjalan.
- Saat berkas ada, `MODEL_SHA256` di `.env` **wajib** cocok; jika tidak cocok, proses berhenti dengan `MODEL_HASH_MISMATCH`.
- Jika `years` pada artefak berbeda dengan konfigurasi `.env`, proses berhenti dengan `MODEL_YEARS_MISMATCH`.
