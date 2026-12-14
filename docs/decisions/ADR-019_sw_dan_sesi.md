# ADR-019 — Service Worker Native & Sesi Cookie HMAC-SHA256

- **Status:** Diterima (hasil `/grill-me` #4)
- **Konteks:** Halaman `/lapangan` perlu tetap dapat dimuat saat offline (NFR-01, Should), dan sesi cookie `httpOnly` perlu verifikasi cepat tanpa dependensi eksternal berat.
- **Keputusan:** Menggunakan Service Worker native (`web/public/sw.js`) tanpa wrapper build (`@serwist/next` / `next-pwa`) untuk meng-cache app shell `/lapangan`, serta token sesi cookie bertanda HMAC-SHA256 menggunakan `node:crypto` bawaan Node.js.
- **Alasan:** Zero-dependency tambahan, stabil pada Next.js 15 App Router/Turbopack, dan mudah diaudit.
- **Alternatif:** `@serwist/next` dan `iron-session` (ditolak untuk menjaga kesederhanaan build).
- **Konsekuensi:** (+) Build cepat dan bebas konflik webpack; (−) daftar aset app shell di `sw.js` dikelola manual jika rute `/lapangan` bertambah.
