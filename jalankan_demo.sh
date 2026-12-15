#!/bin/sh
# Demo JEJAK GAYO dengan satu perintah (macOS/Linux). Ctrl+C menghentikan kedua layanan.
#   ./jalankan_demo.sh           buka demo dengan data yang ada
#   ./jalankan_demo.sh --ulang   hapus basis data lokal, lalu isi lagi lot demo
set -eu
cd "$(dirname "$0")"
ROOT=$PWD

gagal() { echo "GAGAL: $1" >&2; exit 1; }
[ -f web/.env ] && [ -f ai-service/.env ] || gagal "web/.env atau ai-service/.env belum ada. Lihat docs/runbook/demo-day.md."
[ -f ai-service/models/xgboost_gayo.pkl ] || gagal "Model belum ada di ai-service/models/."
[ -d web/node_modules ] || gagal "Jalankan npm install di folder web."
for port in 3000 8000; do
  if curl -s -o /dev/null -m 2 "http://127.0.0.1:$port"; then gagal "Port $port sedang dipakai. Tutup program itu dahulu."; fi
done

cd "$ROOT/web"
if [ "${1:-}" = "--ulang" ]; then rm -f data/jejak.db data/jejak.db-wal data/jejak.db-shm; fi
if [ ! -f data/jejak.db ]; then npm run -s db:migrate >/dev/null && npm run -s db:seed:demo; fi
echo "Menyiapkan aplikasi..."
npm run -s build >/dev/null 2>&1 || gagal "Build web gagal. Jalankan npm run build untuk melihat sebabnya."

"$ROOT/ai-service/scripts/jalankan_mac.sh" >"$ROOT/ai-service/demo.log" 2>&1 &
AI=$!
node node_modules/next/dist/bin/next start -p 3000 >"$ROOT/web/demo.log" 2>&1 &
WEB=$!
trap 'kill $AI $WEB 2>/dev/null || true' EXIT INT TERM

i=0
until curl -s -m 2 http://127.0.0.1:8000/health | grep -q '"model":"loaded"' && curl -s -o /dev/null -m 2 http://127.0.0.1:3000/login; do
  i=$((i + 1)); [ $i -lt 40 ] || gagal "Layanan tidak siap. Baca ai-service/demo.log dan web/demo.log."
  sleep 1
done
echo ""
echo "DEMO SIAP: http://localhost:3000"
echo "Koperasi KOP-DEV, pengguna pengurus, PIN 123456, lot LOT-DEMO-CITRA"
echo "Tekan Ctrl+C untuk berhenti."
wait
