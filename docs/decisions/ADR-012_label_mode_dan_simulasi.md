# ADR-012 — Pembedaan Label Mode CACHE vs MOCK & Penanda Simulasi

- **Status:** Diterima
- **Konteks:** Menyamakan label mode `cache` dan `mock` berisiko membuat juri/pengguna mengira data contoh sintetis adalah hasil GEE yang tersimpan.
- **Keputusan:** Mode `cache` menampilkan *"MODE DEMO — DATA TERSIMPAN"*, sedangkan mode `mock` menampilkan *"MODE SIMULASI — DATA CONTOH"*. Ekspor dari run `mock` wajib menyertakan `simulation: true` di GeoJSON dan watermark simulasi di PDF.
- **Alasan:** Transparansi ilmiah dan etika pelaporan kepada juri serta pengguna.
- **Alternatif:** Satu label generik untuk semua mode non-live (ditolak).
- **Konsekuensi:** (+) Tidak ada salah paham antara data tersimpan dan data contoh; (−) `evidence_packages` menyimpan kolom `is_simulation`.
