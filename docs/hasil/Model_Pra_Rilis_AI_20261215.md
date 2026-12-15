# Hasil Model Pra-Rilis `pra_rilis_ai_20261215`

> Model ini **sudah diganti** oleh [model demo](./Model_Pra_Rilis_Peta_20261215.md). Dokumen ini disimpan sebagai pembanding.
>
> Angka ini **bukan** angka resmi KPI. Label dibuat oleh AI dan belum diperiksa manusia.

## Data
| Hal | Nilai |
| --- | --- |
| Titik calon | 500 |
| Diberi label tegas oleh AI dari Sentinel-2 | 329 (kopi 133, nonvegetasi 96, lahan baru 55, hutan 45) |
| Ditandai ragu (`BUANG`) | 171 |
| Kesepakatan label AI dengan peta Zenodo 20509111 | 93,6%; Cohen's kappa 0,91 (hanya titik tegas) |
| Fitur | AlphaEarth 2020 dan 2025 (`embedding+perubahan`), tanpa FDP Coffee |
| Blok hold-out | B05, B06, B08, B24, B26, B30, B32, B41 (dipilih acak, seed 42, sebelum pelatihan) |

## Hasil
| Ukuran | CV spasial 5-fold (260 titik) | Hold-out, acuan label AI (69 titik) | Hold-out, **semua titik**, acuan peta (107 titik) |
| --- | --- | --- | --- |
| Akurasi | 97,0% | 94,2% | **84,1%** |
| F1 makro | 91,4% | 93,7% | 85,7% |
| Recall pembukaan lahan | 86,4% | 83,3% | **66,7%** |
| FPR kopi | 1,9% | 3,0% | 0,0% |

Kolom terakhir paling dekat dengan pemakaian nyata, karena memuat titik yang sulit. Pada kolom itu, dari 24 titik pembukaan lahan menurut peta: 15 menjadi Merah, **1 menjadi Hijau**, dan 8 menjadi Kuning. Dari 47 titik kopi, 41 menjadi Hijau dan tidak ada yang menjadi Merah.

`COS_CHANGE_MIN=0.7955`. SHA-256 model: `e266b4b44fff57134d56109e0e94f223662a01bceda64c6b38f195ba073e87ef`.

## Batasan
1. Pada resolusi 10 m, AI tidak dapat membedakan kopi dengan dan tanpa naungan. Kedua jenis digabung menjadi `KOPI_BERPELINDUNG`.
2. "Kopi" berarti pola kebun yang terlihat dari satelit. Kebun tanaman lain dapat terbaca sebagai kopi.
3. Peta pembanding juga bukan kebenaran lapangan; ketepatannya dilaporkan di atas 80%.
4. Peta itu juga dipakai untuk memilih titik. Kelas tiga titik pertama sempat terlihat sebelum pelabelan.
5. Random Forest sedikit lebih tinggi pada hold-out (95,7%). XGBoost tetap dipakai karena pilihan model dibekukan sebelum hold-out dibuka.

## Mengulang
```bash
cd ai-service
pip install -r requirements-open.txt
python training/01_extract_features.py --source open --labels training/labels/pra_rilis_ai/samples_ai_v1.csv --out training/labels/pra_rilis_ai/features_ai_v1.csv
python training/02_spatial_cv.py --features training/labels/pra_rilis_ai/features_ai_v1.csv --experiments training/experiments/pra_rilis_ai --holdout B05 B06 B08 B24 B26 B30 B32 B41
```
Rincian ada di `ai-service/training/experiments/pra_rilis_ai/`.
