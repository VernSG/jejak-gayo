**JEJAK GAYO**

Aceh FoodTech–Deeptech Hackathon POLIVEN 2026 · Bidang Pangan · Sub-Tema Ketertelusuran dan Rantai Pasok

**Spesifikasi Purwarupa / Proof of Concept**

*Luaran Wajib \#1 · System PoC Specification, Data Dictionary, kontrak API gaya OpenAPI 3.1, dan Demo Runbook 5 menit*

Kendali Dokumen (Document Control)

| **Atribut** | **Isi** |
|----|----|
| **ID Dokumen** | JG-POLIVEN26-POC-03 |
| **Judul** | Spesifikasi Purwarupa / Proof of Concept |
| **Versi** | v1.1 |
| **Tanggal** | 15 Desember 2026 |
| **Status** | Draft — siap ditinjau |
| **Standar acuan** | System PoC Specification · OpenAPI Specification 3.1 (gaya penulisan kontrak) · Data Dictionary · Demo Runbook |
| **Penulis** | \[Isi Nama Penulis\] — \[Isi Peran\] |
| **Pemeriksa** | \[Isi Nama Pemeriksa\] — \[Isi Peran\] |
| **Disetujui** | \[Isi Nama Ketua Tim/Dosen Pembina\] |
| **Klasifikasi** | Internal tim dan panitia POLIVEN |
| **Dokumen terkait** | File 04 (Arsitektur & BoM), File 05 (Pengujian), File 09 (PRD); sitasi mengikuti File 02 |

Riwayat Revisi (Revision History)

| **Versi** | **Tanggal** | **Deskripsi perubahan** | **Penulis** |
|----|----|----|----|
| v0.1 | 15 Des 2026 | Draf awal dalam dokumen gabungan paket luaran | \[Isi Nama\] |
| v0.2 | 15 Des 2026 | Dipecah menjadi file tersendiri | \[Isi Nama\] |
| v1.0 | 15 Des 2026 | Struktur PoC baku: lingkup TKT 4, kamus data, kontrak API 200/400/422/500, runbook demo dan fallback | \[Isi Nama\] |
| v1.1 | 15 Des 2026 | Pembaruan K-01..K-18: mode WALK, tabel keputusan tunggal 11 aturan, GEOM_LATLON_SWAPPED, tabel check_runs & kamus data v1.1, kontrak API v1.1, runbook demo & jadwal beku selaras sprint | Tim JEJAK GAYO |

Daftar Isi

- 1. Pendahuluan
  - 1.1 Tujuan dokumen
  - 1.2 Target kesiapan teknologi
  - 1.3 Definisi dan singkatan
  - 1.4 Dokumen acuan
- 2. Ringkasan Lingkup PoC
  - 2.1 Dalam lingkup
  - 2.2 Di luar lingkup
  - 2.3 Kriteria keberhasilan PoC
- 3. Alur End-to-End Enam Fitur MVP
  - 3.1 Diagram alur
  - 3.2 Uraian fitur
  - 3.3 Aturan keputusan lampu lalu lintas
  - 3.4 Aturan sanitasi geospasial
  - 3.5 Mode offline dan sinkronisasi
- 4. Model Data SQLite
  - 4.1 Diagram relasi entitas
  - 4.2 DDL SQLite murni (tanpa ORM)
  - 4.3 Kamus data
- 5. Kontrak API (Gaya OpenAPI 3.1)
  - 5.1 Konvensi umum
  - 5.2 Endpoint Next.js API
  - 5.3 Endpoint Python FastAPI
- 6. Demo Runbook 5 Menit
  - 6.1 Persiapan sebelum demo
  - 6.2 Data uji demo
  - 6.3 Langkah demo
  - 6.4 Matriks fallback
  - 6.5 Kriteria lulus gladi resik

# 1. Pendahuluan

## 1.1 Tujuan dokumen

Dokumen ini menetapkan apa yang dibangun dan didemonstrasikan pada Demo Day 31 Desember 2026: alur enam fitur MVP, model data SQLite, kontrak antarmuka Next.js API dan Python FastAPI, serta langkah demo 5 menit beserta rencana cadangannya. Dokumen ini menjadi acuan pengembang dan penguji, sedangkan alasan desain dicatat di File 04 dan rencana uji di File 05.

## 1.2 Target kesiapan teknologi

Purwarupa ditargetkan mencapai **TKT 4**, yaitu validasi komponen atau subsistem di lingkungan laboratorium \[17\]. Untuk JEJAK GAYO, "laboratorium" berarti data contoh berlabel dari Aceh Tengah dan Bener Meriah, server lokal atau VPS demo, dan pengguna uji dari problem-owner clinic.

## 1.3 Definisi dan singkatan

| **Istilah** | **Definisi** |
|----|----|
| **Kebun (plot)** | Satu bidang lahan kopi milik satu anggota, dicatat sebagai titik (Point) atau batas (Polygon). |
| **Lot** | Kumpulan kebun yang hasil panennya dijual dalam satu pengiriman atau kontrak. |
| **Run cek** | Satu kali pemeriksaan lot: sanitasi + AI + penetapan lampu; diberi run_id. |
| **Lampu lalu lintas** | Status per kebun: Hijau (aman), Kuning (perbaiki data/cek ringan), Merah (wajib cek lapangan). |
| **Sanitizer** | Modul Turf.js yang memeriksa geometri sebelum analisis AI. |
| **AlphaEarth** | Embedding satelit tahunan 64 dimensi, 10 m, gabungan multi-sensor \[12\]. |
| **FDP Coffee** | Peta probabilitas kopi dari Forest Data Partnership \[13\]. |
| **ΔE** | Selisih vektor embedding tahun saat ini dikurangi tahun baseline (`d_00..63`). |
| **Mode cache/mock** | Mode cadangan saat Google Earth Engine (GEE) lambat atau tidak dapat dihubungi. |
| **EUDR** | Regulation (EU) 2023/1115 tentang produk bebas deforestasi \[1\]. |

**Tabel 1.1** — Definisi istilah

## 1.4 Dokumen acuan

- Regulation (EU) 2023/1115 \[1\] dan penundaannya \[2\], \[18\].

- Permenristekdikti No. 42 Tahun 2016 tentang TKT \[17\].

- Dataset AlphaEarth Satellite Embedding \[12\] dan FDP Coffee Probability Model \[13\].

- File 02 (daftar pustaka), File 04 (arsitektur dan ADR), File 05 (pengujian), File 09 (PRD).

# 2. Ringkasan Lingkup PoC

## 2.1 Dalam lingkup

| **ID** | **Fitur** | **Yang didemonstrasikan** | **Prioritas** | **Modul** |
|----|----|----|----|----|
| F1 | Smart Dual-Input | Unggah CSV/GeoJSON; ambil titik GPS untuk kebun \<4 ha; mode jalan keliling (WALK) untuk kebun ≥4 ha; antrean offline dengan `lot_id` wajib | P0 | web/ |
| F2 | Auto-Sanitizer Geospasial | Overlap antarpetani, batas kabupaten, `GEOM_LATLON_SWAPPED`, luas tidak wajar, format dan presisi, tolak poligon berlubang | P0 | web/ |
| F3 | Gayo-Tuned AI Verifier | Fitur netral tahun (AlphaEarth 2020 vs 2025/2024 + FDP Coffee 2020 vs 2024); klasifikasi XGBoost 4 kelas | P0 | ai-service/ |
| F4 | Lampu Lalu Lintas & Saran Aksi | Keputusan tunggal di `web/lib/decision/merge.ts` (11 aturan + fail-safe `THRESHOLD_UNCALIBRATED`) + saran Bahasa Indonesia | P0 | web/ |
| F5 | Generator Paket Bukti | GeoJSON 6 desimal (`simulation: true` jika mock) + PDF ringkas (+ watermark simulasi) + hash SHA-256 | P0 | web/ |
| F6 | Visual 2020 vs Saat Ini | Komposit RGB Sentinel-2 SR Harmonized + Cloud Score+ \[19\], \[20\] | P1 | keduanya |

**Tabel 2.1** — Komponen dalam lingkup PoC

## 2.2 Di luar lingkup

- Pembukuan, transaksi pembelian, dan stok gudang koperasi.

- Pengiriman otomatis ke sistem informasi EUDR Uni Eropa atau ke sistem pembeli.

- Pemeriksaan legalitas lahan (status kawasan, sertifikat tanah).

- Pelatihan ulang model dari antarmuka; pelatihan hanya lewat skrip.

- Aplikasi native Android/iOS; cukup web responsif.

## 2.3 Kriteria keberhasilan PoC

| **Kriteria** | **Target** | **Bukti** |
|----|----|----|
| Ketepatan model (blok hold-out spasial) | ≥ 85% (target desain) | Rekap uji File 05 |
| Waktu cek per anggota | ≤ 5 menit | Uji operasional File 05 |
| Test case fungsional & keamanan P0 | 100% lulus | Test Summary Report File 05 |
| Kehilangan data offline | 0 entri | Test case offline File 05 |
| Demo 5 menit | Tiga kasus (Hijau, Kuning, Merah) tampil tanpa galat | Gladi resik Bab 6 |

**Tabel 2.2** — Kriteria keberhasilan PoC (exit criteria Demo Day)

# 3. Alur End-to-End Enam Fitur MVP

## 3.1 Diagram alur

<img src="media/03-alur-fitur.png" title="Alur end-to-end enam fitur MVP JEJAK GAYO" style="width:3.08in;height:7.20in" alt="Alur end-to-end enam fitur MVP JEJAK GAYO" />

**Gambar 3.1** — Alur end-to-end enam fitur MVP JEJAK GAYO

## 3.2 Uraian fitur

| **Fitur** | **Input** | **Proses** | **Output** |
|----|----|----|----|
| F1 Dual-Input | CSV (kode_anggota, nama_petani, desa, kode_kebun, lat, lon, luas_ha, persetujuan, izin_nama), GeoJSON, titik GPS, poligon dari mode WALK | Validasi skema; kebun ≥4 ha wajib poligon (EUDR mensyaratkan poligon untuk \>4 ha \[1\]; ≥4 ha dipakai sebagai margin aman); simpan offline dengan client_uuid | Baris plots + ringkasan impor (diterima/ditolak) |
| F2 Sanitizer | Geometri kebun satu lot + batas kabupaten | Aturan Turf.js berurutan (Bab 3.4) | Baris sanitizer_issues dengan kode GEOM\_\* |
| F3 AI Verifier | Kebun yang lolos sanitasi (tanpa identitas petani) | Fitur netral tahun dari AlphaEarth \[12\] dan FDP Coffee \[13\]: embedding baseline dan saat ini, selisih, cosine, Euclidean; XGBoost 4 kelas | Kelas, probabilitas, keyakinan, fitur perubahan |
| F4 Lampu | Hasil sanitasi + hasil AI | Aturan keputusan berurutan (Tabel 3.2) | Status, reason_code, teks saran aksi |
| F5 Paket bukti | Lot + hasil run terakhir | Filter kebun Hijau + persetujuan GRANTED; tulis GeoJSON dan PDF; hitung SHA-256 | File di EVIDENCE_DIR + baris evidence_packages |
| F6 Visual | Kebun yang sudah dicek | Komposit RGB Sentinel-2 \[19\] dengan masker awan Cloud Score+ \[20\], tahun baseline dan tahun saat ini | Dua PNG berdampingan + batas kebun |

**Tabel 3.1** — Spesifikasi input–proses–output per fitur

## 3.3 Aturan keputusan lampu lalu lintas

Aturan dievaluasi berurutan; aturan pertama yang cocok menentukan status. Status Hijau tidak pernah diberikan tanpa hasil AI yang valid.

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

**Tabel 3.2** — Tabel keputusan lampu lalu lintas

## 3.4 Aturan sanitasi geospasial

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

**Tabel 3.3** — Kode galat Auto-Sanitizer

*Nilai ambang adalah titik awal desain dan dikalibrasi bersama pengguna saat problem-owner clinic; bukan data statistik.*

## 3.5 Mode offline dan sinkronisasi

1.  Setiap entri lapangan diberi client_uuid (UUID v4) dan langsung disimpan ke IndexedDB, bahkan saat online.

2.  Antrean dikirim ke POST /api/sync saat event online, setiap 60 detik saat online, atau saat pengguna menekan "Sinkron sekarang".

3.  Server menyisipkan dengan ON CONFLICT(client_uuid) DO NOTHING; entri duplikat dilaporkan sebagai duplicates.

4.  Entri dihapus dari antrean hanya setelah server menjawab accepted atau duplicates.

5.  Galat jaringan diulang dengan backoff 5 s → 10 s → 20 s, maksimal 5 menit. Entri yang ditolak server masuk bagian "Perlu Perbaikan"; petugas dapat memperbaiki lalu mengirim ulang.

# 4. Model Data SQLite

## 4.1 Diagram relasi entitas

<img src="media/03-erd.png" title="Relasi antartabel basis data JEJAK GAYO" style="width:6.50in;height:3.40in" alt="Relasi antartabel basis data JEJAK GAYO" />

**Gambar 4.1** — Relasi antartabel basis data JEJAK GAYO

## 4.2 DDL SQLite murni (tanpa ORM)

Skema dijalankan oleh runner migrasi web/lib/db/migrate.ts melalui better-sqlite3. Seluruh akses data memakai pernyataan SQL terparameterisasi; tidak ada ORM. PRAGMA diset di `connection.ts`, bukan di berkas migrasi.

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

**Kode 4.1** — Berkas migrasi 001_init.sql dan 002_thumb_bbox.sql

## 4.3 Kamus data

Tipe data mengikuti kelas penyimpanan SQLite (TEXT, INTEGER, REAL). Waktu disimpan sebagai TEXT ISO-8601 UTC dari datetime('now').

### 4.3.1 Tabel cooperatives

Data koperasi pemilik akun.

| **Kolom** | **Tipe** | **Constraint** | **Deskripsi** |
|----|----|----|----|
| id | TEXT | PK | ID koperasi (ULID/UUID). |
| code | TEXT | NOT NULL; UNIQUE | Kode koperasi untuk login. |
| name | TEXT | NOT NULL | Nama koperasi. |
| district | TEXT | NOT NULL; CHECK IN ('ACEH_TENGAH','BENER_MERIAH') | Kabupaten wilayah kerja. |
| created_at | TEXT | NOT NULL DEFAULT datetime('now') | Waktu pembuatan. |

**Tabel 4.1** — Kamus data tabel cooperatives

### 4.3.2 Tabel users

Akun pengurus dan petugas lapangan.

| **Kolom** | **Tipe** | **Constraint** | **Deskripsi** |
|----|----|----|----|
| id | TEXT | PK | ID pengguna. |
| cooperative_id | TEXT | NOT NULL; FK → cooperatives.id | Koperasi asal pengguna; dasar pembatasan akses. |
| username | TEXT | NOT NULL; UNIQUE(cooperative_id, username) | Nama pengguna untuk login. |
| display_name | TEXT | NOT NULL | Nama tampilan. |
| role | TEXT | NOT NULL; CHECK IN ('PENGURUS','PETUGAS') | Peran pengguna. |
| pin_hash | TEXT | NOT NULL | Hash PIN (`bcryptjs`); PIN tidak pernah disimpan polos. |
| failed_pin_count | INTEGER | NOT NULL DEFAULT 0 | Jumlah PIN salah berturut-turut. |
| locked_until | TEXT | NULL | Batas waktu penguncian akun. |
| created_at | TEXT | NOT NULL DEFAULT | Waktu pembuatan. |

**Tabel 4.2** — Kamus data tabel users

### 4.3.3 Tabel farmers

Anggota koperasi (pemilik data kebun).

| **Kolom** | **Tipe** | **Constraint** | **Deskripsi** |
|----|----|----|----|
| id | TEXT | PK | ID petani. |
| cooperative_id | TEXT | NOT NULL; FK | Koperasi. |
| member_code | TEXT | NOT NULL; UNIQUE(cooperative_id, member_code) | Kode anggota internal koperasi. |
| full_name | TEXT | NOT NULL | Nama petani; hanya disimpan di Next.js, tidak dikirim ke FastAPI. |
| village | TEXT | NULL | Desa. |
| consent_status | TEXT | NOT NULL DEFAULT 'PENDING'; CHECK IN ('PENDING','GRANTED','REVOKED') | Status persetujuan pemrosesan data. |
| name_consent | INTEGER | NOT NULL DEFAULT 0; CHECK IN (0,1) | Izin mencantumkan nama di paket bukti. |
| consent_at | TEXT | NULL | Waktu persetujuan/pencabutan. |
| created_at | TEXT | NOT NULL DEFAULT | Waktu pembuatan. |

**Tabel 4.3** — Kamus data tabel farmers

### 4.3.4 Tabel plots

Kebun beserta geometri dan sumber inputnya.

| **Kolom** | **Tipe** | **Constraint** | **Deskripsi** |
|----|----|----|----|
| id | TEXT | PK | ID kebun; juga dipakai sebagai plot_id acak ke FastAPI. |
| farmer_id | TEXT | NOT NULL; FK ON DELETE CASCADE | Pemilik kebun. |
| plot_code | TEXT | NOT NULL; UNIQUE(farmer_id, plot_code) | Kode kebun. |
| input_mode | TEXT | NOT NULL; CHECK IN ('POINT','POLYGON') | Titik untuk \<4 ha, poligon untuk ≥4 ha. |
| source | TEXT | NOT NULL; CHECK IN ('CSV','GEOJSON','GPS','WALK') | Asal data. |
| geometry_geojson | TEXT | NOT NULL | Geometri RFC 7946, WGS84. |
| geom_hash | TEXT | NOT NULL; INDEX | SHA-256 geometri kanonik; kunci cache dan mock. |
| centroid_lat / centroid_lon | REAL | NOT NULL; INDEX | Titik pusat untuk peta dan indeks spasial sederhana. |
| declared_area_ha | REAL | NULL | Luas menurut petani. |
| computed_area_ha | REAL | NULL (untuk POINT) | Luas hitung turf.area. |
| gps_accuracy_m | REAL | NULL | Akurasi GPS ponsel (meter). |
| capture_meta_json | TEXT | NULL | Metadata perekaman WALK. |
| client_uuid | TEXT | UNIQUE | Kunci idempotensi sinkron offline. |
| created_at / updated_at | TEXT | NOT NULL DEFAULT | Jejak waktu. |

**Tabel 4.4** — Kamus data tabel plots

### 4.3.5 Tabel lots

Lot panen yang diperiksa.

| **Kolom** | **Tipe** | **Constraint** | **Deskripsi** |
|----|----|----|----|
| id | TEXT | PK | ID lot. |
| cooperative_id | TEXT | NOT NULL; FK | Koperasi pemilik lot. |
| lot_code | TEXT | NOT NULL; UNIQUE(cooperative_id, lot_code) | Kode lot. |
| harvest_season | TEXT | NOT NULL | Musim panen, contoh '2026/2027'. |
| status | TEXT | NOT NULL DEFAULT 'DRAFT'; CHECK IN ('DRAFT','CHECKING','READY','NEEDS_ACTION') | Status agregat lot. |
| created_at | TEXT | NOT NULL DEFAULT | Waktu pembuatan. |

**Tabel 4.5** — Kamus data tabel lots

### 4.3.6 Tabel lot_plots

Relasi banyak-ke-banyak lot dan kebun.

| **Kolom** | **Tipe** | **Constraint**                   | **Deskripsi** |
|-----------|----------|----------------------------------|---------------|
| lot_id    | TEXT     | PK bersama; FK ON DELETE CASCADE | Lot.          |
| plot_id   | TEXT     | PK bersama; FK ON DELETE CASCADE | Kebun.        |

**Tabel 4.6** — Kamus data tabel lot_plots

### 4.3.7 Tabel check_runs

Satu baris per run cek. Hanya satu run `RUNNING` yang diizinkan per lot.

| **Kolom** | **Tipe** | **Constraint** | **Deskripsi** |
|----|----|----|----|
| id | TEXT | PK | ID run. |
| lot_id | TEXT | NOT NULL; FK ON DELETE CASCADE | Lot yang dicek. |
| state | TEXT | NOT NULL; CHECK IN ('RUNNING','DONE','FAILED') | Status run. |
| mode | TEXT | NOT NULL; CHECK IN ('live','cache','mock') | Mode AI. |
| baseline_year, embedding_year, coffee_year | INTEGER | NOT NULL | Tahun data yang dipakai run. |
| model_version | TEXT | NULL | Versi model. |
| total, done | INTEGER | NOT NULL DEFAULT 0 | Progres cek. |
| error_code | TEXT | NULL | Contoh: YEARS_MISMATCH, SERVER_RESTARTED. |
| started_by | TEXT | NOT NULL; FK users | Pelaku. |
| started_at, finished_at | TEXT | started_at NOT NULL | Waktu mulai dan selesai. |

**Tabel 4.7** — Kamus data tabel check_runs

### 4.3.8 Tabel sanitizer_issues

Temuan Auto-Sanitizer per run.

| **Kolom** | **Tipe** | **Constraint** | **Deskripsi** |
|----|----|----|----|
| id | INTEGER | PK AUTOINCREMENT | ID temuan. |
| plot_id | TEXT | NOT NULL; FK | Kebun. |
| run_id | TEXT | NOT NULL | Run cek. |
| code | TEXT | NOT NULL | Kode GEOM\_\* (Tabel 3.3). |
| severity | TEXT | NOT NULL; CHECK IN ('ERROR','WARNING') | Tingkat keparahan. |
| detail_json | TEXT | NOT NULL | Detail, contoh {"other_plot_id":"…","overlap_m2":840.5}. |
| created_at | TEXT | NOT NULL DEFAULT | Waktu. |

**Tabel 4.8** — Kamus data tabel sanitizer_issues

### 4.3.9 Tabel checks

Hasil cek per kebun per run.

| **Kolom** | **Tipe** | **Constraint** | **Deskripsi** |
|----|----|----|----|
| id | TEXT | PK | ID hasil. |
| plot_id / lot_id | TEXT | FK; INDEX(lot_id, run_id) | Kebun dan lot. |
| run_id | TEXT | NOT NULL | Run cek. |
| state | TEXT | CHECK IN ('PENDING','DONE','FAILED') | Status proses. |
| light | TEXT | CHECK IN ('GREEN','YELLOW','RED') | Lampu lalu lintas. |
| reason_code | TEXT | NULL | Alasan (Tabel 3.2). |
| class_pred | TEXT | CHECK IN 4 kelas | HUTAN_ALAMI, KOPI_BERPELINDUNG, LAHAN_BARU_DIBUKA, NON_VEGETASI. |
| probs_json, confidence | TEXT, REAL | NULL | Probabilitas 4 kelas dan nilai tertinggi. |
| cos_sim, euclid_dist | REAL | NULL | Fitur perubahan dari tahun baseline ke tahun saat ini. |
| coffee_p_base, coffee_p_cur | REAL | NULL | Probabilitas kopi FDP \[13\]. |
| model_version, data_source | TEXT | data_source CHECK IN ('LIVE','CACHE','MOCK') | Keterlacakan versi model dan asal data. |
| thumb_base_key, thumb_cur_key | TEXT | NULL | Kunci citra di cache AI Service. |
| thumb_bbox_json | TEXT | NULL | Batas citra untuk menggambar garis kebun. |
| latency_ms | INTEGER | NULL | Waktu proses AI per kebun. |

**Tabel 4.9** — Kamus data tabel checks

### 4.3.10 Tabel evidence_packages

Paket bukti yang diekspor.

| **Kolom** | **Tipe** | **Constraint** | **Deskripsi** |
|----|----|----|----|
| id | TEXT | PK | ID paket. |
| lot_id, run_id | TEXT | NOT NULL; FK lot | Lot dan run sumber. |
| geojson_path, pdf_path | TEXT | NOT NULL | Lokasi file di EVIDENCE_DIR. |
| sha256_geojson, sha256_pdf | TEXT | NOT NULL | Hash integritas. |
| is_simulation | INTEGER | NOT NULL DEFAULT 0; CHECK IN (0,1) | 1 bila run memakai mode mock. |
| created_by | TEXT | NOT NULL; FK users | Pembuat paket. |
| created_at | TEXT | NOT NULL DEFAULT | Waktu. |

**Tabel 4.10** — Kamus data tabel evidence_packages

### 4.3.11 Tabel audit_log

Jejak audit aktivitas sensitif.

| **Kolom** | **Tipe** | **Constraint** | **Deskripsi** |
|----|----|----|----|
| id | INTEGER | PK AUTOINCREMENT | ID log. |
| actor_id | TEXT | NULL | Pengguna pelaku. |
| action | TEXT | NOT NULL | IMPORT, CHECK, EXPORT, CONSENT_CHANGE, DELETE, LOGIN. |
| entity, entity_id | TEXT | NOT NULL | Objek yang diubah. |
| meta_json | TEXT | NULL | Detail; koordinat dibulatkan 3 desimal. |
| created_at | TEXT | NOT NULL DEFAULT | Waktu. |

**Tabel 4.11** — Kamus data tabel audit_log

# 5. Kontrak API (Gaya OpenAPI 3.1)

## 5.1 Konvensi umum

### 5.1.1 Server dan autentikasi

| **Layanan** | **Base URL (lokal)** | **Autentikasi** |
|----|----|----|
| Next.js API | http://localhost:3000/api | Cookie sesi httpOnly setelah login PIN; setiap route memeriksa cooperative_id milik sesi. |
| FastAPI | http://localhost:8000 | Header X-Internal-Key; hanya dipanggil server Next.js (server-ke-server), tidak pernah dari browser. |

**Tabel 5.1** — Server dan autentikasi

### 5.1.2 Kode status

| **Kode** | **Makna** | **Kapan dipakai** |
|----|----|----|
| 200 / 201 / 202 | Sukses / dibuat / diterima | 202 untuk proses asinkron (run cek). |
| 400 | Bad Request | Badan permintaan tidak dapat diurai (JSON rusak, multipart tidak valid, file bukan CSV/GeoJSON). |
| 401 / 403 | Tidak terautentikasi / dilarang | Sesi atau X-Internal-Key tidak ada; akses ke lot, run, atau paket bukti koperasi lain. |
| 404 | Tidak ditemukan | Data tidak ada, atau kebun dan petani milik koperasi lain (ADR-020). |
| 409 / 423 | Konflik / terkunci | Run lain masih berjalan; akun terkunci setelah 5 PIN salah. |
| 422 | Unprocessable Entity | Lolos parsing tetapi gagal validasi skema (zod/Pydantic) atau aturan bisnis. |
| 500 | Internal Server Error | Galat tak terduga; tanpa detail internal, dengan request_id. |

**Tabel 5.2** — Makna kode status HTTP

### 5.1.3 Amplop galat standar

<table>
<caption><p><strong>Kode 5.1</strong> — Skema ErrorResponse (OpenAPI 3.1, YAML)</p></caption>
<colgroup>
<col style="width: 100%" />
</colgroup>
<tbody>
<tr>
<td><p>components:</p>
<p>schemas:</p>
<p>ErrorResponse:</p>
<p>type: object</p>
<p>required: [error, request_id]</p>
<p>properties:</p>
<p>request_id: { type: string, example: "req_01JF..." }</p>
<p>error:</p>
<p>type: object</p>
<p>required: [code, message]</p>
<p>properties:</p>
<p>code: { type: string, example: "VALIDATION_ERROR" }</p>
<p>message: { type: string, example: "Kolom lat wajib berupa angka" }</p>
<p>details:</p>
<p>type: array</p>
<p>items:</p>
<p>type: object</p>
<p>properties:</p>
<p>field: { type: string, example: "rows[3].lat" }</p>
<p>issue: { type: string, example: "expected number" }</p></td>
</tr>
</tbody>
</table>

## 5.2 Endpoint Next.js API

| **Atribut** | **Spesifikasi** |
|----|----|
| **Header** | Content-Type: application/json; cookie sesi |
| **Request** | { lot_code: string(1..40), harvest_season: string } |
| **201** | { lot: { id, lot_code, harvest_season, status: "DRAFT" } } |
| **400 / 422** | 400: JSON rusak. 422: lot_code duplikat (LOT_CODE_EXISTS) atau kolom kosong. Amplop galat standar ErrorResponse (lihat Kode 5.1) |
| **500** | Amplop galat standar ErrorResponse (lihat Kode 5.1) |

**Tabel 5.3** — POST /api/lots — membuat lot

| **Atribut** | **Spesifikasi** |
|----|----|
| **Header** | Cookie sesi |
| **Parameter** | id (path, wajib) |
| **200** | { lot, counts: { green, yellow, red, pending }, plots: \[ { id, plot_code, farmer, village, input_mode, area_ha, light, reason_code } \] } |
| **404 / 403** | Lot tidak ada / milik koperasi lain |
| **500** | Amplop galat standar ErrorResponse (lihat Kode 5.1) |

**Tabel 5.4** — GET /api/lots/{id} — ringkasan lot

| **Atribut** | **Spesifikasi** |
|----|----|
| **Header** | Content-Type: multipart/form-data; cookie sesi |
| **Request** | file: .csv (UTF-8, header wajib) atau .geojson (FeatureCollection); maks. 5 MB |
| **200** | { imported: number, rejected: number, issues: \[ { row, code, message } \] } |
| **400** | File tidak ada, ekstensi salah, atau tidak dapat diurai |
| **422** | Kolom wajib hilang (CSV_MISSING_COLUMN) — tidak ada baris tersimpan |
| **500** | Amplop galat standar ErrorResponse (lihat Kode 5.1) |

**Tabel 5.5** — POST /api/lots/{id}/import — unggah CSV/GeoJSON

| **Atribut** | **Spesifikasi** |
|----|----|
| **Header** | Content-Type: application/json; cookie sesi |
| **Request** | { client_uuid: uuid, lot_id, farmer_id, plot_code, geometry: GeoJSON Point\|Polygon, declared_area_ha: number, gps_accuracy_m?: number, source: "GPS"\|"WALK", capture_meta? } |
| **201** | { plot, issues: \[\] }; 200 dengan duplicate: true bila client_uuid sudah ada |
| **400 / 422** | 400: JSON rusak. 422: geometri tidak valid atau GEOM_POLYGON_REQUIRED |
| **500** | Amplop galat standar ErrorResponse (lihat Kode 5.1) |

**Tabel 5.6** — POST /api/plots — satu kebun dari GPS/WALK

| **Atribut** | **Spesifikasi** |
|----|----|
| **Header** | Content-Type: application/json; cookie sesi |
| **Request** | { items: \[ { client_uuid, type: "PLOT_CREATE", payload } \] } (maks. 20 item) |
| **200** | { accepted: \[uuid\], duplicates: \[uuid\], failed: \[ { client_uuid, code } \] } — sukses parsial tetap 200 |
| **400 / 422** | 400: JSON rusak. 422: lebih dari 20 item atau type tidak dikenal |
| **500** | Amplop galat standar ErrorResponse (lihat Kode 5.1) |

**Tabel 5.7** — POST /api/sync — kirim antrean offline

| **Atribut** | **Spesifikasi** |
|----|----|
| **Header** | Content-Type: application/json; cookie sesi |
| **Request** | { mode?: "live" \| "cache" \| "mock" } (default dari AI_MODE) |
| **202** | { run_id } — sanitasi + AI berjalan asinkron |
| **409 / 422** | 409: run lain masih berjalan. 422: lot kosong |
| **500** | Amplop galat standar ErrorResponse (lihat Kode 5.1) |

**Tabel 5.8** — POST /api/lots/{id}/check — jalankan cek

| **Atribut** | **Spesifikasi** |
|----|----|
| **Header** | Cookie sesi |
| **200** | { state: "RUNNING"\|"DONE"\|"FAILED", done, total, results: \[ { plot_id, light, reason_code, data_source } \] } |
| **404** | Run tidak ada |
| **500** | Amplop galat standar ErrorResponse (lihat Kode 5.1) |

**Tabel 5.9** — GET /api/lots/{id}/check/{runId} — status run

| **Atribut** | **Spesifikasi** |
|----|----|
| **Header** | Cookie sesi |
| **200** | { plot, thumb_base_url, thumb_cur_url, thumb_bbox, years: { baseline, current }, issues\[\], check: { light, reason_code, class_pred, probs, confidence, cos_sim, euclid_dist, coffee_p_base, coffee_p_cur, model_version, data_source } \| null } |
| **404** | Kebun tidak ada atau milik koperasi lain |
| **500** | Amplop galat standar ErrorResponse (lihat Kode 5.1) |

**Tabel 5.10** — GET /api/plots/{id}/compare — data visual baseline vs saat ini

| **Atribut** | **Spesifikasi** |
|----|----|
| **Header** | Content-Type: application/json; cookie sesi (peran PENGURUS) |
| **Request** | { run_id, include: \["GREEN"\] \| \["GREEN","YELLOW"\], include_producer_name?: boolean } |
| **201** | { geojson_url, pdf_url, sha256: { geojson, pdf }, plots_included, plots_excluded: \[ { plot_id, reason } \] } |
| **422** | Run belum selesai, atau include_producer_name diminta padahal ada petani tanpa persetujuan |
| **500** | Amplop galat standar ErrorResponse (lihat Kode 5.1) |

**Tabel 5.11** — POST /api/lots/{id}/export — paket bukti

## 5.3 Endpoint Python FastAPI

| **Atribut** | **Spesifikasi** |
|----|----|
| **Header** | Content-Type: application/json; X-Internal-Key (wajib) |
| **Request** | VerifyRequest (lihat Kode 5.2): request_id, mode, years{baseline, embedding, coffee}, plots\[\] berisi plot_id, geom_hash, input_mode, geometry, buffer_m |
| **200** | VerifyResponse: model_version, results\[\] per kebun; galat per kebun diisi di error tanpa menggagalkan batch |
| **400** | JSON rusak |
| **401** | X-Internal-Key hilang/salah |
| **422** | Validasi Pydantic gagal (contoh: lebih dari 50 kebun, geometri bukan Point/Polygon) |
| **500 / 503** | 500: galat tak terduga. 503: MODEL_NOT_LOADED atau GEE_NOT_READY |

**Tabel 5.12** — POST /v1/verify — verifikasi batch kebun

| **Atribut** | **Spesifikasi** |
|----|----|
| **GET /health** | 200 { status, gee: "ok"\|"error", model: "loaded"\|"missing", model_version } (tanpa autentikasi; tidak memuat data) |
| **GET /v1/thumbs/{key}** | 200 image/png; 404 bila belum ada; X-Internal-Key wajib |
| **POST /v1/warmup** | Request { plots: \[...\] } seperti /v1/verify; 202 { queued }; mengisi cache hasil dan thumbnail untuk demo |

**Tabel 5.13** — GET /health, GET /v1/thumbs/{key}, POST /v1/warmup

### 5.3.1 Skema OpenAPI 3.1 untuk /v1/verify

```yaml
# paths: POST /v1/verify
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

# components/schemas
    YearsConfig:
      type: object
      required: [baseline, embedding, coffee]
      properties:
        baseline: { type: integer, example: 2020 }
        embedding: { type: integer, example: 2025 }
        coffee: { type: integer, example: 2024 }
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
```

**Kode 5.2** — Cuplikan `shared/contracts/openapi.yaml` untuk layanan ai-service

> Nilai contoh dalam skema hanya ilustrasi format, bukan hasil uji. Koordinat demo diisi tim dari set uji berlabel.

# 6. Demo Runbook 5 Menit

## 6.1 Persiapan sebelum demo

| **Waktu** | **Tindakan** | **Penanggung jawab** | **Selesai** |
|----|----|----|----|
| 31 Des 2026 siang | Bekukan kode (tag demo-day); deploy ke VPS + HTTPS; `POST /v1/warmup` untuk kebun demo; salin cache/ ke flashdisk; uji mode cache tanpa internet (gladi 2× ≤ 5 menit) | \[Isi Nama\] | ☐ |
| T−2 jam | Jalankan test case P0 dari File 05; cek /health (gee=ok, model=loaded) | \[Isi Nama\] | ☐ |
| T−1 jam | Uji mode cache dengan Wi-Fi dimatikan; siapkan laptop cadangan dan rekaman layar | \[Isi Nama\] | ☐ |
| T−15 menit | Login, buka lot "Panen 2026/2027", tutup tab lain, zoom peta ke Gayo | \[Isi Nama\] | ☐ |

**Tabel 6.1** — Daftar periksa persiapan

## 6.2 Data uji demo

| **Kasus** | **Input uji** | **Hasil yang diharapkan** |
|----|----|----|
| Hijau | Kebun kopi berpelindung lama dari set uji berlabel: \[Isi koordinat dari set uji\] | Lampu Hijau, STABLE_SHADE_COFFEE, visual 2020 dan 2025 mirip |
| Kuning — overlap | CSV berisi dua poligon petani berbeda yang beririsan | GEOM_OVERLAP pada kedua kebun dengan kode kebun lawan |
| Kuning — koordinat salah | CSV berisi satu baris dengan lintang dan bujur tertukar | `GEOM_LATLON_SWAPPED` dengan saran koordinat yang diperbaiki |
| Merah | Kebun berlabel lahan dibuka setelah 2020: \[Isi koordinat dari set uji\] | Lampu Merah, COVER_CHANGE_POST2020, visual 2020 hutan vs 2025 terbuka |

**Tabel 6.2** — Kasus uji demo

## 6.3 Langkah demo

| **\#** | **Waktu** | **Langkah presenter** | **Input uji** | **Ekspektasi layar** | **Fallback** |
|----|----|----|----|----|----|
| 1 | 0:00–0:40 | Buka dashboard lot; jelaskan kewajiban EUDR \[1\] | Lot berisi 12 kebun | Peta Gayo, 12 titik abu-abu "belum dicek" | Slide cadangan berisi tangkapan layar |
| 2 | 0:40–1:30 | Matikan Wi-Fi; ambil 1 titik GPS; nyalakan Wi-Fi | Titik GPS di lokasi panggung (hanya demonstrasi antrean) | Lencana "Tersimpan di perangkat", lalu "Tersinkron 1" | Bila GPS ditolak browser: input titik manual dari daftar demo |
| 3 | 1:30–2:20 | Unggah CSV kasus Kuning | CSV overlap + lat/lon tertukar | Dua `GEOM_OVERLAP`, satu `GEOM_LATLON_SWAPPED`, saran perbaikan | Gunakan hasil impor yang sudah tersimpan |
| 4 | 2:20–3:00 | Jalankan cek; buka kebun kasus Hijau | Kebun Hijau | Lampu Hijau, keyakinan, visual mirip \[9\] | Set AI_MODE=cache; label mode tampil |
| 5 | 3:00–3:50 | Buka kebun kasus Merah | Kebun Merah | Lampu Merah, visual hutan → terbuka, instruksi cek lapangan | Mode cache atau mock |
| 6 | 3:50–4:30 | Ekspor paket bukti kebun Hijau | Opsi default (hanya Hijau) | GeoJSON dan PDF terunduh; PDF ringkas dengan SHA-256 | Tunjukkan paket yang dibuat saat gladi |
| 7 | 4:30–5:00 | Tutup dengan metrik uji | Rekap File 05 | Angka \[Isi saat uji\] | Slide rekap |

**Tabel 6.3** — Runbook demo langkah demi langkah

## 6.4 Matriks fallback

| **Gangguan** | **Cara deteksi** | **Tindakan** | **Label di layar** |
|----|----|----|----|
| GEE lambat/timeout | latency_ms tinggi atau GEE_TIMEOUT | Ubah AI_MODE=cache; hasil dibaca dari cache warmup | "MODE DEMO — DATA TERSIMPAN" |
| FastAPI mati | /health gagal | AI_MODE=mock di Next.js; fixture `shared/fixtures/demo_results.json` | "MODE SIMULASI — DATA CONTOH" |
| Internet panggung putus | Peta OSM tidak termuat | Jalankan aplikasi lokal di laptop; ubin peta dari cache browser | Tidak ada (lokal) |
| Laptop utama bermasalah | — | Pindah ke laptop cadangan dengan salinan repo dan cache | — |
| Semua gagal | — | Putar rekaman layar demo | "Rekaman gladi resik" |

**Tabel 6.4** — Gangguan, deteksi, dan tindakan

*Label mode wajib tampil setiap kali data bukan LIVE agar juri tidak salah paham.*

## 6.5 Kriteria lulus gladi resik

- Dua kali gladi berturut-turut selesai ≤ 5 menit tanpa galat.

- Mode cache dan mock sudah diuji dengan Wi-Fi mati.

- Seluruh angka pada slide penutup sudah diisi dari rekap uji File 05.
