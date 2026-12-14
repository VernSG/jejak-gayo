# ADR-010 — Mode Jalan Keliling (WALK) untuk Kebun >= 4 ha

- **Status:** Diterima
- **Konteks:** Menggambar poligon di peta ponsel (`leaflet-draw`) tidak akurat di lapangan yang tidak memiliki ubin peta offline dan sulit dioperasikan petugas.
- **Keputusan:** Kebun ≥ 4 ha di lapangan dicatat menggunakan mode jalan keliling (`WALK`) berbasis `navigator.geolocation.watchPosition` dengan filter akurasi (`WALK_MAX_ACCURACY_M`) dan jarak langkah (`WALK_MIN_STEP_M`), pratinjau sketsa SVG tanpa ubin peta, serta Wake Lock. `leaflet-draw` dikeluarkan dari dependensi MVP; poligon desktop tetap didukung lewat impor GeoJSON.
- **Alasan:** Lebih akurat terhadap batas fisik kebun, bekerja 100% offline tanpa ubin peta, dan mengurangi dependensi.
- **Alternatif:** Mempertahankan `leaflet-draw` di web mobile (ditolak karena tidak praktis di bawah kanopi).
- **Konsekuensi:** (+) Siap offline penuh; (−) parameter WALK perlu kalibrasi saat uji lapangan.
