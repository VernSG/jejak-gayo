# `ai-service/app/` — Modul Aplikasi FastAPI

## Tujuan
Berisi implementasi endpoint FastAPI, validasi `X-Internal-Key`, pemuatan model dengan cek SHA-256 & tahun, pembangun 196 fitur netral tahun, klien GEE, cache, mock deterministik, dan kerangka thumbnail Sentinel-2.

## Kebutuhan yang ditangani
FR-08..FR-10, FR-14, FR-15, FR-19, NFR-08.

## Posisi dalam arsitektur
Kontainer **AI Service** (C4 L3).

## Kontrak
- `main.py`: `/health`, `/v1/verify`, `/v1/thumbs/{key}`, `/v1/warmup`
- `security.py`: `verify_internal_key` (401 jika tidak cocok)
- `model.py`: `load_optional_model` (boleh `missing`, tolak `MODEL_HASH_MISMATCH` & `MODEL_YEARS_MISMATCH`)
- `features.py`: `build_vector` (196 fitur netral tahun, properti hilang → NaN)
- `mock.py`: `run_mock_verify` (baca `shared/fixtures/demo_results.json`)

## Aturan dan ambang
`DEFAULT_BUFFER_M=30`, `GEE_TIMEOUT_S=45`.

## Dependensi
Lihat `ai-service/requirements.txt`.

## Cara menjalankan dan menguji
`pytest` di `ai-service/`.

## Test case terkait
`TC-14`..`TC-17`, `ai-service/tests/test_ai_service.py`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `main.py`, `settings.py`, `security.py`, `schemas.py`, `features.py`, `model.py`, `cache.py`, `mock.py` | Selesai |
| `gee_client.py`, `thumbs.py`, `/v1/warmup` | Kode selesai; belum diuji dengan GEE nyata |

## Langkah lanjutan
1. `TODO(JG-AI-001)`, `TODO(JG-AI-002)`, `TODO(JG-AI-003)`, `TODO(JG-AI-005)`.

## Keputusan terkait
[ADR-013](../../docs/decisions/ADR-013_geom_hash_dan_mock_ganda.md), [ADR-014](../../docs/decisions/ADR-014_keputusan_tunggal_dan_rules.md).
