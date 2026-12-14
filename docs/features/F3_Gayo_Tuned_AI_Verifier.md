# F3 — Gayo-Tuned AI Verifier

## Ringkasan dan nilai bagi pengguna
Mengklasifikasikan kebun menjadi 4 kelas (`HUTAN_ALAMI`, `KOPI_BERPELINDUNG`, `LAHAN_BARU_DIBUKA`, `NON_VEGETASI`) menggunakan embedding AlphaEarth dan probabilitas kopi FDP tanpa mengirim identitas petani ke layanan AI.

## User story dan persona
- **P1 — Pengurus:** Ingin membedakan kebun kopi berpelindung lama dari hutan alami atau pembukaan lahan pasca-2020.

## Alur ujung ke ujung
```mermaid
sequenceDiagram
  participant WEB as web/ (ai/client.ts)
  participant AI as ai-service (/v1/verify)
  participant GEE as GEE / Cache / Mock
  WEB->>AI: POST /v1/verify {X-Internal-Key, years, plots[plot_id, geom_hash, geometry]}
  AI->>GEE: Mode mock (shared/fixtures) / cache / live
  AI-->>WEB: VerifyResponse (tanpa light/reason_code)
```

## Modul yang terlibat
- [ai-service/README.md](../../ai-service/README.md)
- [web/lib/ai/README.md](../../web/lib/ai/README.md)

## Layar dan state UI
- **Loading:** Bilah progres `done/total` di dashboard lot (polling 2 detik).
- **Error:** `YEARS_MISMATCH` jika tahun web ≠ ai-service, atau `AI_UNAVAILABLE` jika GEE/ai-service mati.
- **Success:** Rincian probabilitas 4 kelas, keyakinan, `cos_sim`, `euclid_dist`, `coffee_p_base/cur` tampil di panel detail.

## API dan data
- `POST /v1/verify`, `GET /health`, `POST /v1/warmup`
- Tabel: `check_runs`, `checks`.

## Kriteria penerimaan
```gherkin
Feature: Integritas & Tahun Model
  Scenario: Tahun web dan ai-service berbeda
    Given web memakai EMBEDDING_YEAR=2025 dan ai-service 2024
    When cek dijalankan
    Then run berstatus FAILED dengan error_code "YEARS_MISMATCH"
```

## Definisi selesai
- Mode `mock` berjalan end-to-end; kerangka `live`, `cache`, `check_datasets.py`, dan `training/01..04` siap diisi data nyata.

## Rencana implementasi lanjutan
- Pasang Service Account GEE (`TODO(JG-AI-001)`, P0), verifikasi tahun dataset (`TODO(JG-AI-002)`, P0), siapkan sampel berlabel (`TODO(JG-TRN-001)`, P0), latih model & isi `MODEL_SHA256` (`TODO(JG-TRN-004)`, P0).

## Pengujian
- `TC-14` s.d. `TC-17`, `ai-service/tests/test_ai_service.py` (8 tes lulus), 3 varian `smoke-e2e.ts`.

## Risiko dan batasan
- Sebelum model dilatih pada sampel Gayo berlabel, sistem berjalan dalam mode simulasi (`AI_MODE=mock`).
