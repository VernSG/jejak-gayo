# Troubleshooting

1. **`better-sqlite3` gagal kompilasi saat `npm install` di Windows:**
   - Pastikan menggunakan **Node.js 20 LTS** (`nvm install 20.18.1; nvm use 20.18.1`) agar npm mengunduh *prebuilt binary*.
2. **Error `YEARS_MISMATCH` saat menjalankan cek lot:**
   - Pastikan `BASELINE_YEAR`, `EMBEDDING_YEAR`, dan `COFFEE_YEAR` di `web/.env` dan `ai-service/.env` bernilai sama.
3. **Semua kebun `KOPI_BERPELINDUNG` menjadi Kuning `THRESHOLD_UNCALIBRATED`:**
   - Ini adalah perilaku *fail-safe* (K-11) saat `COS_CHANGE_MIN` masih kosong. Untuk demo lokal mode mock, isi `COS_CHANGE_MIN=0.85` di `web/.env`. Untuk produksi/lomba, isi nilai hasil kalibrasi `EXP-007`.
4. **Browser menolak akses GPS di `/lapangan`:**
   - Pastikan diakses melalui `https://` (`npm run dev:https`) atau `http://localhost:3000`.
5. **Server restart di tengah run cek (`RUNNING`):**
   - Saat server menyala kembali, `web/lib/db/connection.ts` otomatis menandai run yatim sebagai `FAILED` (`SERVER_RESTARTED`) dan mengembalikan status lot ke `DRAFT`.
6. **`XGBoostError: Library not loaded: libomp.dylib` di macOS:**
   - Jalankan `brew install libomp`. Mode mock tetap berjalan tanpa pustaka ini.
7. **AI Service berhenti dengan `MODEL_HASH_MISSING` atau `MODEL_HASH_MISMATCH`:**
   - Isi `MODEL_SHA256` di `ai-service/.env` dengan hash berkas model yang benar. Lihat [gee-setup.md](./gee-setup.md) bagian 3.
8. **Entri lapangan masuk bagian "Perlu Perbaikan":**
   - Server menolak data itu. Baca pesan galat, perbaiki data, lalu kirim ulang. Entri lain tetap terkirim.
