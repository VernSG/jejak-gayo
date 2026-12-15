# Backlog Tugas Tersisa (`TODO(JG-...)`)

Seluruh `TODO(JG-...)` di dalam kode **wajib** memiliki baris yang cocok di tabel ini.

## Prioritas P0 (Pemblokir Demo Day & Model Nyata)

| ID | Modul | Fitur | FR/NFR | Prioritas | Deskripsi | Kriteria Selesai | File |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `JG-GEO-001` | `web/data/boundaries` | F2 | FR-06 | P0 | Ganti boundary placeholder dengan batas resmi Aceh Tengah ∪ Bener Meriah berlisensi tercatat | File GeoJSON resmi terpasang dan diuji dengan `sanitizer.test.ts` | [aceh_tengah_bener_meriah.DEV_PLACEHOLDER.geojson](../../web/data/boundaries/aceh_tengah_bener_meriah.DEV_PLACEHOLDER.geojson) |
| `JG-SEED-001` | `web/data/seed` | F1/F3 | FR-19 | P0 | Isi koordinat demo asli dari set uji berlabel menggantikan data SINTETIS | `demo_lot.csv` & fixture memakai koordinat set uji berlabel | [web/data/seed/README.md](../../web/data/seed/README.md) |
| `JG-AI-001` | `ai-service/app` | F3 | FR-08 | P0 | Pasang Service Account GEE JSON di `secrets/gee-key.json` dan uji `init_gee()` | `/health` menjawab `"gee": "ok"` | [ai-service/app/gee_client.py](../../ai-service/app/gee_client.py) |
| `JG-AI-002` | `ai-service/app` | F3 | FR-09 | P0 | Jalankan `scripts/check_datasets.py` untuk verifikasi tahun AlphaEarth & nama band FDP Coffee | Tahun & band terkonfirmasi di `.env` | [ai-service/app/gee_client.py](../../ai-service/app/gee_client.py) |
| `JG-TRN-001` | `ai-service/training` | F3 | FR-09 | P0 | 500 titik calon sudah dibuat di `labels/candidates_v1/`. Model [pra-rilis](../hasil/Model_Pra_Rilis_Peta_20261215.md) dengan label peta terbuka sudah berjalan. Sisa untuk angka resmi: dua pelabel mengisi label, lalu gabungkan (`samples_v1.csv`) + blok Spatial CV dan ekstrak 196 fitur | `samples_v1.csv` & fitur hasil ekstraksi tersimpan | [ai-service/training/01_extract_features.py](../../ai-service/training/01_extract_features.py) |
| `JG-TRN-002` | `ai-service/training` | F3 | FR-09 | P0 | Skrip selesai. Sudah dijalankan dengan label peta terbuka (pra-rilis). Sisa: ulangi dengan label manusia (XGBoost vs RF) dan kalibrasi `COS_CHANGE_MIN` | Nilai `COS_CHANGE_MIN` & hasil `EXP-002..007` tercatat | [ai-service/training/02_spatial_cv.py](../../ai-service/training/02_spatial_cv.py) |
| `JG-TRN-004` | `ai-service/training` | F3 | FR-10 | P0 | Skrip selesai. Model pra-rilis sudah dimuat. Sisa: latih model resmi (`04_train_final.py`), simpan `xgboost_gayo.pkl`, isi `MODEL_SHA256` | `/health` menjawab `"model": "loaded"` | [ai-service/training/04_train_final.py](../../ai-service/training/04_train_final.py) |
| `JG-DEC-001` | `web/config` | F4 | FR-11 | P0 | Isi `COS_CHANGE_MIN` hasil kalibrasi `EXP-007` ke `web/.env` | Kebun kopi stabil menghasilkan Hijau `STABLE_SHADE_COFFEE` | [web/config/README.md](../../web/config/README.md) |
| `JG-AI-005` | `ai-service/app` | F3/F6 | FR-19 | P0 | Kode `/v1/warmup` selesai. TC-16 dan TC-27 lulus dengan data terbuka dan jaringan diblokir. Sisa: isi ulang cache setelah model resmi ada | `cache/` terisi dan demo berjalan tanpa internet | [ai-service/app/main.py](../../ai-service/app/main.py) |

## Prioritas P1 (Pelengkap Verifikasi & Uji Lapangan)

| ID | Modul | Fitur | FR/NFR | Prioritas | Deskripsi | Kriteria Selesai | File |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `JG-TRN-003` | `ai-service/training` | F3 | KPI-03 | P1 | Skrip selesai. Sisa: jalankan `03_benchmark_whisp.py` pada blok hold-out (`EXP-HO`) | Tabel benchmark File 05 terisi | [ai-service/training/03_benchmark_whisp.py](../../ai-service/training/03_benchmark_whisp.py) |
| `JG-AI-003` | `ai-service/app` | F6 | FR-14 | P1 | Kode `fetch_s2_rgb_thumb` dan garis kebun selesai. TC-24 lulus dengan citra dari arsip terbuka. Sisa: verifikasi jalur GEE | Thumbnail PNG 256px tersimpan & tampil di UI | [ai-service/app/thumbs.py](../../ai-service/app/thumbs.py) |
| `JG-OFF-001` | `web/lib/offline` | F1 | FR-04 | P1 | Kalibrasi `WALK_MAX_ACCURACY_M` dan `WALK_MIN_STEP_M` saat uji lapangan dengan ponsel | Parameter WALK tervalidasi di kebun ≥ 4 ha | [web/lib/offline/README.md](../../web/lib/offline/README.md) |

## Prioritas P2 (Pasca-Hackathon / Pilot)

| ID | Modul | Fitur | FR/NFR | Prioritas | Deskripsi | Kriteria Selesai | File |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `JG-AUTH-001` | `web/lib/auth` | F0 | NFR-09 | P2 | Hardening produksi: rotasi `SESSION_SECRET`, HTTPS reverse proxy, audit log ekspor | Checklist keamanan pilot terpenuhi | [web/lib/auth/README.md](../../web/lib/auth/README.md) |
| `JG-DEP-001` | `web` | — | NFR-09 | P2 | Naikkan Next.js ke v16 dan zod ke v4 untuk menutup 3 temuan `npm audit --omit=dev` (1 moderate, 2 high). Kedua versi adalah perubahan mayor | `npm audit --omit=dev` bersih dan semua uji lulus | [web/package.json](../../web/package.json) |

## Selesai (15 Desember 2026)

| ID | Pekerjaan | Bukti |
| --- | --- | --- |
| `JG-OFF-002` | Backoff sinkron offline 5 s sampai 5 menit | [F1_HASIL](../hasil/F1_HASIL.md) |
| `JG-OFF-003` | Ambang WALK dan 4 ha di `/lapangan` berasal dari bootstrap | [F1_HASIL](../hasil/F1_HASIL.md) |
| `JG-AI-006` | Model ditolak bila `MODEL_SHA256` kosong atau salah | [F3_HASIL](../hasil/F3_HASIL.md) |
| `JG-UI-001` | Run yang gagal tampil di dashboard lot | [F4_HASIL](../hasil/F4_HASIL.md) |
| `JG-DOC-001` | Dokumen lomba v1.1 selaras dengan repo | [CHANGELOG](../lomba/CHANGELOG_dokumen.md) |
