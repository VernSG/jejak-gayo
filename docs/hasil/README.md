# Dokumen Hasil per Fitur

Satu spesifikasi di `docs/features/` menghasilkan satu dokumen hasil di folder ini. Tanggal kerja: 15 Desember 2026.

| Fitur | Spesifikasi | Hasil | Status prototipe |
| --- | --- | --- | --- |
| F0 Autentikasi dan persetujuan | [spesifikasi](../features/F0_Autentikasi_dan_Persetujuan.md) | [hasil](./F0_HASIL.md) | Selesai |
| F1 Smart Dual-Input dan offline | [spesifikasi](../features/F1_Smart_Dual_Input.md) | [hasil](./F1_HASIL.md) | Selesai; uji ponsel belum |
| F2 Auto-Sanitizer | [spesifikasi](../features/F2_Auto_Sanitizer.md) | [hasil](./F2_HASIL.md) | Selesai; batas wilayah masih placeholder |
| F3 AI Verifier | [spesifikasi](../features/F3_Gayo_Tuned_AI_Verifier.md) | [hasil](./F3_HASIL.md) | Selesai; [model pra-rilis](./Model_Pra_Rilis_Peta_20261215.md) berjalan. GEE dan model resmi belum |
| F4 Lampu dan saran | [spesifikasi](../features/F4_Lampu_dan_Saran.md) | [hasil](./F4_HASIL.md) | Selesai; ambang sementara 0,7044 dari label peta |
| F5 Paket bukti | [spesifikasi](../features/F5_Paket_Bukti.md) | [hasil](./F5_HASIL.md) | Selesai; [contoh laporan PDF](./contoh-laporan-lot-demo.pdf) |
| F6 Visual Sentinel-2 | [spesifikasi](../features/F6_Visual_Sentinel2.md) | [hasil](./F6_HASIL.md) | Selesai dengan citra Sentinel-2 nyata dari arsip terbuka |

## Uji gabungan

| Perintah | Hasil |
| --- | --- |
| `npm run lint`, `npm run typecheck`, `npm run build` | Lulus |
| `npm test` | 54 tes lulus |
| `npm run smoke:e2e` | 3 varian lulus |
| `npm run uji:penerimaan` | 30 test case File 05 lulus, 0 gagal |
| `pytest` dengan pustaka OpenMP | 38 tes lulus |
| `pytest` tanpa pustaka OpenMP | 36 lulus, 2 dilewati (pelatihan XGBoost) |

Data uji otomatis adalah data SINTETIS. Hasil di atas **bukan** ukuran akurasi model. Angka model ada di [Model_Pra_Rilis_Peta_20261215.md](./Model_Pra_Rilis_Peta_20261215.md).

## Hal yang membutuhkan pihak lain

1. Service Account Google Earth Engine (`JG-AI-001`, `JG-AI-002`, `JG-AI-003`, `JG-AI-005`).
2. Label dari dua pelabel manusia dan model resmi (`JG-TRN-001` s.d. `JG-TRN-004`, `JG-SEED-001`).
3. Kalibrasi `COS_CHANGE_MIN` dari sampel tersebut (`JG-DEC-001`).
4. Batas wilayah resmi Aceh Tengah dan Bener Meriah dengan lisensi (`JG-GEO-001`).
5. Uji GPS dengan ponsel di kebun (`JG-OFF-001`).
