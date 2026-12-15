#!/bin/sh
# Menjalankan ai-service di macOS tanpa memasang libomp: memakai pustaka OpenMP bawaan scikit-learn.
cd "$(dirname "$0")/.." || exit 1
export DYLD_LIBRARY_PATH="$(echo "$PWD"/.venv/lib/python3.*/site-packages/sklearn/.dylibs)"
exec .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
