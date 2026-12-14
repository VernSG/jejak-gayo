# ADR-015 — Tabel `check_runs`, Status Lot, & Job In-Process

- **Status:** Diterima
- **Konteks:** Proses cek lot berjalan asinkron (HTTP 202), sehingga dibutuhkan pelacakan status run, pencegahan dua run bersamaan pada lot yang sama, dan pemulihan jika server restart.
- **Keputusan:** Menambah tabel `check_runs` dengan partial unique index `uq_one_running_per_lot` (`WHERE state = 'RUNNING'`). Eksekusi AI dijalankan sebagai job in-process di proses Node yang berjalan lama (`next dev`/`next start`). Saat koneksi DB diinisialisasi setelah restart, run `RUNNING` yang yatim ditandai `FAILED` (`SERVER_RESTARTED`). Status lot: `DRAFT` (belum ada run selesai atau ada kebun baru), `CHECKING` (run berjalan), `READY` (run DONE & semua Hijau), `NEEDS_ACTION` (ada Kuning/Merah).
- **Alasan:** Sederhana tanpa broker antrean tambahan (Redis/BullMQ), sesuai target satu VPS/laptop.
- **Alternatif:** Antrean eksternal Redis (ditolak karena menambah komponen infrastruktur).
- **Konsekuensi:** (+) 100% SQLite; (−) tidak cocok untuk serverless stateless (wajib proses Node persisten).
