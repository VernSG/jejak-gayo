# Hasil F2 — Auto-Sanitizer Geospasial

Spesifikasi: [F2](../features/F2_Auto_Sanitizer.md) · Status: **Selesai untuk prototipe; batas wilayah masih placeholder**

## Yang dikerjakan
- Cincin poligon yang rusak ditemukan sebelum perhitungan luas.
- Aturan presisi koordinat tidak berlaku untuk titik GPS dan WALK. Nilai GPS yang berakhir dengan nol tidak lagi dianggap salah.
- Panel kebun menampilkan detail temuan: kode kebun lawan, luas irisan, jarak, dan usulan koordinat.
- Tes ditambah untuk semua varian yang disebut laporan verifikasi.

## Bukti uji
| ID | Hasil nyata |
| --- | --- |
| TC-08 | Kedua kebun `GEOM_OVERLAP`, dengan kode kebun lawan dan luas irisan |
| TC-09 | `GEOM_DUPLICATE_POINT` (WARNING), jarak 7,9 m |
| TC-10 | `GEOM_LATLON_SWAPPED`, usulan lintang 4.612345 dan bujur 96.823456 |
| TC-11 | `GEOM_PRECISION` (ERROR) |
| TC-12 | `GEOM_SELF_INTERSECT` |
| TC-13 | `GEOM_AREA_MISMATCH` (WARNING) |

Tes unit: [sanitizer.test.ts](../../web/tests/sanitizer.test.ts), [geo.test.ts](../../web/tests/geo.test.ts).

## Temuan laporan yang ditutup
V7-03, V11-03 (diagram F2).

## Sisa
- `JG-GEO-001`: ganti kotak placeholder dengan batas resmi. Sampai saat itu, `GEOM_OUT_OF_DISTRICT` hanya pendekatan kasar.
