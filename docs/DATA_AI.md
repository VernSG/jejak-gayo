# Data yang Dipakai AI JEJAK GAYO

Dokumen ini menjelaskan asal data, isi data, dan batas data untuk model demo `pra_rilis_peta_20261215`. Keadaan per 15 Desember 2026.

## 1. Jawaban singkat

AI belajar dari **dua data terbuka**:

1. **Contoh jawaban (label):** peta kopi Indonesia dari Zenodo. Peta ini memberi tahu apakah suatu titik adalah kopi, hutan, lahan baru dibuka, atau bukan vegetasi.
2. **Ciri lokasi (fitur):** data satelit AlphaEarth dari Google dan Google DeepMind untuk tahun 2020 dan 2025.

Dari kedua data itu kami membuat **2.000 titik** di sekitar dataran Gayo: 1.602 titik untuk melatih dan 398 titik untuk menguji.

Model dilatih dan dijalankan di laptop sendiri. Model memakai XGBoost, bukan model bahasa seperti ChatGPT. Internet hanya dibutuhkan untuk mengambil data satelit; hasil yang sudah tersimpan dapat dipakai tanpa internet.

> Label berasal dari peta, **bukan** dari kunjungan ke kebun. Tidak ada data petani asli di dalam pelatihan.

## 2. Semua data dan kegunaannya

| Data | Dipakai untuk | Melatih model demo? | Sumber dan lisensi |
| --- | --- | --- | --- |
| Peta kopi Indonesia 30 m, tahun 2020 dan 2024 | Memilih titik dan memberi label | **Ya** | [Zenodo 20509111](https://doi.org/10.5281/zenodo.20509111), Satriawan (2026), CC BY 4.0 |
| AlphaEarth 10 m, tahun 2020 dan 2025 | Fitur yang dibaca model | **Ya** | Google dan Google DeepMind, CC BY 4.0, lewat salinan [Source Cooperative](https://source.coop/tge-labs/aef) |
| Citra Sentinel-2, tahun 2020 dan 2025 | Dua gambar pembanding di detail kebun | Tidak | Copernicus, dari arsip terbuka AWS |
| Google Earth | Tombol untuk melihat lokasi kebun | Tidak | Hanya tautan. Citranya tidak diunduh |
| OpenStreetMap | Latar Peta Lampu dan pemeriksaan kabupaten titik demo | Tidak | Kontributor OpenStreetMap, ODbL |
| Lot demo 25 kebun | Contoh di aplikasi | Tidak | Nama, desa, dan luas **SINTETIS**; lihat bagian 6 |
| FDP Coffee | Rencana fitur tambahan | Tidak | Butuh akses Google Earth Engine yang belum ada |

## 3. Cara data latih dibuat

1. Ambil peta kopi tahun 2020 dan 2024 pada kotak 96,45–97,35° BT dan 4,25–4,95° LU. Kotak ini **bukan** batas kabupaten resmi, jadi sebagian titik berada di luar Aceh Tengah dan Bener Meriah.
2. Bandingkan kelas kedua tahun untuk menentukan label.
3. Ambil titik hanya di tengah area yang seragam (90 m × 90 m). Jarak antar titik sekitar 150 m atau lebih.
4. Bagi wilayah menjadi blok 5 km × 5 km. Satu blok hanya boleh masuk data latih **atau** data uji. Cara ini mencegah titik yang berdekatan membuat nilai uji terlalu bagus.
5. Baca AlphaEarth pada radius 30 m di sekitar setiap titik (sekitar 28 piksel), lalu hitung rata-ratanya.

### Arti setiap label

| Label | Kelas peta 2020 | Kelas peta 2024 |
| --- | --- | --- |
| `KOPI_BERPELINDUNG` | Kopi naungan atau kopi tanpa naungan | Jenis kopi yang sama |
| `HUTAN_ALAMI` | Vegetasi lebat | Vegetasi lebat |
| `LAHAN_BARU_DIBUKA` | Vegetasi lebat | Nonvegetasi, vegetasi jarang, atau kopi tanpa naungan |
| `NON_VEGETASI` | Nonvegetasi | Nonvegetasi |

- `KOPI_BERPELINDUNG` pada model demo memuat **kedua** jenis kopi, karena keduanya sulit dibedakan pada citra 10 m.
- `HUTAN_ALAMI` berarti "vegetasi lebat" menurut peta. Peta tidak memeriksa apakah hutan itu alami.
- Danau Laut Tawar tidak dipakai untuk kelas nonvegetasi.

### Jumlah titik

| Label | Latih | Uji | Jumlah |
| --- | ---: | ---: | ---: |
| `HUTAN_ALAMI` | 413 | 87 | 500 |
| `KOPI_BERPELINDUNG` | 498 | 102 | 600 |
| `LAHAN_BARU_DIBUKA` | 493 | 107 | 600 |
| `NON_VEGETASI` | 198 | 102 | 300 |
| **Jumlah titik** | **1.602** | **398** | **2.000** |
| Jumlah blok | 203 | 49 | 252 |

## 4. Isi data yang dibaca model

AlphaEarth meringkas pengamatan satelit selama satu tahun menjadi 64 angka untuk setiap piksel. Angka ini bukan warna dan tidak punya arti sendiri-sendiri. Model mencari pola dari gabungannya.

| Fitur | Jumlah |
| --- | ---: |
| AlphaEarth 2020 | 64 |
| AlphaEarth 2025 | 64 |
| Selisih 2025 dan 2020 | 64 |
| Kemiripan dan jarak antara kedua tahun | 2 |
| **Jumlah fitur** | **194** |

Rancangan lengkap punya 196 fitur. Dua fitur FDP Coffee kosong, jadi model demo tidak memakainya.

Contoh satu titik di `samples_peta_v1.csv`:

| id | lat | lon | label | labeler_a | labeler_b | block_id |
| --- | --- | --- | --- | --- | --- | --- |
| PT0001 | 4.498873 | 97.072893 | HUTAN_ALAMI | peta Zenodo 20509111 | (kosong) | L9902161 |

Awalan `L` pada `block_id` berarti latih. Awalan `U` berarti uji.

## 5. Hasil dan batas data

Pada 398 titik uji, 367 jawaban model sama dengan peta, yaitu **92,2%**. Rincian ada di [hasil model](./hasil/Model_Pra_Rilis_Peta_20261215.md).

Angka itu berarti "cocok dengan peta", **bukan** "benar di lapangan":

1. Peta juga hasil model komputer. Ketepatannya dilaporkan di atas 80%, jadi sebagian label salah.
2. Data latih dan data uji berasal dari peta yang sama. Uji ini tidak dapat menemukan kesalahan peta yang ditiru model.
3. Titik berada di tengah area yang seragam. Kebun kecil di tepi hutan lebih sulit.
4. Label membandingkan 2020 dengan 2024, tetapi fitur memakai 2020 dan 2025.
5. Pembukaan lahan sengaja dibuat banyak di data latih. Di lapangan jumlahnya jauh lebih sedikit.

Karena itu dashboard dan PDF selalu menampilkan penanda **MODEL PRA-RILIS**.

## 6. Data lot demo

`LOT-DEMO-CITRA` memuat 25 kebun contoh.

- **Nyata:** lokasi dan citra satelit untuk 20 kebun. Lokasinya dipilih acak dari blok uji, jadi tidak dipakai saat pelatihan.
- **Sintetis:** semua nama petani, nama desa, dan luas kebun. Titik ini **bukan** kebun milik petani tertentu.
- **Sengaja salah:** lima kebun memperlihatkan masalah data, misalnya koordinat tertukar atau kebun tumpang tindih.

Data yang diunggah pengguna ke aplikasi tidak dipakai untuk melatih model.

## 7. Model lama sebagai pembanding

Model pertama memakai 500 titik calon. AI memberi label dengan melihat citra Sentinel-2: 329 titik jelas dan 171 titik ragu yang tidak dipakai. Model itu hanya cocok 80,4% pada 398 titik uji yang sama. Model itu **tidak** dipakai di demo. Lihat [hasil model lama](./hasil/Model_Pra_Rilis_AI_20261215.md).

## 8. Lokasi berkas

| Isi | Lokasi |
| --- | --- |
| 2.000 titik dan label | `ai-service/training/labels/demo_peta/samples_peta_v1.csv` |
| Fitur setiap titik | `ai-service/training/labels/demo_peta/features_peta_v1.csv` |
| Catatan percobaan | `ai-service/training/experiments/demo_peta/` |
| Model aktif | `ai-service/models/xgboost_gayo.pkl` |
| Titik lot demo | `web/data/seed/demo_points.json` |
| Alamat berkas AlphaEarth | `ai-service/app/aef_tiles_gayo.json` |

Berkas model (`.pkl`) tidak masuk git. Salin berkas itu sendiri bila pindah laptop, atau latih ulang dengan langkah berikut.

## 9. Membuat ulang data dan model

Unduh `coffee_map_2016_20_24.zip` (sekitar 357 MB) dari [Zenodo](https://zenodo.org/records/20509111), lalu ekstrak. Berkas yang dibutuhkan adalah `HLS_ID2020_majority.tif` dan `HLS_ID2024_majority.tif`. Peta mentah ini tidak disimpan di repo.

Jalankan semua perintah di satu terminal, dari folder `ai-service`, dengan lingkungan Python aktif:

```bash
pip install -r requirements-open.txt
```

```bash
python training/00c_map_labels.py --maps <folder_peta> --old-holdout B05 B06 B08 B24 B26 B30 B32 B41
```

```bash
python training/01_extract_features.py --source open --labels training/labels/demo_peta/samples_peta_v1.csv --out training/labels/demo_peta/features_peta_v1.csv
```

Di Mac tanpa `libomp`, jalankan baris ini sebelum pelatihan:

```bash
export DYLD_LIBRARY_PATH="$(echo "$PWD"/.venv/lib/python3.*/site-packages/sklearn/.dylibs)"
```

Simpan daftar blok uji, lalu latih model:

```bash
HOLDOUT=($(cut -d, -f7 training/labels/demo_peta/samples_peta_v1.csv | grep '^U' | sort -u))
```

```bash
python training/02_spatial_cv.py --features training/labels/demo_peta/features_peta_v1.csv --experiments training/experiments/demo_peta --holdout "${HOLDOUT[@]}"
```

```bash
python training/04_train_final.py --features training/labels/demo_peta/features_peta_v1.csv --experiments training/experiments/demo_peta --holdout "${HOLDOUT[@]}" --version pra_rilis_peta_<tanggal>
```

Perintah terakhir mengganti model aktif dan mencetak `MODEL_SHA256` dan `COS_CHANGE_MIN`. Tulis nilai pertama di `ai-service/.env` dan nilai kedua di `web/.env`. Bila `MODEL_SHA256` tidak cocok, layanan AI menolak berjalan. SHA-256 selalu berubah karena waktu pelatihan ikut tersimpan. Hasil prediksinya tetap sama.

## 10. Data yang masih dibutuhkan untuk model resmi

| Kebutuhan | Alasan |
| --- | --- |
| Label dari dua orang yang bekerja terpisah | Label peta hanya untuk demo. [Runbook sampel](./runbook/pengumpulan-sampel.md) melarang kelas peta menjadi label akhir model resmi |
| Titik kebun dari koperasi, dengan izin petani | Mengukur ketepatan di lapangan |
| Akses Google Earth Engine | Memakai sumber AlphaEarth resmi dan FDP Coffee |
| Batas resmi Aceh Tengah dan Bener Meriah | Memastikan semua titik berada di wilayah yang benar |

## 11. Atribusi yang wajib dicantumkan

- Satriawan, T. (2026). *Annual coffee agroecosystem maps of Indonesia at 30-m resolution*. Zenodo. <https://doi.org/10.5281/zenodo.20509111>. CC BY 4.0. Kelas peta diolah menjadi label titik.
- "The AlphaEarth Foundations Satellite Embedding dataset is produced by Google and Google DeepMind." CC BY 4.0.
- Memuat data Copernicus Sentinel 2020 dan 2025.
- © Kontributor OpenStreetMap.

Keputusan di balik pilihan data ini ada di [ADR-021](./decisions/ADR-021_data_terbuka_dan_model_pra_rilis.md).
