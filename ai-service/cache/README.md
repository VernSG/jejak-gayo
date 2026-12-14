# Cache Fitur & Thumbnail (`ai-service/cache/`)

Folder ini menyimpan cache hasil inferensi JSON (`<cache_key>.json`) dan thumbnail Sentinel-2 RGB (`<thumb_key>.png`).

- Seluruh berkas di dalam folder ini (kecuali `README.md`) diabaikan oleh `.gitignore`.
- Mode `live` menulis ke cache setelah GEE merespons.
- Mode `cache` hanya membaca dari folder ini.
- Untuk mengisi cache sebelum Demo Day, jalankan `POST /v1/warmup` saat kredensial GEE dan model sudah tersedia (`TODO(JG-AI-005)`).
