"""
Skrip verifikasi ketersediaan dataset GEE (AlphaEarth, FDP Coffee, Sentinel-2, Cloud Score+).
Jalankan setelah Service Account GEE dipasang di ai-service/secrets/gee-key.json.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.gee_client import init_gee
from app.settings import settings


# Takengon, Aceh Tengah: memastikan citra tersedia di Gayo, bukan hanya di tempat lain.
GAYO_POINT = [96.84, 4.63]


def main() -> int:
    if not init_gee():
        print("GAGAL: Kredensial GEE belum tersedia atau tidak valid.")
        print(f"Periksa GEE_SERVICE_ACCOUNT dan file {settings.GEE_KEY_FILE}")
        return 1

    import ee  # type: ignore

    gayo = ee.Geometry.Point(GAYO_POINT)
    for label, col_id, year in [
        ("AlphaEarth Baseline", settings.EMBEDDING_COLLECTION, settings.BASELINE_YEAR),
        ("AlphaEarth Current", settings.EMBEDDING_COLLECTION, settings.EMBEDDING_YEAR),
        ("FDP Coffee Baseline", settings.FDP_COFFEE_ASSET, settings.BASELINE_YEAR),
        ("FDP Coffee Current", settings.FDP_COFFEE_ASSET, settings.COFFEE_YEAR),
        ("Sentinel-2 SR", settings.S2_COLLECTION, settings.EMBEDDING_YEAR),
        ("Cloud Score+", settings.CLOUD_SCORE_COLLECTION, settings.EMBEDDING_YEAR),
    ]:
        col = ee.ImageCollection(col_id).filterDate(
            f"{year}-01-01", f"{year + 1}-01-01"
        ).filterBounds(gayo)
        count = col.size().getInfo()
        print(f"[CEK] {label} ({col_id}, {year}): {count} citra di Gayo")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
