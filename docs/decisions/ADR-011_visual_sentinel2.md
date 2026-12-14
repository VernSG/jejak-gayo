# ADR-011 — Visual 2020 vs Saat Ini Menggunakan Komposit RGB Sentinel-2

- **Status:** Diterima
- **Konteks:** Warna semu 3 band dari embedding AlphaEarth sulit dipahami oleh pengurus koperasi maupun petani saat berdiskusi di panel detail.
- **Keputusan:** Visual pembanding menggunakan komposit median RGB (`B4, B3, B2`) dari `COPERNICUS/S2_SR_HARMONIZED` dengan masker awan `GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`, dikonfigurasi di `ai-service/config.yaml`. Garis batas kebun digambar di browser di atas gambar memakai `bbox`.
- **Alasan:** Warna alami lebih mudah dijelaskan kepada petani bahwa kebun berpelindung atau terbuka.
- **Alternatif:** Warna semu embedding AlphaEarth (ditolak karena tidak intuitif bagi pengguna non-GIS).
- **Konsekuensi:** (+) Mudah dipahami pengguna; (−) wilayah Gayo berawan dapat menyisakan piksel kosong/berawan pada periode tertentu.
