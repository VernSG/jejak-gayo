# ADR-009 — Kebun Lapangan Masuk Lot Saat Dicatat & Bootstrap Cache Offline

- **Status:** Diterima
- **Konteks:** Petugas lapangan sering mencatat kebun saat offline; jika kebun tidak langsung tertaut ke lot, pengurus harus menautkan ulang secara manual.
- **Keputusan:** `lot_id` wajib pada `PlotCreate` (`POST /api/plots` dan `POST /api/sync`). Endpoint `GET /api/field/bootstrap` menyediakan snapshot lot terbuka dan daftar anggota untuk disimpan di IndexedDB (`bootstrap` store) agar dapat dipilih saat offline.
- **Alasan:** Menghilangkan langkah penautan manual dan menjaga alur ujung ke ujung tetap utuh.
- **Alternatif:** Menyimpan kebun tanpa lot lalu menautkan di desktop (ditolak karena rawan tertinggal).
- **Konsekuensi:** (+) Kebun langsung siap dicek setelah sinkron; (−) petugas perlu membuka `/lapangan` sekali saat online untuk mengisi cache bootstrap.
