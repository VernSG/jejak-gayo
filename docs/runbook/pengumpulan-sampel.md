# Runbook Pengumpulan Sampel Kebun Berlabel (`JG-TRN-001`)

Hasil akhir: `ai-service/training/labels/samples_v1.csv` dengan kolom `id, lat, lon, label, labeler_a, labeler_b, block_id`.

## 1. Sumber yang ditemukan (dicek 15 Desember 2026)

| Sumber | Isi | Cara pakai |
| --- | --- | --- |
| [Peta kopi Indonesia, Zenodo 20509111](https://zenodo.org/records/20509111) (CC BY 4.0) | Raster 30 m untuk 2016, 2020, 2024. Kelas: nonvegetasi (0), vegetasi jarang (1), sawah (2), vegetasi lebat (3), kopi naungan (4), kopi tanpa naungan (5) | **Sumber utama titik calon.** [Makalahnya](https://iopscience.iop.org/article/10.1088/1748-9326/aeb1e2) menyebut kopi di Aceh terutama ada di Bener Meriah dan Aceh Tengah. Ketepatan peta di atas 80%, jadi peta ini bukan kebenaran |
| [FDP Coffee 2026a](https://developers.google.com/earth-engine/datasets/catalog/projects_forestdatapartnership_assets_coffee_model_2026a) | Probabilitas kopi 2018–2024 | Hanya rujukan. Data ini sudah menjadi fitur model, jadi jangan dipakai sebagai label |
| [Sample Earth](https://alliancebioversityciat.org/stories/new-mapping-system-ends-farm-mislabeling-protecting-coffee-cacao-trade) | Titik acuan kopi dan kakao | Tidak dipakai. Rilis yang ditemukan memuat Ghana, Vietnam, dan Kolombia, bukan Indonesia |
| [Studi lanskap kopi Aceh Tengah, JPSL IPB](https://journal.ipb.ac.id/index.php/jpsl/article/view/52017) | Peta kopi Aceh Tengah | Hubungi penulis dan tanyakan titik survei. Ketersediaan datanya belum diketahui |
| Koperasi mitra | Titik kebun anggota | Sumber terbaik untuk kopi. Wajib ada izin petani. Jangan simpan nama di berkas sampel |

Tidak ditemukan berkas titik berlabel siap pakai untuk Gayo. Tim harus memberi label sendiri.

## 2. Aturan label

Bandingkan citra sekitar 2020 dengan citra terbaru.

| Label | Beri label ini bila |
| --- | --- |
| `KOPI_BERPELINDUNG` | Kebun kopi dengan pohon naungan, sudah ada pada 2020 dan masih ada sekarang |
| `HUTAN_ALAMI` | Tajuk rapat dan tidak teratur pada kedua tahun, tanpa pola tanam |
| `LAHAN_BARU_DIBUKA` | Tajuk pohon pada 2020, lalu tanah terbuka atau tanaman baru setelah 31 Desember 2020 |
| `NON_VEGETASI` | Bangunan, jalan, air, atau batuan pada kedua tahun |
| `KOPI_TANPA_NAUNGAN` | Kebun kopi lama tanpa pohon naungan. Label sementara, lihat catatan di bawah |
| `BUANG` | Titik tidak layak pakai |

Pakai `BUANG` bila citra 2020 tidak jelas, lokasi berada di batas dua kelas, atau radius 30 m memuat dua kelas. Model membaca rata-rata radius 30 m.

**Keputusan tim:** model tidak punya kelas untuk kopi tanpa naungan. Studi JPSL melaporkan sekitar 23.453 ha kopi jenis ini di Aceh Tengah, lebih luas dari agroforestri campuran (sekitar 19.450 ha). Pelabelan dapat dimulai sekarang, karena keputusan ini baru dipakai saat penggabungan:

- Dengan `--gabung-kopi`: titik ini masuk kelas kopi. Ini pilihan yang disarankan. Catat perubahan arti kelas di Model Card File 05.
- Tanpa opsi itu: titik ini tidak dipakai, dan model tidak dinilai untuk kebun jenis ini.

## 3. Titik calon yang sudah dibuat

Folder `ai-service/training/labels/candidates_v1/` memuat 500 titik di 41 blok (5 km × 5 km), 100 titik untuk setiap kelas peta.

| Berkas | Untuk |
| --- | --- |
| `pelabel_a.csv`, `pelabel_b.csv` | Lembar kerja pelabel A dan B. Kolom `label` masih kosong |
| `titik_calon.kml` | Lingkaran radius 30 m untuk Google Earth Pro |
| `JANGAN_DIBUKA_kelas_peta.csv` | Kelas dari peta. Pelabel tidak boleh membukanya sebelum selesai |

- Titik dipilih hanya bila 3 × 3 piksel di sekitarnya satu kelas. Jarak antar titik minimal sekitar 150 m.
- Danau Laut Tawar tidak dipakai, karena danau itu menguasai kelas nonvegetasi.
- Area pencarian adalah kotak 96,45–97,35° BT dan 4,25–4,95° LU, bukan batas kabupaten resmi. Beberapa titik dapat berada di luar dua kabupaten.
- Titik berasal dari peta, bukan dari data petani.

Untuk membuat ulang dengan pengaturan lain:

```bash
pip install rasterio==1.5.2
python training/00a_candidate_points.py --maps <folder_tif> --out training/labels/candidates_v2
```

## 4. Langkah kerja pelabel

1. Buka `titik_calon.kml` di [Google Earth Pro](https://www.google.com/earth/about/versions/).
2. Klik dua kali satu titik, misalnya `GY0001`. Periksa seluruh isi lingkaran.
3. Klik tombol jam. Cari citra sekitar 2020, lalu citra terbaru.
4. Isi `label`, `tahun_citra_lama`, dan `tahun_citra_baru` di lembar Anda sendiri. Jangan berdiskusi dengan pelabel lain.
5. Kerjakan menurut urutan daftar. Semua kelas sudah tercampur sejak awal, jadi Anda dapat berhenti lebih cepat dan hasilnya tetap dapat dipakai.
6. Simpan sebagai CSV. Jangan mengubah `id`, `lat`, `lon`, dan `block_id`.

Coba 20 titik pertama dahulu, lalu bandingkan hasil A dan B. Bila banyak perbedaan, perjelas aturan label, kosongkan 20 label itu, dan ulangi.

## 5. Gabungkan hasil

```bash
python training/00b_merge_labels.py --gabung-kopi
```

Skrip membuat `samples_v1.csv`, mencetak Cohen's kappa dari semua titik, dan menampilkan jumlah label per blok. Titik yang berbeda tidak dipakai, kecuali pelabel ketiga memilih salah satu label itu (`--c pelabel_c.csv`).

Pilih beberapa blok sebagai hold-out, kira-kira 20% dari titik, dan pastikan keempat kelas ada di dalamnya. Beri nama blok itu pada `--holdout`, contoh: `--holdout B05 B10`. Tentukan blok ini sebelum pelatihan dan jangan menggantinya.

## 6. Larangan

- Jangan menyalin kelas dari peta sebagai label akhir. Model hanya akan meniru kesalahan peta.
- Jangan membuat koordinat atau label rekaan.
- Jangan memakai blok hold-out untuk penyetelan.
- Cantumkan sitasi Zenodo (CC BY 4.0) bila memakai petanya.
