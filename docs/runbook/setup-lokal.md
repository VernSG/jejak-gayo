# Runbook Setup Lokal (Windows, macOS, Linux)

## 1. Prasyarat Wajib
- **Node.js 20 LTS** (disarankan tepat v20.x agar `better-sqlite3` mendapat *prebuilt binary* tanpa perlu kompilasi C++).
- **npm** (bawaan Node.js 20).
- **Python 3.11+** (disarankan Python 3.11; kompatibel hingga 3.13 untuk mode mock).

### Alat Build untuk `better-sqlite3` (jika prebuild tidak tersedia)
- **Windows (PowerShell):** Gunakan `nvm-windows` (`nvm install 20.18.1; nvm use 20.18.1`) agar memakai biner siap pakai. Jika tetap perlu kompilasi dari sumber, pasang **Visual Studio Build Tools** dengan workload *"Desktop development with C++"*.
- **macOS:** Jalankan `xcode-select --install`.
- **Linux (Ubuntu/Debian):** Jalankan `sudo apt-get install -y build-essential python3`.

---

## 2. Langkah Setup `ai-service/` (FastAPI)

Salin `.env.example` menjadi `.env`:
- **Windows (PowerShell):**
  ```powershell
  cd ai-service
  Copy-Item .env.example .env
  python -m venv .venv
  .\.venv\Scripts\Activate.ps1
  pip install -r requirements.txt
  uvicorn app.main:app --host 0.0.0.0 --port 8000
  ```
- **macOS / Linux:**
  ```bash
  cd ai-service
  cp .env.example .env
  python3 -m venv .venv
  source .venv/bin/activate
  pip install -r requirements.txt
  uvicorn app.main:app --host 0.0.0.0 --port 8000
  ```

Verifikasi:
```bash
curl http://127.0.0.1:8000/health
```
Respons bawaan mode mock: `"status": "ok"`, `"model": "missing"`, `"mode_default": "mock"`.

---

## 3. Langkah Setup `web/` (Next.js + SQLite)

- **Windows (PowerShell):**
  ```powershell
  cd web
  Copy-Item .env.example .env
  npm ci
  npm run db:migrate
  npm run db:seed
  npm run dev
  ```
- **macOS / Linux:**
  ```bash
  cd web
  cp .env.example .env
  npm ci
  npm run db:migrate
  npm run db:seed
  npm run dev
  ```

Buka `http://localhost:3000`. Kredensial dev SINTETIS tercatat di [web/data/seed/README.md](../../web/data/seed/README.md).

---

## 4. Uji GPS di Ponsel (Wajib HTTPS)
Browser memblokir `navigator.geolocation` pada origin non-HTTPS selain `localhost`:
- Untuk uji lokal di ponsel dalam Wi-Fi yang sama: jalankan `npm run dev:https` (`next dev --experimental-https`) atau gunakan terowongan HTTPS (misalnya Cloudflare Tunnel / ngrok) yang mengarah ke port `3000`.

## 5. Menjalankan Seluruh Pengujian
```bash
# Di web/
npm run lint
npm run typecheck
npm test
npm run smoke:e2e
npm run uji:penerimaan

# Di ai-service/ (dengan venv aktif)
pytest
```
