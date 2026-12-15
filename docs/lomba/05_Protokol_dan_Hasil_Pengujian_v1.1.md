**JEJAK GAYO**

Aceh FoodTech–Deeptech Hackathon POLIVEN 2026 · Bidang Pangan · Sub-Tema Ketertelusuran dan Rantai Pasok

**Protokol dan Hasil Pengujian**

*Luaran Wajib \#3 · Test Plan, ML Model Card, Test Case Specification, uji operasional + SUS, dan template laporan hasil uji*

Kendali Dokumen (Document Control)

| **Atribut** | **Isi** |
|:---|:---|
| **ID Dokumen** | JG-POLIVEN26-TST-05 |
| **Judul** | Protokol dan Hasil Pengujian |
| **Versi** | v1.1 |
| **Tanggal** | 15 Desember 2026 |
| **Status** | Draft — siap ditinjau |
| **Standar acuan** | ISO/IEC/IEEE 29119-3 (Test Documentation) · Model Card for Model Reporting (Mitchell et al.) · System Usability Scale (Brooke) |
| **Penulis** | \[Isi Nama Penulis\] — \[Isi Peran\] |
| **Pemeriksa** | \[Isi Nama Pemeriksa\] — \[Isi Peran\] |
| **Disetujui** | \[Isi Nama Ketua Tim/Dosen Pembina\] |
| **Klasifikasi** | Internal tim dan panitia POLIVEN |
| **Dokumen terkait** | File 03 (Spesifikasi PoC), File 04 (Arsitektur), File 08 (Logbook eksperimen AI), File 09 (PRD: ID kebutuhan FR/NFR); sitasi mengikuti File 02 |

Riwayat Revisi (Revision History)

| **Versi** | **Tanggal** | **Deskripsi perubahan** | **Penulis** |
|:---|:---|:---|:---|
| v0.1 | 15 Des 2026 | Draf awal dalam dokumen gabungan paket luaran | \[Isi Nama\] |
| v0.2 | 15 Des 2026 | Dipecah menjadi file tersendiri | \[Isi Nama\] |
| v1.0 | 15 Des 2026 | Struktur ISO 29119-3, Model Card, 31 test case dengan ID kebutuhan, kuesioner SUS, template TSR dan defect log | \[Isi Nama\] |
| v1.1 | 15 Des 2026 | Hasil uji internal prototipe diisi untuk 35 test case; Model Card netral tahun (2020 vs 2025/2024 & FDP 2020 vs 2024), TC-04 WALK, TC-10 GEOM_LATLON_SWAPPED, TC baru (persetujuan, izin nama, label MOCK vs CACHE, THRESHOLD_UNCALIBRATED, lockout login, sinkron 401, geom_hash, YEARS_MISMATCH, MODEL_HASH_MISMATCH, proxy thumbnail) | Tim JEJAK GAYO |

Daftar Isi

- 1. Pendahuluan
  - 1.1 Tujuan dan susunan dokumen
  - 1.2 Kode kebutuhan yang diacu
- 2. Bagian I — Test Plan
  - 2.1 Identitas dan ruang lingkup
  - 2.2 Lingkungan uji
  - 2.3 Strategi uji
  - 2.4 Kriteria masuk, keluar, penghentian
  - 2.5 Risiko pengujian
- 3. Bagian II — ML Model Card JEJAK GAYO
  - 3.1 Model details
  - 3.2 Intended use dan out-of-scope
  - 3.3 Faktor yang relevan
  - 3.4 Data latih, data evaluasi, dan Spatial Cross-Validation
  - 3.5 Metrik dan hasil terpilah per kelas
  - 3.6 Protokol benchmark FPR terhadap peta global dan FAO Whisp
  - 3.7 Pertimbangan etis
  - 3.8 Batasan dan peringatan
- 4. Bagian III — Test Case Specification
- 5. Bagian IV — Uji Operasional dan Kuesioner SUS
  - 5.1 Protokol uji operasional
  - 5.2 Kuesioner System Usability Scale (SUS)
- 6. Bagian V — Laporan Hasil Uji
  - 6.1 Template Test Summary Report
  - 6.2 Template Defect Summary Log

# 1. Pendahuluan

## 1.1 Tujuan dan susunan dokumen

Dokumen ini membuktikan tiga hal untuk TKT 4 \[17\]: model AI membedakan kebun kopi berpelindung dari hutan dan pembukaan lahan dengan ketepatan ≥ 85%; aplikasi berjalan benar ujung ke ujung; dan pemeriksaan satu anggota selesai ≤ 5 menit. Susunannya mengikuti ISO/IEC/IEEE 29119-3: Bagian I Test Plan, Bagian II Model Card, Bagian III Test Case Specification, Bagian IV uji operasional dan SUS, Bagian V laporan hasil uji. Seluruh angka hasil ditulis \[Isi saat uji\].

## 1.2 Kode kebutuhan yang diacu

Kolom "Requirement ID" memakai kode FR (fungsional) dan NFR (non-fungsional) dari File 09 (PRD). Kode test case (TC, SEC, OPS, ML) dipakai ulang di logbook (File 08) dan matriks keterlacakan PRD.

# 2. Bagian I — Test Plan

## 2.1 Identitas dan ruang lingkup

| **Atribut** | **Isi** |
|:---|:---|
| **ID rencana uji** | JG-TP-01 |
| **Objek uji** | Purwarupa JEJAK GAYO: web/ (Next.js API + UI), ai-service/ (FastAPI), model xgboost_gayo.pkl |
| **Tingkat uji** | Unit, integrasi, sistem, penerimaan (bersama calon pengguna) |
| **Periode** | 19–31 Desember 2026; uji akhir 31 Desember 2026 pagi |
| **Penanggung jawab** | \[Isi Nama\] (koordinator uji); \[Isi Nama\] (uji AI) |

**Tabel 2.1** — Identitas rencana uji

| **Diuji** | **Tidak diuji pada TKT 4** |
|:---|:---|
| F1 Dual-Input + offline sync | Ketahanan beban \> 1 koperasi |
| F2 Auto-Sanitizer | Uji penetrasi keamanan pihak ketiga |
| F3 AI Verifier (akurasi, benchmark, latensi) | Validasi label lapangan skala penuh (fase pilot) \[6\] |
| F4 Lampu + saran aksi | Integrasi dengan sistem pembeli/eksportir |
| F5 Paket bukti, F6 Visual | Kompatibilitas semua merek ponsel |
| Keamanan & privasi dasar | Aplikasi native |

**Tabel 2.2** — Fitur yang diuji dan tidak diuji

## 2.2 Lingkungan uji

| **Komponen** | **Spesifikasi** | **Catatan** |
|:---|:---|:---|
| Server | VPS 2 vCPU/4 GB atau laptop tim; Node.js LTS; Python 3.11 | Sama dengan lingkungan Demo Day |
| Klien | Chrome/Edge desktop; ponsel Android dengan Chrome | HTTPS untuk uji GPS |
| Jaringan | Normal dan dibatasi (DevTools "Slow 3G"); mode pesawat untuk uji offline | — |
| Data AI | Sampel titik berlabel Aceh Tengah dan Bener Meriah; blok grid spasial | Versi label dicatat di File 08 |
| Data aplikasi | data/seed/demo_lot.csv + fixture uji sanitasi | Koordinat diisi tim dari set uji |
| Alat | Vitest, pytest, notebook Python, stopwatch, formulir SUS | — |

**Tabel 2.3** — Lingkungan uji

## 2.3 Strategi uji

| **Tingkat** | **Teknik** | **Cakupan** |
|:---|:---|:---|
| Unit | Uji fungsi murni (equivalence partitioning, boundary value: 4 ha, keyakinan 0,80, 6 desimal) | Sanitizer, decision rules, generator ekspor |
| Integrasi | Uji kontrak API (status 200/400/422/500), uji kegagalan layanan | Next.js ↔ FastAPI ↔ GEE/cache |
| Sistem | Skenario ujung ke ujung berbasis use case | Enam fitur MVP |
| Model AI | Spatial Cross-Validation + hold-out + benchmark | Model Card Bagian II |
| Penerimaan | Uji tugas dengan pengguna + SUS | Bagian IV |

**Tabel 2.4** — Strategi per tingkat uji

## 2.4 Kriteria masuk, keluar, penghentian

| **Jenis** | **Kriteria** |
|:---|:---|
| **Entry** | Build demo-day-rc dapat dijalankan; /health menjawab gee=ok, model=loaded; data uji dan blok CV sudah dibekukan; test case disetujui ketua tim. |
| **Exit** | 100% test case Critical/Major lulus; ketepatan hold-out ≥ 85%; FPR kopi berpelindung lebih rendah dari peta global dan Whisp; waktu cek per anggota ≤ 5 menit (median); 0 defect Critical terbuka. |
| **Suspension** | GEE tidak dapat diakses \> 30 menit, atau defect Critical memblokir lebih dari 3 test case. |
| **Resumption** | Layanan pulih atau mode cache siap; defect pemblokir diperbaiki dan diuji ulang. |

**Tabel 2.5** — Entry, exit, dan suspension criteria

## 2.5 Risiko pengujian

- Label sampel dari interpretasi visual dapat keliru; dimitigasi dua pelabel dan uji kesepakatan.

- Kebocoran spasial antara data latih dan uji; dimitigasi pembagian per blok wilayah.

- Kuota/kecepatan GEE; dimitigasi cache fitur.

- Pengguna uji terbatas pada peserta clinic; hasil SUS bersifat awal.

# 3. Bagian II — ML Model Card JEJAK GAYO

## 3.1 Model details

| **Atribut** | **Isi** |
|:---|:---|
| **Nama / versi** | Gayo-Tuned AI Verifier · xgb_gayo_v\[Isi\] |
| **Pengembang** | Tim \[Isi Nama Tim\]; penanggung jawab AI \[Isi Nama\] |
| **Tanggal** | \[Isi tanggal pelatihan final\] |
| **Jenis model** | XGBoost klasifikasi multikelas (4 kelas); pembanding Random Forest |
| **Fitur masukan** | 196 fitur netral tahun: `e_base_*` & `e_cur_*` (AlphaEarth 2020 vs 2025/2024 \[12\]), `d_*`, `cos_sim`, `euclid_dist`, `coffee_p_base` & `coffee_p_cur` (FDP Coffee 2020 vs 2024 \[13\]) |
| **Keluaran** | Probabilitas 4 kelas: HUTAN_ALAMI, KOPI_BERPELINDUNG, LAHAN_BARU_DIBUKA, NON_VEGETASI; diubah ke lampu oleh aturan keputusan (File 03 Tabel 3.2) |
| **Artefak** | ai-service/models/xgboost_gayo.pkl + SHA-256; metrik di metrics.json |
| **Lisensi** | \[Isi lisensi tim\]; syarat pakai dataset \[12\], \[13\] mengikat |

**Tabel 3.1** — Detail model

## 3.2 Intended use dan out-of-scope

| **Dimaksudkan untuk** | **Di luar cakupan** |
|:---|:---|
| Pra-pemeriksaan kebun kopi anggota koperasi di Aceh Tengah dan Bener Meriah sebelum lot dijual | Bukti final uji tuntas EUDR; tanggung jawab tetap pada operator \[1\] |
| Memprioritaskan kebun yang perlu cek lapangan (Kuning/Merah) | Menuduh atau memberi sanksi kepada petani tanpa cek lapangan |
| Pengurus dan petugas koperasi yang telah dilatih | Wilayah lain atau komoditas lain tanpa pelatihan ulang |
| Kebun berukuran petani kecil (rata-rata sekitar 1,4 ha \[11\]) | Penilaian legalitas lahan atau status kawasan |

**Tabel 3.2** — Penggunaan yang dimaksud dan di luar cakupan

## 3.3 Faktor yang relevan

- Ukuran kebun dan mode input (titik dengan buffer 30 m vs poligon).

- Kerapatan kanopi pohon pelindung dan umur kebun.

- Ketinggian dan kemiringan lahan; tutupan awan musiman (dimitigasi data multi-sensor \[12\]).

- Kabupaten (Aceh Tengah vs Bener Meriah) sebagai faktor pemilahan metrik.

## 3.4 Data latih, data evaluasi, dan Spatial Cross-Validation

| **Unsur** | **Protokol** |
|:---|:---|
| **Sumber label** | Interpretasi visual citra resolusi tinggi 2020 dan 2025; lapisan FDP Coffee \[13\] sebagai referensi, bukan kebenaran mutlak |
| **Definisi kelas** | HUTAN_ALAMI: hutan 2020 dan 2025 · KOPI_BERPELINDUNG: kopi dengan pohon pelindung, sudah ada 2020 · LAHAN_BARU_DIBUKA: berhutan 2020, terbuka/tanaman baru 2025 · NON_VEGETASI: permukiman, jalan, badan air, batuan |
| **Kualitas label** | Dua pelabel independen; tidak sepakat → pelabel ketiga atau dibuang; tingkat kesepakatan \[Isi saat uji\] |
| **Jumlah sampel** | \[Isi saat uji\] per kelas; bobot kelas bila tidak seimbang |
| **Spatial CV** | Grid blok berukuran tetap (usulan awal 5 km × 5 km); 5 fold per blok dengan seed tetap; hiperparameter dipilih dengan CV bersarang |
| **Hold-out** | Satu blok wilayah tidak pernah dipakai selama pengembangan; angka resmi Demo Day hanya dari blok ini (EXP-HO di File 08) |

**Tabel 3.3** — Protokol data dan validasi

## 3.5 Metrik dan hasil terpilah per kelas

| **Kelas** | **n uji** | **Precision** | **Recall** | **F1** | **Catatan** |
|:---|:---|:---|:---|:---|:---|
| HUTAN_ALAMI | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] |  |
| KOPI_BERPELINDUNG | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] | Dasar FPR |
| LAHAN_BARU_DIBUKA | \[Isi saat uji\] | \[Isi saat uji\] | **\[Isi saat uji\]** | \[Isi saat uji\] | Recall prioritas |
| NON_VEGETASI | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] |  |
| **Macro / Overall accuracy** | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] | Target OA ≥ 85% |

**Tabel 3.4** — Metrik terpilah per kelas (hold-out)

**Hasil sementara model demo (bukan angka resmi).** Model `pra_rilis_peta_20261215` dilatih pada 15 Desember 2026 dengan 1.602 titik berlabel kelas peta kopi terbuka (Zenodo 20509111, CC BY 4.0). Label itu belum diperiksa manusia. Tabel 3.4 tetap kosong sampai dua pelabel manusia selesai.

| **Ukuran (398 titik uji di 49 blok, acuan peta)** | **Model lama (label AI)** | **Model demo (label peta)** |
|:---|:---|:---|
| Overall accuracy | 80,4% | **92,2%** |
| F1 makro | 80,6% | **92,0%** |
| Recall pembukaan lahan | 73,8% | **93,5%** |
| FPR kopi | 2,0% | 2,0% |
| Pembukaan lahan keliru menjadi Hijau | 5 dari 107 | **1 dari 107** |

**Tabel 3.4a** — Hasil model demo pada blok uji

*Angka ini mengukur kecocokan dengan peta, bukan ketepatan lapangan. Data latih dan data uji memakai peta yang sama, sehingga kesalahan peta tidak terlihat. Target 85% belum dinyatakan tercapai secara resmi.*

### 3.5.1 Matriks konfusi biner (deteksi pembukaan lahan)

Kelas positif = LAHAN_BARU_DIBUKA (berisiko deforestasi); kelas negatif = tiga kelas lainnya.

| **Label \\ Prediksi**    | **Prediksi berisiko** | **Prediksi tidak berisiko** |
|:-------------------------|:----------------------|:----------------------------|
| **Benar berisiko**       | TP = \[Isi saat uji\] | FN = \[Isi saat uji\]       |
| **Benar tidak berisiko** | FP = \[Isi saat uji\] | TN = \[Isi saat uji\]       |

**Tabel 3.5** — Matriks konfusi 2×2

*Recall = TP/(TP+FN); Precision = TP/(TP+FP); FPR = FP/(FP+TN). FN (pembukaan lahan lolos) adalah kesalahan paling mahal bagi koperasi.*

### 3.5.2 Matriks konfusi multikelas

| **Label \\ Prediksi** | **HUTAN_ALAMI** | **KOPI_BERPELINDUNG** | **LAHAN_BARU_DIBUKA** | **NON_VEGETASI** |
|:---|:--:|:--:|:--:|:--:|
| **HUTAN_ALAMI** | \[Isi\] | \[Isi\] | \[Isi\] | \[Isi\] |
| **KOPI_BERPELINDUNG** | \[Isi\] | \[Isi\] | \[Isi\] | \[Isi\] |
| **LAHAN_BARU_DIBUKA** | \[Isi\] | \[Isi\] | \[Isi\] | \[Isi\] |
| **NON_VEGETASI** | \[Isi\] | \[Isi\] | \[Isi\] | \[Isi\] |

**Tabel 3.6** — Matriks konfusi 4×4 (hold-out)

## 3.6 Protokol benchmark FPR terhadap peta global dan FAO Whisp

1.  Ambil semua titik KOPI_BERPELINDUNG dan LAHAN_BARU_DIBUKA pada blok hold-out.

2.  Jalankan Whisp \[16\] pada geometri yang sama dan catat label risiko per kebun.

3.  Ambil kelas peta hutan global yang dipakai Whisp untuk tahun 2020 pada titik yang sama.

4.  Hitung FPR kopi berpelindung (kebun kopi lama yang ditandai berisiko ÷ semua kebun kopi lama) dan recall pembukaan lahan untuk setiap pembanding.

5.  Konteks: kajian atas 21 peta hutan global menemukan hanya 2 yang memenuhi semua indikator EUDR \[5\], \[9\].

| **Pembanding** | **Overall accuracy** | **Recall pembukaan** | **FPR kopi berpelindung** | **Waktu/kebun (s)** | **Keterangan** |
|:---|:---|:---|:---|:---|:---|
| JEJAK GAYO — XGBoost | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] | Model utama |
| Random Forest | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] | Pembanding |
| Ambang FDP Coffee saja \[13\] | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] | — | Baseline |
| Peta hutan global | — | \[Isi saat uji\] | \[Isi saat uji\] | — | Baseline |
| FAO Whisp \[16\] | — | \[Isi saat uji\] | \[Isi saat uji\] | \[Isi saat uji\] | Baseline |

**Tabel 3.7** — Rekap benchmark (hold-out)

## 3.7 Pertimbangan etis

- Status Merah berarti "wajib cek lapangan", bukan vonis; visual 2020 vs 2025 ditunjukkan kepada petani sebelum keputusan dagang.

- Data diproses hanya dengan persetujuan petani; identitas tidak masuk ke layanan AI.

- Ambang keputusan memprioritaskan Kuning saat ragu agar kebun berisiko tidak lolos sebagai Hijau, dengan konsekuensi lebih banyak cek ringan.

- Kebun kopi berpelindung yang patuh tidak boleh tersisih dari pasar karena kesalahan peta \[6\], \[9\].

## 3.8 Batasan dan peringatan

- Label TKT 4 belum divalidasi di lapangan; validasi lapangan dilakukan pada fase pilot.

- Pembukaan lahan yang lebih kecil dari resolusi 10 m dapat terlewat.

- Kinerja bergantung pada ketersediaan dan syarat pakai dataset \[12\], \[13\] di GEE.

- Model tidak boleh dipakai di luar Aceh Tengah dan Bener Meriah tanpa pelatihan ulang.

# 4. Bagian III — Test Case Specification

Severity: **Critical** (memblokir demo atau melanggar privasi), **Major** (fitur utama salah), **Minor** (kosmetik atau ada jalan pintas).

| **Test Case ID** | **Req. ID** | **Modul** | **Preconditions** | **Test Steps** | **Expected Result** | **Actual Result** | **Status** | **Severity** |
|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| TC-01 | FR-02 | Dual-Input | Lot ada | 1\. Buka Input. 2. Unggah CSV 20 baris valid | 20 kebun tersimpan; 0 ditolak | 20 kebun tersimpan; 0 ditolak | ☑ Pass ☐ Fail | Major |
| TC-02 | FR-02 | Dual-Input | — | Unggah GeoJSON berisi Point dan Polygon | Mode POINT/POLYGON tercatat benar | Point → POINT; Polygon → POLYGON | ☑ Pass ☐ Fail | Major |
| TC-03 | FR-03 | Dual-Input | HTTPS; izin lokasi | Tekan "Ambil titik GPS" | Lat/lon 6 desimal + akurasi (m) tampil | \[Isi saat uji\] — menunggu uji ponsel | ☐ Pass ☐ Fail | Major |
| TC-04 | FR-04 | Dual-Input | Luas deklarasi ≥ 4 ha | Simpan titik tanpa mode WALK | Ditolak `GEOM_POLYGON_REQUIRED`; mode WALK tersedia | 422 GEOM_POLYGON_REQUIRED; mode WALK tampil di /lapangan (uji browser) | ☑ Pass ☐ Fail | Major |
| TC-05 | FR-05 | Offline | Mode pesawat | Ambil 3 titik | Tersimpan di IndexedDB; lencana "3 menunggu sinkron" | \[Isi saat uji\] — menunggu uji ponsel dengan mode pesawat | ☐ Pass ☐ Fail | Critical |
| TC-06 | FR-05 | Offline | TC-05 | Matikan mode pesawat | 3 accepted, 0 duplikat | \[Isi saat uji\] — menunggu uji ponsel dengan mode pesawat | ☐ Pass ☐ Fail | Critical |
| TC-07 | FR-05 | Offline | TC-06 | Kirim ulang antrean yang sama | 0 accepted, 3 duplicates | Kirim pertama 3 accepted; kirim ulang 0 accepted, 3 duplicates | ☑ Pass ☐ Fail | Major |
| TC-08 | FR-06 | Sanitizer | — | Dua poligon petani berbeda saling tumpang | Keduanya GEOM_OVERLAP + ID kebun lawan | Kedua kebun GEOM_OVERLAP. Kebun lawan: OVL-B. Luas irisan: 6039.5 m². | ☑ Pass ☐ Fail | Major |
| TC-09 | FR-06 | Sanitizer | — | Dua titik petani berbeda \< 20 m | GEOM_DUPLICATE_POINT (WARNING) | GEOM_DUPLICATE_POINT (WARNING). Kebun lawan: DUP-B. Jarak: 7.9 m. | ☑ Pass ☐ Fail | Minor |
| TC-10 | FR-06 | Sanitizer | — | Lat/lon tertukar `[4.612345, 96.823456]` | `GEOM_LATLON_SWAPPED` (ERROR) + saran koordinat | GEOM_LATLON_SWAPPED (ERROR). Usulan: lintang 4.612345, bujur 96.823456. | ☑ Pass ☐ Fail | Major |
| TC-11 | FR-06 | Sanitizer | — | CSV koordinat 4 desimal | GEOM_PRECISION (ERROR) | GEOM_PRECISION (ERROR) | ☑ Pass ☐ Fail | Major |
| TC-12 | FR-06 | Sanitizer | — | Poligon menyilang diri | GEOM_SELF_INTERSECT | GEOM_SELF_INTERSECT | ☑ Pass ☐ Fail | Major |
| TC-13 | FR-06 | Sanitizer | — | Luas deklarasi beda \> 50% dari luas hitung | GEOM_AREA_MISMATCH (WARNING) | GEOM_AREA_MISMATCH (WARNING). Luas deklarasi: 3.9 ha. Luas hitung: 1.7748 ha. | ☑ Pass ☐ Fail | Minor |
| TC-14 | FR-08 | Integrasi AI | FastAPI hidup | Cek lot 10 kebun | 10 hasil; data_source=LIVE | \[Isi saat uji\] — menunggu kredensial GEE dan model | ☐ Pass ☐ Fail | Critical |
| TC-15 | FR-11 | Integrasi AI | FastAPI mati | Cek lot | Semua Kuning AI_UNAVAILABLE; 0 Hijau | 4 kebun lolos sanitasi → AI_UNAVAILABLE; 0 Hijau | ☑ Pass ☐ Fail | Critical |
| TC-16 | FR-15 | Integrasi AI | GEE disimulasikan timeout | Cek lot dengan cache terisi | data_source=CACHE; label mode tampil | Jaringan layanan AI diblokir, mode live: 8 hasil data_source=CACHE; label "MODE DEMO — DATA TERSIMPAN" tampil | ☑ Pass ☐ Fail | Major |
| TC-17 | FR-08 | Integrasi AI | — | Panggil /v1/verify tanpa X-Internal-Key | 401 | 401 UNAUTHORIZED | ☑ Pass ☐ Fail | Critical |
| TC-18 | FR-11 | Lampu | Kebun kopi lama berlabel | Cek | Hijau STABLE_SHADE_COFFEE | \[Isi saat uji\] — menunggu kebun yang labelnya diperiksa manusia | ☐ Pass ☐ Fail | Major |
| TC-19 | FR-11 | Lampu | Kebun dibuka pasca-2020 berlabel | Cek | Merah + instruksi cek lapangan | \[Isi saat uji\] — menunggu kebun yang labelnya diperiksa manusia | ☐ Pass ☐ Fail | Critical |
| TC-20 | FR-11 | Lampu | Mock keyakinan 0,79 | Cek | Kuning LOW_CONFIDENCE | Kuning LOW_CONFIDENCE (mock, keyakinan 0,79) | ☑ Pass ☐ Fail | Major |
| TC-21 | FR-13 | Ekspor | Lot Hijau + Kuning | Ekspor opsi default | GeoJSON hanya kebun Hijau, RFC 7946, 6 desimal | 2 kebun Hijau; semua koordinat 6 desimal | ☑ Pass ☐ Fail | Critical |
| TC-22 | FR-13 | Ekspor | TC-21 | Buka PDF | Ringkasan, tabel kebun, peta mini, SHA-256, pernyataan pra-pemeriksaan | Semua bagian tampil pada pemeriksaan visual; data simulasi | ☑ Pass ☐ Fail | Major |
| TC-23 | FR-13 | Ekspor | TC-21 | Hitung ulang SHA-256 | Sama dengan yang tercatat | SHA-256 GeoJSON dan PDF sama dengan catatan | ☑ Pass ☐ Fail | Major |
| TC-24 | FR-14 | Visual | Kebun sudah dicek | Buka panel detail | Gambar 2020 & 2025 berdampingan + batas kebun | Citra Sentinel-2 nyata 2020 dan 2025 tampil berdampingan dengan batas kebun (sumber data terbuka, ADR-021) | ☑ Pass ☐ Fail | Minor |
| SEC-01 | NFR-09 | Keamanan | — | Isi ' OR 1=1 -- di kode anggota | Tersimpan sebagai teks; query terparameterisasi | Tersimpan sebagai teks; jumlah data lain tetap | ☑ Pass ☐ Fail | Critical |
| SEC-02 | FR-18 | Keamanan | Dua koperasi | Akses /api/lots/:id milik koperasi lain | 403 | 403 | ☑ Pass ☐ Fail | Critical |
| SEC-03 | NFR-08 | Privasi | — | Rekam payload ke FastAPI | Tanpa nama, NIK, kode anggota | 3 payload direkam; tanpa nama, NIK, kode anggota, atau kode kebun | ☑ Pass ☐ Fail | Critical |
| SEC-04 | FR-16 | Privasi | Petani REVOKED | Cek dan ekspor lot | Tidak ikut; geometri dihapus sesuai permintaan | Kebun petani REVOKED tidak ikut cek dan tidak ada di GeoJSON | ☑ Pass ☐ Fail | Critical |
| SEC-05 | NFR-08 | Privasi | — | Periksa log server | Koordinat dibulatkan 3 desimal | Log web dan ai-service tidak memuat koordinat kebun | ☑ Pass ☐ Fail | Major |
| SEC-06 | FR-17 | Audit | — | Ekspor paket bukti | Tercatat di audit_log (pelaku, waktu) | EXPORT tercatat dengan pelaku dan waktu | ☑ Pass ☐ Fail | Major |
| SEC-07 | NFR-09 | Keamanan | — | Periksa repositori | .env dan kunci Service Account tidak ter-commit | Tidak ada .env atau kunci di seluruh riwayat git | ☑ Pass ☐ Fail | Critical |
| TC-25 | FR-16 | Persetujuan | Petani punya 1 kebun | Ubah consent menjadi REVOKED | Kebun terhapus cascade, petani REVOKED, audit tercatat | 4 kebun terhapus; petani REVOKED; audit tercatat | ☑ Pass ☐ Fail | Critical |
| TC-26 | FR-16 | Ekspor | `name_consent=0` | Ekspor dengan `include_producer_name=true` | Ditolak 422 `NAME_CONSENT_MISSING` | 422 NAME_CONSENT_MISSING | ☑ Pass ☐ Fail | Major |
| TC-27 | FR-15 | Mode AI | `AI_MODE=mock` vs `cache` | Jalankan cek & ekspor | Label MOCK ("MODE SIMULASI — DATA CONTOH") + `simulation: true` vs CACHE ("MODE DEMO — DATA TERSIMPAN") | Label MOCK dan CACHE tampil sesuai harapan; GeoJSON mock memuat `simulation: true` | ☑ Pass ☐ Fail | Major |
| TC-28 | FR-11 | Lampu | `COS_CHANGE_MIN` kosong | Cek kebun `KOPI_BERPELINDUNG` | Kuning `THRESHOLD_UNCALIBRATED`, 0 Hijau | Kuning THRESHOLD_UNCALIBRATED; 0 Hijau | ☑ Pass ☐ Fail | Major |
| TC-29 | FR-18 | Keamanan | User dev | Masukkan PIN salah 5 kali | 423 `ACCOUNT_LOCKED` selama 15 menit | Percobaan kelima 423 ACCOUNT_LOCKED; PIN benar juga ditolak selama terkunci | ☑ Pass ☐ Fail | Major |
| TC-30 | FR-05 | Offline | Sesi kedaluwarsa (401) | Jalankan sinkron antrean | Status `AUTH_REQUIRED`, antrean IndexedDB utuh | AUTH_REQUIRED; antrean utuh (`web/tests/offline.test.ts`) | ☑ Pass ☐ Fail | Major |
| TC-31 | NFR-13 | Geo | Fixture `geom_hash_vectors.json` | Hitung `geom_hash` | Cocok 100% dengan vektor uji | Semua vektor cocok (`web/tests/geo.test.ts`) | ☑ Pass ☐ Fail | Major |
| TC-32 | FR-09 | Integrasi AI | Tahun web ≠ ai-service | Jalankan cek lot | Run `FAILED` dengan `YEARS_MISMATCH` | Run FAILED; YEARS_MISMATCH | ☑ Pass ☐ Fail | Major |
| TC-33 | FR-10 | Integrasi AI | Hash model ≠ `MODEL_SHA256` | Start `ai-service` | Berhenti dengan `MODEL_HASH_MISMATCH` | Start ditolak dengan MODEL_HASH_MISMATCH (`pytest`) | ☑ Pass ☐ Fail | Critical |
| SEC-08 | FR-18 | Keamanan | Dua koperasi | Akses `/api/plots/{id}/thumb/base` milik koperasi lain | 404/403 ditolak | 404 (ADR-020) | ☑ Pass ☐ Fail | Critical |

**Tabel 4.1** — Spesifikasi test case fungsional dan keamanan (ISO/IEC/IEEE 29119-3)

# 5. Bagian IV — Uji Operasional dan Kuesioner SUS

## 5.1 Protokol uji operasional

| **Unsur** | **Protokol** |
|:---|:---|
| **ID** | OPS-01 (jaringan normal), OPS-02 (jaringan dibatasi "Slow 3G") · Requirement NFR-04, NFR-05 |
| **Peserta** | \[Isi jumlah\] pengurus/petugas atau peserta clinic yang berperan sebagai pengguna |
| **Tugas** | Masukkan satu anggota dengan satu kebun (titik GPS atau baris CSV), jalankan cek, baca status dan saran, ekspor bukti |
| **Mulai / selesai** | Mulai: pengguna membuka form kebun. Selesai: lampu dan saran aksi tampil |
| **Ukuran** | Waktu (detik), jumlah salah input, pertanyaan yang diajukan, keberhasilan tugas (ya/tidak) |
| **Kriteria lulus** | Median waktu ≤ 5 menit per anggota pada OPS-01 |

**Tabel 5.1** — Protokol uji operasional (OPS)

| **Peserta** | **Peran** | **Kondisi** | **Waktu (mm:ss)** | **Salah input** | **Tugas berhasil** | **Catatan** |
|:---|:---|:---|:---|:---|:---|:---|
| P-01 | \[Isi\] | OPS-01 | \[Isi saat uji\] | \[Isi saat uji\] | ☐ Ya ☐ Tidak |  |
| P-02 | \[Isi\] | OPS-01 | \[Isi saat uji\] | \[Isi saat uji\] | ☐ Ya ☐ Tidak |  |
| P-01 | \[Isi\] | OPS-02 | \[Isi saat uji\] | \[Isi saat uji\] | ☐ Ya ☐ Tidak |  |
| P-02 | \[Isi\] | OPS-02 | \[Isi saat uji\] | \[Isi saat uji\] | ☐ Ya ☐ Tidak |  |

**Tabel 5.2** — Lembar catat uji operasional

## 5.2 Kuesioner System Usability Scale (SUS)

Sepuluh butir baku SUS (Brooke) diterjemahkan ke Bahasa Indonesia. Responden memberi tanda pada skala 1 (sangat tidak setuju) sampai 5 (sangat setuju) segera setelah uji operasional, tanpa diskusi.

| **No** | **Pernyataan** | **1** | **2** | **3** | **4** | **5** |
|:---|:---|:--:|:--:|:--:|:--:|:--:|
| 1 | Saya rasa saya akan sering memakai aplikasi ini. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 2 | Saya merasa aplikasi ini rumit tanpa alasan yang jelas. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 3 | Saya merasa aplikasi ini mudah digunakan. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 4 | Saya rasa saya butuh bantuan orang teknis untuk bisa memakai aplikasi ini. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 5 | Saya merasa fitur-fitur aplikasi ini terpadu dengan baik. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 6 | Saya merasa terlalu banyak hal yang tidak konsisten dalam aplikasi ini. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 7 | Saya rasa kebanyakan orang akan cepat belajar memakai aplikasi ini. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 8 | Saya merasa aplikasi ini sangat merepotkan untuk dipakai. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 9 | Saya merasa sangat percaya diri saat memakai aplikasi ini. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 10 | Saya perlu belajar banyak hal sebelum bisa memakai aplikasi ini. | ☐ | ☐ | ☐ | ☐ | ☐ |

**Tabel 5.3** — Formulir SUS

### 5.2.1 Cara menghitung skor

1.  Butir ganjil (1, 3, 5, 7, 9): kontribusi = skor − 1.

2.  Butir genap (2, 4, 6, 8, 10): kontribusi = 5 − skor.

3.  Skor SUS = jumlah kontribusi × 2,5 (rentang 0–100).

4.  Laporkan rata-rata, median, dan rentang skor; target ditetapkan bersama koperasi mitra: \[Isi target\].

| **Responden** | **Peran** | **Jumlah kontribusi** | **Skor SUS** | **Komentar** |
|:---|:---|:---|:---|:---|
| R-01 | \[Isi\] | \[Isi saat uji\] | \[Isi saat uji\] |  |
| R-02 | \[Isi\] | \[Isi saat uji\] | \[Isi saat uji\] |  |
| R-03 | \[Isi\] | \[Isi saat uji\] | \[Isi saat uji\] |  |
| **Rata-rata / median** |  |  | \[Isi saat uji\] |  |

**Tabel 5.4** — Rekap skor SUS

# 6. Bagian V — Laporan Hasil Uji

## 6.1 Template Test Summary Report

| **Bagian** | **Isi** |
|:---|:---|
| **ID laporan** | JG-TSR-01 · merujuk JG-TP-01 |
| **Ringkasan** | Uji internal prototipe pada 15 Desember 2026, build lokal, mode simulasi dan mode cache dengan data satelit nyata. Uji akhir: \[Isi: build, periode\] |
| **Penyimpangan dari rencana** | 6 test case belum dapat dijalankan: TC-03, 05, 06 (ponsel); TC-14 (GEE); TC-18, 19 (kebun berlabel manusia) |
| **Penilaian cakupan** | \[Isi: % kebutuhan P0 yang tercakup test case\] |
| **Hasil** | Lihat Tabel 6.2 |
| **Evaluasi terhadap exit criteria** | Belum terpenuhi: test case Critical/Major belum 100%, serta ketepatan resmi model, FPR, dan waktu cek belum diukur |
| **Defect terbuka** | 0 defect terbuka dari uji internal — lihat Tabel 6.3 |
| **Rekomendasi** | ☐ Siap Demo Day ☐ Siap dengan catatan ☐ Belum siap |
| **Pengesahan** | Koordinator uji \[Isi Nama\] · Ketua tim \[Isi Nama\] · Tanggal \[Isi\] |

**Tabel 6.1** — Test Summary Report (ISO/IEC/IEEE 29119-3)

| **Kelompok** | **Jumlah** | **Pass** | **Fail** | **Blocked** | **Catatan** |
|:---|:---|:---|:---|:---|:---|
| Dual-Input + offline (TC-01–07, TC-30) | 8 | 5 | 0 | 3 | TC-03, 05, 06 menunggu ponsel |
| Sanitizer + Geo (TC-08–13, TC-31) | 7 | 7 | 0 | 0 |  |
| Integrasi AI (TC-14–17, TC-32–33) | 6 | 5 | 0 | 1 | TC-14 menunggu GEE |
| Lampu lalu lintas (TC-18–20, TC-28) | 4 | 2 | 0 | 2 | TC-18, 19 menunggu kebun berlabel |
| Ekspor + visual + mode (TC-21–24, TC-26–27) | 6 | 6 | 0 | 0 |  |
| Keamanan, privasi & persetujuan (SEC-01–08, TC-25, TC-29) | 10 | 10 | 0 | 0 |  |
| Model AI (Model Card, hold-out) | — | \[Isi saat uji\] | \[Isi saat uji\] | — | OA ≥ 85%? |
| Operasional (OPS-01/02) + SUS | — | \[Isi saat uji\] | \[Isi saat uji\] | — | Median ≤ 5 menit? |

**Tabel 6.2** — Rekap hasil uji per kelompok (uji internal 15 Desember 2026: 35 Pass, 0 Fail, 6 Blocked dari 41)

*Uji internal memakai data SINTETIS dan hasil AI simulasi, kecuali TC-16, TC-24, dan TC-27 yang memakai model pra-rilis dan data satelit nyata. Rekap ini membuktikan fungsi aplikasi, bukan akurasi model. Perintah: `npm run uji:penerimaan`, `npm test`, dan `pytest`. Ulangi semua test case pada uji akhir 31 Desember 2026.*

## 6.2 Template Defect Summary Log

| **Defect ID** | **Tanggal** | **TC ID** | **Deskripsi** | **Severity** | **Prioritas** | **Status** | **PIC** | **Tgl tutup** |
|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| DEF-001 | 15 Des 2026 | V6-K17 | Model dimuat tanpa verifikasi bila MODEL_SHA256 kosong | Major | \[Isi\] | Verified | \[Isi Nama\] | 15 Des 2026 |
| DEF-002 | 15 Des 2026 | V9-02 | Backoff sinkron offline belum ada | Major | \[Isi\] | Verified | \[Isi Nama\] | 15 Des 2026 |
| DEF-003 | 15 Des 2026 | V6-K04 | Ambang WALK dan 4 ha ditulis langsung di halaman lapangan | Major | \[Isi\] | Verified | \[Isi Nama\] | 15 Des 2026 |
| DEF-004 | 15 Des 2026 | V6-K09 | Run yang gagal tidak tampil di dashboard | Major | \[Isi\] | Verified | \[Isi Nama\] | 15 Des 2026 |
| DEF-005 | 15 Des 2026 | TC-07 | Satu item antrean yang salah menahan item lain | Major | \[Isi\] | Verified | \[Isi Nama\] | 15 Des 2026 |
| DEF-006 | 15 Des 2026 | TC-22 | Daftar kebun di PDF terpotong pada lot besar | Major | \[Isi\] | Verified | \[Isi Nama\] | 15 Des 2026 |
| DEF-007 | 15 Des 2026 | TC-29 | Satu PIN salah setelah masa kunci langsung mengunci akun lagi | Minor | \[Isi\] | Verified | \[Isi Nama\] | 15 Des 2026 |

**Tabel 6.3** — Defect Summary Log
