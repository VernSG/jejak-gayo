# `ai-service/` — Layanan AI Verifier (Python FastAPI)

## Tujuan
Menyediakan endpoint internal `/v1/verify`, `/v1/thumbs/{key}`, `/v1/warmup`, dan `/health` untuk ekstraksi fitur satelit (AlphaEarth + FDP Coffee), inferensi XGBoost 4 kelas, cache fitur/thumbnail, dan mode simulasi (`mock`).

## Kebutuhan yang ditangani
FR-08..FR-10, FR-14, FR-15, FR-19, NFR-05..NFR-08; Risiko `T-01`..`T-05`.

## Posisi dalam arsitektur
Kontainer **AI Service** (C4 L2). Hanya menerima `plot_id` acak, `geom_hash`, geometri, `input_mode`, dan `buffer_m` dari `web/` dengan header `X-Internal-Key`.

## Kontrak
Lihat [shared/contracts/openapi.yaml](../shared/contracts/openapi.yaml). Tanpa `light`/`reason_code` (K-09).

## Aturan dan ambang
Tahun data & buffer dikonfigurasi di `.env`; parameter visual Sentinel-2 di `config.yaml`.

## Dependensi
`fastapi`, `uvicorn`, `pydantic`, `pydantic-settings`, `earthengine-api`, `xgboost`, `scikit-learn`, `numpy`, `pandas`, `joblib`, `pillow`, `pyyaml`, `requests`, `pytest`, `httpx`.

## Cara menjalankan dan menguji
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
pytest
```

## Test case terkait
`TC-14`..`TC-17`, `SEC-03`, `ai-service/tests/test_ai_service.py`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| FastAPI, security, schemas, mock, cache, model loader | Selesai |
| GEE live & thumbnail Sentinel-2 | Kode selesai; belum diuji dengan GEE nyata |
| Skrip training `01..04` | Kode selesai; sampel berlabel belum ada |

## Langkah lanjutan
1. `TODO(JG-AI-001)`: Pasang Service Account GEE.
2. `TODO(JG-AI-002)`: Jalankan `scripts/check_datasets.py`.
3. `TODO(JG-TRN-004)`: Latih model final & isi `MODEL_SHA256`.

## Keputusan terkait
[ADR-003](../docs/decisions/ADR-001_006_ringkasan.md), [ADR-007](../docs/decisions/ADR-007_tahun_data.md), [ADR-011](../docs/decisions/ADR-011_visual_sentinel2.md).
