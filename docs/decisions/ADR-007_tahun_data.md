# ADR-007 — Tahun Data Terkonfigurasi & Penamaan Fitur Netral Tahun

- **Status:** Diterima
- **Konteks:** Katalog FDP Coffee `model_2026a` hanya tersedia untuk 2018–2024, sedangkan AlphaEarth tahun berjalan ditargetkan 2025 (dengan kemungkinan fallback ke 2024 jika 2025 belum tersedia). Penamaan fitur seperti `coffee_p2025` akan menyesatkan dan mengunci kode pada satu tahun.
- **Keputusan:** Baseline = 2020, Embedding tahun saat ini = 2025 (fallback 2024 bila belum tersedia di EE), FDP Coffee = 2020 vs 2024. Semua tahun dikonfigurasi lewat env (`BASELINE_YEAR`, `EMBEDDING_YEAR`, `COFFEE_YEAR`), bukan di-hardcode. Nama fitur menggunakan bentuk netral tahun (`e_base_*`, `e_cur_*`, `d_*`, `cos_sim`, `euclid_dist`, `coffee_p_base`, `coffee_p_cur`), dan tahun disimpan di metadata model serta tabel `check_runs`.
- **Alasan:** Menjamin konsistensi antara pelatihan, inferensi, dan audit hasil, serta mencegah klaim keliru mengenai periode deteksi deforestasi.
- **Alternatif:** Mengunci tahun 2025 di seluruh kode dan skema (ditolak karena berisiko saat dataset belum tersedia).
- **Konsekuensi:** (+) Pergantian tahun cukup lewat konfigurasi + pelatihan ulang; UI/PDF wajib menyatakan pembukaan setelah tahun data terakhir tidak terdeteksi. (−) `ai-service` harus memvalidasi kesesuaian `years` model dan `/health`.
