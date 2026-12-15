# 09 — PRD Lengkap dan Panduan Teknis JEJAK GAYO

> Product Requirements Document berstandar ISO/IEC/IEEE 29148:2018, gaya RFC rekayasa modern, Gherkin, MoSCoW, dan ISO/IEC 25010. Ditujukan untuk tim developer dan coding agent yang membangun JEJAK GAYO dari repositori kosong sampai siap live demo dalam 3 hari hackathon. Sitasi memakai nomor IEEE File 02.

## 0. Metadata dan Kendali Dokumen

| Atribut | Isi |
| --- | --- |
| ID Dokumen | JG-POLIVEN26-PRD-09 |
| Judul | PRD Lengkap dan Panduan Teknis JEJAK GAYO |
| Versi | v1.1 |
| Tanggal | 15 Desember 2026 |
| Status | Draft — siap ditinjau (RFC: terbuka untuk komentar sampai 20 Des 2026) |
| Pemilik produk | [Isi Nama Ketua Tim] |
| Penulis | [Isi Nama] — [Isi Peran] |
| Peninjau | [Isi Nama Pengembang AI], [Isi Nama Pengembang Aplikasi] |
| Disetujui | [Isi Nama Ketua Tim/Dosen Pembina] |
| Standar acuan | ISO/IEC/IEEE 29148:2018 · Gherkin · MoSCoW · ISO/IEC 25010 · OpenAPI 3.1 · ADR |
| Dokumen terkait | File 03 (PoC), File 04 (Arsitektur/ADR/SBOM), File 05 (Pengujian), File 06 (Risiko), File 08 (Logbook) |

**Riwayat revisi**

| Versi | Tanggal | Perubahan | Penulis |
| --- | --- | --- | --- |
| v0.1 | 15 Des 2026 | Draf awal dalam paket luaran gabungan | [Isi Nama] |
| v0.2 | 15 Des 2026 | Dipecah menjadi file Markdown tersendiri | [Isi Nama] |
| v1.0 | 15 Des 2026 | Struktur ISO 29148: MoSCoW, journey, Gherkin per FR, NFR ISO 25010, state UI, OpenAPI 3.1, RTM | [Isi Nama] |
| v1.1 | 15 Des 2026 | Penyelarasan K-01..K-18 dan penyamaan Bab 7–11 dengan kode: WALK, lot_id lapangan, GEOM_LATLON_SWAPPED, tahun terkonfigurasi, Sentinel-2 RGB, label CACHE/MOCK, geom_hash, merge.ts tunggal, rules.ts, check_runs, manajemen persetujuan & name_consent, login lockout, ADR-007..019 | Tim JEJAK GAYO |

**Daftar isi**

1. Problem Statement, Objectives, dan Success Metrics
2. Scope dan Explicit Non-Goals (MoSCoW)
3. User Personas dan User Journeys
4. Functional Requirements, User Stories, dan Acceptance Criteria (Gherkin)
5. Non-Functional Requirements (ISO/IEC 25010)
6. Architecture Decision Records dan System Boundaries
7. UI/UX Screen Specs dan State Transitions
8. Data Schema, Spatial Rules, dan OpenAPI 3.1 Contract
9. ML Inference Pipeline dan Demo Fallback Spec
10. Requirements Traceability Matrix
11. Monorepo, .env.example, Local Setup Runbook, dan Sprint 3 Hari

**Konvensi kebutuhan (ISO/IEC/IEEE 29148).** "Harus" = wajib dan dapat diverifikasi; "sebaiknya" = diinginkan. Setiap kebutuhan punya ID unik, prioritas MoSCoW, kriteria penerimaan, dan jejak ke endpoint serta test case (Bab 10).

## 1. Problem Statement, Objectives, dan Success Metrics

### 1.1 Problem statement

Pengurus koperasi kopi di Aceh Tengah dan Bener Meriah wajib membuktikan bahwa kebun anggotanya tidak berasal dari hutan yang dibuka setelah 31 Desember 2020, dengan lokasi kebun berkoordinat minimal 6 desimal [1]; kewajiban ini berlaku mulai 30 Desember 2026 untuk operator besar dan menengah [2], [18]. Kurang dari 1% petani kecil mandiri di Indonesia saat ini memenuhi syarat penelusuran tersebut [4]. Koperasi tidak punya alat untuk mengecek data sendiri, dan peta hutan global sering membaca kebun kopi berpelindung sebagai hutan: hanya 2 dari 21 peta global memenuhi semua indikator EUDR [5], [9].

### 1.2 Objectives

| ID | Tujuan | Ukuran keberhasilan |
| --- | --- | --- |
| O-1 | Koperasi tahu kebun mana yang aman, perlu perbaikan data, atau wajib dicek lapangan sebelum lot dijual ke pembeli Eropa | KPI-01, KPI-05 |
| O-2 | Mengurangi salah tanda kopi berpelindung dibanding peta hutan global [9] | KPI-02, KPI-03 |
| O-3 | Pencatatan lapangan tidak kehilangan data saat sinyal lemah | KPI-08 |
| O-4 | Mencapai TKT 4 pada Demo Day 31 Desember 2026 [17] | KPI-07 + exit criteria File 05 |

### 1.3 Success metrics (KPI)

| ID | Jenis | KPI | Target MVP | Cara ukur |
| --- | --- | --- | --- | --- |
| KPI-01 | Teknis | Overall accuracy model pada blok hold-out spasial | ≥ 85% (target desain) | File 05 Model Card |
| KPI-02 | Teknis | Recall kelas LAHAN_BARU_DIBUKA | Tidak lebih rendah dari pembanding; target final [Isi bersama mitra] | File 05 |
| KPI-03 | Teknis | FPR kopi berpelindung | Lebih rendah dari peta global dan Whisp [16] | File 05 benchmark |
| KPI-04 | Teknis | Latensi cek 1 kebun | p95 ≤ 30 s (LIVE); ≤ 2 s (CACHE) — target desain | Log `latency_ms` |
| KPI-05 | Operasional | Waktu dari input kebun sampai status tampil | ≤ 5 menit per anggota (median) | File 05 OPS-01 |
| KPI-06 | Operasional | Kemudahan pakai (SUS) | [Isi target bersama mitra] | File 05 Bagian IV |
| KPI-07 | Mutu | Test case Critical/Major lulus | 100% | File 05 Test Summary Report |
| KPI-08 | Keandalan | Entri offline hilang | 0 | TC-05 … TC-07 |

## 2. Scope dan Explicit Non-Goals (MoSCoW)

| Prioritas | Item | FR terkait |
| --- | --- | --- |
| **Must** | Lot; impor CSV/GeoJSON; titik GPS < 4 ha; poligon ≥ 4 ha; antrean offline | FR-01 … FR-05 |
| **Must** | Auto-Sanitizer Turf.js; gerbang sebelum AI | FR-06, FR-07 |
| **Must** | AI Verifier (AlphaEarth [12] + FDP Coffee [13] + XGBoost); integritas model; lampu + saran | FR-08 … FR-12 |
| **Must** | Paket bukti GeoJSON + PDF; mode live/cache/mock; persetujuan petani; akses per koperasi; ringkasan lot | FR-13, FR-15, FR-16, FR-18, FR-20 |
| **Should** | Visual 2020 vs saat ini; jejak audit; warmup cache; service worker app shell `/lapangan` | FR-14, FR-17, FR-19, NFR-01 |
| **Could** | Uji GNSS eksternal; penggeser opasitas before/after; tombol "tandai sudah dicek lapangan"; ekspor CSV pendamping | — |
| **Won't (MVP)** | Pembukuan/transaksi/stok gudang (bukan pengganti ERP); kirim otomatis ke sistem informasi UE; cek legalitas lahan; multi-tenant penuh/SSO; aplikasi native; pelatihan ulang model dari UI; komoditas selain kopi; citra komersial berbayar; notifikasi WhatsApp/SMS; cek AI saat offline | — |

## 3. User Personas dan User Journeys

### 3.1 Personas

| Persona | Konteks | Tujuan | Hambatan |
| --- | --- | --- | --- |
| **P1 — Pengurus Koperasi** | Mengelola anggota dan lot ekspor dari laptop di kantor koperasi; paham spreadsheet, tidak paham GIS | Tahu lot aman dijual ke pembeli Eropa; tahu apa yang harus diperbaiki | Tidak punya alat cek; kesalahan baru ketahuan setelah ditolak eksportir |
| **P2 — Petugas Lapangan** | Mengunjungi kebun dengan ponsel Android; sinyal sering hilang | Mencatat titik/batas kebun cepat tanpa kehilangan data | Sinyal lemah; GPS kurang akurat di bawah kanopi |
| **P3 — Petani Anggota** (pemangku kepentingan) | Pemilik data kebun; tidak memakai aplikasi | Kopinya tetap terjual; datanya aman | Takut dituduh membuka hutan |

### 3.2 Journey P1 — menyiapkan lot untuk pembeli Eropa

| Langkah | Aksi pengguna | Layar / touchpoint | Respons sistem | Titik rawan |
| --- | --- | --- | --- | --- |
| 1 | Membuat lot "Panen 2026/2027" | Dashboard | Lot DRAFT | — |
| 2 | Mengunggah CSV daftar kebun | Input → Unggah file | Ringkasan diterima/ditolak + galat per baris | Format kolom |
| 3 | Menjalankan cek | Dashboard | Progres x/n; status per kebun | GEE lambat → label mode |
| 4 | Membuka kebun Kuning/Merah | Panel detail | Saran aksi + visual 2020 vs saat ini | Menjelaskan Merah ke petani |
| 5 | Memperbaiki data / menjadwalkan cek lapangan | Input / catatan | Cek ulang kebun | — |
| 6 | Mengekspor paket bukti | Modal ekspor | GeoJSON + PDF + SHA-256 | Persetujuan petani belum lengkap |

### 3.3 Journey P2 — mencatat kebun di lokasi bersinyal lemah

| Langkah | Aksi pengguna | Layar / touchpoint | Respons sistem | Titik rawan |
| --- | --- | --- | --- | --- |
| 1 | Membuka `/lapangan` saat masih ada sinyal | Mode lapangan | App shell tersimpan (P1) | Halaman belum pernah dimuat |
| 2 | Memilih anggota, mengisi luas | Form | Mode titik/poligon dipilih otomatis dari luas | Luas ≥ 4 ha |
| 3 | Menekan "Ambil titik GPS" | Tombol besar | Lat/lon + akurasi | Akurasi rendah di bawah kanopi |
| 4 | Menyimpan saat offline | Lencana jaringan | "N menunggu sinkron" | — |
| 5 | Kembali ke area bersinyal | Otomatis | Sinkron; antrean kosong | Gagal parsial → entri ditandai |

## 4. Functional Requirements, User Stories, dan Acceptance Criteria

| ID | Nama | MoSCoW | Pernyataan kebutuhan |
| --- | --- | --- | --- |
| FR-01 | Membuat lot | Must | Sistem harus memungkinkan pengurus membuat lot dengan `lot_code` dan `harvest_season` yang unik per koperasi. |
| FR-02 | Impor CSV/GeoJSON | Must | Sistem harus mengimpor CSV (`kode_anggota, nama_petani, desa, kode_kebun, lat, lon, luas_ha`) dan GeoJSON (Point/Polygon/MultiPolygon dipecah). |
| FR-03 | Ambil titik GPS | Must | Sistem harus mengambil lokasi perangkat dengan `enableHighAccuracy: true` dan batas waktu 20 detik, lalu menampilkan lat/lon 6 desimal dan akurasi. |
| FR-04 | Poligon untuk kebun ≥ 4 ha | Must | Sistem harus mewajibkan poligon untuk kebun dengan luas deklarasi ≥ 4 ha (EUDR mensyaratkan poligon untuk > 4 ha [1]; ≥ 4 ha dipakai sebagai margin aman); di lapangan dicatat dengan mode jalan keliling (WALK) berbasis `watchPosition` (`leaflet-draw` dikeluarkan dari MVP). |
| FR-05 | Antrean offline | Must | Sistem harus menyimpan entri lapangan di IndexedDB dengan `client_uuid` dan `lot_id` wajib, serta menyinkronkannya otomatis maupun manual tanpa duplikasi; snapshot lot & anggota di-cache lewat `GET /api/field/bootstrap`. |
| FR-06 | Auto-Sanitizer | Must | Sistem harus menjalankan aturan sanitasi §8.2 (termasuk `GEOM_LATLON_SWAPPED` sebelum `GEOM_LATLON_RANGE`/`GEOM_OUT_OF_DISTRICT`, serta penolakan poligon berlubang `GEOM_RING_INVALID`) dan menyimpan galat terstruktur di `sanitizer_issues`. |
| FR-07 | Gerbang sebelum AI | Must | Sistem tidak boleh mengirim kebun dengan galat ERROR ke AI Service. |
| FR-08 | Panggilan AI | Must | Sistem harus memanggil `/v1/verify` per batch `AI_BATCH_SIZE` dengan header `X-Internal-Key`. |
| FR-09 | Fitur satelit | Must | AI Service harus menghitung fitur netral tahun (`e_base_*`, `e_cur_*`, `d_*`, `cos_sim`, `euclid_dist`, `coffee_p_base`, `coffee_p_cur`) dengan baseline 2020, embedding 2025 (fallback 2024), dan FDP Coffee 2020 vs 2024 [12], [13]; UI/PDF menyatakan pembukaan setelah tahun terakhir tidak terdeteksi. |
| FR-10 | Integritas model | Must | AI Service boleh start tanpa file model (`model=missing`, live → 503 `MODEL_NOT_LOADED`), tetapi harus menolak start bila file model ada dan `MODEL_SHA256` kosong (`MODEL_HASH_MISSING`), SHA-256 tidak cocok (`MODEL_HASH_MISMATCH`), atau `years` model ≠ konfigurasi (`MODEL_YEARS_MISMATCH`). |
| FR-11 | Lampu lalu lintas | Must | Keputusan lampu tunggal di `web/lib/decision/merge.ts` (11 aturan berurutan); selama `COS_CHANGE_MIN` kosong, `KOPI_BERPELINDUNG` menjadi Kuning `THRESHOLD_UNCALIBRATED` (tidak ada Hijau). |
| FR-12 | Teks saran Indonesia | Must | Sistem harus memetakan setiap `reason_code` ke satu kalimat saran di `messages.id.ts`. |
| FR-13 | Paket bukti | Must | Sistem harus menghasilkan GeoJSON RFC 7946 (6 desimal [1]) dan PDF ringkas, menyimpannya di `EVIDENCE_DIR`, dan mencatat SHA-256. |
| FR-14 | Visual 2020 vs saat ini | Should | Sistem harus menampilkan komposit RGB Sentinel-2 SR Harmonized + masker Cloud Score+ [19], [20] (2020 vs tahun saat ini) melalui proxy `/api/plots/{id}/thumb/{which}`. |
| FR-15 | Mode AI | Must | Sistem harus mendukung `AI_MODE` live/cache/mock dengan label berbeda: CACHE = "MODE DEMO — DATA TERSIMPAN", MOCK = "MODE SIMULASI — DATA CONTOH" (+ `simulation: true` di GeoJSON & watermark PDF), serta mock ganda membaca `shared/fixtures/demo_results.json`. |
| FR-16 | Persetujuan petani | Must | Sistem hanya memproses/mengekspor petani `GRANTED`; menyediakan halaman `/anggota` dan `PATCH /api/farmers/{id}/consent` (`REVOKED` menghapus kebun cascade + audit), serta izin nama terpisah (`farmers.name_consent`). |
| FR-17 | Jejak audit | Should | Sistem harus mencatat IMPORT, CHECK, EXPORT, CONSENT_CHANGE, DELETE, LOGIN di `audit_log` tanpa koordinat. |
| FR-18 | Akses per koperasi | Must | Sistem harus mengautentikasi dengan kode koperasi + username + PIN (`bcryptjs`), cookie `httpOnly`, serta penguncian akun setelah `LOGIN_MAX_FAILED` gagal (423 `ACCOUNT_LOCKED`). |
| FR-19 | Warmup cache | Should | AI Service harus menyediakan `/v1/warmup` untuk mengisi cache hasil dan thumbnail kebun demo. |
| FR-20 | Ringkasan lot | Must | Sistem harus menampilkan jumlah Hijau/Kuning/Merah/tertunda, progres `check_runs`, dan status lot (`DRAFT`/`CHECKING`/`READY`/`NEEDS_ACTION`). |
| FR-21 | Bootstrap lapangan | Must | Sistem harus menyediakan `GET /api/field/bootstrap` untuk menyimpan snapshot lot terbuka dan daftar anggota di IndexedDB saat offline. |

### FR-01 — Membuat lot

- **Kebutuhan:** Sistem harus memungkinkan pengurus membuat lot dengan `lot_code` dan `harvest_season` yang unik per koperasi.
- **User story:** Sebagai pengurus, saya ingin membuat lot panen agar kebun dapat diperiksa per pengiriman.
- **Prioritas:** Must

```gherkin
Feature: Membuat lot

  Scenario: Lot baru dibuat
    Given saya login sebagai PENGURUS koperasi "KOP-01"
    When saya membuat lot dengan lot_code "LOT-2627-01" dan harvest_season "2026/2027"
    Then lot tersimpan dengan status "DRAFT"

  Scenario: Kode lot ganda ditolak
    Given lot "LOT-2627-01" sudah ada di koperasi saya
    When saya membuat lot dengan lot_code yang sama
    Then sistem menjawab 422 dengan kode "LOT_CODE_EXISTS"
```

### FR-02 — Impor CSV/GeoJSON

- **Kebutuhan:** Sistem harus mengimpor CSV (`kode_anggota, nama_petani, desa, kode_kebun, lat, lon, luas_ha`) dan GeoJSON (Point/Polygon/MultiPolygon dipecah).
- **User story:** Sebagai pengurus, saya ingin mengunggah daftar kebun agar tidak mengetik ulang.
- **Prioritas:** Must

```gherkin
Feature: Impor CSV/GeoJSON

  Scenario: CSV valid diimpor
    Given lot "Panen 2026/2027" ada
    When saya mengunggah CSV 20 baris berformat benar
    Then 20 kebun tersimpan
    And ringkasan "20 diterima, 0 ditolak" tampil

  Scenario: Kolom wajib hilang
    Given CSV tanpa kolom "lat"
    When saya mengunggahnya
    Then tidak ada baris tersimpan
    And pesan menyebut kolom "lat" yang hilang
```

### FR-03 — Ambil titik GPS

- **Kebutuhan:** Sistem harus mengambil lokasi perangkat dengan `enableHighAccuracy: true` dan batas waktu 20 detik, lalu menampilkan lat/lon 6 desimal dan akurasi.
- **User story:** Sebagai petugas, saya ingin mengambil titik kebun dengan satu tombol.
- **Prioritas:** Must

```gherkin
Feature: Ambil titik GPS

  Scenario: Titik GPS diambil
    Given izin lokasi diberikan dan halaman dibuka lewat HTTPS
    When saya menekan "Ambil titik GPS"
    Then lat dan lon tampil dengan 6 desimal beserta akurasi dalam meter

  Scenario: Akurasi rendah
    Given akurasi GPS lebih besar dari GPS_ACCURACY_WARN_M
    When titik diambil
    Then peringatan "Akurasi rendah, pindah ke area terbuka di dalam kebun" tampil
```

### FR-04 — Poligon untuk kebun ≥ 4 ha

- **Kebutuhan:** Sistem harus mewajibkan poligon untuk kebun dengan luas deklarasi ≥ 4 ha (EUDR mensyaratkan poligon untuk > 4 ha [1]; ≥ 4 ha dipakai sebagai margin aman).
- **User story:** Sebagai petugas, saya ingin merekam batas kebun yang luas dengan berjalan keliling.
- **Prioritas:** Must

```gherkin
Feature: Poligon untuk kebun ≥ 4 ha

  Scenario: Kebun luas tidak boleh berupa titik
    Given luas deklarasi 4,2 ha
    When saya memilih mode titik
    Then tombol simpan nonaktif
    And pesan "Kebun ≥ 4 ha wajib poligon" tampil
```

### FR-05 — Antrean offline

- **Kebutuhan:** Sistem harus menyimpan entri lapangan di IndexedDB dengan `client_uuid` dan menyinkronkannya otomatis maupun manual tanpa duplikasi.
- **User story:** Sebagai petugas, saya ingin data tetap tersimpan saat sinyal hilang.
- **Prioritas:** Must

```gherkin
Feature: Antrean offline

  Scenario: Simpan saat offline
    Given perangkat offline
    When saya menyimpan 3 kebun
    Then entri masuk IndexedDB
    And lencana "3 menunggu sinkron" tampil

  Scenario: Sinkron saat online
    Given ada 3 entri di antrean
    When event online terjadi
    Then server menjawab accepted untuk 3 entri
    And antrean menjadi kosong

  Scenario: Kirim ulang tidak menggandakan
    Given 3 entri sudah diterima server
    When antrean yang sama dikirim ulang
    Then server menjawab duplicates untuk 3 entri
```

### FR-06 — Auto-Sanitizer

- **Kebutuhan:** Sistem harus menjalankan aturan sanitasi §8.2 dan menyimpan galat terstruktur di `sanitizer_issues`.
- **User story:** Sebagai pengurus, saya ingin kesalahan data ditemukan otomatis sebelum analisis satelit.
- **Prioritas:** Must

```gherkin
Feature: Auto-Sanitizer

  Scenario: Kebun tumpang tindih
    Given dua poligon milik petani berbeda beririsan 840 m²
    When cek dijalankan
    Then keduanya Kuning dengan kode "GEOM_OVERLAP"
    And detail menyebut plot_id kebun lawan

  Scenario: Lintang dan bujur tertukar
    Given titik tercatat [4.612345, 96.823456] (tertukar)
    When cek dijalankan
    Then kebun Kuning dengan kode "GEOM_LATLON_SWAPPED"
    And detail menyarankan koordinat yang diperbaiki
```

### FR-07 — Gerbang sebelum AI

- **Kebutuhan:** Sistem tidak boleh mengirim kebun dengan galat ERROR ke AI Service.
- **User story:** Sebagai pengurus, saya ingin AI hanya memeriksa data yang bersih.
- **Prioritas:** Must

```gherkin
Feature: Gerbang sebelum AI

  Scenario: Kebun ber-ERROR tidak dikirim
    Given kebun dengan kode GEOM_SELF_INTERSECT
    When cek dijalankan
    Then payload /v1/verify tidak memuat plot_id kebun tersebut
```

### FR-08 — Panggilan AI

- **Kebutuhan:** Sistem harus memanggil `/v1/verify` per batch `AI_BATCH_SIZE` dengan header `X-Internal-Key`.
- **User story:** Sebagai sistem, saya ingin memeriksa banyak kebun sekaligus dengan aman.
- **Prioritas:** Must

```gherkin
Feature: Panggilan AI

  Scenario: Kunci internal wajib
    Given permintaan ke /v1/verify tanpa X-Internal-Key
    When dikirim
    Then AI Service menjawab 401
```

### FR-09 — Fitur satelit

- **Kebutuhan:** AI Service harus menghitung fitur netral tahun (`e_base_*`, `e_cur_*`, `d_*`, `cos_sim`, `euclid_dist`, `coffee_p_base`, `coffee_p_cur`) dari dataset [12] dan [13] dengan tahun dari konfigurasi.
- **User story:** Sebagai pengembang AI, saya ingin fitur perubahan yang konsisten antara pelatihan dan inferensi.
- **Prioritas:** Must

```gherkin
Feature: Fitur satelit

  Scenario: Fitur lengkap
    Given geometri kebun valid dan data dua tahun tersedia
    When fitur dihitung
    Then vektor berisi 196 nilai dengan urutan feature_names model
```

### FR-10 — Integritas model

- **Kebutuhan:** AI Service boleh start tanpa berkas model. Bila berkas ada, AI Service harus menolak start saat `MODEL_SHA256` kosong (`MODEL_HASH_MISSING`), hash berbeda (`MODEL_HASH_MISMATCH`), atau tahun berbeda (`MODEL_YEARS_MISMATCH`).
- **User story:** Sebagai tim, saya ingin model yang dipakai demo adalah model yang diuji.
- **Prioritas:** Must

```gherkin
Feature: Integritas model

  Scenario: Hash tidak cocok
    Given MODEL_SHA256 berbeda dari hash file
    When AI Service dijalankan
    Then proses berhenti dengan "MODEL_HASH_MISMATCH"
```

### FR-11 — Lampu lalu lintas

- **Kebutuhan:** Sistem harus menerapkan tabel keputusan §9.4 berurutan; Hijau mustahil tanpa hasil AI valid.
- **User story:** Sebagai pengurus, saya ingin tahu tindakan berikutnya untuk setiap kebun.
- **Prioritas:** Must

```gherkin
Feature: Lampu lalu lintas

  Scenario: Keyakinan rendah
    Given hasil AI KOPI_BERPELINDUNG dengan keyakinan 0,79
    When status ditetapkan
    Then kebun Kuning dengan kode "LOW_CONFIDENCE"

  Scenario: AI tidak tersedia
    Given AI Service mati dan cache kosong
    When cek dijalankan
    Then semua kebun Kuning "AI_UNAVAILABLE"
    And tidak ada kebun Hijau
```

### FR-12 — Teks saran Indonesia

- **Kebutuhan:** Sistem harus memetakan setiap `reason_code` ke satu kalimat saran di `messages.id.ts`.
- **User story:** Sebagai pengurus, saya ingin saran yang mudah dipahami.
- **Prioritas:** Must

```gherkin
Feature: Teks saran Indonesia

  Scenario: Saran tampil
    Given kebun Merah "COVER_CHANGE_POST2020"
    When panel detail dibuka
    Then saran "Wajib cek lapangan sebelum kopi dijual ke pembeli Eropa" tampil
```

### FR-13 — Paket bukti

- **Kebutuhan:** Sistem harus menghasilkan GeoJSON RFC 7946 (6 desimal [1]) dan PDF ringkas, menyimpannya di `EVIDENCE_DIR`, dan mencatat SHA-256.
- **User story:** Sebagai pengurus, saya ingin mengekspor bukti lot dalam satu klik.
- **Prioritas:** Must

```gherkin
Feature: Paket bukti

  Scenario: Hanya kebun Hijau dan berizin
    Given lot berisi kebun Hijau dan Kuning
    When saya mengekspor dengan opsi default
    Then GeoJSON hanya memuat kebun Hijau milik petani GRANTED
    And PDF memuat SHA-256 file GeoJSON
```

### FR-14 — Visual 2020 vs saat ini

- **Kebutuhan:** Sistem harus menampilkan komposit RGB Sentinel-2 [19], [20] tahun baseline dan tahun saat ini per kebun, dengan garis batas kebun.
- **User story:** Sebagai pengurus, saya ingin menunjukkan kepada petani mengapa kebunnya Merah.
- **Prioritas:** Should

```gherkin
Feature: Visual 2020 vs saat ini

  Scenario: Thumbnail gagal dimuat
    Given thumbnail belum tersedia
    When panel detail dibuka
    Then teks "Gambar belum tersedia" tampil tanpa merusak panel
```

### FR-15 — Mode AI

- **Kebutuhan:** Sistem harus mendukung `AI_MODE` live/cache/mock lewat env dan override per permintaan, dengan label mode di UI.
- **User story:** Sebagai presenter, saya ingin demo tetap berjalan saat jaringan lambat.
- **Prioritas:** Must

```gherkin
Feature: Mode AI

  Scenario: Mode cache
    Given AI_MODE=cache dan cache terisi
    When cek dijalankan
    Then data_source "CACHE" dan label "MODE DEMO — DATA TERSIMPAN" tampil
```

### FR-16 — Persetujuan petani

- **Kebutuhan:** Sistem hanya boleh memproses dan mengekspor kebun milik petani berstatus `GRANTED`.
- **User story:** Sebagai petani, saya ingin data kebun saya hanya dipakai dengan izin saya.
- **Prioritas:** Must

```gherkin
Feature: Persetujuan petani

  Scenario: Persetujuan dicabut
    Given petani berstatus REVOKED
    When lot dicek dan diekspor
    Then kebunnya tidak ikut
    And geometri dihapus serta tercatat di audit_log
```

### FR-17 — Jejak audit

- **Kebutuhan:** Sistem harus mencatat IMPORT, CHECK, EXPORT, CONSENT_CHANGE, DELETE di `audit_log`.
- **User story:** Sebagai ketua tim, saya ingin tahu siapa mengekspor data.
- **Prioritas:** Should

```gherkin
Feature: Jejak audit

  Scenario: Ekspor tercatat
    When pengurus mengekspor paket bukti
    Then audit_log memuat action "EXPORT", actor_id, dan waktu
```

### FR-18 — Akses per koperasi

- **Kebutuhan:** Sistem harus mengautentikasi dengan PIN + cookie httpOnly dan menolak akses ke data koperasi lain.
- **User story:** Sebagai pengurus, saya ingin data koperasi saya tidak bisa dilihat koperasi lain.
- **Prioritas:** Must

```gherkin
Feature: Akses per koperasi

  Scenario: Akses lintas koperasi
    Given saya login di koperasi "KOP-01"
    When saya membuka /api/lots/{id} milik "KOP-02"
    Then sistem menjawab 403
```

### FR-19 — Warmup cache

- **Kebutuhan:** AI Service harus menyediakan `/v1/warmup` untuk mengisi cache hasil dan thumbnail kebun demo.
- **User story:** Sebagai presenter, saya ingin cache siap sebelum naik panggung.
- **Prioritas:** Should

```gherkin
Feature: Warmup cache

  Scenario: Warmup
    When /v1/warmup dipanggil untuk 12 kebun demo
    Then 12 entri cache dan 24 thumbnail tersedia
```

### FR-20 — Ringkasan lot

- **Kebutuhan:** Sistem harus menampilkan jumlah Hijau/Kuning/Merah/tertunda dan progres cek.
- **User story:** Sebagai pengurus, saya ingin melihat kesiapan lot sekilas.
- **Prioritas:** Must

```gherkin
Feature: Ringkasan lot

  Scenario: Progres cek
    Given run cek sedang berjalan untuk 20 kebun
    When dashboard dibuka
    Then bilah progres "x/20 kebun diperiksa" tampil dan diperbarui tiap 2 detik
```

## 5. Non-Functional Requirements (ISO/IEC 25010)

| ID | Karakteristik ISO/IEC 25010 | Sub-karakteristik | Kebutuhan | Verifikasi |
| --- | --- | --- | --- | --- |
| NFR-01 | Reliability | Availability, fault tolerance | Form input dan antrean bekerja tanpa jaringan setelah halaman pernah dimuat; service worker menyimpan app shell `/lapangan` (Should) | TC-05 |
| NFR-02 | Reliability | Recoverability | Antrean di IndexedDB (bukan LocalStorage); LocalStorage hanya untuk preferensi UI | TC-05 … TC-07 |
| NFR-03 | Reliability | Fault tolerance | Sinkron: pemicu event `online`, interval 60 s, tombol manual; per 20 item; backoff 5→10→20 s, maks. 5 menit; hapus dari antrean hanya setelah accepted/duplicates; konflik: server menang | TC-06, TC-07 |
| NFR-04 | Performance efficiency | Time behaviour | Route non-AI p95 ≤ 500 ms untuk lot ≤ 500 kebun (target desain) | Log server |
| NFR-05 | Performance efficiency | Time behaviour | Lihat KPI-04; batas keras `GEE_TIMEOUT_S` per batch | TC-16 |
| NFR-06 | Reliability | Fault tolerance | GEE timeout → cache → bila kosong `GEE_TIMEOUT` per kebun → Kuning `AI_UNAVAILABLE`; UI tidak diblokir (polling 2 s) | TC-15, TC-16 |
| NFR-07 | Reliability | Fault tolerance | Satu kebun gagal tidak menggagalkan batch; AI Service tanpa state selain cache | TC-14 |
| NFR-08 | Security | Confidentiality | Identitas petani hanya di SQLite Next.js; payload AI = `plot_id` acak + geometri; log membulatkan koordinat ke `LOG_COORD_PRECISION`; pemrosesan berbasis persetujuan | SEC-03, SEC-05 |
| NFR-09 | Security | Integrity, authenticity | HTTPS; SQL terparameterisasi; validasi zod/Pydantic; cookie httpOnly sameSite=lax; kunci GEE tidak ke browser; `.env`/`secrets/` di .gitignore | SEC-01, SEC-07 |
| NFR-10 | Security | Accountability | Aktivitas sensitif tercatat di `audit_log` dengan pelaku dan waktu | SEC-06 |
| NFR-11 | Usability (Interaction capability) | Learnability, operability | Bahasa Indonesia sederhana; ≤ 3 langkah dari dashboard ke ekspor; tombol utama ≥ 44 px | OPS-01, SUS |
| NFR-12 | Usability (Interaction capability) | Inclusivity/accessibility | Kontras teks ≥ 4,5:1; warna lampu selalu disertai ikon + teks | Review UI |
| NFR-13 | Maintainability | Modularity, testability | Sanitizer dan aturan keputusan berupa fungsi murni dengan uji unit; ambang di satu file konfigurasi | Vitest, pytest |
| NFR-14 | Maintainability | Modifiability | Tanpa ORM; migrasi SQL bernomor; aturan EUDR (4 ha, tanggal acuan) dikonfigurasi | Review kode |
| NFR-15 | Flexibility (Portability) | Installability | Seluruh sistem jalan di satu VPS 2 vCPU/4 GB atau satu laptop | Runbook §11.3 |
| NFR-16 | Functional suitability | Correctness | Setiap hasil cek menyimpan `model_version`, `data_source`, `run_id` | TC-14 |

## 6. Architecture Decision Records dan System Boundaries

### 6.1 Ringkasan ADR (detail di File 04)

| ADR | Keputusan | Konsekuensi utama |
| --- | --- | --- |
| ADR-001 | SQLite native via better-sqlite3, tanpa ORM | Setup cepat; konkurensi tulis terbatas |
| ADR-002 | Validasi spasial Turf.js di Next.js API | AI Service bebas identitas; overlap perlu indeks bbox |
| ADR-003 | Microservice AI terpisah dengan FastAPI + X-Internal-Key | Batas privasi jelas; dua layanan dipantau |
| ADR-004 | AlphaEarth [12] + FDP Coffee [13] → fitur ΔE/cosine/Euclidean → XGBoost (vs Random Forest) | Ringan dan dapat diuji; label awal perlu validasi lapangan [6] |
| ADR-005 | Offline-first IndexedDB + `client_uuid` idempoten | 0 data hilang; AI tetap butuh server |
| ADR-006 | Mode cache/mock berlabel untuk Demo Day | Demo tahan gangguan; wajib transparansi label |
| ADR-007..020 | Keputusan v1.1: tahun netral, manajemen persetujuan & `name_consent`, `lot_id` lapangan, mode WALK, visual Sentinel-2, label CACHE vs MOCK, `geom_hash` tunggal & mock ganda, keputusan tunggal `merge.ts` + `rules.ts`, `check_runs`, `GEOM_LATLON_SWAPPED`, login `bcryptjs` + lockout, aturan ekspor/impor, SW native & sesi HMAC, status akses lintas koperasi | Arsitektur v1.1 konsisten end-to-end; rincian di `docs/decisions/` |

### 6.2 System boundaries

```mermaid
flowchart LR
  subgraph Browser["Batas 1: perangkat pengguna"]
    UI[Web App + IndexedDB]
  end
  subgraph Web["Batas 2: web/ (data pribadi)"]
    API[Next.js API] --> DB[(SQLite)]
    API --> FS[(Evidence)]
  end
  subgraph AI["Batas 3: ai-service/ (tanpa identitas)"]
    FA[FastAPI] --> CA[(Cache)]
  end
  GEE[Google Earth Engine]
  UI -- "HTTPS + cookie sesi" --> API
  API -- "X-Internal-Key; plot_id + geometri" --> FA
  FA -- "Service Account" --> GEE
```

| Di dalam sistem | Di luar sistem | Dependensi eksternal |
| --- | --- | --- |
| Pencatatan kebun, sanitasi, cek AI, lampu, paket bukti, audit | Pembukuan & transaksi koperasi; pengiriman ke sistem UE; keputusan dagang | Google Earth Engine; dataset AlphaEarth [12] dan FDP Coffee [13]; ubin OpenStreetMap |

## 7. UI/UX Screen Specs dan State Transitions

### 7.1 Spesifikasi layar

Tata letak desktop memakai sidebar kiri (Lot, Input, Peta, Ekspor) dan konten kanan; ponsel memakai tab bawah. Palet lampu: Hijau, Kuning, Merah, Abu (belum dicek), selalu dengan ikon ✔, !, ✖, …

**Layar 1 — Dashboard Ringkasan Lot (`/lots/[id]`).**

- Header: kode lot, musim panen, tombol "Jalankan cek", tombol "Ekspor paket bukti" (aktif bila ada hasil).
- Baris kartu: Total kebun · Hijau · Kuning · Merah · Belum dicek. Klik kartu = filter tabel.
- Bilah progres saat cek berjalan ("14/20 kebun diperiksa") + label mode AI bila bukan `live`.
- Tabel kebun: kode kebun, nama petani, desa, mode (titik/poligon), luas, status (chip lampu), alasan singkat, tombol "Detail". Urut default: Merah → Kuning → Hijau.
- Komponen: `LotHeader`, `StatusSummaryCards`, `CheckProgressBar`, `AiModeBadge`, `PlotTable`, `TrafficLightChip`.

**Layar 2 — Input/Unggah (`/lots/[id]/input`) dan Lapangan (`/lapangan`).**

- Tab "Unggah file": zona seret-lepas CSV/GeoJSON, tautan unduh template CSV, pratinjau 10 baris pertama, tombol "Impor", hasil impor (diterima/ditolak + daftar galat per baris).
- Tab "Ambil di kebun" (mobile-first): pilih anggota (pencarian), input luas deklarasi, tombol besar "Ambil titik GPS" (untuk < 4 ha) atau "Mulai jalan keliling (WALK)" (≥ 4 ha), tampilan lat/lon/akurasi, tombol "Simpan".
- Lencana status jaringan (Online/Offline) + "N menunggu sinkron" + tombol "Sinkron sekarang"; daftar antrean bisa dibuka.
- Komponen: `FileDropzone`, `CsvPreviewTable`, `ImportResultList`, `MemberPicker`, `AreaInput`, `GpsCaptureButton`, `WalkRecorder`, `NetworkBadge`, `SyncQueueDrawer`.

**Layar 3 — Peta Interaktif Lampu Lalu Lintas (`/lots/[id]/map`).**

- Peta Leaflet dengan ubin OSM; titik sebagai lingkaran berwarna lampu, poligon berisi warna lampu transparan + garis tepi.
- Panel filter: status, desa, mode input. Legenda lampu dengan ikon.
- Klik kebun = popup ringkas (kode, status, alasan) + tombol "Buka detail".
- Kebun tumpang tindih ditampilkan dengan garis putus-putus dan area irisan diarsir.
- Komponen: `LotMap`, `PlotLayer`, `OverlapLayer`, `MapLegend`, `MapFilterPanel`, `PlotPopup`.

**Layar 4 — Panel Detail Kebun & Visual 2020 vs Saat Ini (drawer kanan).**

- Identitas: kode kebun, petani, desa, mode, luas deklarasi vs luas hitung, akurasi GPS.
- Status besar (lampu + label) dan saran aksi; daftar isu sanitasi bila ada.
- Dua gambar berdampingan berlabel tahun data run (contoh: 2020 dan 2025) dengan garis batas kebun; penggeser opasitas opsional (P2).
- Rincian AI (bisa dilipat): kelas prediksi, probabilitas 4 kelas (bar horizontal), keyakinan, cosine, Euclidean, probabilitas kopi baseline/saat ini, `model_version`, `data_source`.
- Tombol: "Tandai sudah dicek lapangan" (P2, catatan teks), "Cek ulang kebun ini".
- Komponen: `PlotDetailDrawer`, `TrafficLightBadge`, `ActionAdvice`, `IssueList`, `BeforeAfterCompare`, `ClassProbabilityBars`, `AiDetailsAccordion`.

**Layar 5 — Modal Ekspor Paket Bukti.**

- Pilihan isi: hanya Hijau (default) / Hijau + Kuning (ditandai "tidak siap ekspor"). Kotak centang "Sertakan nama petani" (nonaktif bila ada petani tanpa persetujuan).
- Ringkasan: jumlah kebun yang masuk, jumlah dikecualikan + alasannya.
- Tombol "Buat paket"; hasil: dua tombol unduh (GeoJSON, PDF), SHA-256 masing-masing, waktu dibuat.
- Komponen: `ExportModal`, `ExportOptions`, `ExportSummary`, `DownloadCard`, `HashDisplay`.

### 7.2 State per layar

| Layar | Empty | Loading | Offline-Queued | Error | Success |
| --- | --- | --- | --- | --- | --- |
| Dashboard lot | Ilustrasi + "Belum ada kebun. Unggah CSV atau catat di kebun." | Skeleton kartu + tabel; bilah progres saat run | Banner "N entri lapangan belum tersinkron" | Banner merah + `request_id`; tombol coba lagi | Kartu Hijau/Kuning/Merah + tabel terurut Merah→Hijau |
| Input / Lapangan | Form kosong + tautan template CSV | Spinner "Mengambil lokasi…" / "Mengimpor…" | Lencana "Tersimpan di perangkat · N menunggu sinkron" | Pesan per baris/field (kode GEOM_*, izin lokasi ditolak) | Toast "Kebun tersimpan" / ringkasan impor |
| Peta lampu | "Tidak ada kebun untuk filter ini" | Ubin peta + penanda abu-abu | Penanda bergaris untuk entri lokal belum sinkron | "Peta dasar tidak termuat" (data tetap tampil) | Penanda/poligon berwarna lampu + legenda |
| Panel detail | "Kebun belum dicek" | Skeleton gambar | Catatan "Belum tersinkron — cek AI menunggu" | "Gambar belum tersedia"; galat AI per kebun | Lampu besar + saran + visual + rincian AI |
| Modal ekspor | "Belum ada kebun Hijau untuk diekspor" | "Membuat paket…" | Tombol nonaktif: "Ekspor butuh koneksi" | 422: daftar kebun dikecualikan + alasan | Dua kartu unduh + SHA-256 |

### 7.3 Transisi status kebun

```mermaid
stateDiagram-v2
  [*] --> Draft: dicatat/diimpor
  Draft --> Queued: disimpan offline
  Queued --> Draft: sinkron accepted
  Draft --> Sanitizing: run cek
  Sanitizing --> Yellow: ERROR GEOM_*
  Sanitizing --> Verifying: lolos
  Verifying --> Yellow: AI_UNAVAILABLE / LOW_CONFIDENCE / CHANGE_DETECTED / POINT_*
  Verifying --> Red: COVER_CHANGE_POST2020
  Verifying --> Green: STABLE_SHADE_COFFEE
  Yellow --> Draft: data diperbaiki
  Red --> Draft: cek lapangan + data diperbarui
  Green --> Exported: masuk paket bukti
  Exported --> [*]
```

### 7.4 Transisi item antrean offline

```mermaid
stateDiagram-v2
  [*] --> Pending: simpan di IndexedDB
  Pending --> Sending: online / tombol sinkron
  Sending --> Done: accepted atau duplicates
  Sending --> Retry: galat jaringan
  Retry --> Sending: backoff 5→10→20 s (maks 5 menit)
  Sending --> Failed: failed (kode validasi)
  Failed --> Pending: diperbaiki pengguna
  Done --> [*]
```

## 8. Data Schema, Spatial Rules, dan OpenAPI 3.1 Contract

### 8.1 Skema SQLite (DDL, tanpa ORM)

DDL berikut sama dengan berkas migrasi di `web/lib/db/migrations/`. PRAGMA (`journal_mode = WAL`, `foreign_keys = ON`, `busy_timeout = 5000`) diset di `connection.ts`, bukan di berkas migrasi, karena migrasi berjalan dalam transaksi.

```sql
-- 001_init.sql
-- Migrasi 001: Skema awal JEJAK GAYO v1.1
-- Catatan (K-16): Tidak ada PRAGMA di sini karena WAL tidak dapat diubah di dalam transaksi.
-- PRAGMA foreign_keys, journal_mode=WAL, busy_timeout dijalankan di web/lib/db/connection.ts.

CREATE TABLE IF NOT EXISTS schema_migrations (
  version     INTEGER PRIMARY KEY,
  applied_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cooperatives (
  id          TEXT PRIMARY KEY,
  code        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  district    TEXT NOT NULL CHECK (district IN ('ACEH_TENGAH','BENER_MERIAH')),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id               TEXT PRIMARY KEY,
  cooperative_id   TEXT NOT NULL REFERENCES cooperatives(id),
  username         TEXT NOT NULL,
  display_name     TEXT NOT NULL,
  role             TEXT NOT NULL CHECK (role IN ('PENGURUS','PETUGAS')),
  pin_hash         TEXT NOT NULL,
  failed_pin_count INTEGER NOT NULL DEFAULT 0,
  locked_until     TEXT,
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (cooperative_id, username)
);

CREATE TABLE IF NOT EXISTS farmers (
  id              TEXT PRIMARY KEY,
  cooperative_id  TEXT NOT NULL REFERENCES cooperatives(id),
  member_code     TEXT NOT NULL,
  full_name       TEXT NOT NULL,
  village         TEXT,
  consent_status  TEXT NOT NULL DEFAULT 'PENDING'
                  CHECK (consent_status IN ('PENDING','GRANTED','REVOKED')),
  name_consent    INTEGER NOT NULL DEFAULT 0 CHECK (name_consent IN (0,1)),
  consent_at      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (cooperative_id, member_code)
);

CREATE TABLE IF NOT EXISTS plots (
  id                TEXT PRIMARY KEY,
  farmer_id         TEXT NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  plot_code         TEXT NOT NULL,
  input_mode        TEXT NOT NULL CHECK (input_mode IN ('POINT','POLYGON')),
  source            TEXT NOT NULL CHECK (source IN ('CSV','GEOJSON','GPS','WALK')),
  geometry_geojson  TEXT NOT NULL,
  geom_hash         TEXT NOT NULL,
  centroid_lat      REAL NOT NULL,
  centroid_lon      REAL NOT NULL,
  declared_area_ha  REAL,
  computed_area_ha  REAL,
  gps_accuracy_m    REAL,
  capture_meta_json TEXT,
  client_uuid       TEXT UNIQUE,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (farmer_id, plot_code)
);
CREATE INDEX IF NOT EXISTS idx_plots_centroid ON plots(centroid_lat, centroid_lon);
CREATE INDEX IF NOT EXISTS idx_plots_geom_hash ON plots(geom_hash);

CREATE TABLE IF NOT EXISTS lots (
  id              TEXT PRIMARY KEY,
  cooperative_id  TEXT NOT NULL REFERENCES cooperatives(id),
  lot_code        TEXT NOT NULL,
  harvest_season  TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'DRAFT'
                  CHECK (status IN ('DRAFT','CHECKING','READY','NEEDS_ACTION')),
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (cooperative_id, lot_code)
);

CREATE TABLE IF NOT EXISTS lot_plots (
  lot_id   TEXT NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
  plot_id  TEXT NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  PRIMARY KEY (lot_id, plot_id)
);

CREATE TABLE IF NOT EXISTS check_runs (
  id              TEXT PRIMARY KEY,
  lot_id          TEXT NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
  state           TEXT NOT NULL CHECK (state IN ('RUNNING','DONE','FAILED')),
  mode            TEXT NOT NULL CHECK (mode IN ('live','cache','mock')),
  baseline_year   INTEGER NOT NULL,
  embedding_year  INTEGER NOT NULL,
  coffee_year     INTEGER NOT NULL,
  model_version   TEXT,
  total           INTEGER NOT NULL DEFAULT 0,
  done            INTEGER NOT NULL DEFAULT 0,
  error_code      TEXT,
  started_by      TEXT NOT NULL REFERENCES users(id),
  started_at      TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at     TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_one_running_per_lot
  ON check_runs(lot_id) WHERE state = 'RUNNING';

CREATE TABLE IF NOT EXISTS sanitizer_issues (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  plot_id     TEXT NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  run_id      TEXT NOT NULL REFERENCES check_runs(id) ON DELETE CASCADE,
  code        TEXT NOT NULL,
  severity    TEXT NOT NULL CHECK (severity IN ('ERROR','WARNING')),
  detail_json TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sanitizer_plot_run ON sanitizer_issues(plot_id, run_id);

CREATE TABLE IF NOT EXISTS checks (
  id             TEXT PRIMARY KEY,
  plot_id        TEXT NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  lot_id         TEXT REFERENCES lots(id) ON DELETE CASCADE,
  run_id         TEXT NOT NULL REFERENCES check_runs(id) ON DELETE CASCADE,
  state          TEXT NOT NULL CHECK (state IN ('PENDING','DONE','FAILED')),
  light          TEXT CHECK (light IN ('GREEN','YELLOW','RED')),
  reason_code    TEXT,
  class_pred     TEXT CHECK (class_pred IN
                 ('HUTAN_ALAMI','KOPI_BERPELINDUNG','LAHAN_BARU_DIBUKA','NON_VEGETASI')),
  probs_json     TEXT,
  confidence     REAL,
  cos_sim        REAL,
  euclid_dist    REAL,
  coffee_p_base  REAL,
  coffee_p_cur   REAL,
  model_version  TEXT,
  data_source    TEXT CHECK (data_source IN ('LIVE','CACHE','MOCK')),
  thumb_base_key TEXT,
  thumb_cur_key  TEXT,
  latency_ms     INTEGER,
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_checks_lot ON checks(lot_id, run_id);

CREATE TABLE IF NOT EXISTS evidence_packages (
  id              TEXT PRIMARY KEY,
  lot_id          TEXT NOT NULL REFERENCES lots(id) ON DELETE CASCADE,
  run_id          TEXT NOT NULL REFERENCES check_runs(id) ON DELETE CASCADE,
  geojson_path    TEXT NOT NULL,
  pdf_path        TEXT NOT NULL,
  sha256_geojson  TEXT NOT NULL,
  sha256_pdf      TEXT NOT NULL,
  is_simulation   INTEGER NOT NULL DEFAULT 0 CHECK (is_simulation IN (0,1)),
  created_by      TEXT NOT NULL REFERENCES users(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id    TEXT,
  action      TEXT NOT NULL,
  entity      TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  meta_json   TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 002_thumb_bbox.sql
-- Migrasi 002: area citra bukti [minLon, minLat, maxLon, maxLat] dari ai-service.
-- UI memakai kolom ini untuk menggambar garis batas kebun di atas citra (ADR-011).
ALTER TABLE checks ADD COLUMN thumb_bbox_json TEXT;
```

**Koneksi.** Satu instance per proses disimpan di `globalThis`, sehingga hot reload tidak membuka koneksi ganda. Modul ini hanya diimpor di kode server. `better-sqlite3` terdaftar di `serverExternalPackages`. Saat server menyala, run berstatus `RUNNING` yang tertinggal ditandai `FAILED` (`SERVER_RESTARTED`).

**Migrasi.** Berkas `migrations/NNN_nama.sql` dijalankan berurutan dalam transaksi. Versinya dicatat di `schema_migrations`.

**Query.** Semua nilai memakai parameter. Penggabungan string untuk nilai dilarang. Setiap query lot memeriksa `cooperative_id`.

```ts
// web/lib/db/queries/plots.ts
export function plotsForLot(lotId: string, cooperativeId: string): PlotWithFarmerRow[] {
  return db()
    .prepare(
      `SELECT p.*, f.member_code, f.full_name, f.village, f.consent_status, f.name_consent, f.cooperative_id
       FROM lot_plots lp
       JOIN plots p   ON p.id = lp.plot_id
       JOIN farmers f ON f.id = p.farmer_id
       JOIN lots l    ON l.id = lp.lot_id
       WHERE lp.lot_id = ? AND l.cooperative_id = ?
       ORDER BY p.created_at ASC`,
    )
    .all(lotId, cooperativeId) as PlotWithFarmerRow[];
}
```

### 8.2 Spatial rules (Turf.js)

Fungsi `sanitizeLot(plots, boundary, config)` murni (tanpa I/O) agar mudah diuji. Urutan: validasi per kebun → batas wilayah → luas → relasi antarkebun. Ambang hanya didefinisikan di `web/config/rules.ts` dan dapat diubah lewat env. Nilai bawaan adalah titik awal yang dikalibrasi saat problem-owner clinic, bukan data statistik.

**Kode galat (17 kode).**

| Kode | Severity | Aturan pasti | Fungsi Turf / logika |
| --- | --- | --- | --- |
| `GEOM_PARSE` | ERROR | Geometri tidak dapat diurai, atau lat/lon bukan angka | `Number.isFinite` |
| `GEOM_TYPE_UNSUPPORTED` | ERROR | Bukan Point atau Polygon. MultiPolygon dipecah menjadi Polygon (`-1`, `-2`, …) saat impor | cek `geometry.type` |
| `GEOM_LATLON_SWAPPED` | ERROR | Koordinat berada di luar Gayo, tetapi masuk wilayah Gayo bila lintang dan bujur ditukar. Detail memuat koordinat usulan | dievaluasi sebelum `GEOM_LATLON_RANGE` dan `GEOM_OUT_OF_DISTRICT` (ADR-016) |
| `GEOM_LATLON_RANGE` | ERROR | lat ∉ [−90, 90] atau lon ∉ [−180, 180] | perbandingan |
| `GEOM_OUT_OF_DISTRICT` | ERROR | Titik, atau salah satu verteks poligon, di luar batas Aceh Tengah ∪ Bener Meriah | `turf.booleanPointInPolygon` |
| `GEOM_PRECISION` | ERROR (CSV) / WARNING (GeoJSON) | Desimal < 6 pada teks asli CSV; < 6 pada angka GeoJSON (nol di belakang bisa hilang) [1]. Tidak berlaku untuk GPS dan WALK | hitung digit setelah titik |
| `GEOM_RING_INVALID` | ERROR | Cincin < 4 titik, tidak tertutup, atau poligon berlubang | cek koordinat awal = akhir dan jumlah cincin |
| `GEOM_SELF_INTERSECT` | ERROR | Poligon memotong dirinya | `turf.kinks` |
| `GEOM_POLYGON_REQUIRED` | ERROR | Luas deklarasi ≥ `POLYGON_REQUIRED_HA` (4) tetapi input berupa titik | perbandingan |
| `GEOM_AREA_TOO_SMALL` | ERROR | Luas poligon < `AREA_MIN_HA` (bawaan 0,05) | `turf.area / 10000` |
| `GEOM_AREA_TOO_LARGE` | WARNING | Luas > `AREA_MAX_HA` (bawaan 20) | `turf.area` |
| `GEOM_AREA_MISMATCH` | WARNING | Selisih luas deklarasi dan luas hitung, dibagi luas hitung, > `AREA_MISMATCH_RATIO` (bawaan 0,5) | `turf.area` |
| `GEOM_OVERLAP` | ERROR | Poligon dua petani berbeda beririsan ≥ `OVERLAP_MIN_M2` (bawaan 100 m²) | indeks `geojson-rbush` → `turf.booleanIntersects` → `turf.intersect` |
| `GEOM_POINT_IN_OTHER_POLYGON` | ERROR | Titik petani A jatuh di poligon petani B | `turf.booleanPointInPolygon` |
| `GEOM_DUPLICATE_POINT` | WARNING | Dua titik petani berbeda berjarak < `DUP_POINT_M` (bawaan 20 m) | `turf.distance` |
| `GEOM_GPS_ACCURACY` | WARNING | `gps_accuracy_m > GPS_ACCURACY_WARN_M` (bawaan 30) | perbandingan |
| `CONSENT_MISSING` | ERROR | Petani belum `GRANTED` | dari tabel `farmers` |

Bentuk galat terstruktur:

```json
{
  "plot_id": "plt_014",
  "code": "GEOM_OVERLAP",
  "severity": "ERROR",
  "detail": { "other_plot_id": "plt_015", "overlap_m2": 840.5 }
}
```

Uji unit untuk setiap kode ada di `web/tests/sanitizer.test.ts`.

### 8.3 OpenAPI 3.1 contract

Kontrak berikut adalah salinan `shared/contracts/openapi.yaml` dan berlaku untuk kedua layanan. Bila ada perbedaan, berkas di repositori yang berlaku. Kode 400 = badan permintaan tidak dapat diurai; 422 = lolos parsing tetapi gagal validasi skema atau aturan bisnis; 500 = galat tak terduga dengan `request_id`.

```yaml
openapi: 3.1.0
info:
  title: JEJAK GAYO API
  version: 1.1.0
  description: >-
    Kontrak tunggal Next.js API Routes (web/) dan Python FastAPI (ai-service/).
    Semua galat memakai ErrorResponse. Kebijakan status lintas koperasi ada di ADR-020.
    Setiap endpoint dapat menjawab 500 INTERNAL_ERROR.
servers:
  - url: http://localhost:3000/api
    description: web (Next.js API Routes)
  - url: http://127.0.0.1:8000
    description: ai-service (FastAPI, internal server-to-server)
components:
  responses:
    E400:
      description: "Permintaan tidak dapat dibaca (mis. BAD_JSON)"
      content:
        application/json:
          schema: { $ref: "#/components/schemas/ErrorResponse" }
    E401:
      description: "Sesi atau kunci internal tidak valid (UNAUTHORIZED, INVALID_CREDENTIALS)"
      content:
        application/json:
          schema: { $ref: "#/components/schemas/ErrorResponse" }
    E403:
      description: "Peran atau koperasi tidak berhak (FORBIDDEN)"
      content:
        application/json:
          schema: { $ref: "#/components/schemas/ErrorResponse" }
    E404:
      description: "Data tidak ditemukan, termasuk kebun dan petani milik koperasi lain (ADR-020)"
      content:
        application/json:
          schema: { $ref: "#/components/schemas/ErrorResponse" }
    E409:
      description: "RUN_IN_PROGRESS"
      content:
        application/json:
          schema: { $ref: "#/components/schemas/ErrorResponse" }
    E422:
      description: "Isi permintaan melanggar aturan (mis. VALIDATION_ERROR)"
      content:
        application/json:
          schema: { $ref: "#/components/schemas/ErrorResponse" }
    E423:
      description: "ACCOUNT_LOCKED"
      content:
        application/json:
          schema: { $ref: "#/components/schemas/ErrorResponse" }
    E502:
      description: "AI_SERVICE_UNREACHABLE"
      content:
        application/json:
          schema: { $ref: "#/components/schemas/ErrorResponse" }
    E503:
      description: "MODEL_NOT_LOADED atau GEE_NOT_READY"
      content:
        application/json:
          schema: { $ref: "#/components/schemas/ErrorResponse" }
  securitySchemes:
    Session:
      type: apiKey
      in: cookie
      name: jg_session
    InternalKey:
      type: apiKey
      in: header
      name: X-Internal-Key
  schemas:
    ErrorResponse:
      type: object
      required: [error, request_id]
      properties:
        request_id: { type: string }
        error:
          type: object
          required: [code, message]
          properties:
            code: { type: string }
            message: { type: string }
            details:
              type: array
              items:
                type: object
                properties:
                  field: { type: string }
                  issue: { type: string }
    Geometry:
      type: object
      description: GeoJSON Point atau Polygon, WGS84, koordinat [lon, lat]
      required: [type, coordinates]
      properties:
        type: { type: string, enum: [Point, Polygon] }
        coordinates: { type: array }
    Light:
      type: string
      enum: [GREEN, YELLOW, RED]
    YearsConfig:
      type: object
      required: [baseline, embedding, coffee]
      properties:
        baseline: { type: integer, example: 2020 }
        embedding: { type: integer, example: 2025 }
        coffee: { type: integer, example: 2024 }
    PlotCreate:
      type: object
      required: [client_uuid, lot_id, farmer_id, plot_code, geometry, declared_area_ha]
      properties:
        client_uuid: { type: string, format: uuid }
        lot_id: { type: string }
        farmer_id: { type: string }
        plot_code: { type: string }
        source: { type: string, enum: [GPS, WALK], default: GPS }
        geometry: { $ref: "#/components/schemas/Geometry" }
        declared_area_ha: { type: number, exclusiveMinimum: 0 }
        gps_accuracy_m: { type: [number, "null"] }
        capture_meta: { type: [object, "null"] }
    VerifyRequest:
      type: object
      required: [request_id, years, plots]
      properties:
        request_id: { type: string }
        mode: { type: string, enum: [live, cache, mock], default: mock }
        years: { $ref: "#/components/schemas/YearsConfig" }
        plots:
          type: array
          minItems: 1
          maxItems: 50
          items:
            type: object
            required: [plot_id, geom_hash, input_mode, geometry]
            properties:
              plot_id: { type: string }
              geom_hash: { type: string, pattern: "^[a-f0-9]{64}$" }
              input_mode: { type: string, enum: [POINT, POLYGON] }
              geometry: { $ref: "#/components/schemas/Geometry" }
              buffer_m: { type: number, default: 30, minimum: 10, maximum: 100 }
    VerifyResult:
      type: object
      required: [plot_id, geom_hash, data_source]
      properties:
        plot_id: { type: string }
        geom_hash: { type: string, pattern: "^[a-f0-9]{64}$" }
        data_source: { type: string, enum: [LIVE, CACHE, MOCK] }
        class_pred:
          type: [string, "null"]
          enum: [HUTAN_ALAMI, KOPI_BERPELINDUNG, LAHAN_BARU_DIBUKA, NON_VEGETASI, null]
        probs:
          type: [object, "null"]
          additionalProperties: { type: number }
        confidence: { type: [number, "null"] }
        features:
          type: [object, "null"]
          properties:
            cos_sim: { type: [number, "null"] }
            euclid_dist: { type: [number, "null"] }
            coffee_p_base: { type: [number, "null"] }
            coffee_p_cur: { type: [number, "null"] }
        thumbs:
          type: [object, "null"]
          properties:
            base_key: { type: [string, "null"] }
            cur_key: { type: [string, "null"] }
            bbox: { type: [array, "null"], items: { type: number } }
        latency_ms: { type: integer }
        error:
          type: [string, "null"]
          enum: [GEE_TIMEOUT, GEE_AUTH, NO_DATA_YEAR, GEOMETRY_INVALID, null]
    VerifyResponse:
      type: object
      required: [request_id, model_version, results]
      properties:
        request_id: { type: string }
        model_version: { type: string }
        results:
          type: array
          items: { $ref: "#/components/schemas/VerifyResult" }
    FieldBootstrap:
      type: object
      required: [fetched_at, rules, lots, farmers]
      properties:
        fetched_at: { type: string, format: date-time }
        rules:
          type: object
          description: Ambang dari web/config/rules.ts untuk halaman /lapangan
          required: [polygon_required_ha, walk_max_accuracy_m, walk_min_step_m, walk_min_points]
          properties:
            polygon_required_ha: { type: number }
            walk_max_accuracy_m: { type: number }
            walk_min_step_m: { type: number }
            walk_min_points: { type: integer }
        lots: { type: array, items: { type: object } }
        farmers: { type: array, items: { type: object } }
    PlotCompare:
      type: object
      required: [plot, thumb_base_url, thumb_cur_url, thumb_bbox, years, issues, check]
      properties:
        plot: { type: object }
        thumb_base_url: { type: [string, "null"] }
        thumb_cur_url: { type: [string, "null"] }
        thumb_bbox:
          type: [array, "null"]
          description: "[barat, selatan, timur, utara] untuk menggambar garis batas kebun"
          items: { type: number }
          minItems: 4
          maxItems: 4
        years:
          type: [object, "null"]
          properties:
            baseline: { type: integer }
            current: { type: integer }
        issues:
          type: array
          items:
            type: object
            properties:
              code: { type: string }
              severity: { type: string, enum: [ERROR, WARNING] }
              detail: { type: object }
              message: { type: string }
              detail_text: { type: [string, "null"] }
        check: { type: [object, "null"] }
paths:
  /auth/login:
    post:
      summary: Login koperasi + username + PIN
      responses:
        "200": { description: "Login berhasil, set cookie httpOnly" }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "422": { $ref: "#/components/responses/E422" }
        "423": { $ref: "#/components/responses/E423" }
  /auth/logout:
    post:
      summary: Hapus cookie sesi
      responses:
        "200": { description: OK }
  /auth/me:
    get:
      summary: Profil sesi aktif
      security: [ { Session: [] } ]
      responses:
        "200": { description: OK }
        "401": { $ref: "#/components/responses/E401" }
  /farmers:
    get:
      summary: Daftar anggota koperasi
      security: [ { Session: [] } ]
      responses:
        "200": { description: OK }
        "401": { $ref: "#/components/responses/E401" }
    post:
      summary: Tambah anggota (khusus PENGURUS)
      security: [ { Session: [] } ]
      responses:
        "201": { description: Dibuat }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "403": { $ref: "#/components/responses/E403" }
        "422": { $ref: "#/components/responses/E422" }
  /farmers/{id}/consent:
    parameters:
      - { name: id, in: path, required: true, schema: { type: string } }
    patch:
      summary: Ubah persetujuan & izin nama (REVOKED menghapus semua kebun petani)
      security: [ { Session: [] } ]
      responses:
        "200": { description: Diperbarui }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "403": { $ref: "#/components/responses/E403" }
        "404": { $ref: "#/components/responses/E404" }
        "422": { $ref: "#/components/responses/E422" }
  /field/bootstrap:
    get:
      summary: Snapshot lot terbuka & anggota untuk cache offline IndexedDB
      security: [ { Session: [] } ]
      responses:
        "200": { description: OK, content: { application/json: { schema: { $ref: "#/components/schemas/FieldBootstrap" } } } }
        "401": { $ref: "#/components/responses/E401" }
  /lots:
    get:
      summary: Daftar lot koperasi
      security: [ { Session: [] } ]
      responses:
        "200": { description: OK }
        "401": { $ref: "#/components/responses/E401" }
    post:
      summary: Buat lot baru
      security: [ { Session: [] } ]
      responses:
        "201": { description: Dibuat }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "422": { $ref: "#/components/responses/E422" }
  /lots/{id}:
    parameters:
      - { name: id, in: path, required: true, schema: { type: string } }
    get:
      summary: Ringkasan lot, daftar kebun, dan latest_run (termasuk error_code dan error_message)
      security: [ { Session: [] } ]
      responses:
        "200": { description: OK }
        "401": { $ref: "#/components/responses/E401" }
        "403": { $ref: "#/components/responses/E403" }
        "404": { $ref: "#/components/responses/E404" }
  /lots/{id}/import:
    parameters:
      - { name: id, in: path, required: true, schema: { type: string } }
    post:
      summary: Impor CSV/GeoJSON (persetujuan, izin_nama, MultiPolygon dipecah, lubang ditolak)
      security: [ { Session: [] } ]
      responses:
        "200": { description: "Ringkasan imported, rejected, warnings, issues" }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "403": { $ref: "#/components/responses/E403" }
        "404": { $ref: "#/components/responses/E404" }
        "422": { $ref: "#/components/responses/E422" }
  /lots/{id}/check:
    parameters:
      - { name: id, in: path, required: true, schema: { type: string } }
    post:
      summary: Jalankan sanitizer sinkron lalu cek AI asinkron (202)
      security: [ { Session: [] } ]
      responses:
        "202": { description: "{ run_id }" }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "403": { $ref: "#/components/responses/E403" }
        "404": { $ref: "#/components/responses/E404" }
        "409": { $ref: "#/components/responses/E409" }
        "422": { $ref: "#/components/responses/E422" }
  /lots/{id}/check/{runId}:
    parameters:
      - { name: id, in: path, required: true, schema: { type: string } }
      - { name: runId, in: path, required: true, schema: { type: string } }
    get:
      summary: Status check_runs beserta mode, years, dan hasil
      security: [ { Session: [] } ]
      responses:
        "200": { description: OK }
        "401": { $ref: "#/components/responses/E401" }
        "403": { $ref: "#/components/responses/E403" }
        "404": { $ref: "#/components/responses/E404" }
  /lots/{id}/export:
    parameters:
      - { name: id, in: path, required: true, schema: { type: string } }
    post:
      summary: Ekspor paket bukti GeoJSON 6 desimal + PDF + SHA-256 (khusus PENGURUS)
      security: [ { Session: [] } ]
      responses:
        "201": { description: Paket bukti dibuat }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "403": { $ref: "#/components/responses/E403" }
        "404": { $ref: "#/components/responses/E404" }
        "422": { $ref: "#/components/responses/E422" }
  /plots:
    post:
      summary: Simpan satu kebun lapangan (idempoten via client_uuid)
      security: [ { Session: [] } ]
      responses:
        "201": { description: Dibuat }
        "200": { description: Duplikat client_uuid }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "422": { $ref: "#/components/responses/E422" }
  /plots/{id}/compare:
    parameters:
      - { name: id, in: path, required: true, schema: { type: string } }
    get:
      summary: Data panel detail & visual Sentinel-2
      security: [ { Session: [] } ]
      responses:
        "200": { description: OK, content: { application/json: { schema: { $ref: "#/components/schemas/PlotCompare" } } } }
        "401": { $ref: "#/components/responses/E401" }
        "404": { $ref: "#/components/responses/E404" }
  /plots/{id}/thumb/{which}:
    parameters:
      - { name: id, in: path, required: true, schema: { type: string } }
      - { name: which, in: path, required: true, schema: { type: string, enum: [base, current] } }
    get:
      summary: Proxy PNG base/current dari ai-service dengan cek kepemilikan koperasi
      security: [ { Session: [] } ]
      responses:
        "200": { description: PNG, content: { image/png: {} } }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "404": { $ref: "#/components/responses/E404" }
        "502": { $ref: "#/components/responses/E502" }
  /sync:
    post:
      summary: Sinkron antrean offline (maks 20 item)
      security: [ { Session: [] } ]
      responses:
        "200": { description: "{ accepted, duplicates, failed }" }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "422": { $ref: "#/components/responses/E422" }
  /evidence/{packageId}/{kind}:
    parameters:
      - { name: packageId, in: path, required: true, schema: { type: string } }
      - { name: kind, in: path, required: true, schema: { type: string, enum: [geojson, pdf] } }
    get:
      summary: Unduh geojson atau pdf dengan cek kepemilikan koperasi
      security: [ { Session: [] } ]
      responses:
        "200": { description: File bukti }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "403": { $ref: "#/components/responses/E403" }
        "404": { $ref: "#/components/responses/E404" }
  /v1/verify:
    servers: [ { url: http://127.0.0.1:8000 } ]
    post:
      summary: Verifikasi batch kebun (internal ai-service)
      security: [ { InternalKey: [] } ]
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: "#/components/schemas/VerifyRequest" }
      responses:
        "200":
          description: OK
          content:
            application/json:
              schema: { $ref: "#/components/schemas/VerifyResponse" }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "422": { $ref: "#/components/responses/E422" }
        "503": { $ref: "#/components/responses/E503" }
  /v1/thumbs/{key}:
    parameters:
      - { name: key, in: path, required: true, schema: { type: string, pattern: "^[a-f0-9]{64}$" } }
    servers: [ { url: http://127.0.0.1:8000 } ]
    get:
      summary: Ambil PNG thumbnail berdasarkan thumb_key
      security: [ { InternalKey: [] } ]
      responses:
        "200": { description: PNG, content: { image/png: {} } }
        "401": { $ref: "#/components/responses/E401" }
        "404": { $ref: "#/components/responses/E404" }
  /v1/warmup:
    servers: [ { url: http://127.0.0.1:8000 } ]
    post:
      summary: Warmup cache hasil & thumbnail demo
      security: [ { InternalKey: [] } ]
      responses:
        "202": { description: Diantrekan }
        "400": { $ref: "#/components/responses/E400" }
        "401": { $ref: "#/components/responses/E401" }
        "422": { $ref: "#/components/responses/E422" }
        "503": { $ref: "#/components/responses/E503" }
  /health:
    servers: [ { url: http://127.0.0.1:8000 } ]
    get:
      summary: Status ai-service, tahun data, dataset, data_source (gee atau open), status model, mode default
      responses:
        "200": { description: OK }
```

## 9. ML Inference Pipeline dan Demo Fallback Spec

### 9.1 Alur inferensi

1. Next.js membandingkan tahun data dengan `/health`. Tahun yang berbeda membuat run `FAILED` (`YEARS_MISMATCH`).
2. Next.js mengirim batch ≤ `AI_BATCH_SIZE` kebun lolos sanitasi ke `/v1/verify` (tanpa identitas; hanya `plot_id`, `geom_hash`, dan geometri).
3. AI Service membangun geometri (titik di-buffer `buffer_m`, bawaan 30 m).
4. Satu `reduceRegions` per batch mengambil rata-rata embedding AlphaEarth tahun baseline dan tahun embedding [12] serta probabilitas kopi FDP tahun baseline dan `COFFEE_YEAR` [13] pada skala 10 m.
5. Fitur netral tahun: `e_base_*` (64) + `e_cur_*` (64) + `d_*` (64) + `cos_sim` + `euclid_dist` + `coffee_p_base` + `coffee_p_cur` = 196 nilai. Urutannya dikunci `feature_names`.
6. XGBoost memprediksi probabilitas 4 kelas. AI Service tidak menentukan lampu.
7. Hasil LIVE disimpan ke cache. Next.js menentukan lampu di `web/lib/decision/merge.ts` (§9.4) dan menyimpan hasil ke tabel `checks`.

### 9.2 Implementasi modul AI

Cuplikan berikut sama dengan kode di repositori.

**Autentikasi GEE (Service Account).** Buat Service Account di proyek Google Cloud yang terdaftar Earth Engine, beri peran pengguna Earth Engine, lalu simpan kunci JSON di `ai-service/secrets/` (tidak pernah di-commit). Tanpa kunci, `/health` menjawab `gee: "error"` dan mode live memakai cache.

**Ekstraksi fitur.** Satu permintaan `reduceRegions` per batch kebun (`ai-service/app/gee_client.py`). Nama band FDP Coffee dan cakupan tahun wajib diperiksa dengan `scripts/check_datasets.py` sebelum dipakai.

```python
    def embedding(year: int, prefix: str):
        col = ee.ImageCollection(settings.EMBEDDING_COLLECTION)
        return (
            col.filterDate(f"{year}-01-01", f"{year + 1}-01-01")
            .mosaic()
            .select(BANDS)
            .rename([f"{prefix}_{i:02d}" for i in range(64)])
        )

    def coffee_prob(year: int, out_name: str):
        col = ee.ImageCollection(settings.FDP_COFFEE_ASSET)
        img = col.filterDate(f"{year}-01-01", f"{year + 1}-01-01").mosaic()
        return img.select([settings.FDP_COFFEE_BAND]).rename(out_name)

    feats = []
    for p in plots:
        geom = ee.Geometry(p["geometry"])
        if p["input_mode"] == "POINT":
            geom = geom.buffer(p.get("buffer_m", settings.DEFAULT_BUFFER_M))
        feats.append(ee.Feature(geom, {"plot_id": p["plot_id"]}))

    stack = (
        embedding(baseline_year, "e_base")
        .addBands(embedding(embedding_year, "e_cur"))
        .addBands(coffee_prob(baseline_year, "coffee_p_base"))
        .addBands(coffee_prob(coffee_year, "coffee_p_cur"))
    )
    fc = stack.reduceRegions(
        ee.FeatureCollection(feats), ee.Reducer.mean(), scale=10, tileScale=4
    )
    out = fc.getInfo()
    return {
        f["properties"]["plot_id"]: f["properties"] for f in out.get("features", [])
    }
```

**Perhitungan fitur** (`ai-service/app/features.py`).

```python
def build_vector(props: dict) -> tuple[np.ndarray, dict[str, float | None]]:
    """
    K-01 & K-16d:
    - 196 nilai berurutan sesuai FEATURE_NAMES netral tahun.
    - Properti yang hilang menghasilkan NaN (bukan KeyError).
    - Jika ada embedding e_base_* atau e_cur_* yang NaN -> ValueError('NO_DATA_YEAR').
    """
    e0 = np.array(
        [_to_float_or_nan(props.get(f"e_base_{i:02d}")) for i in range(64)],
        dtype=np.float32,
    )
    e1 = np.array(
        [_to_float_or_nan(props.get(f"e_cur_{i:02d}")) for i in range(64)],
        dtype=np.float32,
    )

    if np.isnan(e0).any() or np.isnan(e1).any():
        raise ValueError("NO_DATA_YEAR")

    d = e1 - e0
    cos = float(e0 @ e1 / (np.linalg.norm(e0) * np.linalg.norm(e1) + 1e-9))
    euc = float(np.linalg.norm(d))
    c_base = _to_float_or_nan(props.get("coffee_p_base"))
    c_cur = _to_float_or_nan(props.get("coffee_p_cur"))

    x = np.concatenate([e0, e1, d, [cos, euc, c_base, c_cur]]).astype(np.float32)
    return x, {
        "cos_sim": cos,
        "euclid_dist": euc,
        "coffee_p_base": None if math.isnan(c_base) else c_base,
        "coffee_p_cur": None if math.isnan(c_cur) else c_cur,
    }
```

XGBoost menerima `NaN` sebagai nilai hilang, sehingga probabilitas kopi yang kosong tidak menggagalkan prediksi.

**Pemuatan artefak model.** `xgboost_gayo.pkl` berisi dict `{model, feature_names, classes, version, trained_at, metrics, years}`. Pickle dapat menjalankan kode saat dimuat. Karena itu, hash wajib diisi dan diperiksa sebelum artefak dimuat.

```python
# ai-service/app/model.py
import hashlib
from pathlib import Path
import joblib
from .features import FEATURE_NAMES


class GayoModel:
    def __init__(
        self,
        path: str | Path,
        expected_sha256: str,
        expected_years: dict[str, int],
    ):
        p = Path(path)
        data = p.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        # Tanpa hash, berkas pickle yang diubah dapat menjalankan kode apa pun saat dimuat.
        if not expected_sha256.strip():
            raise RuntimeError("MODEL_HASH_MISSING")
        if digest != expected_sha256.strip().lower():
            raise RuntimeError("MODEL_HASH_MISMATCH")

        art = joblib.load(p)
        model_years = art.get("years")
        if model_years != expected_years:
            raise RuntimeError("MODEL_YEARS_MISMATCH")

        self.clf = art["model"]
        self.feature_names: list[str] = art["feature_names"]
        self.classes: list[str] = art["classes"]
        self.version: str = art["version"]
        self.years: dict[str, int] = model_years
        # Model boleh memakai sebagian fitur (mis. EXP-006); masukan selalu 196 fitur.
        self._columns = [FEATURE_NAMES.index(n) for n in self.feature_names]

    def predict(self, X) -> list[dict[str, float]]:
        proba = self.clf.predict_proba(X[:, self._columns])
        return [dict(zip(self.classes, map(float, row))) for row in proba]


def load_optional_model(
    path: str | Path,
    expected_sha256: str,
    expected_years: dict[str, int],
) -> GayoModel | None:
    """
    K-17: boleh start tanpa file model (return None -> model='missing'),
    tetapi berhenti (raise RuntimeError) bila file model ada dan hash kosong, hash salah, atau tahun tidak cocok.
    """
    p = Path(path)
    if not p.exists():
        return None
    return GayoModel(p, expected_sha256, expected_years)
```

**Mode cache dan mock untuk Demo Day.**

- Kunci cache hasil: SHA-256 dari `geom_hash`, buffer, tahun embedding, tahun kopi, dan versi model. Kunci citra: SHA-256 dari `geom_hash` dan tahun.
- `mode=live`: GEE berhasil → simpan ke cache. GEE gagal → baca cache. Cache kosong → `error=GEE_AUTH` atau `GEE_TIMEOUT`.
- `mode=cache`: hanya baca cache. Cache kosong → Next.js memberi Kuning `AI_UNAVAILABLE`. Label UI: "MODE DEMO — DATA TERSIMPAN".
- `mode=mock`: baca `shared/fixtures/demo_results.json` berdasarkan `geom_hash`, tanpa GEE. Respons selalu `data_source=MOCK`. Label UI: "MODE SIMULASI — DATA CONTOH".
- `POST /v1/warmup` dijalankan saat gladi resik (`npm run warmup`). Setelah itu, cadangkan `cache/` ke flashdisk.

**Thumbnail 2020 vs tahun saat ini.** Gambar adalah komposit median RGB Sentinel-2 SR Harmonized [19] dengan masker awan Cloud Score+ [20], bukan band embedding (ADR-011). Parameter ada di `ai-service/config.yaml`. Area gambar (`bbox`) ikut disimpan, sehingga UI dapat menggambar garis batas kebun.

```python
# ai-service/app/thumbs.py
    composite = (
        ee.ImageCollection(cfg["s2_collection"])
        .filterBounds(region)
        .filter(ee.Filter.calendarRange(year, year, "year"))
        .filter(ee.Filter.calendarRange(cfg["months_start"], cfg["months_end"], "month"))
        .linkCollection(ee.ImageCollection(cfg["cloud_score_collection"]), [band])
        .map(lambda img: img.updateMask(img.select(band).gte(cfg["cloud_clear_threshold"])))
        .median()
    )
```

### 9.3 Spesifikasi fallback Demo Day

| Kondisi | Deteksi | Perilaku sistem | Label UI |
| --- | --- | --- | --- |
| GEE lambat/timeout | `GEE_TIMEOUT` atau latensi > `GEE_TIMEOUT_S` | Baca cache per kebun; bila kosong → Kuning `AI_UNAVAILABLE` | "MODE DEMO — DATA TERSIMPAN" bila CACHE |
| AI Service mati, `AI_MODE=mock` | `/health` gagal / koneksi ditolak | Next.js membaca fixture bersama | "MODE SIMULASI — DATA CONTOH" |
| AI Service mati, mode lain | `/health` gagal / koneksi ditolak | Semua kebun Kuning `AI_UNAVAILABLE`; 0 Hijau | Label mode yang dipilih |
| Model tidak termuat | 503 `MODEL_NOT_LOADED` | Semua kebun Kuning; 0 Hijau | Label mode yang dipilih |
| Data tahun hilang | `NO_DATA_YEAR` | Kuning `AI_NO_DATA` untuk kebun tersebut | Saran "data satelit belum tersedia" |
| Tahun web dan AI berbeda | `/health` | Run `FAILED` (`YEARS_MISMATCH`) | Banner run gagal |

### 9.4 Tabel keputusan lampu

Aturan dievaluasi berurutan; aturan pertama yang cocok menentukan status. Satu-satunya implementasi ada di `web/lib/decision/merge.ts` (ADR-014).

| Urutan | Kondisi | Status | `reason_code` | Saran aksi (teks layar) |
| --- | --- | --- | --- | --- |
| 1 | Sanitizer menemukan galat ERROR | Kuning | `GEOM_*` atau `CONSENT_MISSING` (§8.2) | Kalimat per kode di `shared/contracts/reason-codes.md` |
| 2 | Tidak ada hasil AI, `GEE_TIMEOUT`, atau `GEE_AUTH` | Kuning | `AI_UNAVAILABLE` | "Pemeriksaan satelit tertunda karena layanan AI atau GEE tidak tersedia. Coba lagi nanti." |
| 3 | AI menjawab `NO_DATA_YEAR` | Kuning | `AI_NO_DATA` | "Data satelit untuk tahun acuan belum tersedia di lokasi kebun ini." |
| 4 | AI menjawab `GEOMETRY_INVALID` | Kuning | `AI_GEOMETRY_INVALID` | "Geometri ditolak oleh layanan satelit; periksa ulang batas kebun." |
| 5 | Keyakinan model < `CONFIDENCE_MIN` (0,80) | Kuning | `LOW_CONFIDENCE` | "Hasil AI belum cukup yakin. Foto kebun dan ambil ulang titik di tengah kebun." |
| 6 | Kelas = `LAHAN_BARU_DIBUKA` | Merah | `COVER_CHANGE_POST2020` | "Ada tanda pembukaan lahan setelah 2020. Wajib cek lapangan sebelum kopi dijual ke pembeli Eropa." |
| 7 | Kelas = `KOPI_BERPELINDUNG` dan `COS_CHANGE_MIN` kosong | Kuning | `THRESHOLD_UNCALIBRATED` | "Ambang perubahan tutupan belum dikalibrasi; kebun ditahan sementara di status Kuning." |
| 8 | Kelas = `KOPI_BERPELINDUNG` dan `cos_sim` ≥ `COS_CHANGE_MIN` | Hijau | `STABLE_SHADE_COFFEE` | "Aman. Kopi berpelindung stabil; kebun siap masuk paket bukti." |
| 9 | Kelas = `KOPI_BERPELINDUNG` dan `cos_sim` < `COS_CHANGE_MIN` | Kuning | `CHANGE_DETECTED` | "Ada perubahan tutupan pada kebun kopi. Cek ringan: peremajaan kopi atau pembukaan baru?" |
| 10 | Kelas = `HUTAN_ALAMI` | Kuning | `POINT_IN_FOREST` | "Titik jatuh di tutupan hutan alami. Pastikan titik diambil di dalam kebun kopi." |
| 11 | Kelas = `NON_VEGETASI` | Kuning | `POINT_ON_NONVEG` | "Titik jatuh di area non-vegetasi (rumah/jalan). Ambil ulang titik di dalam kebun." |

```ts
// web/lib/decision/merge.ts
export function decideTrafficLight(
  sanitizerIssues: SanitizerIssue[],
  aiResult: AiResultInput | null,
  cfg: DecisionConfig = {
    confidenceMin: RULES.decision.confidenceMin,
    cosChangeMin: RULES.decision.cosChangeMin,
  },
): DecisionOutput {
  // 1. Ada isu sanitizer ERROR (termasuk CONSENT_MISSING)
  const firstError = sanitizerIssues.find((i) => i.severity === 'ERROR');
  if (firstError) {
    return { light: 'YELLOW', reason_code: firstError.code };
  }

  // 2. Tidak ada hasil AI / GEE_TIMEOUT / GEE_AUTH / ai-service mati tanpa mock
  if (
    !aiResult ||
    aiResult.error === 'GEE_TIMEOUT' ||
    aiResult.error === 'GEE_AUTH'
  ) {
    return { light: 'YELLOW', reason_code: 'AI_UNAVAILABLE' };
  }

  // 3. NO_DATA_YEAR
  if (aiResult.error === 'NO_DATA_YEAR') {
    return { light: 'YELLOW', reason_code: 'AI_NO_DATA' };
  }

  // 4. GEOMETRY_INVALID
  if (aiResult.error === 'GEOMETRY_INVALID') {
    return { light: 'YELLOW', reason_code: 'AI_GEOMETRY_INVALID' };
  }

  const conf = aiResult.confidence ?? 0;
  const cls = aiResult.class_pred;

  // 5. Keyakinan < CONFIDENCE_MIN (0.80)
  if (!cls || conf < cfg.confidenceMin) {
    return { light: 'YELLOW', reason_code: 'LOW_CONFIDENCE' };
  }

  // 6. LAHAN_BARU_DIBUKA
  if (cls === 'LAHAN_BARU_DIBUKA') {
    return { light: 'RED', reason_code: 'COVER_CHANGE_POST2020' };
  }

  // 7-9. KOPI_BERPELINDUNG
  if (cls === 'KOPI_BERPELINDUNG') {
    if (cfg.cosChangeMin === null || !Number.isFinite(cfg.cosChangeMin)) {
      return { light: 'YELLOW', reason_code: 'THRESHOLD_UNCALIBRATED' };
    }
    const cosSim = aiResult.features?.cos_sim ?? -1;
    if (cosSim >= cfg.cosChangeMin) {
      return { light: 'GREEN', reason_code: 'STABLE_SHADE_COFFEE' };
    }
    return { light: 'YELLOW', reason_code: 'CHANGE_DETECTED' };
  }

  // 10. HUTAN_ALAMI
  if (cls === 'HUTAN_ALAMI') {
    return { light: 'YELLOW', reason_code: 'POINT_IN_FOREST' };
  }

  // 11. NON_VEGETASI
  return { light: 'YELLOW', reason_code: 'POINT_ON_NONVEG' };
}
```

Status Hijau tidak pernah diberikan tanpa hasil AI yang valid. `COS_CHANGE_MIN` dikalibrasi dari data latih (EXP-007, File 05) dan diisi di `web/.env`, yang dibaca `web/config/rules.ts`. Selama nilainya kosong, tidak ada kebun Hijau.

### 9.5 Generator ekspor

**GeoJSON.** `FeatureCollection` RFC 7946, CRS WGS84, urutan koordinat `[lon, lat]`, setiap angka `toFixed(6)` (EUDR mensyaratkan minimal 6 desimal [1]), cincin luar poligon berlawanan jarum jam. Tipe geometri tersimpan dipertahankan: titik tetap `Point` dan poligon tetap `Polygon` (ADR-018). Ekspor dari run mock menambah `"simulation": true`.

```json
{
  "type": "FeatureCollection",
  "name": "JEJAK_GAYO_<lot_code>_<YYYYMMDD>",
  "features": [
    {
      "type": "Feature",
      "geometry": { "type": "Point", "coordinates": [0.000000, 0.000000] },
      "properties": {
        "plot_ref": "<kode kebun>",
        "country": "ID",
        "production_place": "<desa>, <kabupaten>",
        "area_ha": 1.40,
        "input_mode": "POINT",
        "check_status": "GREEN",
        "check_date": "2026-12-31",
        "cutoff_date": "2020-12-31",
        "model_version": "<versi model>",
        "simulation": true,
        "producer_name": null
      }
    }
  ]
}
```

`simulation` hanya ada pada ekspor dari run mock. `producer_name` hanya diisi bila pengguna mencentang "Sertakan nama petani", petani berstatus `GRANTED`, dan `name_consent = 1`. Nilai contoh adalah placeholder.

**Tata letak PDF ringkas (A4, 1–2 halaman, `pdfkit`).**

1. Kepala: nama koperasi, kode lot, musim panen, tanggal cek, `run_id`, mode data (LIVE/CACHE/MOCK).
2. Ringkasan: total kebun, Hijau/Kuning/Merah, jumlah yang masuk GeoJSON.
3. Peta mini vektor: titik/poligon digambar dalam bingkai bbox lot, berwarna lampu (tanpa ubin peta, agar ringan dan offline).
4. Tabel kebun: kode kebun, desa, mode, luas, status, alasan singkat.
5. Metodologi singkat: data AlphaEarth [12] dan FDP Coffee [13], tahun acuan dari konfigurasi run, model dan versinya.
6. Pernyataan: "Hasil ini adalah pra-pemeriksaan untuk membantu koperasi. Uji tuntas EUDR tetap menjadi tanggung jawab operator."
7. Integritas: SHA-256 file GeoJSON, kolom tanda tangan pengurus.

## 10. Requirements Traceability Matrix

| Req. ID | Nama Kebutuhan | API Endpoint | Modul / Berkas | Test Case / Uji |
| --- | --- | --- | --- | --- |
| FR-01 | Membuat & melihat lot | `GET/POST /api/lots` | `web/app/api/lots/route.ts`, `lib/db/queries/lots.ts` | `smoke-e2e.ts` |
| FR-02 | Impor CSV/GeoJSON | `POST /api/lots/{id}/import` | `web/app/api/lots/[id]/import/route.ts` | `TC-01`, `TC-02`, `smoke-e2e.ts` |
| FR-03 | Ambil titik GPS | `POST /api/plots` | `web/app/lapangan/page.tsx` | `TC-03` |
| FR-04 | Mode WALK ≥ 4 ha | `POST /api/plots`, `/api/sync` | `web/app/lapangan/page.tsx`, `lib/sanitizer/rules.ts` | `TC-04`, `sanitizer.test.ts` |
| FR-05 | Antrean offline + `lot_id` + bootstrap | `GET /api/field/bootstrap`, `POST /api/sync` | `web/lib/offline/*`, `public/sw.js` | `TC-05..07`, `TC-30` |
| FR-06 | Auto-Sanitizer (termasuk `GEOM_LATLON_SWAPPED`, lubang) | `POST /api/lots/{id}/check` | `web/lib/sanitizer/*`, `lib/geo/*` | `TC-08..13`, `sanitizer.test.ts`, `TC-31` |
| FR-07 | Gerbang sebelum AI | `POST /api/lots/{id}/check` | `web/lib/runs/runner.ts` | `TC-14`, `smoke-e2e.ts` |
| FR-08 | Panggilan AI per batch | `POST /v1/verify` | `web/lib/ai/client.ts`, `ai-service/app/security.py` | `TC-14`, `TC-17`, `test_ai_service.py` |
| FR-09 | Fitur satelit netral tahun | `POST /v1/verify` | `ai-service/app/features.py`, `gee_client.py` | `test_ai_service.py`, `EXP-HO`, `TC-32` |
| FR-10 | Integritas model & tahun | `GET /health` | `ai-service/app/model.py` | `test_ai_service.py`, `TC-33` |
| FR-11 | Keputusan lampu tunggal + fail-safe | `GET /api/lots/{id}/check/{runId}` | `web/lib/decision/merge.ts`, `config/rules.ts` | `TC-15`, `TC-18..20`, `decision.test.ts`, `TC-28` |
| FR-12 | Teks saran Bahasa Indonesia | `GET /api/lots/{id}` | `web/lib/messages.id.ts` | `decision.test.ts` |
| FR-13 | Paket bukti GeoJSON 6 desimal + PDF | `POST /api/lots/{id}/export`, `GET /api/evidence/...` | `web/lib/export/*`, `lib/geo/serialize.ts` | `TC-21..23`, `export.test.ts`, `smoke-e2e.ts`, `TC-26` |
| FR-14 | Visual Sentinel-2 + proxy | `GET /api/plots/{id}/thumb/{which}`, `/v1/thumbs/{key}` | `ai-service/app/thumbs.py`, `app/api/plots/[id]/thumb/` | `TC-24` |
| FR-15 | Mode AI (`live`/`cache`/`mock`) & label | `POST /api/lots/{id}/check` | `web/components/AiModeBadge.tsx`, `lib/ai/*` | `TC-16`, `smoke-e2e.ts`, `TC-27` |
| FR-16 | Manajemen persetujuan & `name_consent` | `GET/POST /api/farmers`, `PATCH /api/farmers/{id}/consent` | `web/lib/db/queries/farmers.ts`, `app/anggota/page.tsx` | `SEC-04`, `TC-25`, `TC-26` |
| FR-17 | Jejak audit | semua mutasi sensitif | `web/lib/db/queries/audit.ts` | `SEC-06` |
| FR-18 | Login koperasi + PIN + lockout | `POST /api/auth/login` | `web/lib/auth/*` | `SEC-02`, `TC-29`, `SEC-08` |
| FR-19 | Warmup cache | `POST /v1/warmup` | `ai-service/app/main.py`, `web/scripts/warmup.ts` | Gladi resik |
| FR-20 | Ringkasan lot & polling `check_runs` | `GET /api/lots/{id}` | `web/app/lots/[id]/page.tsx`, `lib/db/queries/runs.ts` | `smoke-e2e.ts` |
| FR-21 | Bootstrap lapangan (petani, lot, ambang) | `GET /api/field/bootstrap` | `web/app/api/field/bootstrap/route.ts`, `lib/offline/*` | `TC-05`, `TC-30` |
| NFR-08 | Privasi tanpa identitas ke AI | `POST /v1/verify` | `web/lib/ai/client.ts` | `SEC-03`, `SEC-05` |
| NFR-09 | SQL terparameterisasi & `.gitignore` | semua query | `web/lib/db/queries/*`, `.gitignore` | `SEC-01`, `SEC-07` |
| NFR-13 | Fungsi murni & satu file aturan | — | `web/config/rules.ts`, `lib/sanitizer/*`, `lib/decision/*` | `npm test`, `pytest` |

## 11. Monorepo, .env.example, Local Setup Runbook, dan Sprint 3 Hari

### 11.1 Struktur direktori monorepo

```text
jejak-gayo/
├─ README.md
├─ docs/                         # fitur F0–F6, hasil, ADR, runbook, status, dokumen lomba
├─ shared/
│  ├─ contracts/openapi.yaml     # kontrak kedua layanan
│  ├─ contracts/reason-codes.md  # kode dan kalimat saran
│  └─ fixtures/demo_results.json # mock bersama, dikunci geom_hash
├─ web/                          # Next.js App Router (UI + API + SQLite + Turf.js)
│  ├─ .env.example
│  ├─ config/rules.ts            # satu-satunya sumber ambang
│  ├─ app/
│  │  ├─ page.tsx                # daftar lot
│  │  ├─ login/  anggota/  lapangan/
│  │  ├─ lots/[id]/              # dashboard, input/, map/
│  │  └─ api/                    # auth, farmers, field/bootstrap, lots, plots, sync, evidence
│  ├─ components/                # AppNav, AiModeBadge, TrafficLightChip, SatelliteThumb
│  ├─ lib/
│  │  ├─ ai/                     # client.ts, mock.ts
│  │  ├─ auth/                   # password.ts, session.ts
│  │  ├─ db/                     # connection.ts, migrate.ts, migrations/, queries/
│  │  ├─ decision/merge.ts       # satu-satunya penentu lampu
│  │  ├─ export/                 # geojson.ts, pdf.ts, minimap.ts, hash.ts
│  │  ├─ geo/                    # normalize.ts, hash.ts, serialize.ts, boundary.ts, project.ts
│  │  ├─ offline/                # queue.ts, sync.ts, backoff.ts
│  │  ├─ runs/runner.ts          # job cek in-process
│  │  ├─ sanitizer/              # index.ts, rules.ts, codes.ts
│  │  ├─ validation/schemas.ts
│  │  └─ messages.id.ts
│  ├─ public/sw.js
│  ├─ data/                      # boundaries/, templates/, seed/, evidence/ (gitignored)
│  ├─ scripts/                   # migrate, seed, smoke-e2e, uji-penerimaan, warmup, gen-mock-fixtures
│  └─ tests/                     # Vitest
└─ ai-service/                   # Python FastAPI
   ├─ .env.example, requirements.txt
   ├─ config.yaml                # parameter visual Sentinel-2
   ├─ app/                       # main, settings, security, schemas, errors, gee_client, features, model, thumbs, cache, mock
   ├─ models/  cache/  secrets/  # isi tidak di-commit
   ├─ scripts/check_datasets.py
   ├─ training/                  # common.py, 01..04, labels/, experiments/
   └─ tests/                     # pytest
```

### 11.2 Environment variables

**`web/.env.example`**

```bash
# Basis data & file
DATABASE_PATH=./data/jejak.db
EVIDENCE_DIR=./data/evidence
BOUNDARY_GEOJSON=./data/boundaries/aceh_tengah_bener_meriah.DEV_PLACEHOLDER.geojson

# Layanan AI
AI_SERVICE_URL=http://127.0.0.1:8000
AI_INTERNAL_KEY=dev-internal-key-ganti-di-produksi
AI_MODE=mock
AI_TIMEOUT_MS=90000
AI_BATCH_SIZE=25

# Tahun data (harus cocok dengan ai-service /health)
BASELINE_YEAR=2020
EMBEDDING_YEAR=2025
COFFEE_YEAR=2024

# Sesi & keamanan login
SESSION_SECRET=dev-session-secret-minimal-32-byte-panjangnya
SESSION_TTL_HOURS=12
LOGIN_MAX_FAILED=5
LOGIN_LOCK_MINUTES=15

# Ambang sanitizer & keputusan (default awal, kalibrasi saat clinic)
POLYGON_REQUIRED_HA=4
AREA_MIN_HA=0.05
AREA_MAX_HA=20
AREA_MISMATCH_RATIO=0.5
OVERLAP_MIN_M2=100
DUP_POINT_M=20
GPS_ACCURACY_WARN_M=30
CONFIDENCE_MIN=0.80
COS_CHANGE_MIN=

# Parameter WALK lapangan
WALK_MAX_ACCURACY_M=20
WALK_MIN_STEP_M=5

# Peta & log
NEXT_PUBLIC_MAP_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png
NEXT_PUBLIC_MAP_ATTRIBUTION=© OpenStreetMap contributors
LOG_COORD_PRECISION=3
```

**`ai-service/.env.example`**

```bash
AI_INTERNAL_KEY=dev-internal-key-ganti-di-produksi
AI_MODE_DEFAULT=mock

# Google Earth Engine (Service Account)
GEE_SERVICE_ACCOUNT=
GEE_KEY_FILE=./secrets/gee-key.json
GEE_PROJECT=
GEE_TIMEOUT_S=45

# Dataset (wajib diverifikasi via scripts/check_datasets.py saat kredensial tersedia)
EMBEDDING_COLLECTION=GOOGLE/SATELLITE_EMBEDDING/V1/ANNUAL
FDP_COFFEE_ASSET=projects/forestdatapartnership/assets/coffee/model_2026a
FDP_COFFEE_BAND=probability
S2_COLLECTION=COPERNICUS/S2_SR_HARMONIZED
CLOUD_SCORE_COLLECTION=GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED
BASELINE_YEAR=2020
EMBEDDING_YEAR=2025
COFFEE_YEAR=2024
DEFAULT_BUFFER_M=30

# Model
MODEL_PATH=./models/xgboost_gayo.pkl
MODEL_SHA256=

# Cache & fixture bersama
CACHE_DIR=./cache
FIXTURES_PATH=../shared/fixtures/demo_results.json
CONFIG_YAML_PATH=./config.yaml
LOG_LEVEL=info
```

`BASELINE_YEAR`, `EMBEDDING_YEAR`, `COFFEE_YEAR`, dan `AI_INTERNAL_KEY` harus sama di kedua berkas.

### 11.3 Local setup runbook

Langkah lengkap untuk Windows, macOS, dan Linux ada di `docs/runbook/setup-lokal.md`. Ringkasnya:

1. Pasang Node.js 20 LTS dan Python 3.11 atau lebih baru.
2. Salin `.env.example` menjadi `.env` di `web/` dan `ai-service/`.
3. AI service:

   ```bash
   cd ai-service
   python -m venv .venv && source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```
4. Web:

   ```bash
   cd web
   npm ci
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```
5. Uji GPS di ponsel membutuhkan HTTPS: `npm run dev:https`, VPS dengan TLS, atau terowongan HTTPS.
6. Uji: `npm test`, `npm run smoke:e2e`, dan `npm run uji:penerimaan` di `web/`; `pytest` di `ai-service/`.
7. Sebelum demo: jalankan `npm run warmup`, lalu uji ulang dengan `AI_MODE=cache` dan Wi-Fi dimatikan.

### 11.4 Sprint plan 3 hari hackathon

 Prasyarat sebelum 29 Des (dari bootcamp): BoM disetujui, sampel berlabel + blok spatial CV siap, akses GEE berjalan, repo kerangka dibuat.

| Hari | Blok waktu | Full-stack (web/) | ML Engineer (ai-service/) | GIS/Validasi & Bisnis | Definition of done |
| --- | --- | --- | --- | --- | --- |
| Hari 1 — 29 Des | Pagi | Repo, migrasi DDL, koneksi DB, login PIN, seed | Ekstraksi fitur netral tahun untuk seluruh sampel (`01_extract_features.py`) | Finalisasi file batas kabupaten, CSV demo 12 kebun, template CSV | `npm run dev` + `/health` hijau |
| Hari 1 — 29 Des | Siang | Halaman lot + impor CSV/GeoJSON + tabel kebun | Spatial CV XGBoost vs RF (`02_spatial_cv.py`), isi H.2 EXP-002/003 | Uji kegunaan form input dengan 1–2 pengguna | TC-01, 02 lulus |
| Hari 1 — 29 Des | Malam | Mode lapangan: GPS, mode WALK, antrean IndexedDB + `/api/sync` | Kerangka FastAPI: schemas, security, `/v1/verify` mock | Teks saran aksi `messages.id.ts` | TC-03–07 lulus; mock verify menjawab |
| Hari 2 — 30 Des | Pagi | `ai/client.ts` batching + polling status cek | `gee_client.py` live + cache, `features.py`, `model.py` | Uji ulang label yang diragukan | TC-14, 16, 17 lulus |
| Hari 2 — 30 Des | Siang | Sanitizer Turf.js lengkap + uji unit; merge status | EXP-004–007 (fitur perubahan, FDP, ablasi, kalibrasi ambang) | Draf pitch deck slide 1–6 | TC-08–13, 18–20 lulus |
| Hari 2 — 30 Des | Malam | Peta lampu, panel detail, ekspor GeoJSON + PDF | Thumbnail Sentinel-2, `/v1/warmup`, latih model final + hash | Isi BMC & risiko final | TC-21–24 lulus; model final termuat |
| Hari 3 — 31 Des | Pagi | Uji end-to-end + SEC-01–07; perbaikan bug | EXP-HO: hold-out + benchmark FPR vs peta global & Whisp (`03_benchmark_whisp.py`) | Uji operasional ≤ 5 menit (E.3) | Rekap E.5 terisi |
| Hari 3 — 31 Des | Siang | Bekukan kode (tag `demo-day`), deploy VPS, salin cache ke flashdisk | Warmup cache 12 kebun; uji mode cache tanpa internet | Slide 8 diisi angka uji; latihan Q&A | Gladi resik 5 menit × 2 tanpa galat |
| Hari 3 — 31 Des | Sore | Demo Day: operator aplikasi | Demo Day: menjawab Q&A teknis | Demo Day: presenter | Logbook H.1 lengkap |

Aturan sprint: fitur P1/P2 dikerjakan hanya bila semua P0 sudah lulus uji. Setiap perubahan ambang atau model dicatat di logbook eksperimen sebelum di-merge.

## Lampiran — Referensi (IEEE, mengikuti File 02)

[1] European Parliament and Council of the European Union, "Regulation (EU) 2023/1115 of 31 May 2023 on the making available on the Union market and the export from the Union of certain commodities and products associated with deforestation and forest degradation and repealing Regulation (EU) No 995/2010," *Official Journal of the European Union*, 2023. [Daring]. Tersedia: https://eur-lex.europa.eu/eli/reg/2023/1115/oj  
[2] European Parliament and Council of the European Union, "Regulation (EU) 2025/2650 amending Regulation (EU) 2023/1115," *Official Journal of the European Union*, 2025. [Daring]. Tersedia: https://eur-lex.europa.eu/eli/reg/2025/2650/oj  
[4] Trade Policy Advisory Group, "Navigating the European Union Deforestation Regulation (EUDR): Challenges and opportunities for Indonesia's trade," Economic Research Institute for ASEAN and East Asia (ERIA), Jakarta, Policy Brief (versi Bahasa Indonesia), 2026. [Daring]. Tersedia: https://www.eria.org/uploads/1781508057-policy-brief-tradepag-navigating-the-european-union-deforestation-regulation-eudr-challenges-and-opportunities-for-indonesias-trade-bahasa-version.pdf [Diakses: 15 Des. 2026].  
[5] J. Freitas Beyer, M. Köthke, dan M. Lippe, "Assessing the suitability of available global forest maps as reference tools for EUDR-compliant deforestation monitoring," *Remote Sensing*, vol. 17, no. 17, Art. no. 3012, 2025, doi: 10.3390/rs17173012.  
[6] M. van Noordwijk *et al.*, "Beyond imperfect maps: Evidence for EUDR-compliant agroforestry," *People and Nature*, vol. 7, no. 7, pp. 1713–1723, 2025, doi: 10.1002/pan3.70088.  
[9] Mongabay, "Researchers find concerning gaps in global maps used for EUDR compliance," *Mongabay News*, Des. 2025. [Daring]. Tersedia: https://news.mongabay.com/2025/12/researchers-find-concerning-gaps-in-global-maps-used-for-eudr-compliance/ [Diakses: 15 Des. 2026].  
[12] Google, "AlphaEarth Foundations Satellite Embedding dataset," *Google Earth Engine Guides*. [Daring]. Tersedia: https://developers.google.com/earth-engine/guides/aef_on_gcs_readme [Diakses: 15 Des. 2026].  
[13] Forest Data Partnership, "Coffee probability model 2026a," *Google Earth Engine Data Catalog*. [Daring]. Tersedia: https://developers.google.com/earth-engine/datasets/catalog/projects_forestdatapartnership_assets_coffee_model_2026a [Diakses: 15 Des. 2026].  
[16] FAO Open Foris, "openforis-whisp: What is in that plot?," *Python Package Index (PyPI)*. [Daring]. Tersedia: https://pypi.org/project/openforis-whisp/ [Diakses: 15 Des. 2026].  
[17] Kementerian Riset, Teknologi, dan Pendidikan Tinggi Republik Indonesia, *Peraturan Menteri Riset, Teknologi, dan Pendidikan Tinggi Nomor 42 Tahun 2016 tentang Pengukuran dan Penetapan Tingkat Kesiapterapan Teknologi*, Berita Negara RI Tahun 2016 No. 1010. [Daring]. Tersedia: https://peraturan.go.id/files/bn1010-2016.pdf  
[18] European Commission, "Delay until December 2026 and other developments in the implementation of the EUDR regulation," *Access2Markets*. [Daring]. Tersedia: https://trade.ec.europa.eu/access-to-markets/en/news/delay-until-december-2026-and-other-developments-implementation-eudr-regulation [Diakses: 15 Des. 2026].  
[19] European Space Agency (ESA) / Copernicus, "Harmonized Sentinel-2 MSI: MultiSpectral Instrument, Level-2A (SR)," *Google Earth Engine Data Catalog*. [Daring]. Tersedia: https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED [Diakses: 15 Des. 2026].  
[20] Google, "Cloud Score+ S2_HARMONIZED V1," *Google Earth Engine Data Catalog*. [Daring]. Tersedia: https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_CLOUD_SCORE_PLUS_V1_S2_HARMONIZED [Diakses: 15 Des. 2026].
