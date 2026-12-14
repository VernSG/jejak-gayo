**JEJAK GAYO**

Aceh FoodTech–Deeptech Hackathon POLIVEN 2026 · Bidang Pangan · Sub-Tema Ketertelusuran dan Rantai Pasok

**Arsitektur Solusi, ADR, SBOM, dan Bill of Materials**

*Luaran Wajib \#2 · Deskripsi arsitektur model C4 (Level 1–3), Architecture Decision Records, Software Bill of Materials, dan BoM purwarupa*

Kendali Dokumen (Document Control)

| **Atribut** | **Isi** |
|:---|:---|
| **ID Dokumen** | JG-POLIVEN26-ARC-04 |
| **Judul** | Arsitektur Solusi, ADR, SBOM, dan Bill of Materials |
| **Versi** | v1.1 |
| **Tanggal** | 15 Desember 2026 |
| **Status** | Draft — siap ditinjau |
| **Standar acuan** | ISO/IEC/IEEE 42010:2022 (deskripsi arsitektur) · C4 Model · arc42 · ADR (Nygard) · NTIA SBOM Minimum Elements + SPDX · format BoM/RAB POLIVEN–LPDP |
| **Penulis** | \[Isi Nama Penulis\] — \[Isi Peran\] |
| **Pemeriksa** | \[Isi Nama Pemeriksa\] — \[Isi Peran\] |
| **Disetujui** | \[Isi Nama Ketua Tim/Dosen Pembina\] |
| **Klasifikasi** | Internal tim dan panitia POLIVEN |
| **Dokumen terkait** | File 03 (Spesifikasi PoC), File 05 (Pengujian), File 06 (Biaya & Risiko), File 09 (PRD); sitasi mengikuti File 02 |

Riwayat Revisi (Revision History)

| **Versi** | **Tanggal** | **Deskripsi perubahan** | **Penulis** |
|:---|:---|:---|:---|
| v0.1 | 15 Des 2026 | Draf awal dalam dokumen gabungan paket luaran | \[Isi Nama\] |
| v0.2 | 15 Des 2026 | Dipecah menjadi file tersendiri | \[Isi Nama\] |
| v1.0 | 15 Des 2026 | Pandangan C4 L1–L3, view runtime & deployment, 6 ADR formal, SBOM NTIA/SPDX, BoM format pengadaan | \[Isi Nama\] |
| v1.1 | 15 Des 2026 | Keputusan lampu tunggal di Next.js, catatan pembaruan diagram C4, ADR-007..019, SBOM v1.1 (hapus leaflet-draw; tambah bcryptjs, lucide-react, tsx, dataset Sentinel-2 & Cloud Score+), catatan job in-process | Tim JEJAK GAYO |

Daftar Isi

1\. Pendahuluan 3

1.1 Tujuan dan ruang lingkup 3

1.2 Pemangku kepentingan dan perhatian 3

1.3 Sudut pandang arsitektur 3

1.4 Tujuan mutu (quality goals) 4

2\. Batasan dan Konteks 5

2.1 Batasan 5

2.2 Konteks bisnis 5

3\. Pandangan Arsitektur Model C4 6

3.1 Level 1 — System Context 6

3.2 Level 2 — Container 6

3.3 Level 3 — Component 8

3.4 Pandangan runtime: cek satu lot 9

3.5 Pandangan deployment dan keamanan 10

4\. Architecture Decision Records 11

4.1 ADR-001 — SQLite native dengan better-sqlite3, tanpa ORM 11

4.2 ADR-002 — Validasi spasial dengan Turf.js di Next.js API 11

4.3 ADR-003 — Microservice AI terpisah dengan Python FastAPI 11

4.4 ADR-004 — Transfer learning AlphaEarth + FDP Coffee, klasifikasi XGBoost (pembanding Random Forest) 12

4.5 ADR-005 — Offline-first dengan antrean IndexedDB dan kunci idempotensi 12

4.6 ADR-006 — Mode cache dan mock untuk Demo Day 13

5\. Software Bill of Materials (SBOM) 14

5.1 Elemen minimum dan format 14

5.2 Daftar komponen 15

5.3 Cuplikan format SPDX 17

5.4 Prosedur pembaruan SBOM 17

6\. Bill of Materials Purwarupa 18

# 1. Pendahuluan

## 1.1 Tujuan dan ruang lingkup

Dokumen ini mendeskripsikan arsitektur JEJAK GAYO sesuai kerangka ISO/IEC/IEEE 42010:2022: pemangku kepentingan dan perhatiannya, sudut pandang (viewpoint) yang dipakai, serta pandangan (view) arsitektur yang menjawab perhatian tersebut. Pandangan disajikan dengan model C4 (Context, Container, Component), keputusan penting dicatat sebagai Architecture Decision Record (ADR), dan seluruh komponen perangkat lunak didaftar dalam Software Bill of Materials (SBOM).

## 1.2 Pemangku kepentingan dan perhatian

| **Pemangku kepentingan** | **Perhatian utama** | **Dijawab oleh** |
|:---|:---|:---|
| Pengurus koperasi | Hasil cek cepat dan mudah dipahami; bukti milik koperasi; tidak mengganti pembukuan | C4 L1, ADR-003, ADR-006 |
| Petugas lapangan | Pencatatan tetap jalan saat sinyal lemah; tidak ada data hilang | C4 L2, ADR-005 |
| Petani anggota | Kerahasiaan identitas dan lokasi kebun; hak mencabut persetujuan | Bab 3.5, ADR-003 |
| Juri dan panitia POLIVEN | Kelayakan teknis, kebaruan AI, kepatuhan keselamatan/regulasi, BoM ≤ pagu | Bab 3–6 |
| Tim pengembang | Dapat dibangun dalam 3 hari, mudah diuji, sedikit dependensi | ADR-001, ADR-002, SBOM |
| Pembeli/eksportir UE | Format lokasi kebun sesuai EUDR (≥ 6 desimal) \[1\] | C4 L3 Evidence Generator |

**Tabel 1.1** — Pemangku kepentingan dan perhatian arsitektur

## 1.3 Sudut pandang arsitektur

| **Viewpoint** | **Model** | **Perhatian yang dijawab** |
|:---|:---|:---|
| Konteks | C4 Level 1 (System Context) | Batas sistem, pengguna, sistem eksternal |
| Kontainer | C4 Level 2 (Container) | Pemisahan layanan, teknologi, protokol, lokasi data |
| Komponen | C4 Level 3 (Component) | Tanggung jawab modul di dalam API Server dan AI Service |
| Runtime | Diagram urutan (sequence) | Alur cek lot, batching, fallback GEE |
| Deployment | Tabel penempatan | Lingkungan Demo Day dan pilot |
| Keputusan | ADR | Alasan dan konsekuensi pilihan teknologi |

**Tabel 1.2** — Viewpoint yang dipakai

## 1.4 Tujuan mutu (quality goals)

| **Prioritas** | **Atribut mutu (ISO/IEC 25010)** | **Skenario terukur** |
|:---|:---|:---|
| 1 | Kesesuaian fungsional | Kebun kopi berpelindung lama tidak dicap Merah; Hijau mustahil tanpa hasil AI valid |
| 2 | Keandalan (offline) | 0 entri lapangan hilang saat jaringan putus–sambung |
| 3 | Keamanan & privasi | Identitas petani tidak pernah dikirim ke AI Service; akses dibatasi per koperasi |
| 4 | Efisiensi kinerja | Cek satu anggota selesai ≤ 5 menit (target desain) |
| 5 | Kemudahan pemeliharaan | Tanpa ORM, dua layanan, aturan dan ambang di satu file konfigurasi |

**Tabel 1.3** — Tujuan mutu prioritas (arc42 §1.2)

# 2. Batasan dan Konteks

## 2.1 Batasan

| **ID** | **Batasan** | **Sumber** |
|:---|:---|:---|
| C-01 | Lokasi kebun: titik untuk \<4 ha, poligon untuk ≥4 ha; koordinat ≥ 6 desimal | EUDR \[1\]; margin aman tim |
| C-02 | Acuan waktu deforestasi 31 Desember 2020 | EUDR \[1\] |
| C-03 | Dana purwarupa maksimal Rp5.000.000 untuk bahan habis pakai/komponen | Buku Panduan POLIVEN |
| C-04 | Waktu pembangunan 3 hari hackathon (29–31 Des 2026) | Buku Panduan POLIVEN |
| C-05 | Hanya data dan pustaka terbuka; tanpa citra komersial berbayar | Keputusan tim |
| C-06 | Tech stack dikunci: Next.js tanpa ORM, SQLite native, Turf.js, FastAPI, GEE, XGBoost vs Random Forest; keputusan lampu hanya di Next.js (`merge.ts`), `rules.ts` tunggal, job in-process | Keputusan tim (ADR-001–019) |

**Tabel 2.1** — Batasan teknis dan organisasi

## 2.2 Konteks bisnis

Koperasi menyetor data lokasi kebun anggota kepada eksportir yang memasok pasar Uni Eropa. JEJAK GAYO berada di sisi koperasi sebagai pemeriksa pra-ekspor: sistem tidak menggantikan pembukuan koperasi dan tidak mengirim data langsung ke sistem informasi UE. Solusi lain di pasar berbasis platform pencatatan transaksi \[8\], digitalisasi bersama eksportir \[14\], ekosistem sertifikasi \[15\], atau alat pemeriksa untuk pengguna teknis \[16\].

# 3. Pandangan Arsitektur Model C4

## 3.1 Level 1 — System Context

<img src="media/e5e15b8b5bfe3994d658503a6850123fb396c737.png" title="C4 Level 1: konteks sistem JEJAK GAYO" style="width:4.03125in;height:3.70833in" alt="C4 Level 1: konteks sistem JEJAK GAYO" />

**Gambar 3.1** — C4 Level 1: konteks sistem JEJAK GAYO

Dua pengguna langsung (pengurus dan petugas lapangan) berinteraksi dengan JEJAK GAYO melalui browser. Petani anggota tidak memakai aplikasi, tetapi persetujuannya menentukan apakah data kebunnya boleh diproses. Dua sistem eksternal dipakai: Google Earth Engine untuk data satelit AlphaEarth \[12\] dan peta kemungkinan kopi \[13\], serta OpenStreetMap untuk peta dasar. Paket bukti dikirim pengurus ke eksportir di luar sistem.

## 3.2 Level 2 — Container

<img src="media/9126dc4c3df41a9b1b1e2ae42f5f036ef4b07445.png" title="C4 Level 2: kontainer JEJAK GAYO" style="width:6.5in;height:2.4375in" alt="C4 Level 2: kontainer JEJAK GAYO" />

**Gambar 3.2** — C4 Level 2: kontainer JEJAK GAYO

| **Kontainer** | **Teknologi** | **Tanggung jawab** | **Data yang dipegang** |
|:---|:---|:---|:---|
| Web App | Next.js App Router, React, Leaflet, idb | UI dashboard, input, peta, panel detail, ekspor; antrean offline | Antrean IndexedDB di perangkat |
| API Server | Next.js API Routes (Node.js), zod, Turf.js, pdfkit | Autentikasi sesi, validasi, sanitasi geospasial, orkestrasi cek, ekspor bukti | Tidak ada (stateless) |
| Database | SQLite via better-sqlite3 (WAL) | Penyimpanan relasional tanpa ORM | Koperasi, petani, kebun, lot, hasil cek, audit |
| Evidence Store | File system (EVIDENCE_DIR) | Menyimpan paket bukti dan hash-nya | GeoJSON, PDF |
| AI Service | Python FastAPI, earthengine-api, XGBoost | Ekstraksi fitur satelit netral tahun, inferensi kelas & probabilitas (tanpa keputusan lampu) | Tidak menyimpan identitas |
| Feature Cache | File JSON + PNG | Cadangan saat GEE lambat; dasar mode demo | Fitur per geometri, thumbnail |

**Tabel 3.1** — Daftar kontainer

## 3.3 Level 3 — Component

<img src="media/34af09da8b576b85c8583e54d7c2cde49ed7a722.png" title="C4 Level 3: komponen API Server (Next.js)" style="width:9.91667in;height:2.13542in" alt="C4 Level 3: komponen API Server (Next.js)" />

<figure>
<img src="media/b68f5ee485d37206423a29faaf871336efefb60a.png" title="C4 Level 3: komponen AI Service (FastAPI)" style="width:9.91667in;height:2.48958in" alt="C4 Level 3: komponen AI Service (FastAPI)" />
<figcaption><p><strong>Gambar 3.3</strong> — C4 Level 3: komponen API Server (Next.js)</p></figcaption>
</figure>

*Catatan v1.1: Diagram gambar C4 L2/L3 (Gambar 3.2–3.4) belum dirender ulang; **diagram perlu diperbarui** pada versi grafis berikutnya untuk memindahkan Decision Rules dari AI Service ke Next.js Decision Merger.*

| **Kontainer** | **Komponen** | **Tanggung jawab** | **Lokasi kode** |
|:---|:---|:---|:---|
| API Server | Route Handlers | Menerima permintaan HTTP dan memanggil modul lain | web/app/api/\*\*/route.ts |
| API Server | Session & Access Guard | Cookie httpOnly; memastikan cooperative_id cocok | web/lib/auth/session.ts |
| API Server | Schema Validator | Validasi badan permintaan; 422 bila gagal | web/lib/validation/schemas.ts |
| API Server | Auto-Sanitizer | Aturan Turf.js; kode GEOM\_\* | web/lib/sanitizer/ |
| API Server | AI Client | Batching, timeout, mode live/cache/mock | web/lib/ai/client.ts |
| API Server | Decision Merger | Menggabungkan sanitasi + AI; teks saran Bahasa Indonesia | web/lib/decision/merge.ts |
| API Server | Evidence Generator | GeoJSON RFC 7946 (6 desimal), PDF, SHA-256 | web/lib/export/ |
| API Server | Query Modules | Pernyataan SQL terparameterisasi | web/lib/db/queries/ |
| AI Service | Endpoints + Key Guard | /v1/verify, /v1/warmup, /health; verifikasi X-Internal-Key | ai-service/app/main.py, security.py |
| AI Service | GEE Client | Autentikasi Service Account; reduceRegions per batch | ai-service/app/gee_client.py |
| AI Service | Feature Builder | E2020, E2025, ΔE, cosine, Euclidean, probabilitas kopi | ai-service/app/features.py |
| AI Service | Model Loader | Memuat xgboost_gayo.pkl setelah cek SHA-256 | ai-service/app/model.py |
| AI Service | Decision Rules | Ambang keyakinan 0,80 dan ambang perubahan | ai-service/app/decision.py |
| AI Service | Cache & Mock | Cadangan saat GEE timeout; fixture demo | ai-service/app/cache.py, mock.py |

**Tabel 3.2** — Tanggung jawab komponen

## 3.4 Pandangan runtime: cek satu lot

<img src="media/3333beaec1287283b91be2bd00bd097f112d4503.png" title="Diagram urutan proses cek lot" style="width:6.5in;height:3.625in" alt="Diagram urutan proses cek lot" />

**Gambar 3.5** — Diagram urutan proses cek lot

Proses cek berjalan asinkron: API Server langsung menjawab 202 dengan run_id, lalu Web App menanyakan status setiap 2 detik. Kebun yang gagal sanitasi tidak dikirim ke AI Service. Bila Google Earth Engine tidak merespons, AI Service membaca cache; bila cache kosong, kebun ditandai Kuning AI_UNAVAILABLE.

## 3.5 Pandangan deployment dan keamanan

| **Lingkungan** | **Node** | **Kontainer** | **Catatan** |
|:---|:---|:---|:---|
| Pengembangan | Laptop tim | Semua | AI_MODE=mock bila tanpa akses GEE |
| Demo Day | VPS 2 vCPU/4 GB + laptop cadangan | Semua dalam satu host | HTTPS wajib untuk ambil GPS; cache demo di flashdisk |
| Pilot TKT 6 | VPS per koperasi mitra | Semua; cadangan harian terenkripsi | Kunci GEE hanya di AI Service |

**Tabel 3.3** — Penempatan per lingkungan

- Batas kepercayaan: browser → API Server (cookie sesi); API Server → AI Service (X-Internal-Key, jaringan internal); AI Service → GEE (Service Account).

- Data pribadi (nama, kode anggota) hanya ada di SQLite pada API Server; AI Service hanya menerima plot_id acak dan geometri.

- Log membulatkan koordinat ke 3 desimal; .env dan secrets/ tidak pernah masuk repositori.

# 4. Architecture Decision Records

Setiap ADR memakai format Konteks–Keputusan–Alasan–Konsekuensi. Status "Diterima" berarti keputusan dikunci untuk MVP Demo Day dan hanya dapat diubah melalui ADR baru.

## 4.1 ADR-001 — SQLite native dengan better-sqlite3, tanpa ORM

| **Unsur** | **Isi** |
|:---|:---|
| **Status** | Diterima · 20 Des 2026 (bootcamp) |
| **Konteks** | MVP harus dibangun dalam 3 hari, berjalan di satu VPS atau laptop, dan datanya kecil (satu koperasi, ratusan kebun). Tim perlu kendali penuh atas query spasial sederhana dan migrasi. |
| **Keputusan** | Memakai SQLite (mode WAL) diakses langsung lewat better-sqlite3 dengan pernyataan terparameterisasi; migrasi berupa file .sql bernomor. Tidak memakai ORM. |
| **Alasan** | Tanpa server basis data terpisah; driver sinkron cepat dan sederhana; SQL terlihat jelas untuk audit keamanan; satu file mudah dicadangkan. |
| **Alternatif** | PostgreSQL + PostGIS (lebih kuat untuk spasial, tetapi menambah layanan dan waktu setup); ORM Prisma/Drizzle (menyembunyikan SQL, menambah langkah build). |
| **Konsekuensi (+)** | Setup cepat, dependensi sedikit, mudah diuji. |
| **Konsekuensi (−)** | Konkurensi tulis terbatas; perhitungan spasial dilakukan di aplikasi (ADR-002). Migrasi ke PostgreSQL dicatat sebagai opsi pasca-pilot. |

**Tabel 4.1** — ADR-001: SQLite native dengan better-sqlite3, tanpa ORM

## 4.2 ADR-002 — Validasi spasial dengan Turf.js di Next.js API

| **Unsur** | **Isi** |
|:---|:---|
| **Status** | Diterima · 20 Des 2026 |
| **Konteks** | Kesalahan data (tumpang tindih, lat/lon tertukar, luas tidak wajar) harus ditangkap sebelum analisis satelit dan diberi pesan yang jelas. |
| **Keputusan** | Aturan sanitasi ditulis sebagai fungsi murni TypeScript memakai Turf.js (booleanIntersects, intersect, area, distance, booleanPointInPolygon, kinks) di API Server. |
| **Alasan** | Satu bahasa dengan API; fungsi murni mudah diuji unit; tidak memerlukan PostGIS (ADR-001); perhitungan geodesik cukup untuk skala kebun. |
| **Alternatif** | Shapely di AI Service (menambah lalu lintas data pribadi ke layanan AI); PostGIS (ditolak di ADR-001). |
| **Konsekuensi (+)** | Galat terstruktur GEOM\_\* langsung tersedia untuk UI; AI Service tetap bebas identitas. |
| **Konsekuensi (−)** | Pengecekan overlap berpasangan perlu indeks bbox agar tidak lambat pada lot besar. |

**Tabel 4.2** — ADR-002: Validasi spasial dengan Turf.js di Next.js API

## 4.3 ADR-003 — Microservice AI terpisah dengan Python FastAPI

| **Unsur** | **Isi** |
|:---|:---|
| **Status** | Diterima · 20 Des 2026 |
| **Konteks** | Ekosistem Google Earth Engine dan XGBoost paling matang di Python, sedangkan UI dan API dibangun dengan Next.js. Data pribadi petani tidak boleh keluar dari API Server. |
| **Keputusan** | AI dijalankan sebagai layanan FastAPI terpisah yang hanya dipanggil server Next.js dengan X-Internal-Key; payload hanya plot_id acak dan geometri. |
| **Alasan** | Memisahkan beban komputasi dan dependensi ML; batas privasi jelas; layanan dapat diganti mode cache/mock saat demo. |
| **Alternatif** | Menjalankan Python dari Node (child process): rapuh dan sulit diuji; memanggil GEE dari browser: membocorkan kredensial. |
| **Konsekuensi (+)** | Batas tanggung jawab dan privasi jelas; dapat diskalakan terpisah. |
| **Konsekuensi (−)** | Dua layanan harus dijalankan dan dipantau; perlu kontrak API yang stabil (File 03 Bab 5). |

**Tabel 4.3** — ADR-003: Microservice AI terpisah dengan Python FastAPI

## 4.4 ADR-004 — Transfer learning AlphaEarth + FDP Coffee, klasifikasi XGBoost (pembanding Random Forest)

| **Unsur** | **Isi** |
|:---|:---|
| **Status** | Diterima · 20 Des 2026 |
| **Konteks** | Peta hutan global sering keliru membaca kebun kopi berpelindung sebagai hutan \[9\], dan kelayakannya sebagai acuan EUDR terbatas \[5\]. Tim tidak punya waktu dan data untuk melatih model citra dari nol, dan wilayah Gayo sering berawan. |
| **Keputusan** | Memakai embedding satelit AlphaEarth 2020 dan 2025 (64 dimensi, 10 m, multi-sensor) \[12\] dan probabilitas kopi Forest Data Partnership \[13\] sebagai fitur; menambah fitur perubahan ΔE, cosine similarity, dan Euclidean distance; melatih XGBoost 4 kelas pada sampel berlabel Aceh Tengah dan Bener Meriah, dibandingkan Random Forest, dan diuji dengan Spatial Cross-Validation. |
| **Alasan** | Foundation model memberi fitur kaya tanpa pelatihan berat; multi-sensor membantu wilayah berawan; XGBoost kuat untuk data tabular berukuran kecil dan menerima nilai hilang; pembanding Random Forest dan peta global/Whisp \[16\] membuat klaim keunggulan dapat diuji. |
| **Alternatif** | Memakai peta hutan global apa adanya (masalah salah tanda \[9\]); CNN pada citra mentah (butuh data dan GPU); ambang probabilitas kopi saja (dijadikan baseline EXP-001). |
| **Konsekuensi (+)** | Model ringan, inferensi cepat, dapat dijelaskan per fitur; kebaruan lokal yang terukur. |
| **Konsekuensi (−)** | Bergantung pada ketersediaan dataset di GEE dan syarat pakainya; label awal dari interpretasi visual sehingga validasi lapangan wajib di fase pilot \[6\]. |

**Tabel 4.4** — ADR-004: Transfer learning AlphaEarth + FDP Coffee, klasifikasi XGBoost (pembanding Random Forest)

## 4.5 ADR-005 — Offline-first dengan antrean IndexedDB dan kunci idempotensi

| **Unsur** | **Isi** |
|:---|:---|
| **Status** | Diterima · 20 Des 2026 |
| **Konteks** | Sinyal di kebun Gayo sering lemah; petugas tidak boleh kehilangan data. |
| **Keputusan** | Entri lapangan disimpan dulu di IndexedDB dengan client_uuid, lalu dikirim ke /api/sync; server menolak duplikat dengan UNIQUE(client_uuid). |
| **Alasan** | IndexedDB berkapasitas lebih besar dan transaksional dibanding LocalStorage; idempotensi membuat pengiriman ulang aman. |
| **Konsekuensi** | (+) 0 data hilang; (−) pemeriksaan AI tetap memerlukan koneksi server. |

**Tabel 4.5** — ADR-005: Offline-first dengan antrean IndexedDB dan kunci idempotensi

## 4.6 ADR-006 — Mode cache dan mock untuk Demo Day

| **Unsur** | **Isi** |
|:---|:---|
| **Status** | Diterima · 20 Des 2026 |
| **Konteks** | Jaringan panggung dan kuota GEE tidak dapat dijamin. |
| **Keputusan** | AI_MODE = live \| cache \| mock; hasil live selalu disimpan ke cache; UI wajib menampilkan label "MODE DEMO — DATA TERSIMPAN" bila bukan live. |
| **Konsekuensi** | (+) demo tetap berjalan; (−) perlu disiplin warmup cache dan transparansi label. |

**Tabel 4.6** — ADR-006: Mode cache dan mock untuk Demo Day

# 5. Software Bill of Materials (SBOM)

## 5.1 Elemen minimum dan format

SBOM disusun mengikuti elemen data minimum NTIA (supplier, nama komponen, versi, pengenal unik lain, hubungan dependensi, penulis data SBOM, stempel waktu) dan diekspor dalam format SPDX. Versi diambil dari package-lock.json dan requirements.txt yang dikunci; hash SHA-256 diisi otomatis saat build.

| **Elemen NTIA** | **Nilai** |
|:---|:---|
| **Author of SBOM Data** | \[Isi Nama\] — Tim \[Isi Nama Tim\] |
| **Timestamp** | \[Diisi saat build, ISO-8601 UTC\] |
| **Format** | SPDX 2.3 (JSON dan tag-value) |
| **Cakupan** | web/ (npm), ai-service/ (PyPI), dataset dan layanan eksternal |
| **Dependensi tingkat atas** | Didaftar di Tabel 5.2; dependensi transitif ada di file SPDX hasil build |

**Tabel 5.1** — Metadata dokumen SBOM

## 5.2 Daftar komponen

| **Supplier** | **Component Name** | **Version** | **Unique ID (PURL)** | **SHA-256** | **Dependency Relationship** | **SPDX License ID** |
|:---|:---|:---|:---|:---|:---|:---|
| Vercel | next | \[Diisi dari lockfile\] | pkg:npm/next | \[Diisi saat build\] | web DEPENDS_ON | MIT |
| Meta / komunitas | react, react-dom | \[Diisi dari lockfile\] | pkg:npm/react | \[Diisi saat build\] | web DEPENDS_ON | MIT |
| WiseLibs | better-sqlite3 | \[Diisi dari lockfile\] | pkg:npm/better-sqlite3 | \[Diisi saat build\] | web DEPENDS_ON | MIT |
| SQLite Consortium | SQLite (tertanam di better-sqlite3) | \[Diisi dari lockfile\] | pkg:generic/sqlite | \[Diisi saat build\] | better-sqlite3 CONTAINS | blessing |
| Turfjs | @turf/turf | \[Diisi dari lockfile\] | pkg:npm/%40turf/turf | \[Diisi saat build\] | web DEPENDS_ON | MIT |
| geojson-rbush | geojson-rbush | \[Diisi dari lockfile\] | pkg:npm/geojson-rbush | \[Diisi saat build\] | web DEPENDS_ON | MIT |
| Leaflet | leaflet | \[Diisi dari lockfile\] | pkg:npm/leaflet | \[Diisi saat build\] | web DEPENDS_ON | BSD-2-Clause |
| Dustin Diaz / komunitas | bcryptjs | \[Diisi dari lockfile\] | pkg:npm/bcryptjs | \[Diisi saat build\] | web DEPENDS_ON | MIT |
| Lucide contributors | lucide-react | \[Diisi dari lockfile\] | pkg:npm/lucide-react | \[Diisi saat build\] | web DEPENDS_ON | ISC |
| Jake Archibald | idb | \[Diisi dari lockfile\] | pkg:npm/idb | \[Diisi saat build\] | web DEPENDS_ON | ISC |
| Matt Holt | papaparse | \[Diisi dari lockfile\] | pkg:npm/papaparse | \[Diisi saat build\] | web DEPENDS_ON | MIT |
| Devon Govett | pdfkit | \[Diisi dari lockfile\] | pkg:npm/pdfkit | \[Diisi saat build\] | web DEPENDS_ON | MIT |
| Colin McDonnell | zod | \[Diisi dari lockfile\] | pkg:npm/zod | \[Diisi saat build\] | web DEPENDS_ON | MIT |
| Microsoft | typescript | \[Diisi dari lockfile\] | pkg:npm/typescript | \[Diisi saat build\] | web DEV_DEPENDENCY_OF | Apache-2.0 |
| Vitest | vitest | \[Diisi dari lockfile\] | pkg:npm/vitest | \[Diisi saat build\] | web DEV_DEPENDENCY_OF | MIT |
| Sebastián Ramírez | fastapi | \[Diisi dari lockfile\] | pkg:pypi/fastapi | \[Diisi saat build\] | ai-service DEPENDS_ON | MIT |
| Encode | uvicorn | \[Diisi dari lockfile\] | pkg:pypi/uvicorn | \[Diisi saat build\] | ai-service DEPENDS_ON | BSD-3-Clause |
| Pydantic | pydantic, pydantic-settings | \[Diisi dari lockfile\] | pkg:pypi/pydantic | \[Diisi saat build\] | ai-service DEPENDS_ON | MIT |
| Google | earthengine-api | \[Diisi dari lockfile\] | pkg:pypi/earthengine-api | \[Diisi saat build\] | ai-service DEPENDS_ON | Apache-2.0 |
| XGBoost contributors | xgboost | \[Diisi dari lockfile\] | pkg:pypi/xgboost | \[Diisi saat build\] | ai-service DEPENDS_ON | Apache-2.0 |
| scikit-learn developers | scikit-learn | \[Diisi dari lockfile\] | pkg:pypi/scikit-learn | \[Diisi saat build\] | ai-service DEPENDS_ON | BSD-3-Clause |
| NumPy developers | numpy | \[Diisi dari lockfile\] | pkg:pypi/numpy | \[Diisi saat build\] | ai-service DEPENDS_ON | BSD-3-Clause |
| pandas developers | pandas | \[Diisi dari lockfile\] | pkg:pypi/pandas | \[Diisi saat build\] | ai-service DEPENDS_ON | BSD-3-Clause |
| joblib developers | joblib | \[Diisi dari lockfile\] | pkg:pypi/joblib | \[Diisi saat build\] | ai-service DEPENDS_ON | BSD-3-Clause |
| Pillow contributors | pillow | \[Diisi dari lockfile\] | pkg:pypi/pillow | \[Diisi saat build\] | ai-service DEPENDS_ON | MIT-CMU |
| PSF | requests | \[Diisi dari lockfile\] | pkg:pypi/requests | \[Diisi saat build\] | ai-service DEPENDS_ON | Apache-2.0 |
| YAML community | pyyaml | \[Diisi dari lockfile\] | pkg:pypi/pyyaml | \[Diisi saat build\] | ai-service DEPENDS_ON | MIT |
| FAO Open Foris | openforis-whisp \[16\] | \[Diisi dari lockfile\] | pkg:pypi/openforis-whisp | \[Diisi saat build\] | training DEPENDS_ON (benchmark) | NOASSERTION — cek PyPI |
| Google | AlphaEarth Satellite Embedding \[12\] | \[Diisi dari lockfile\] | GOOGLE/SATELLITE_EMBEDDING/V1/ANNUAL | \[Diisi saat build\] | ai-service DATA_FILE_OF | NOASSERTION — cek syarat \[12\] |
| Forest Data Partnership | Coffee Probability Model 2026a \[13\] | \[Diisi dari lockfile\] | projects/forestdatapartnership/…/coffee | \[Diisi saat build\] | ai-service DATA_FILE_OF | NOASSERTION — cek syarat \[13\] |
| Copernicus / ESA | Sentinel-2 SR Harmonized \[19\] | \[Diisi dari lockfile\] | COPERNICUS/S2_SR_HARMONIZED | \[Diisi saat build\] | ai-service DATA_FILE_OF | Terbuka Copernicus |
| Google | Cloud Score+ S2 Harmonized \[20\] | \[Diisi dari lockfile\] | GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED | \[Diisi saat build\] | ai-service DATA_FILE_OF | Apache-2.0 |
| OpenStreetMap contributors | OSM tiles (data) | \[Diisi dari lockfile\] | https://tile.openstreetmap.org | \[Diisi saat build\] | web USES (runtime) | ODbL-1.0 (atribusi wajib) |
| Tim \[Isi Nama Tim\] | xgboost_gayo.pkl (artefak model) | \[Isi versi model\] | pkg:generic/jejak-gayo/xgboost_gayo | \[Diisi saat build\] | ai-service DATA_FILE_OF | \[Isi lisensi tim\] |

**Tabel 5.2** — SBOM komponen tingkat atas (NTIA Minimum Elements + SPDX License ID)

## 5.3 Cuplikan format SPDX

<table style="width:65%;">
<caption><p><strong>Kode 5.1</strong> — Contoh entri SPDX 2.3 (tag-value)</p></caption>
<colgroup>
<col style="width: 65%" />
</colgroup>
<tbody>
<tr>
<td><p>SPDXVersion: SPDX-2.3</p>
<p>DataLicense: CC0-1.0</p>
<p>SPDXID: SPDXRef-DOCUMENT</p>
<p>DocumentName: jejak-gayo-sbom</p>
<p>DocumentNamespace: https://[isi-domain-tim]/spdx/jejak-gayo-[timestamp]</p>
<p>Creator: Person: [Isi Nama]</p>
<p>Created: [Diisi saat build]</p>
<p>PackageName: better-sqlite3</p>
<p>SPDXID: SPDXRef-npm-better-sqlite3</p>
<p>PackageVersion: [Diisi dari lockfile]</p>
<p>PackageSupplier: Organization: WiseLibs</p>
<p>PackageDownloadLocation: https://registry.npmjs.org/better-sqlite3</p>
<p>PackageChecksum: SHA256: [Diisi saat build]</p>
<p>PackageLicenseConcluded: MIT</p>
<p>PackageLicenseDeclared: MIT</p>
<p>ExternalRef: PACKAGE-MANAGER purl pkg:npm/better-sqlite3@[versi]</p>
<p>Relationship: SPDXRef-web DEPENDS_ON SPDXRef-npm-better-sqlite3</p></td>
</tr>
</tbody>
</table>

## 5.4 Prosedur pembaruan SBOM

1.  Kunci versi: npm ci (memakai package-lock.json) dan pip install -r requirements.txt dengan versi tersemat.

2.  Hasilkan SBOM SPDX dari kedua direktori dengan alat pembuat SBOM pilihan tim; simpan sebagai sbom/jejak-gayo.spdx.json.

3.  Hitung SHA-256 artefak model dan isi MODEL_SHA256 di .env AI Service.

4.  Periksa kolom lisensi NOASSERTION sebelum pilot berbayar (risiko T-05 di File 06).

5.  Perbarui SBOM setiap kali dependensi atau model berubah; catat di Riwayat Revisi.

# 6. Bill of Materials Purwarupa

Format mengikuti tabel rencana anggaran pengadaan bahan habis pakai dan komponen. Pagu dukungan purwarupa maksimal **Rp5.000.000 per tim** dan BoM wajib disetujui panitia sebelum dana dicairkan. Kolom harga diisi dari kuotasi pemasok; dokumen ini tidak memuat angka perkiraan.

| **No** | **Kategori** | **Uraian bahan habis pakai / komponen** | **Spesifikasi teknis** | **Volume** | **Satuan** | **Harga satuan (Rp)** | **Total (Rp)** | **Justifikasi teknis** |
|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| 1 | Bahan habis pakai — layanan data | Paket data internet tim | Kuota seluler 4G untuk bootcamp, hackathon, uji lapangan | \[Isi\] | paket | \[Isi kuotasi\] | \[Isi kuotasi\] | Akses GEE dan sinkronisasi data saat pengembangan dan demo |
| 2 | Bahan habis pakai — layanan komputasi | Sewa server demo (VPS) atau kredit cloud | 2 vCPU, 4 GB RAM, ≥ 40 GB SSD, Ubuntu LTS, 1 bulan | 1 | bulan | \[Isi kuotasi\] | \[Isi kuotasi\] | Menjalankan Next.js + FastAPI saat Demo Day (C4 L2) |
| 3 | Bahan habis pakai — layanan | Nama domain | Domain .id/.com, 1 tahun; sertifikat TLS Let's Encrypt (tanpa biaya) | 1 | tahun | \[Isi kuotasi\] | \[Isi kuotasi\] | HTTPS wajib agar browser mengizinkan ambil lokasi GPS |
| 4 | Komponen | Penerima GNSS Bluetooth | Dukung NMEA, koneksi Bluetooth ke Android | 1 | unit | \[Isi kuotasi\] | \[Isi kuotasi\] | Pembanding akurasi titik di bawah kanopi (risiko T-06) |
| 5 | Komponen | Powerbank | ≥ 10.000 mAh | \[Isi\] | unit | \[Isi kuotasi\] | \[Isi kuotasi\] | Uji lapangan di kebun tanpa listrik |
| 6 | Komponen | Media penyimpanan cadangan | Flashdisk/SSD eksternal ≥ 64 GB | 1 | unit | \[Isi kuotasi\] | \[Isi kuotasi\] | Cadangan cache demo dan dataset (ADR-006) |
| 7 | Bahan habis pakai — cetak | Cetak materi | Poster A1, lembar persetujuan data petani, kartu instruksi | \[Isi\] | set | \[Isi kuotasi\] | \[Isi kuotasi\] | Demo Day dan problem-owner clinic; persetujuan pemilik data |
| 8 | Lain-lain (bila diizinkan panitia) | Transportasi uji lapangan | Ke kebun contoh Aceh Tengah/Bener Meriah | \[Isi\] | trip | \[Isi kuotasi\] | \[Isi kuotasi\] | Verifikasi label lapangan; hanya bila sesuai ketentuan pagu |
|  | **JUMLAH** |  |  |  |  |  | **\[Isi, ≤ 5.000.000\]** | Tidak melebihi pagu |

**Tabel 6.1** — Bill of Materials purwarupa (format pengadaan POLIVEN/LPDP)

| **Sumber daya** | **Status** | **Catatan** |
|:---|:---|:---|
| Google Earth Engine | Akun riset/non-komersial | Lisensi komersial ditinjau sebelum pilot berbayar (File 06) |
| AlphaEarth \[12\], FDP Coffee \[13\] | Dataset terbuka | Syarat pakai dicek (status NOASSERTION di SBOM) |
| Pustaka sumber terbuka | Lisensi MIT/BSD/Apache/ISC | Daftar di SBOM Tabel 5.2 |
| Laptop dan ponsel | Milik anggota tim | Bukan bagian dari pengadaan |
| Laboratorium Komputer POLIVEN | Fasilitas program | Untuk pengembangan dan bootcamp |

**Tabel 6.2** — Sumber daya tanpa biaya pengadaan

| **Peran**                                | **Nama**     | **Tanggal** | **Paraf** |
|:-----------------------------------------|:-------------|:------------|:----------|
| Disusun oleh (Bisnis & Presentasi)       | \[Isi Nama\] | \[Isi\]     |           |
| Diperiksa oleh (Ketua Tim/Dosen Pembina) | \[Isi Nama\] | \[Isi\]     |           |
| Disetujui oleh (Panitia POLIVEN)         | \[Isi Nama\] | \[Isi\]     |           |

**Tabel 6.3** — Lembar pengesahan BoM
