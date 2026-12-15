# ADR-020 — Status HTTP untuk Akses Lintas Koperasi

- **Status:** Diterima
- **Konteks:** Laporan verifikasi (V10-SEC02) menemukan dua perilaku berbeda. Lot, run, dan paket bukti milik koperasi lain dijawab 403. Detail kebun, citra kebun, dan petani milik koperasi lain dijawab 404. File 05 meminta 403 untuk `SEC-02` (lot) dan "404/403" untuk `SEC-08` (citra).
- **Keputusan:**
  - Lot, run, dan paket bukti milik koperasi lain: **403** `FORBIDDEN`.
  - Kebun, citra kebun, dan petani milik koperasi lain: **404** (`PLOT_NOT_FOUND`, `FARMER_NOT_FOUND`).
- **Alasan:** Kebun dan petani adalah data pribadi. Jawaban 404 tidak mengungkapkan bahwa ID tersebut ada. Lot adalah data kerja koperasi, dan jawaban 403 sesuai dengan `SEC-02`.
- **Alternatif:** 403 untuk semua sumber data (ditolak karena mengungkapkan keberadaan data pribadi). 404 untuk semua sumber data (ditolak karena `SEC-02` mensyaratkan 403).
- **Konsekuensi:** (+) Perilaku diuji otomatis oleh `npm run smoke:e2e` dan `npm run uji:penerimaan`. (−) Pengembang harus memilih status sesuai jenis data saat menambah endpoint.
