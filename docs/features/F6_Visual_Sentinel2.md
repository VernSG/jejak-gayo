# F6 — Visual Pembanding Sentinel-2 (2020 vs Saat Ini)

## Ringkasan dan nilai bagi pengguna
Menampilkan dua gambar komposit RGB Sentinel-2 SR Harmonized (tahun baseline 2020 vs tahun saat ini) di panel detail kebun agar pengurus dapat menjelaskan kondisi tutupan lahan kepada petani secara visual.

## User story dan persona
- **P1 — Pengurus:** Ingin menunjukkan perbandingan visual 2020 vs tahun saat ini untuk kebun Merah atau Kuning.

## Alur ujung ke ujung
```mermaid
sequenceDiagram
  participant UI as Panel Detail
  participant WEB as GET /api/plots/{id}/thumb/{which}
  participant AI as GET /v1/thumbs/{key}
  UI->>WEB: Minta gambar base / current
  WEB->>WEB: Cek kepemilikan koperasi
  WEB->>AI: Proxy dengan X-Internal-Key
  AI-->>UI: image/png (atau 404 jika belum di-cache)
```

## Modul yang terlibat
- [ai-service/app/README.md](../../ai-service/app/README.md)
- [web/app/api/README.md](../../web/app/api/README.md)

## Layar dan state UI
- **Empty / Belum tersedia:** Teks *"Gambar belum tersedia"* tanpa merusak panel detail.
- **Success:** Dua gambar berdampingan berlabel tahun data run (contoh: 2020 dan 2025), dengan garis batas kebun.

## API dan data
- `GET /api/plots/{id}/compare`, `GET /api/plots/{id}/thumb/{which}`, `GET /v1/thumbs/{key}`
- Kolom: `checks.thumb_base_key`, `checks.thumb_cur_key`, `checks.thumb_bbox_json`.

## Kriteria penerimaan
```gherkin
Feature: Proxy Thumbnail Lintas Koperasi
  Scenario: Akses thumbnail milik koperasi lain
    Given pengguna login di koperasi KOP-LAIN
    When meminta /api/plots/{id_kop_dev}/thumb/base
    Then sistem menjawab 404
```

## Definisi selesai
- Proxy, garis batas, dan kode pengambilan Sentinel-2 + Cloud Score+ selesai. Uji dengan GEE nyata menunggu kredensial (`TODO(JG-AI-003)`).

## Rencana implementasi lanjutan
- Aktifkan & verifikasi `fetch_s2_rgb_thumb` dengan Cloud Score+ (`TODO(JG-AI-003)`, P1) dan warmup demo (`TODO(JG-AI-005)`, P0).

## Pengujian
- `TC-24`, `SEC-08`, `ai-service/tests/test_live_cache.py`.
- Hasil: [F6_HASIL.md](../hasil/F6_HASIL.md).

## Risiko dan batasan
- Wilayah Gayo berawan dapat menyisakan area kosong bila ambang Cloud Score+ terlalu ketat (`config.yaml`).
