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
| v1.1 | 15 Des 2026 | Penyelarasan K-01..K-18: WALK, lot_id lapangan, GEOM_LATLON_SWAPPED, tahun terkonfigurasi, Sentinel-2 RGB, label CACHE/MOCK, geom_hash, merge.ts tunggal, rules.ts, check_runs, manajemen persetujuan & name_consent, login lockout, ADR-007..019 | Tim JEJAK GAYO |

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
| **Should** | Visual 2020 vs 2025; jejak audit; warmup cache; service worker app shell `/lapangan` | FR-14, FR-17, FR-19, NFR-01 |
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
| 4 | Membuka kebun Kuning/Merah | Panel detail | Saran aksi + visual 2020 vs 2025 | Menjelaskan Merah ke petani |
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
| FR-10 | Integritas model | Must | AI Service boleh start tanpa file model (`model=missing`, live → 503 `MODEL_NOT_LOADED`), tetapi harus menolak start bila file model ada dan SHA-256 tidak cocok (`MODEL_HASH_MISMATCH`) atau `years` model ≠ konfigurasi (`MODEL_YEARS_MISMATCH`). |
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
- **User story:** Sebagai petugas, saya ingin menggambar batas kebun yang luas.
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

- **Kebutuhan:** AI Service harus menghitung E2020, E2025 [12], ΔE, cosine similarity, Euclidean distance, dan probabilitas kopi 2020/2025 [13].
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

- **Kebutuhan:** AI Service harus menolak start bila SHA-256 `xgboost_gayo.pkl` tidak cocok dengan `MODEL_SHA256`.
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

### FR-14 — Visual 2020 vs 2025

- **Kebutuhan:** Sistem harus menampilkan thumbnail 2020 dan 2025 per kebun dari cache AI Service.
- **User story:** Sebagai pengurus, saya ingin menunjukkan kepada petani mengapa kebunnya Merah.
- **Prioritas:** Should

```gherkin
Feature: Visual 2020 vs 2025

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
| ADR-007..019 | Keputusan v1.1: tahun netral, manajemen persetujuan & `name_consent`, `lot_id` lapangan, mode WALK, visual Sentinel-2, label CACHE vs MOCK, `geom_hash` tunggal & mock ganda, keputusan tunggal `merge.ts` + `rules.ts`, `check_runs`, `GEOM_LATLON_SWAPPED`, login `bcryptjs` + lockout, aturan ekspor/impor, SW native & sesi HMAC | Arsitektur v1.1 konsisten end-to-end; rincian di `docs/decisions/` |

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
- Tab "Ambil di kebun" (mobile-first): pilih anggota (pencarian), input luas deklarasi, tombol besar "Ambil titik GPS" (untuk < 4 ha) atau "Gambar batas kebun" (≥ 4 ha), tampilan lat/lon/akurasi, tombol "Simpan".
- Lencana status jaringan (Online/Offline) + "N menunggu sinkron" + tombol "Sinkron sekarang"; daftar antrean bisa dibuka.
- Komponen: `FileDropzone`, `CsvPreviewTable`, `ImportResultList`, `MemberPicker`, `AreaInput`, `GpsCaptureButton`, `PolygonDrawMap`, `NetworkBadge`, `SyncQueueDrawer`.

**Layar 3 — Peta Interaktif Lampu Lalu Lintas (`/lots/[id]/map`).**

- Peta Leaflet dengan ubin OSM; titik sebagai lingkaran berwarna lampu, poligon berisi warna lampu transparan + garis tepi.
- Panel filter: status, desa, mode input. Legenda lampu dengan ikon.
- Klik kebun = popup ringkas (kode, status, alasan) + tombol "Buka detail".
- Kebun tumpang tindih ditampilkan dengan garis putus-putus dan area irisan diarsir.
- Komponen: `LotMap`, `PlotLayer`, `OverlapLayer`, `MapLegend`, `MapFilterPanel`, `PlotPopup`.

**Layar 4 — Panel Detail Kebun & Visual 2020 vs 2025/2026 (drawer kanan).**

- Identitas: kode kebun, petani, desa, mode, luas deklarasi vs luas hitung, akurasi GPS.
- Status besar (lampu + label) dan saran aksi; daftar isu sanitasi bila ada.
- Dua gambar berdampingan berlabel "2020" dan "2025" dengan garis batas kebun; penggeser opasitas opsional (P2).
- Rincian AI (bisa dilipat): kelas prediksi, probabilitas 4 kelas (bar horizontal), keyakinan, cosine, Euclidean, probabilitas kopi 2020/2025, `model_version`, `data_source`.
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
| Panel detail | "Kebun belum dicek" | Skeleton gambar 2020/2025 | Catatan "Belum tersinkron — cek AI menunggu" | "Gambar belum tersedia"; galat AI per kebun | Lampu besar + saran + visual + rincian AI |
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

```sql
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version     INTEGER PRIMARY KEY,
  applied_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cooperatives (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  district    TEXT NOT NULL CHECK (district IN ('ACEH_TENGAH','BENER_MERIAH')),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  cooperative_id  TEXT NOT NULL REFERENCES cooperatives(id),
  display_name    TEXT NOT NULL,
  role            TEXT NOT NULL CHECK (role IN ('PENGURUS','PETUGAS')),
  pin_hash        TEXT NOT NULL,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS farmers (
  id              TEXT PRIMARY KEY,
  cooperative_id  TEXT NOT NULL REFERENCES cooperatives(id),
  member_code     TEXT NOT NULL,
  full_name       TEXT NOT NULL,
  village         TEXT,
  consent_status  TEXT NOT NULL DEFAULT 'PENDING'
                  CHECK (consent_status IN ('PENDING','GRANTED','REVOKED')),
  consent_at      TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (cooperative_id, member_code)
);

CREATE TABLE IF NOT EXISTS plots (
  id                TEXT PRIMARY KEY,
  farmer_id         TEXT NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  plot_code         TEXT NOT NULL,
  input_mode        TEXT NOT NULL CHECK (input_mode IN ('POINT','POLYGON')),
  source            TEXT NOT NULL CHECK (source IN ('CSV','GEOJSON','GPS','DRAW')),
  geometry_geojson  TEXT NOT NULL,          -- RFC 7946, WGS84
  centroid_lat      REAL NOT NULL,
  centroid_lon      REAL NOT NULL,
  declared_area_ha  REAL,
  computed_area_ha  REAL,                   -- NULL untuk POINT
  gps_accuracy_m    REAL,
  client_uuid       TEXT UNIQUE,            -- idempotensi sinkron offline
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (farmer_id, plot_code)
);
CREATE INDEX IF NOT EXISTS idx_plots_centroid ON plots(centroid_lat, centroid_lon);

CREATE TABLE IF NOT EXISTS lots (
  id              TEXT PRIMARY KEY,
  cooperative_id  TEXT NOT NULL REFERENCES cooperatives(id),
  lot_code        TEXT NOT NULL,
  harvest_season  TEXT NOT NULL,            -- contoh: '2026/2027'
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

CREATE TABLE IF NOT EXISTS sanitizer_issues (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  plot_id     TEXT NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  run_id      TEXT NOT NULL,
  code        TEXT NOT NULL,              -- contoh: GEOM_OVERLAP
  severity    TEXT NOT NULL CHECK (severity IN ('ERROR','WARNING')),
  detail_json TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS checks (
  id             TEXT PRIMARY KEY,
  plot_id        TEXT NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
  lot_id         TEXT REFERENCES lots(id),
  run_id         TEXT NOT NULL,
  state          TEXT NOT NULL CHECK (state IN ('PENDING','DONE','FAILED')),
  light          TEXT CHECK (light IN ('GREEN','YELLOW','RED')),
  reason_code    TEXT,
  class_pred     TEXT CHECK (class_pred IN
                 ('HUTAN_ALAMI','KOPI_BERPELINDUNG','LAHAN_BARU_DIBUKA','NON_VEGETASI')),
  probs_json     TEXT,
  confidence     REAL,
  cos_sim        REAL,
  euclid_dist    REAL,
  coffee_p2020   REAL,
  coffee_p2025   REAL,
  model_version  TEXT,
  data_source    TEXT CHECK (data_source IN ('LIVE','CACHE','MOCK')),
  thumb_2020     TEXT,
  thumb_2025     TEXT,
  latency_ms     INTEGER,
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_checks_lot ON checks(lot_id, run_id);

CREATE TABLE IF NOT EXISTS evidence_packages (
  id              TEXT PRIMARY KEY,
  lot_id          TEXT NOT NULL REFERENCES lots(id),
  run_id          TEXT NOT NULL,
  geojson_path    TEXT NOT NULL,
  pdf_path        TEXT NOT NULL,
  sha256_geojson  TEXT NOT NULL,
  sha256_pdf      TEXT NOT NULL,
  created_by      TEXT NOT NULL REFERENCES users(id),
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id    TEXT,
  action      TEXT NOT NULL,              -- IMPORT, CHECK, EXPORT, CONSENT_CHANGE, DELETE
  entity      TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  meta_json   TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
```

Kamus data lengkap per kolom ada di File 03 Bab 4.3. Pola koneksi, migrasi, dan contoh query terparameterisasi:

Pola koneksi: satu instance per proses, disimpan di `globalThis` agar tidak berlipat saat hot reload. Hanya diimpor di kode server (route handler), dan `better-sqlite3` didaftarkan di `serverExternalPackages`.

```ts
// web/lib/db/connection.ts
import Database from 'better-sqlite3';
import { runMigrations } from './migrate';

const g = globalThis as unknown as { __db?: Database.Database };

export function db(): Database.Database {
  if (!g.__db) {
    const conn = new Database(process.env.DATABASE_PATH ?? './data/jejak.db');
    conn.pragma('journal_mode = WAL');
    conn.pragma('foreign_keys = ON');
    conn.pragma('busy_timeout = 5000');
    runMigrations(conn);
    g.__db = conn;
  }
  return g.__db;
}
```

Migrasi: file `migrations/NNN_nama.sql` dijalankan berurutan dalam transaksi; versi dicatat di `schema_migrations`.

```ts
// web/lib/db/migrate.ts
import fs from 'node:fs';
import path from 'node:path';
import type Database from 'better-sqlite3';

export function runMigrations(conn: Database.Database) {
  conn.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime(\'now\')))');
  const done = new Set(
    conn.prepare('SELECT version FROM schema_migrations').all().map((r: any) => r.version)
  );
  const dir = path.join(process.cwd(), 'lib/db/migrations');
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
    const version = Number(file.split('_')[0]);
    if (done.has(version)) continue;
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    conn.transaction(() => {
      conn.exec(sql);
      conn.prepare('INSERT INTO schema_migrations (version) VALUES (?)').run(version);
    })();
  }
}
```

Contoh query terparameterisasi (anti-SQL injection). Aturan: tidak ada penggabungan string untuk nilai; nama kolom/urutan yang dinamis dipilih dari daftar putih.

```ts
// web/lib/db/queries/plots.ts
import { db } from '../connection';

export function insertPlot(p: {
  id: string; farmerId: string; plotCode: string; inputMode: 'POINT' | 'POLYGON';
  source: 'CSV' | 'GEOJSON' | 'GPS' | 'DRAW'; geometry: string;
  lat: number; lon: number; declaredHa: number | null; computedHa: number | null;
  gpsAccuracyM: number | null; clientUuid: string | null;
}) {
  return db().prepare(`
    INSERT INTO plots (id, farmer_id, plot_code, input_mode, source, geometry_geojson,
      centroid_lat, centroid_lon, declared_area_ha, computed_area_ha, gps_accuracy_m, client_uuid)
    VALUES (@id, @farmerId, @plotCode, @inputMode, @source, @geometry,
      @lat, @lon, @declaredHa, @computedHa, @gpsAccuracyM, @clientUuid)
    ON CONFLICT(client_uuid) DO NOTHING
  `).run(p); // changes === 0 → duplikat sinkron
}

export function plotsForLot(lotId: string, cooperativeId: string) {
  return db().prepare(`
    SELECT p.*, f.member_code, f.full_name, f.village, f.consent_status
    FROM lot_plots lp
    JOIN plots p    ON p.id = lp.plot_id
    JOIN farmers f  ON f.id = p.farmer_id
    JOIN lots l     ON l.id = lp.lot_id
    WHERE lp.lot_id = ? AND l.cooperative_id = ?
  `).all(lotId, cooperativeId);
}

export const insertChecks = (rows: any[]) => {
  const stmt = db().prepare(`
    INSERT INTO checks (id, plot_id, lot_id, run_id, state, light, reason_code, class_pred,
      probs_json, confidence, cos_sim, euclid_dist, coffee_p2020, coffee_p2025,
      model_version, data_source, thumb_2020, thumb_2025, latency_ms)
    VALUES (@id, @plotId, @lotId, @runId, @state, @light, @reasonCode, @classPred,
      @probsJson, @confidence, @cosSim, @euclidDist, @coffeeP2020, @coffeeP2025,
      @modelVersion, @dataSource, @thumb2020, @thumb2025, @latencyMs)`);
  db().transaction((items: any[]) => items.forEach(r => stmt.run(r)))(rows);
};
```

### 8.2 Spatial rules (Turf.js)

Fungsi `sanitizeLot(plots, boundary, config)` murni (tanpa I/O) agar mudah diuji. Urutan: validasi per kebun → batas wilayah → luas → relasi antarkebun. Ambang dibaca dari env; nilai default di bawah adalah titik awal yang dikalibrasi saat problem-owner clinic, bukan data statistik.

**Kode galat.**

| Kode | Severity | Aturan pasti | Fungsi Turf / logika |
| --- | --- | --- | --- |
| `GEOM_PARSE` | ERROR | Baris/fitur tidak bisa diurai, lat/lon bukan angka | `Number.isFinite` |
| `GEOM_TYPE_UNSUPPORTED` | ERROR | Bukan Point/Polygon/MultiPolygon | cek `geometry.type` |
| `GEOM_LATLON_RANGE` | ERROR | lat ∉ [−90, 90] atau lon ∉ [−180, 180] | perbandingan |
| `GEOM_PRECISION` | ERROR (CSV) / WARNING (GeoJSON) | Desimal < 6 pada teks asli CSV; < 6 pada angka GeoJSON (bisa karena nol di belakang hilang) [1] | hitung digit setelah titik pada string |
| `GEOM_SELF_INTERSECT` | ERROR | Poligon memotong dirinya | `turf.kinks(poly).features.length > 0` |
| `GEOM_RING_INVALID` | ERROR | Cincin < 4 titik atau tidak tertutup | cek koordinat awal = akhir |
| `GEOM_OUT_OF_DISTRICT` | ERROR | Titik/centroid tidak di dalam batas Aceh Tengah ∪ Bener Meriah | tahap 1: `turf.bbox(boundary)`; tahap 2: `turf.booleanPointInPolygon(pt, boundary)`; poligon: `turf.booleanWithin` atau semua verteks di dalam |
| `GEOM_POLYGON_REQUIRED` | ERROR | Luas deklarasi ≥ `POLYGON_REQUIRED_HA` (4) tetapi input berupa titik | perbandingan |
| `GEOM_AREA_TOO_SMALL` | ERROR | Luas poligon < `AREA_MIN_HA` (default 0,05) | `turf.area(poly) / 10000` |
| `GEOM_AREA_TOO_LARGE` | WARNING | Luas > `AREA_MAX_HA` (default 20) untuk kebun petani | `turf.area` |
| `GEOM_AREA_MISMATCH` | WARNING | `\|deklarasi − hitung\| / hitung > AREA_MISMATCH_RATIO` (default 0,5) | `turf.area` |
| `GEOM_OVERLAP` | ERROR | Poligon dua petani berbeda beririsan dengan luas irisan ≥ `OVERLAP_MIN_M2` (default 100 m²); sekadar bersentuhan diabaikan | kandidat via indeks bbox (`geojson-rbush`), lalu `turf.booleanIntersects(a, b)`, lalu `turf.area(turf.intersect(featureCollection([a, b])))` |
| `GEOM_POINT_IN_OTHER_POLYGON` | ERROR | Titik petani A jatuh di poligon petani B | `turf.booleanPointInPolygon` |
| `GEOM_DUPLICATE_POINT` | WARNING | Dua titik petani berbeda berjarak < `DUP_POINT_M` (default 20 m) | `turf.distance(a, b, { units: 'meters' })` |
| `GEOM_GPS_ACCURACY` | WARNING | `gps_accuracy_m > GPS_ACCURACY_WARN_M` (default 30) | perbandingan |
| `CONSENT_MISSING` | ERROR | Petani belum `GRANTED` | dari tabel `farmers` |

Bentuk galat terstruktur:

```json
{
  "plot_id": "plt_014",
  "code": "GEOM_OVERLAP",
  "severity": "ERROR",
  "detail": { "other_plot_id": "plt_015", "overlap_m2": 840.5 },
  "message_key": "geom.overlap"
}
```

Catatan implementasi: Turf v7 `intersect` menerima `FeatureCollection` dua poligon; MultiPolygon dipecah menjadi Polygon saat impor; semua perhitungan dalam WGS84 (Turf memakai geodesik untuk `area` dan `distance`). Uji unit wajib untuk setiap kode (Vitest), memakai fixture kecil di `tests/fixtures/`.

### 8.3 OpenAPI 3.1 contract

Kontrak berikut berlaku untuk kedua layanan. Kode 400 = badan permintaan tidak dapat diurai; 422 = lolos parsing tetapi gagal validasi skema/aturan bisnis; 500 = galat tak terduga dengan `request_id`.

```yaml
openapi: 3.1.0
info:
  title: JEJAK GAYO API
  version: 1.0.0
  description: Next.js API Routes (web) dan Python FastAPI (ai-service)
servers:
  - url: http://localhost:3000/api
    description: web (Next.js API Routes)
  - url: http://localhost:8000
    description: ai-service (FastAPI, internal)
components:
  securitySchemes:
    Session: { type: apiKey, in: cookie, name: jg_session }
    InternalKey: { type: apiKey, in: header, name: X-Internal-Key }
  responses:
    BadRequest: { description: JSON/multipart tidak dapat diurai, content: { application/json: { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
    Unprocessable: { description: Validasi skema atau aturan bisnis gagal, content: { application/json: { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
    ServerError: { description: Galat internal, content: { application/json: { schema: { $ref: "#/components/schemas/ErrorResponse" } } } }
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
            details: { type: array, items: { type: object, properties: { field: { type: string }, issue: { type: string } } } }
    Geometry:
      type: object
      description: GeoJSON Point atau Polygon, WGS84, koordinat [lon, lat]
      required: [type, coordinates]
      properties:
        type: { type: string, enum: [Point, Polygon] }
        coordinates: { type: array }
    Light: { type: string, enum: [GREEN, YELLOW, RED] }
    Lot:
      type: object
      properties:
        id: { type: string }
        lot_code: { type: string, maxLength: 40 }
        harvest_season: { type: string, example: "2026/2027" }
        status: { type: string, enum: [DRAFT, CHECKING, READY, NEEDS_ACTION] }
    PlotCreate:
      type: object
      required: [client_uuid, farmer_id, plot_code, geometry, declared_area_ha]
      properties:
        client_uuid: { type: string, format: uuid }
        farmer_id: { type: string }
        plot_code: { type: string }
        geometry: { $ref: "#/components/schemas/Geometry" }
        declared_area_ha: { type: number, exclusiveMinimum: 0 }
        gps_accuracy_m: { type: [number, "null"] }
    PlotSummary:
      type: object
      properties:
        id: { type: string }
        plot_code: { type: string }
        input_mode: { type: string, enum: [POINT, POLYGON] }
        area_ha: { type: [number, "null"] }
        light: { oneOf: [ { $ref: "#/components/schemas/Light" }, { type: "null" } ] }
        reason_code: { type: [string, "null"] }
    VerifyRequest:
      type: object
      required: [request_id, plots]
      properties:
        request_id: { type: string }
        mode: { type: string, enum: [live, cache, mock], default: live }
        years: { type: object, properties: { baseline: { const: 2020 }, current: { type: integer, default: 2025 } } }
        plots:
          type: array
          minItems: 1
          maxItems: 50
          items:
            type: object
            required: [plot_id, input_mode, geometry]
            properties:
              plot_id: { type: string }
              input_mode: { type: string, enum: [POINT, POLYGON] }
              geometry: { $ref: "#/components/schemas/Geometry" }
              buffer_m: { type: number, default: 30, minimum: 10, maximum: 100 }
    VerifyResult:
      type: object
      required: [plot_id, data_source]
      properties:
        plot_id: { type: string }
        data_source: { type: string, enum: [LIVE, CACHE, MOCK] }
        class_pred: { type: [string, "null"], enum: [HUTAN_ALAMI, KOPI_BERPELINDUNG, LAHAN_BARU_DIBUKA, NON_VEGETASI, null] }
        probs: { type: object, additionalProperties: { type: number } }
        confidence: { type: [number, "null"] }
        features: { type: object, properties: { cos_sim: { type: number }, euclid_dist: { type: number }, coffee_p2020: { type: [number, "null"] }, coffee_p2025: { type: [number, "null"] } } }
        light: { oneOf: [ { $ref: "#/components/schemas/Light" }, { type: "null" } ] }
        reason_code: { type: [string, "null"] }
        thumbs: { type: object, properties: { "2020": { type: string }, "2025": { type: string } } }
        latency_ms: { type: integer }
        error: { type: [string, "null"], enum: [GEE_TIMEOUT, GEE_AUTH, NO_DATA_YEAR, GEOMETRY_INVALID, null] }
paths:
  /lots:
    post:
      summary: Membuat lot
      security: [ { Session: [] } ]
      requestBody: { required: true, content: { application/json: { schema: { type: object, required: [lot_code, harvest_season], properties: { lot_code: { type: string }, harvest_season: { type: string } } } } } }
      responses:
        "201": { description: Dibuat, content: { application/json: { schema: { type: object, properties: { lot: { $ref: "#/components/schemas/Lot" } } } } } }
        "400": { $ref: "#/components/responses/BadRequest" }
        "422": { $ref: "#/components/responses/Unprocessable" }
        "500": { $ref: "#/components/responses/ServerError" }
  /lots/{id}:
    get:
      summary: Ringkasan lot dan status per kebun
      security: [ { Session: [] } ]
      parameters: [ { name: id, in: path, required: true, schema: { type: string } } ]
      responses:
        "200": { description: OK, content: { application/json: { schema: { type: object, properties: { lot: { $ref: "#/components/schemas/Lot" }, counts: { type: object, properties: { green: { type: integer }, yellow: { type: integer }, red: { type: integer }, pending: { type: integer } } }, plots: { type: array, items: { $ref: "#/components/schemas/PlotSummary" } } } } } } }
        "403": { description: Lot milik koperasi lain }
        "404": { description: Lot tidak ada }
        "500": { $ref: "#/components/responses/ServerError" }
  /lots/{id}/import:
    post:
      summary: Unggah CSV/GeoJSON (maks. 5 MB)
      security: [ { Session: [] } ]
      parameters: [ { name: id, in: path, required: true, schema: { type: string } } ]
      requestBody: { required: true, content: { multipart/form-data: { schema: { type: object, properties: { file: { type: string, format: binary } } } } } }
      responses:
        "200": { description: OK, content: { application/json: { schema: { type: object, properties: { imported: { type: integer }, rejected: { type: integer }, issues: { type: array, items: { type: object, properties: { row: { type: integer }, code: { type: string }, message: { type: string } } } } } } } } }
        "400": { $ref: "#/components/responses/BadRequest" }
        "422": { $ref: "#/components/responses/Unprocessable" }
        "500": { $ref: "#/components/responses/ServerError" }
  /plots:
    post:
      summary: Satu kebun dari GPS/gambar (idempoten via client_uuid)
      security: [ { Session: [] } ]
      requestBody: { required: true, content: { application/json: { schema: { $ref: "#/components/schemas/PlotCreate" } } } }
      responses:
        "201": { description: Dibuat }
        "200": { description: Duplikat (client_uuid sudah ada) }
        "400": { $ref: "#/components/responses/BadRequest" }
        "422": { $ref: "#/components/responses/Unprocessable" }
        "500": { $ref: "#/components/responses/ServerError" }
  /sync:
    post:
      summary: Kirim antrean offline (maks. 20 item)
      security: [ { Session: [] } ]
      requestBody: { required: true, content: { application/json: { schema: { type: object, required: [items], properties: { items: { type: array, maxItems: 20, items: { type: object, required: [client_uuid, type, payload], properties: { client_uuid: { type: string, format: uuid }, type: { const: PLOT_CREATE }, payload: { $ref: "#/components/schemas/PlotCreate" } } } } } } } } }
      responses:
        "200": { description: Sukses (termasuk sukses parsial), content: { application/json: { schema: { type: object, properties: { accepted: { type: array, items: { type: string } }, duplicates: { type: array, items: { type: string } }, failed: { type: array, items: { type: object, properties: { client_uuid: { type: string }, code: { type: string } } } } } } } } }
        "400": { $ref: "#/components/responses/BadRequest" }
        "422": { $ref: "#/components/responses/Unprocessable" }
        "500": { $ref: "#/components/responses/ServerError" }
  /lots/{id}/check:
    post:
      summary: Jalankan sanitasi + AI (asinkron)
      security: [ { Session: [] } ]
      parameters: [ { name: id, in: path, required: true, schema: { type: string } } ]
      requestBody: { content: { application/json: { schema: { type: object, properties: { mode: { type: string, enum: [live, cache, mock] } } } } } }
      responses:
        "202": { description: Diterima, content: { application/json: { schema: { type: object, properties: { run_id: { type: string } } } } } }
        "409": { description: Run lain masih berjalan }
        "422": { $ref: "#/components/responses/Unprocessable" }
        "500": { $ref: "#/components/responses/ServerError" }
  /lots/{id}/check/{runId}:
    get:
      summary: Status run cek
      security: [ { Session: [] } ]
      parameters: [ { name: id, in: path, required: true, schema: { type: string } }, { name: runId, in: path, required: true, schema: { type: string } } ]
      responses:
        "200": { description: OK, content: { application/json: { schema: { type: object, properties: { state: { type: string, enum: [RUNNING, DONE, FAILED] }, done: { type: integer }, total: { type: integer }, results: { type: array, items: { $ref: "#/components/schemas/PlotSummary" } } } } } } }
        "404": { description: Run tidak ada }
        "500": { $ref: "#/components/responses/ServerError" }
  /plots/{id}/compare:
    get:
      summary: Data visual 2020 vs 2025
      security: [ { Session: [] } ]
      parameters: [ { name: id, in: path, required: true, schema: { type: string } } ]
      responses:
        "200": { description: OK }
        "404": { description: Kebun belum dicek }
        "500": { $ref: "#/components/responses/ServerError" }
  /lots/{id}/export:
    post:
      summary: Buat paket bukti GeoJSON + PDF (peran PENGURUS)
      security: [ { Session: [] } ]
      parameters: [ { name: id, in: path, required: true, schema: { type: string } } ]
      requestBody: { required: true, content: { application/json: { schema: { type: object, required: [run_id], properties: { run_id: { type: string }, include: { type: array, items: { $ref: "#/components/schemas/Light" }, default: [GREEN] }, include_producer_name: { type: boolean, default: false } } } } } }
      responses:
        "201": { description: Dibuat, content: { application/json: { schema: { type: object, properties: { geojson_url: { type: string }, pdf_url: { type: string }, sha256: { type: object, properties: { geojson: { type: string }, pdf: { type: string } } } } } } } }
        "422": { $ref: "#/components/responses/Unprocessable" }
        "500": { $ref: "#/components/responses/ServerError" }
  /v1/verify:
    servers: [ { url: http://localhost:8000 } ]
    post:
      summary: Verifikasi batch kebun (internal)
      security: [ { InternalKey: [] } ]
      requestBody: { required: true, content: { application/json: { schema: { $ref: "#/components/schemas/VerifyRequest" } } } }
      responses:
        "200": { description: OK, content: { application/json: { schema: { type: object, required: [request_id, model_version, results], properties: { request_id: { type: string }, model_version: { type: string }, results: { type: array, items: { $ref: "#/components/schemas/VerifyResult" } } } } } } }
        "400": { $ref: "#/components/responses/BadRequest" }
        "401": { description: X-Internal-Key hilang/salah }
        "422": { $ref: "#/components/responses/Unprocessable" }
        "500": { $ref: "#/components/responses/ServerError" }
        "503": { description: MODEL_NOT_LOADED }
  /v1/warmup:
    servers: [ { url: http://localhost:8000 } ]
    post:
      summary: Isi cache hasil + thumbnail (internal)
      security: [ { InternalKey: [] } ]
      requestBody: { required: true, content: { application/json: { schema: { $ref: "#/components/schemas/VerifyRequest" } } } }
      responses: { "202": { description: Diantrekan } }
  /health:
    servers: [ { url: http://localhost:8000 } ]
    get:
      summary: Status layanan AI
      responses: { "200": { description: "{ status, gee, model, model_version }" } }
```

## 9. ML Inference Pipeline dan Demo Fallback Spec

### 9.1 Alur inferensi

1. Next.js mengirim batch ≤ `AI_BATCH_SIZE` kebun lolos sanitasi ke `/v1/verify` (tanpa identitas).
2. AI Service membangun geometri (titik di-buffer `buffer_m`, bawaan 30 m).
3. Satu `reduceRegions` per batch mengambil rata-rata embedding AlphaEarth 2020 dan 2025 [12] serta probabilitas kopi FDP 2020/2025 [13] pada skala 10 m.
4. Fitur: E2020 (64) + E2025 (64) + ΔE (64) + cosine + Euclidean + 2 probabilitas kopi = 196 nilai, urutan dikunci `feature_names`.
5. XGBoost memprediksi probabilitas 4 kelas; aturan keputusan §9.4 menghasilkan `light` dan `reason_code`.
6. Hasil LIVE disimpan ke cache; Next.js menggabungkan dengan hasil sanitasi dan menyimpan ke tabel `checks`.

### 9.2 Implementasi modul AI

**Autentikasi GEE (Service Account).** Buat Service Account di proyek Google Cloud yang terdaftar Earth Engine, beri peran pengguna Earth Engine, unduh kunci JSON ke `ai-service/secrets/` (tidak pernah di-commit).

```python
# ai-service/app/gee_client.py
import ee
from .settings import settings

def init_gee() -> None:
    creds = ee.ServiceAccountCredentials(settings.GEE_SERVICE_ACCOUNT, settings.GEE_KEY_FILE)
    ee.Initialize(credentials=creds, project=settings.GEE_PROJECT)
    ee.data.setDeadline(settings.GEE_TIMEOUT_S * 1000)  # batas waktu per permintaan
```

**Ekstraksi fitur 2020 & 2025 + Coffee Model.** Satu permintaan `reduceRegions` per batch kebun.

```python
BANDS = [f"A{i:02d}" for i in range(64)]

def embedding(year: int) -> ee.Image:
    col = ee.ImageCollection(settings.EMBEDDING_COLLECTION)  # GOOGLE/SATELLITE_EMBEDDING/V1/ANNUAL [12]
    return (col.filterDate(f"{year}-01-01", f"{year + 1}-01-01")
               .mosaic().select(BANDS)
               .rename([f"{b}_{year}" for b in BANDS]))

def coffee_prob(year: int) -> ee.Image:
    # Struktur aset FDP Coffee [13] (ImageCollection per tahun atau band per tahun)
    # WAJIB dicek di katalog sebelum hari-1; sesuaikan nama band di config.yaml.
    col = ee.ImageCollection(settings.FDP_COFFEE_ASSET)
    img = col.filterDate(f"{year}-01-01", f"{year + 1}-01-01").mosaic()
    return img.select([settings.FDP_COFFEE_BAND]).rename(f"coffee_{year}")

def extract(plots: list[dict], y0: int, y1: int) -> dict[str, dict]:
    feats = []
    for p in plots:
        geom = ee.Geometry(p["geometry"])
        if p["input_mode"] == "POINT":
            geom = geom.buffer(p.get("buffer_m", settings.DEFAULT_BUFFER_M))
        feats.append(ee.Feature(geom, {"plot_id": p["plot_id"]}))
    stack = embedding(y0).addBands(embedding(y1)).addBands(coffee_prob(y0)).addBands(coffee_prob(y1))
    fc = stack.reduceRegions(ee.FeatureCollection(feats), ee.Reducer.mean(), scale=10, tileScale=4)
    out = fc.getInfo()  # satu round-trip; dibungkus timeout di pemanggil
    return {f["properties"]["plot_id"]: f["properties"] for f in out["features"]}
```

**Perhitungan fitur.** Urutan fitur dikunci dan disimpan bersama model.

```python
# ai-service/app/features.py
import numpy as np

def build_vector(props: dict, y0: int, y1: int, bands: list[str]):
    e0 = np.array([props[f"{b}_{y0}"] for b in bands], dtype=np.float32)
    e1 = np.array([props[f"{b}_{y1}"] for b in bands], dtype=np.float32)
    if np.isnan(e0).any() or np.isnan(e1).any():
        raise ValueError("NO_DATA_YEAR")
    d = e1 - e0                                            # ΔE
    cos = float(e0 @ e1 / (np.linalg.norm(e0) * np.linalg.norm(e1) + 1e-9))
    euc = float(np.linalg.norm(d))
    c0, c1 = props.get(f"coffee_{y0}", np.nan), props.get(f"coffee_{y1}", np.nan)
    x = np.concatenate([e0, e1, d, [cos, euc, c0, c1]]).astype(np.float32)  # 196 fitur
    return x, {"cos_sim": cos, "euclid_dist": euc, "coffee_p2020": c0, "coffee_p2025": c1}
```

XGBoost menerima `NaN` sebagai nilai hilang, sehingga probabilitas kopi yang kosong tidak menggagalkan prediksi.

**Pemuatan artefak model.** `xgboost_gayo.pkl` berisi dict `{model, feature_names, classes, version, trained_at, metrics}`. Pickle bisa menjalankan kode saat dimuat, jadi hanya artefak buatan tim yang dimuat, dan hash dicek dulu.

```python
# ai-service/app/model.py
import hashlib, joblib
from .settings import settings

class GayoModel:
    def __init__(self, path: str, expected_sha256: str):
        digest = hashlib.sha256(open(path, "rb").read()).hexdigest()
        if expected_sha256 and digest != expected_sha256:
            raise RuntimeError("MODEL_HASH_MISMATCH")
        art = joblib.load(path)
        self.clf, self.classes, self.version = art["model"], art["classes"], art["version"]

    def predict(self, X):
        proba = self.clf.predict_proba(X)
        return [dict(zip(self.classes, map(float, row))) for row in proba]
```

**Ambang logika keputusan.** Implementasi langsung Tabel §9.4 (aturan 2–8; aturan 1 diterapkan di Next.js).

```python
# ai-service/app/decision.py
def decide(probs: dict, cos_sim: float, cfg) -> tuple[str, str, str, float]:
    cls = max(probs, key=probs.get)
    conf = probs[cls]
    if conf < cfg.CONFIDENCE_MIN:                 # 0.80
        return "YELLOW", "LOW_CONFIDENCE", cls, conf
    if cls == "LAHAN_BARU_DIBUKA":
        return "RED", "COVER_CHANGE_POST2020", cls, conf
    if cls == "KOPI_BERPELINDUNG":
        if cos_sim < cfg.COS_CHANGE_MIN:          # dari kalibrasi EXP-007
            return "YELLOW", "CHANGE_DETECTED", cls, conf
        return "GREEN", "STABLE_SHADE_COFFEE", cls, conf
    if cls == "HUTAN_ALAMI":
        return "YELLOW", "POINT_IN_FOREST", cls, conf
    return "YELLOW", "POINT_ON_NONVEG", cls, conf
```

**Mode cache/mock untuk Demo Day.**

- Kunci cache: `sha256(geometri dibulatkan 6 desimal + buffer + tahun + versi model)` → `cache/<kunci>.json` dan `cache/<plot_id>_<tahun>.png`.
- `mode=live`: coba GEE → berhasil: simpan ke cache → timeout/galat: baca cache → tidak ada: `error=GEE_TIMEOUT`.
- `mode=cache`: hanya baca cache; cache kosong → `error=GEE_TIMEOUT` (Next.js → Kuning `AI_UNAVAILABLE`).
- `mode=mock`: baca `fixtures/demo_results.json` berdasarkan `plot_id`; tidak memanggil GEE. Respons selalu `data_source=MOCK` dan UI menampilkan label "MODE DEMO — DATA TERSIMPAN".
- `POST /v1/warmup` dijalankan saat gladi resik untuk 12 kebun demo, lalu cek `cache/` dicadangkan ke flashdisk.

**Thumbnail 2020 vs 2025.** `embedding(year).getThumbURL({region, dimensions: 256, bands: [3 band], min, max})` dengan region = bbox kebun + 200 m; tiga band dan rentang warna semu disetel di `config.yaml`. PNG diunduh sekali dan disimpan di cache.

### 9.3 Spesifikasi fallback Demo Day

| Kondisi | Deteksi | Perilaku sistem | Label UI |
| --- | --- | --- | --- |
| GEE lambat/timeout | `GEE_TIMEOUT` atau latensi > `GEE_TIMEOUT_S` | Baca cache per kebun; bila kosong → Kuning `AI_UNAVAILABLE` | "MODE DEMO — DATA TERSIMPAN" bila CACHE |
| AI Service mati | `/health` gagal / koneksi ditolak | Next.js `AI_MODE=mock` membaca fixture terakhir; tanpa mock → Kuning semua | "MODE DEMO — DATA TERSIMPAN" |
| Model tidak termuat | 503 `MODEL_NOT_LOADED` | Tidak ada Hijau; tampilkan galat admin | Banner merah |
| Data tahun hilang | `NO_DATA_YEAR` | Kuning untuk kebun tersebut | Saran "data satelit belum tersedia" |

### 9.4 Tabel keputusan lampu

Aturan dievaluasi berurutan; aturan pertama yang cocok menentukan status.

| Urutan | Kondisi | Status | `reason_code` | Saran aksi (teks layar) |
| --- | --- | --- | --- | --- |
| 1 | Sanitizer menemukan galat ERROR | Kuning | `GEOM_*` (lihat §8.2) | "Perbaiki data kebun ini dulu: [detail galat]." |
| 2 | AI gagal / timeout dan tidak ada cache | Kuning | `AI_UNAVAILABLE` | "Pemeriksaan satelit tertunda. Coba lagi saat sinyal baik." |
| 3 | Keyakinan model < 0,80 | Kuning | `LOW_CONFIDENCE` | "Hasil belum yakin. Foto kebun dan ambil ulang titik di tengah kebun." |
| 4 | Kelas = Lahan Terbuka/Baru Dibuka | Merah | `COVER_CHANGE_POST2020` | "Ada tanda pembukaan lahan setelah 2020. Wajib cek lapangan sebelum kopi dijual ke pembeli Eropa." |
| 5 | Kelas = Kopi Berpelindung dan cosine ≥ ambang perubahan | Hijau | `STABLE_SHADE_COFFEE` | "Aman. Kebun siap masuk paket bukti." |
| 6 | Kelas = Kopi Berpelindung tetapi cosine < ambang perubahan | Kuning | `CHANGE_DETECTED` | "Ada perubahan tutupan. Cek ringan: peremajaan kopi atau pembukaan baru?" |
| 7 | Kelas = Hutan Alami Gayo | Kuning | `POINT_IN_FOREST` | "Titik jatuh di hutan. Pastikan titik diambil di dalam kebun." |
| 8 | Kelas = Non-Vegetasi | Kuning | `POINT_ON_NONVEG` | "Titik jatuh di rumah/jalan. Ambil ulang titik di dalam kebun." |

Status Hijau tidak pernah diberikan tanpa hasil AI yang valid. Ambang perubahan cosine dikalibrasi dari data latih (File 05) dan disimpan di `ai-service/config.yaml`.

### 9.5 Generator ekspor

**GeoJSON.** `FeatureCollection` RFC 7946, CRS WGS84, urutan koordinat `[lon, lat]`, setiap angka `toFixed(6)` (EUDR mensyaratkan minimal 6 desimal [1]), cincin luar poligon berlawanan jarum jam (`turf.rewind`), kebun < 4 ha sebagai `Point`, ≥ 4 ha sebagai `Polygon`.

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
        "model_version": "xgb_gayo_v0.3",
        "producer_name": null
      }
    }
  ]
}
```

`producer_name` hanya diisi bila pengguna mencentang "Sertakan nama petani" dan petani berstatus `GRANTED`. Nilai contoh adalah placeholder.

**Tata letak PDF ringkas (A4, 1–2 halaman, `pdfkit`).**

1. Kepala: nama koperasi, kode lot, musim panen, tanggal cek, `run_id`, mode data (LIVE/CACHE/MOCK).
2. Ringkasan: total kebun, Hijau/Kuning/Merah, jumlah yang masuk GeoJSON.
3. Peta mini vektor: titik/poligon digambar dalam bingkai bbox lot, berwarna lampu (tanpa ubin peta, agar ringan dan offline).
4. Tabel kebun: kode kebun, desa, mode, luas, status, alasan singkat.
5. Metodologi singkat: data AlphaEarth [12] dan FDP Coffee [13], tahun acuan 2020 vs 2025, model dan versinya.
6. Pernyataan: "Hasil ini adalah pra-pemeriksaan untuk membantu koperasi. Uji tuntas EUDR tetap menjadi tanggung jawab operator."
7. Integritas: SHA-256 file GeoJSON, kolom tanda tangan pengurus.

## 10. Requirements Traceability Matrix

| Req. ID | API endpoint | Modul / file | Test case ID (File 05) |
| --- | --- | --- | --- |
| FR-01 | POST /api/lots | web/app/api/lots | — |
| FR-02 | POST /api/lots/{id}/import | web/lib/validation, sanitizer | TC-01, TC-02 |
| FR-03 | POST /api/plots | web/components/GpsCaptureButton | TC-03 |
| FR-04 | POST /api/plots | web/lib/sanitizer/rules.ts | TC-04 |
| FR-05 | POST /api/sync | web/lib/offline/* | TC-05, TC-06, TC-07 |
| FR-06 | POST /api/lots/{id}/check | web/lib/sanitizer/* | TC-08 … TC-13 |
| FR-07 | POST /api/lots/{id}/check | web/lib/ai/client.ts | TC-14 |
| FR-08 | POST /v1/verify | web/lib/ai/client.ts; ai-service/app/security.py | TC-14, TC-17 |
| FR-09 | POST /v1/verify | ai-service/app/features.py, gee_client.py | EXP-HO (File 05/08) |
| FR-10 | GET /health | ai-service/app/model.py | TC-14 (pra-syarat) |
| FR-11 | POST /v1/verify; GET /api/lots/{id}/check/{runId} | ai-service/app/decision.py; web/lib/decision/merge.ts | TC-15, TC-18, TC-19, TC-20 |
| FR-12 | GET /api/lots/{id} | web/lib/messages.id.ts | TC-19 |
| FR-13 | POST /api/lots/{id}/export | web/lib/export/* | TC-21, TC-22, TC-23 |
| FR-14 | GET /api/plots/{id}/compare; GET /v1/thumbs/{file} | ai-service/app/gee_client.py | TC-24 |
| FR-15 | POST /api/lots/{id}/check (mode) | web/lib/ai/client.ts; ai-service/app/cache.py | TC-16 |
| FR-16 | semua route lot/ekspor | web/lib/db/queries/* | SEC-04 |
| FR-17 | POST /api/lots/{id}/export dll. | web/lib/db/queries/audit.ts | SEC-06 |
| FR-18 | POST /api/auth/login; semua route | web/lib/auth/session.ts | SEC-02 |
| FR-19 | POST /v1/warmup | ai-service/app/main.py | Gladi resik (File 03 §6) |
| FR-20 | GET /api/lots/{id}; GET …/check/{runId} | web/app/lots/[id]/page.tsx | Uji sistem |
| NFR-08 | POST /v1/verify (payload) | web/lib/ai/client.ts | SEC-03, SEC-05 |
| NFR-09 | semua | web/lib/db/queries/*; .gitignore | SEC-01, SEC-07 |

## 11. Monorepo, .env.example, Local Setup Runbook, dan Sprint 3 Hari

### 11.1 Struktur direktori monorepo

```text
jejak-gayo/
├─ README.md                     # ringkas + tautan ke runbook
├─ .gitignore                    # .env, secrets/, data/*.db, cache/, models/*.pkl (opsional)
├─ web/                          # Next.js App Router (UI + API + SQLite + Turf.js)
│  ├─ .env.example
│  ├─ package.json
│  ├─ next.config.mjs            # serverExternalPackages: ['better-sqlite3']
│  ├─ app/
│  │  ├─ layout.tsx
│  │  ├─ page.tsx                # daftar lot
│  │  ├─ login/page.tsx          # login PIN
│  │  ├─ lapangan/page.tsx       # mode petugas (mobile, offline)
│  │  ├─ lots/[id]/page.tsx      # Layar 1 dashboard
│  │  ├─ lots/[id]/input/page.tsx
│  │  ├─ lots/[id]/map/page.tsx
│  │  └─ api/
│  │     ├─ auth/login/route.ts
│  │     ├─ lots/route.ts
│  │     ├─ lots/[id]/route.ts
│  │     ├─ lots/[id]/import/route.ts
│  │     ├─ lots/[id]/check/route.ts
│  │     ├─ lots/[id]/check/[runId]/route.ts
│  │     ├─ lots/[id]/export/route.ts
│  │     ├─ plots/route.ts
│  │     ├─ plots/[id]/compare/route.ts
│  │     ├─ sync/route.ts
│  │     └─ evidence/[file]/route.ts  # unduh file bukti, cek kepemilikan
│  ├─ components/                # komponen I.4
│  ├─ lib/
│  │  ├─ db/
│  │  │  ├─ connection.ts        # singleton better-sqlite3
│  │  │  ├─ migrate.ts           # runner migrasi
│  │  │  ├─ migrations/001_init.sql   # DDL §8.1
│  │  │  └─ queries/             # lots.ts, plots.ts, checks.ts, audit.ts
│  │  ├─ sanitizer/
│  │  │  ├─ index.ts             # sanitizeLot()
│  │  │  ├─ rules.ts             # tiap aturan = fungsi murni
│  │  │  ├─ codes.ts             # kode galat + severity
│  │  │  └─ config.ts            # ambang (dari env)
│  │  ├─ ai/client.ts            # panggil FastAPI, batching, timeout, mode
│  │  ├─ decision/merge.ts       # gabung sanitizer + AI → status akhir
│  │  ├─ messages.id.ts          # reason_code → teks Indonesia
│  │  ├─ export/geojson.ts
│  │  ├─ export/pdf.ts
│  │  ├─ offline/queue.ts        # IndexedDB (idb) — hanya di client
│  │  ├─ offline/sync.ts         # strategi sinkron NFR-03
│  │  ├─ auth/session.ts
│  │  └─ validation/schemas.ts   # zod
│  ├─ data/
│  │  ├─ boundaries/aceh_tengah_bener_meriah.geojson   # batas resmi, sumber + lisensi dicatat
│  │  ├─ templates/template_kebun.csv
│  │  ├─ seed/demo_lot.csv       # 12 kebun demo (koordinat dari set uji)
│  │  └─ evidence/               # keluaran ekspor (gitignored)
│  ├─ scripts/seed.ts
│  └─ tests/                     # vitest: sanitizer, decision, export
└─ ai-service/                   # Python FastAPI
   ├─ .env.example
   ├─ requirements.txt
   ├─ config.yaml                # ambang keputusan, buffer, tahun
   ├─ app/
   │  ├─ main.py                 # FastAPI app, lifespan: init GEE + load model
   │  ├─ settings.py             # pydantic-settings
   │  ├─ security.py             # verifikasi X-Internal-Key
   │  ├─ schemas.py              # Pydantic request/response (§8.3)
   │  ├─ gee_client.py           # auth + ekstraksi fitur + thumbnail
   │  ├─ features.py             # ΔE, cosine, euclid, vektor fitur
   │  ├─ model.py                # muat & prediksi xgboost_gayo.pkl
   │  ├─ decision.py             # aturan lampu C.2
   │  ├─ cache.py                # cache JSON + PNG
   │  └─ mock.py                 # fixture deterministik
   ├─ models/xgboost_gayo.pkl
   ├─ fixtures/demo_results.json
   ├─ cache/                     # gitignored
   ├─ secrets/                   # gitignored: gee-key.json
   ├─ training/
   │  ├─ labels/samples_v1.csv   # id, lat, lon, label, labeler_a, labeler_b, block_id
   │  ├─ 01_extract_features.py
   │  ├─ 02_spatial_cv.py        # XGBoost vs RF, blok 5-fold
   │  ├─ 03_benchmark_whisp.py
   │  ├─ 04_train_final.py       # simpan pkl + sha256 + metrics.json
   │  └─ experiments/EXP-xxx/    # artefak per eksperimen (File 08 §3)
   └─ tests/                     # pytest: decision, features, endpoint
```

### 11.2 Environment variables, runbook, dan sprint

**`web/.env.example`**

```bash
# Basis data & file
DATABASE_PATH=./data/jejak.db
EVIDENCE_DIR=./data/evidence
BOUNDARY_GEOJSON=./data/boundaries/aceh_tengah_bener_meriah.geojson

# Layanan AI
AI_SERVICE_URL=http://localhost:8000
AI_INTERNAL_KEY=ganti-dengan-string-acak-panjang
AI_MODE=live                 # live | cache | mock
AI_TIMEOUT_MS=90000
AI_BATCH_SIZE=25

# Sesi
SESSION_SECRET=ganti-dengan-32-byte-acak
SESSION_TTL_HOURS=12

# Ambang sanitizer (default awal, kalibrasi saat clinic)
POLYGON_REQUIRED_HA=4
AREA_MIN_HA=0.05
AREA_MAX_HA=20
AREA_MISMATCH_RATIO=0.5
OVERLAP_MIN_M2=100
DUP_POINT_M=20
GPS_ACCURACY_WARN_M=30

# Peta & log
NEXT_PUBLIC_MAP_TILE_URL=https://tile.openstreetmap.org/{z}/{x}/{y}.png
NEXT_PUBLIC_MAP_ATTRIBUTION=© OpenStreetMap contributors
LOG_COORD_PRECISION=3
```

**`ai-service/.env.example`**

```bash
AI_INTERNAL_KEY=ganti-dengan-string-acak-panjang   # sama dengan web/

# Google Earth Engine (Service Account)
GEE_SERVICE_ACCOUNT=nama-sa@proyek-anda.iam.gserviceaccount.com
GEE_KEY_FILE=./secrets/gee-key.json
GEE_PROJECT=proyek-anda
GEE_TIMEOUT_S=45

# Dataset (cek ID & band di katalog [13], [12])
EMBEDDING_COLLECTION=GOOGLE/SATELLITE_EMBEDDING/V1/ANNUAL
FDP_COFFEE_ASSET=projects/forestdatapartnership/assets/coffee/model_2026a
FDP_COFFEE_BAND=probability
BASELINE_YEAR=2020
CURRENT_YEAR=2025
DEFAULT_BUFFER_M=30

# Model & keputusan
MODEL_PATH=./models/xgboost_gayo.pkl
MODEL_SHA256=
CONFIDENCE_MIN=0.80
COS_CHANGE_MIN=              # isi dari EXP-007

# Cache & mode
CACHE_DIR=./cache
FIXTURES_PATH=./fixtures/demo_results.json
LOG_LEVEL=info
```

### 11.3 Local setup runbook

1. Prasyarat: Node.js 20 LTS, Python 3.11, Git; proyek Google Cloud yang terdaftar Earth Engine (penggunaan riset/non-komersial) dan Service Account berkunci JSON.
2. Klon repositori, salin `.env.example` → `.env` di `web/` dan `ai-service/`, isi nilai, letakkan kunci di `ai-service/secrets/gee-key.json`.
3. AI service:

   ```bash
   cd ai-service
   python -m venv .venv && source .venv/bin/activate
   pip install -r requirements.txt   # fastapi uvicorn[standard] pydantic-settings earthengine-api xgboost scikit-learn numpy pandas joblib pillow pyyaml requests
   sha256sum models/xgboost_gayo.pkl # salin ke MODEL_SHA256
   uvicorn app.main:app --host 0.0.0.0 --port 8000
   curl http://localhost:8000/health  # harus: gee=ok, model=loaded
   ```
4. Web:

   ```bash
   cd web
   npm install
   npm run db:migrate   # menjalankan lib/db/migrate.ts
   npm run db:seed      # koperasi contoh, 2 pengguna, lot demo dari data/seed/demo_lot.csv
   npm run dev          # http://localhost:3000
   ```
5. Uji ambil GPS di ponsel butuh HTTPS: pakai VPS dengan TLS, atau terowongan HTTPS ke laptop.
6. Uji: `npm test` (Vitest: sanitizer, decision merge, export) dan `pytest` di `ai-service/`.
7. Sebelum demo: `curl -X POST localhost:8000/v1/warmup -H "X-Internal-Key: ..." -d @fixtures/demo_plot_ids.json`, lalu uji ulang dengan `AI_MODE=cache` dan Wi-Fi dimatikan.
8. Masalah umum: `better-sqlite3` gagal build → pastikan versi Node sesuai dan alat build terpasang; `ee.EEException` izin → periksa peran Service Account dan `GEE_PROJECT`; peta kosong → periksa URL ubin dan atribusi.

### 11.4 Sprint plan 3 hari hackathon

 Prasyarat sebelum 29 Des (dari bootcamp): BoM disetujui, sampel berlabel + blok spatial CV siap, akses GEE berjalan, repo kerangka dibuat.

| Hari | Blok waktu | Full-stack (web/) | ML Engineer (ai-service/) | GIS/Validasi & Bisnis | Definition of done |
| --- | --- | --- | --- | --- | --- |
| Hari 1 — 29 Des | Pagi | Repo, migrasi DDL, koneksi DB, login PIN, seed | Ekstraksi fitur E2020/E2025/FDP untuk seluruh sampel (`01_extract_features.py`) | Finalisasi file batas kabupaten, CSV demo 12 kebun, template CSV | `npm run dev` + `/health` hijau |
| Hari 1 — 29 Des | Siang | Halaman lot + impor CSV/GeoJSON + tabel kebun | Spatial CV XGBoost vs RF (`02_spatial_cv.py`), isi H.2 EXP-002/003 | Uji kegunaan form input dengan 1–2 pengguna | TC-01, 02 lulus |
| Hari 1 — 29 Des | Malam | Mode lapangan: GPS, gambar poligon, antrean IndexedDB + `/api/sync` | Kerangka FastAPI: schemas, security, `/v1/verify` mock | Teks saran aksi `messages.id.ts` | TC-03–07 lulus; mock verify menjawab |
| Hari 2 — 30 Des | Pagi | `ai/client.ts` batching + polling status cek | `gee_client.py` live + cache, `features.py`, `model.py`, `decision.py` | Uji ulang label yang diragukan | TC-14, 16, 17 lulus |
| Hari 2 — 30 Des | Siang | Sanitizer Turf.js lengkap + uji unit; merge status | EXP-004–007 (fitur perubahan, FDP, ablasi, kalibrasi ambang) | Draf pitch deck slide 1–6 | TC-08–13, 18–20 lulus |
| Hari 2 — 30 Des | Malam | Peta lampu, panel detail, ekspor GeoJSON + PDF | Thumbnail 2020/2025, `/v1/warmup`, latih model final + hash | Isi BMC & risiko final | TC-21–24 lulus; model final termuat |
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
