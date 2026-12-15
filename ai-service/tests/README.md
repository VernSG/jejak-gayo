# `ai-service/tests/` — Suite Uji Pytest

## Tujuan
Menguji endpoint `/health`, keamanan `X-Internal-Key` (401), mode mock berdasarkan `geom_hash`, determinisme `cache_key`, penanganan properti hilang (`NaN`/`NO_DATA_YEAR`), serta penolakan `MODEL_HASH_MISMATCH` dan `MODEL_YEARS_MISMATCH`.

## Kebutuhan yang ditangani
FR-08..FR-10, FR-15, NFR-13.

## Posisi dalam arsitektur
Menguji `ai-service/app/` menggunakan `fastapi.testclient.TestClient`.

## Kontrak
`test_ai_service.py` (8 test cases).

## Aturan dan ambang
Dijalankan dengan `pytest.ini` (`pythonpath = .`).

## Dependensi
`pytest`, `httpx`.

## Cara menjalankan dan menguji
```bash
pytest -v
```

## Test case terkait
`TC-17`, `MODEL_HASH_MISMATCH`, `MODEL_YEARS_MISMATCH`.

## Status implementasi
| Bagian | Status |
| --- | --- |
| `test_ai_service.py` dan berkas uji lain (38 tes) | Selesai. Tanpa pustaka OpenMP: 36 lulus, 2 dilewati. `conftest.py` menjaga agar tes tidak membaca `.env` lokal |

## Langkah lanjutan
1. Tambah uji integrasi `live` saat kredensial GEE tersedia.

## Keputusan terkait
[ADR-007](../../docs/decisions/ADR-007_tahun_data.md), [ADR-013](../../docs/decisions/ADR-013_geom_hash_dan_mock_ganda.md).
