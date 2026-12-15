# Hasil F6 — Visual Pembanding Sentinel-2

Spesifikasi: [F6](../features/F6_Visual_Sentinel2.md) · Status: **Selesai dengan citra Sentinel-2 nyata dari arsip terbuka; jalur GEE belum diuji**

## Yang dikerjakan
- `fetch_s2_rgb_thumb` membuat komposit RGB Sentinel-2 dengan masker awan Cloud Score+ untuk setiap tahun.
- Batas gambar (`bbox`) tersimpan bersama hasil cek (migrasi `002_thumb_bbox.sql`).
- Garis batas kebun digambar di atas citra. Judul gambar memakai tahun data run.
- Bila citra tidak ada, panel menampilkan "Gambar belum tersedia."

## Bukti uji
| ID | Hasil nyata |
| --- | --- |
| TC-24 | Citra 2020 dan 2025 tampil berdampingan dengan batas kebun pada `LOT-DEMO-CITRA` |
| SEC-08 | Citra milik koperasi lain menjawab 404 |
| `test_live_cache.py` | Citra tiruan tersimpan dan dapat diambil; kegagalan citra tidak mengganggu hasil cek |
| `geo.test.ts` | Proyeksi garis batas ke kotak gambar benar |

## Temuan laporan yang ditutup
V6-K05 (bagian kode dan tampilan).

## Sisa
- `JG-AI-003`: periksa jalur GEE setelah kredensial tersedia.
