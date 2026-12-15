# Hasil Model Demo `pra_rilis_peta_20261215`

> Model ini dipakai untuk demo. Angkanya mengukur **kecocokan dengan peta terbuka**, bukan kebenaran di lapangan. Angka ini **bukan** angka resmi KPI.

## Data
| Hal | Nilai |
| --- | --- |
| Label | Kelas peta kopi Indonesia, [Zenodo 20509111](https://zenodo.org/records/20509111) (Satriawan, 2026; CC BY 4.0). Ketepatan peta dilaporkan di atas 80% |
| Data latih | 1.602 titik di 203 blok 5 km |
| Data uji | 398 titik di 49 blok. Blok ini tidak pernah dipakai melatih model lama atau model baru |
| Fitur | AlphaEarth 2020 dan 2025 (`embedding+perubahan`), tanpa FDP Coffee |
| `COS_CHANGE_MIN` | 0,7044 |
| SHA-256 model | `93ca2ff982b6a82cb991d1f9074771d68935ac802d5aff3f7b27d7c540b52394` |

## Hasil pada 398 titik uji, acuan peta
| Ukuran | Model lama (label AI, 260 titik) | **Model demo (label peta, 1.602 titik)** |
| --- | --- | --- |
| Akurasi | 80,4% | **92,2%** |
| F1 makro | 80,6% | **92,0%** |
| Recall pembukaan lahan | 73,8% | **93,5%** |
| FPR kopi | 2,0% | 2,0% |
| Pembukaan lahan yang keliru menjadi Hijau | 5 dari 107 | **1 dari 107** |
| Kopi yang menjadi Hijau | 74 dari 102 | **85 dari 102** |

CV spasial 5-fold pada data latih: akurasi 90,6%, F1 makro 90,2%.

## Pemeriksaan silang
| Titik uji lama (8 blok) | Model lama | Model demo |
| --- | --- | --- |
| 107 titik, acuan peta: akurasi / recall pembukaan | 84,1% / 66,7% | 85,0% / 83,3% |
| 69 titik jelas, acuan label AI: akurasi / recall pembukaan | 94,2% / 83,3% | 91,3% / 91,7% |

Acuan label AI tidak berasal dari peta. Pada acuan itu model demo lebih baik menemukan pembukaan lahan, tetapi akurasi totalnya sedikit lebih rendah (2 titik).

## Batasan
1. Data latih dan data uji memakai peta yang sama. Model dapat meniru kesalahan peta, dan uji ini tidak dapat melihatnya. Karena itu angka 92,2% **lebih tinggi** daripada ketepatan lapangan yang dapat dijamin.
2. Titik dipilih di tengah area kelas yang seragam (jendela 90 m). Kebun kecil di tepi hutan lebih sulit.
3. Jumlah titik per kelas dibuat hampir seimbang. Di lapangan, pembukaan lahan jauh lebih jarang.
4. Peta membandingkan 2020 dengan 2024, sedangkan model membaca citra 2025.
5. Kopi dengan dan tanpa naungan digabung, karena tidak dapat dibedakan pada 10 m.

## Kalimat yang benar untuk juri
> "Pada 398 titik uji di blok yang tidak dipakai saat pelatihan, hasil model cocok 92% dengan peta kopi terbuka. Ketepatan di lapangan belum diukur; itu langkah berikutnya bersama koperasi."

## Lot demo
`LOT-DEMO-CITRA` memuat 25 kebun. Petani, desa, dan luas kebun adalah **SINTETIS**. Koordinat 20 kebun dipilih **acak** (seed 2026) dari blok uji sebelum hasil model dilihat. Lima kebun lain memperlihatkan kesalahan data.

| Lampu | Jumlah | Kebun |
| --- | --- | --- |
| Hijau | 11 | DEMO-01 s.d. 07, 09 s.d. 11, dan 20 (poligon `WALK`) |
| Merah | 3 | DEMO-14, 16, 17 |
| Kuning dari AI | 6 | DEMO-08, 12, 13 (keyakinan rendah), 15 dan 18 (hutan), 19 (bukan vegetasi) |
| Kuning dari sanitizer | 5 | DEMO-21 (butuh poligon), 22 (belum setuju), 23 dan 24 (tumpang tindih), 25 (lintang-bujur tertukar) |

DEMO-15 adalah contoh kesalahan: peta menyebutnya pembukaan lahan, tetapi model membacanya sebagai hutan. Hasilnya Kuning, bukan Hijau. Citra 2020 kebun ini tidak tersedia karena awan; jangan buka kebun ini saat demo.

## Mengulang
```bash
cd ai-service
pip install -r requirements-open.txt
python training/00c_map_labels.py --maps <folder_peta> --old-holdout B05 B06 B08 B24 B26 B30 B32 B41
python training/01_extract_features.py --source open --labels training/labels/demo_peta/samples_peta_v1.csv --out training/labels/demo_peta/features_peta_v1.csv
```
Lalu jalankan `02_spatial_cv.py` dan `04_train_final.py` dengan `--holdout` berisi semua `block_id` berawalan `U`, dan `05_bandingkan_model.py` untuk tabel di atas. Rincian ada di `ai-service/training/experiments/demo_peta/`.
