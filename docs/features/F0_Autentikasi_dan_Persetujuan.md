# F0 — Autentikasi, Akses per Koperasi, dan Persetujuan Petani

## Ringkasan dan nilai bagi pengguna
Menjamin data koperasi terisolasi dari koperasi lain (`cooperative_id`) serta memastikan pemrosesan dan pencantuman nama petani hanya dilakukan atas persetujuan eksplisit pemilik data.

## User story dan persona
- **P1 — Pengurus Koperasi:** Ingin mengelola anggota, persetujuan data (`GRANTED`/`PENDING`/`REVOKED`), dan izin pencantuman nama (`name_consent`) dari halaman `/anggota`.
- **P2 — Petugas Lapangan:** Ingin login memakai kode koperasi + username + PIN dan tidak kehilangan antrean offline bila sesi berakhir (401).

## Alur ujung ke ujung
```mermaid
sequenceDiagram
  participant U as Browser
  participant API as Next.js API
  participant DB as SQLite
  U->>API: POST /api/auth/login {cooperative_code, username, pin}
  API->>DB: Cek user & pin_hash (bcryptjs) + lockout
  API-->>U: 200 Set-Cookie jg_session (httpOnly)
  U->>API: PATCH /api/farmers/{id}/consent {REVOKED}
  API->>DB: Hapus plots cascade + simpan audit_log (tanpa koordinat)
  API-->>U: 200 {farmer, deleted_plots}
```

## Modul yang terlibat
- [web/lib/auth/README.md](../../web/lib/auth/README.md)
- [web/lib/db/README.md](../../web/lib/db/README.md)
- [web/app/api/README.md](../../web/app/api/README.md)

## Layar dan state UI
- **Empty:** Belum ada anggota terdaftar di `/anggota`.
- **Loading:** Tombol "Memeriksa…" saat login.
- **Offline-Queued:** Jika sesi berakhir (401) saat `/lapangan` sinkron, antrean tetap utuh dan banner meminta login ulang.
- **Error:** 401 `INVALID_CREDENTIALS`, 423 `ACCOUNT_LOCKED`. Akses lintas koperasi: 403 untuk lot, 404 untuk kebun dan petani (ADR-020).
- **Success:** Daftar anggota tampil; pencabutan persetujuan menampilkan jumlah kebun yang dihapus.

## API dan data
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET/POST /api/farmers`, `PATCH /api/farmers/{id}/consent`
- Tabel: `cooperatives` (`code`), `users` (`username`, `failed_pin_count`, `locked_until`), `farmers` (`consent_status`, `name_consent`), `audit_log`.

## Kriteria penerimaan
```gherkin
Feature: Autentikasi dan Persetujuan Petani
  Scenario: Pencabutan persetujuan menghapus kebun
    Given petani "SINTETIS-01" memiliki 1 kebun
    When pengurus mengubah status menjadi "REVOKED"
    Then semua kebun petani tersebut terhapus dari plots
    And baris petani tetap berstatus "REVOKED" dan tercatat di audit_log
```

## Definisi selesai
- Login dengan lockout berjalan, akses lintas koperasi ditolak (403 atau 404, ADR-020), pencabutan `REVOKED` menghapus kebun & tercatat di `audit_log`.

## Rencana implementasi lanjutan
- Tidak ada tugas P0 tersisa untuk mode dasar; hardening produksi (rotasi secret & HTTPS) pada fase pilot (`TODO(JG-AUTH-001)`, P2).

## Pengujian
- `SEC-02`, `SEC-04`, `SEC-06`, `TC-25`, `TC-29`, `web/tests/auth.test.ts`.
- Hasil: [F0_HASIL.md](../hasil/F0_HASIL.md).

## Risiko dan batasan
- Cookie membutuhkan HTTPS pada domain produksi/staging.
