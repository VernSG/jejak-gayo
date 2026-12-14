# JEJAK GAYO

Aplikasi web pra-pemeriksaan kebun kopi Gayo terhadap aturan bebas deforestasi Uni Eropa (**EUDR**) untuk **Aceh FoodTech–Deeptech Hackathon POLIVEN 2026**.

> **Status saat ini:** Berjalan penuh ujung ke ujung dalam **mode simulasi (`AI_MODE=mock`)** dengan data dev **SINTETIS** tanpa akses Google Earth Engine (GEE).

## Cara Cepat Menjalankan (Mode Simulasi / Mock)

1. Salin berkas konfigurasi contoh:
   - `web/.env.example` → `web/.env`
   - `ai-service/.env.example` → `ai-service/.env`
2. Jalankan layanan AI (`ai-service/`):
   ```bash
   cd ai-service
   python -m venv .venv
   # Windows PowerShell: .\.venv\Scripts\Activate.ps1
   # macOS/Linux:        source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```
3. Jalankan aplikasi web (`web/`):
   ```bash
   cd web
   npm install
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```
4. Buka `http://localhost:3000`. Kredensial dev SINTETIS tersedia di [web/data/seed/README.md](web/data/seed/README.md).

## Struktur Monorepo & Dokumentasi

- [docs/README.md](docs/README.md) — Indeks dokumentasi lengkap (fitur F0–F6, ADR, runbook lintas OS, RTM, backlog).
- [docs/runbook/setup-lokal.md](docs/runbook/setup-lokal.md) — Panduan setup Windows (PowerShell), macOS, dan Linux.
- [shared/contracts/openapi.yaml](shared/contracts/openapi.yaml) — Kontrak API v1.1 tunggal untuk `web/` dan `ai-service/`.
- [docs/status/BACKLOG.md](docs/status/BACKLOG.md) — Daftar tugas tersisa (`TODO(JG-...)`) beserta prioritas P0/P1/P2.
