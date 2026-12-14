# ADR-017 — Login Kode Koperasi + Username + PIN (`bcryptjs`) & Lockout

- **Status:** Diterima
- **Konteks:** Satu instance dapat melayani lebih dari satu koperasi (`cooperatives.code`), dan PIN tidak boleh di-hash dengan pustaka native C++ yang menyulitkan build lintas OS.
- **Keputusan:** Login memakai `{cooperative_code, username, pin}`. Hash PIN menggunakan `bcryptjs` (pure JS). Akun dikunci setelah `LOGIN_MAX_FAILED` (default 5) percobaan gagal selama `LOGIN_LOCK_MINUTES` (default 15) menit dengan HTTP 423 `ACCOUNT_LOCKED`. Bila sesi habis (401) saat sinkron `/api/sync`, antrean IndexedDB tetap utuh dan UI meminta login ulang.
- **Alasan:** Portabel di Windows/macOS/Linux dan melindungi antrean offline petugas.
- **Alternatif:** `argon2` native (ditolak karena risiko kompilasi native).
- **Konsekuensi:** (+) Tidak ada kehilangan data saat sesi kedaluwarsa; (−) petugas perlu login ulang jika sesi > 12 jam.
