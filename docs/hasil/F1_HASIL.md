# Hasil F1 — Smart Dual-Input dan Antrean Offline

Spesifikasi: [F1](../features/F1_Smart_Dual_Input.md) · Status: **Selesai untuk prototipe; uji dengan ponsel belum dilakukan**

## Yang dikerjakan
- Backoff sinkron: jeda 5, 10, 20 detik dan seterusnya, maksimal 5 menit. Jeda kembali ke 5 detik setelah sinkron berhasil ([backoff.ts](../../web/lib/offline/backoff.ts)).
- Ambang WALK dan batas 4 ha datang dari `rules.ts` lewat `/api/field/bootstrap`. Ambang itu juga tersedia saat offline.
- Satu item yang salah tidak lagi menahan item lain dalam antrean.
- Bagian **Perlu Perbaikan** menampilkan item yang ditolak. Petugas dapat mengubah kode kebun lalu mengirim ulang, atau menghapus item.
- Geometri rusak ditolak saat impor, simpan, dan sinkron.

## Bukti uji
| ID | Cara | Hasil nyata |
| --- | --- | --- |
| TC-01 | `uji:penerimaan` | 20 kebun tersimpan; 0 ditolak |
| TC-02 | `uji:penerimaan` | Point menjadi POINT; Polygon menjadi POLYGON |
| TC-04 | `uji:penerimaan` | 422 `GEOM_POLYGON_REQUIRED` |
| TC-07 | `uji:penerimaan` | Kirim ulang: 0 accepted, 3 duplicates |
| TC-30 | `offline.test.ts` | 401 menjadi `AUTH_REQUIRED`; antrean utuh |

Uji browser desktop dengan GPS tiruan: titik terkirim, WALK merekam 4 titik dan membuang titik dengan akurasi buruk, dan antrean pulih otomatis setelah gangguan jaringan.

## Temuan laporan yang ditutup
V6-K04, V9-02, V9-03.

## Sisa
- TC-03, TC-05, dan TC-06 harus diulang pada ponsel dengan HTTPS dan mode pesawat.
- Membuka `/lapangan` tanpa jaringan (service worker) belum diuji.
- `JG-OFF-001`: kalibrasi ambang WALK di kebun.
