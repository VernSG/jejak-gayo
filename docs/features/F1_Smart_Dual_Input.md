# F1 — Smart Dual-Input & Antrean Offline

## Ringkasan dan nilai bagi pengguna
Memungkinkan pengurus mengunggah CSV/GeoJSON secara massal di desktop dan petugas mencatat kebun langsung di lapangan (< 4 ha dengan titik GPS, ≥ 4 ha dengan mode jalan keliling **WALK**) tanpa kehilangan data saat sinyal hilang.

## User story dan persona
- **P1 — Pengurus:** Mengunggah CSV/GeoJSON ke lot tanpa mengetik ulang.
- **P2 — Petugas Lapangan:** Mencatat kebun ke lot tertentu di `/lapangan` saat offline dan menyinkronkannya otomatis saat sinyal kembali.

## Alur ujung ke ujung
```mermaid
sequenceDiagram
  participant F as /lapangan (Browser)
  participant IDB as IndexedDB
  participant API as Next.js /api/sync
  F->>IDB: Enqueue PLOT_CREATE + client_uuid + lot_id
  F->>API: POST /api/sync (saat online / tiap 60 s / manual / backoff)
  API-->>F: {accepted, duplicates, failed}
  F->>IDB: Hapus accepted & duplicates, tandai failed
```

## Modul yang terlibat
- [web/lib/offline/README.md](../../web/lib/offline/README.md)
- [web/lib/validation/README.md](../../web/lib/validation/README.md)
- [web/app/README.md](../../web/app/README.md)

## Layar dan state UI
- **Empty:** Form kosong + pratinjau CSV belum dipilih.
- **Loading:** "Mengambil lokasi…" / "Mengimpor…".
- **Offline-Queued:** "Offline · N menunggu sinkron".
- **Error:** 422 kolom CSV hilang, `PLOT_CODE_EXISTS`, atau 401 `AUTH_REQUIRED` saat sinkron.
- **Perlu Perbaikan:** Item yang ditolak server tampil dengan alasan, kolom kode kebun, serta tombol Kirim Ulang dan Hapus.
- **Success:** Ringkasan `imported`/`rejected` atau toast antrean tersimpan.

## API dan data
- `POST /api/lots/{id}/import`, `GET /api/field/bootstrap`, `POST /api/plots`, `POST /api/sync`
- Tabel: `plots` (`source IN ('CSV','GEOJSON','GPS','WALK')`, `geom_hash`, `capture_meta_json`, `client_uuid`), `lot_plots`.

## Kriteria penerimaan
```gherkin
Feature: Mode WALK & Antrean Offline
  Scenario: Kebun >= 4 ha di lapangan
    Given luas deklarasi 4.5 ha di /lapangan
    When petugas memilih mode WALK dan merekam minimal 3 titik
    Then poligon tertutup dikirim dengan source "WALK" dan lot_id wajib
```

## Definisi selesai
- Kegagalan jaringan dicoba ulang dengan jeda 5, 10, 20 detik dan seterusnya (maksimal 5 menit).
- Ambang WALK dan 4 ha dibaca dari `RULES` lewat `/api/field/bootstrap`.
- Impor CSV/GeoJSON, MultiPolygon dipecah `-1`/`-2`, poligon berlubang ditolak, `/lapangan` titik + WALK + IndexedDB + SW berjalan.

## Rencana implementasi lanjutan
- Kalibrasi parameter `WALK_MAX_ACCURACY_M` dan `WALK_MIN_STEP_M` saat uji lapangan dengan petugas (`TODO(JG-OFF-001)`, P1).

## Pengujian
- `TC-01` s.d. `TC-07`, `TC-30`, `web/tests/offline.test.ts`, `npm run uji:penerimaan`.
- Hasil: [F1_HASIL.md](../hasil/F1_HASIL.md).

## Risiko dan batasan
- GPS browser membutuhkan HTTPS pada perangkat ponsel (`setup-lokal.md`).
