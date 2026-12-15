"""Membuat gambar satelit halaman depan di web/public/depan/.

- demo-14-2020.jpg dan demo-14-2025.jpg: Sentinel-2 selebar 2,4 km di sekitar titik contoh DEMO-14.
- kebun-<kode>-<tahun>.jpg: citra kecil yang sama dengan isi aplikasi, disalin dari cache.

    python scripts/buat_citra_depan.py
"""

from __future__ import annotations

import io
import math
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "ai-service"))

from PIL import Image  # noqa: E402

from app.open_data import fetch_s2_rgb_thumb_open  # noqa: E402

OUT = ROOT / "web" / "public" / "depan"
HALF_M = 1200
LON, LAT = 97.107658, 4.756848
PLOTS = ("DEMO-04", "DEMO-16", "DEMO-19")


def save(png: bytes, name: str) -> None:
    Image.open(io.BytesIO(png)).convert("RGB").save(OUT / name, quality=84, optimize=True)
    print(name)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    dlat = HALF_M / 111_320
    dlon = dlat / math.cos(math.radians(LAT))
    for year in (2020, 2025):
        save(
            fetch_s2_rgb_thumb_open([LON - dlon, LAT - dlat, LON + dlon, LAT + dlat], year, 960),
            f"demo-14-{year}.jpg",
        )
    db = sqlite3.connect(f"file:{ROOT / 'web/data/jejak.db'}?mode=ro", uri=True)
    for code in PLOTS:
        keys = db.execute(
            "SELECT c.thumb_base_key, c.thumb_cur_key FROM checks c JOIN plots p ON p.id = c.plot_id "
            "WHERE p.plot_code = ? AND c.thumb_base_key IS NOT NULL ORDER BY c.created_at DESC LIMIT 1",
            (code,),
        ).fetchone()
        for year, key in zip((2020, 2025), keys):
            save((ROOT / "ai-service/cache" / f"{key}.png").read_bytes(), f"kebun-{code[-2:]}-{year}.jpg")


if __name__ == "__main__":
    main()
