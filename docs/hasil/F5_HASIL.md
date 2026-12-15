# Hasil F5 — Generator Paket Bukti

Spesifikasi: [F5](../features/F5_Paket_Bukti.md) · Status: **Selesai untuk prototipe**

## Yang dikerjakan
- PDF memuat semua kebun dalam paket. Sebelumnya, daftar terpotong pada lot besar.
- Penanda simulasi ada di setiap halaman PDF.
- Peta mini menggambar poligon kebun. Kebun di luar wilayah dihitung tetapi tidak digambar, sehingga skala peta tetap terbaca.
- Layar ekspor menampilkan SHA-256 untuk GeoJSON dan PDF.

## Bukti uji
| ID | Hasil nyata |
| --- | --- |
| TC-21 | GeoJSON hanya memuat kebun Hijau; semua koordinat 6 desimal |
| TC-22 | PDF terbentuk dan isinya diperiksa secara visual |
| TC-23 | SHA-256 kedua berkas sama dengan catatan |
| TC-26 | Tanpa izin nama: 422 `NAME_CONSENT_MISSING` |
| SEC-06 | Ekspor tercatat dengan pelaku dan waktu |

TC-27 lulus untuk mode mock. Label mode cache pada layar belum diuji dengan cache nyata.

Tes unit: [export.test.ts](../../web/tests/export.test.ts).

## Sisa
- Tidak ada untuk prototipe.
