# ADR-008 — Manajemen Persetujuan Petani & Izin Nama Terpisah

- **Status:** Diterima
- **Konteks:** Petani memiliki hak memberi, mengubah, atau mencabut persetujuan pemrosesan data serta hak terpisah untuk pencantuman nama di ekspor.
- **Keputusan:** CSV dan GeoJSON memuat kolom `persetujuan` (`YA`/`BELUM`/`TIDAK`) dan `izin_nama` (`YA`/`TIDAK`). Tersedia halaman `/anggota` dan `PATCH /api/farmers/{id}/consent`. Pencabutan (`REVOKED`) menghapus seluruh kebun petani secara cascade sementara baris petani tetap `REVOKED` dan tercatat di `audit_log` (`CONSENT_CHANGE` + `DELETE`) tanpa koordinat. Izin nama disimpan terpisah di `farmers.name_consent`.
- **Alasan:** Memenuhi prinsip privasi berbasis persetujuan (NFR-08) dan mencegah pencantuman nama tanpa izin eksplisit.
- **Alternatif:** Satu kolom persetujuan gabungan untuk pemrosesan dan nama (ditolak karena terlalu kaku bagi koperasi).
- **Konsekuensi:** (+) Kepatuhan privasi jelas dan dapat diaudit; (−) ekspor dengan nama akan ditolak (422) bila ada petani terpilih yang belum `name_consent=1`.
