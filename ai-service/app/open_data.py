"""
Sumber data satelit terbuka tanpa Service Account Earth Engine (ADR-021).

- AlphaEarth Foundations (CC BY 4.0, Google dan Google DeepMind) dari salinan COG Source Cooperative.
- Sentinel-2 L2A (Copernicus) dari arsip AWS, dicari lewat Earth Search.

Nilai FDP Coffee tidak tersedia di sumber ini, sehingga coffee_p_* selalu None.
Butuh rasterio: pip install -r requirements-open.txt
"""
import io
import json
import logging
import math
import os
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path

import numpy as np
import requests
from PIL import Image

logger = logging.getLogger(__name__)

GRID_CRS = "EPSG:32647"
PIXEL_M = 10.0
BLOCK_PX = 1024
NODATA = -128
THREADS = 16
STAC_URL = "https://earth-search.aws.element84.com/v1/search"
MAX_SCENES = 40
MAX_CLOUD_PCT = 60
MAX_HOLE_SHARE = 0.02  # piksel yang tertutup awan pada semua adegan
# SCL: kosong, rusak, bayangan awan, awan sedang, awan tebal, sirus
SCL_BAD = (0, 1, 3, 8, 9, 10)

os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
os.environ.setdefault("GDAL_HTTP_MAX_RETRY", "4")
os.environ.setdefault("GDAL_HTTP_RETRY_DELAY", "1")
os.environ.setdefault("GDAL_HTTP_TIMEOUT", "60")


@lru_cache
def load_tiles() -> list[dict]:
    """Delapan berkas AlphaEarth 2020 dan 2025 yang mencakup kotak pencarian Gayo."""
    return json.loads((Path(__file__).parent / "aef_tiles_gayo.json").read_text(encoding="utf-8"))


def dequantize(raw: np.ndarray) -> np.ndarray:
    """int8 → [-1, 1] menurut panduan AlphaEarth: ((v / 127.5) ^ 2) * sign(v)."""
    v = raw.astype(np.float64) / 127.5
    return v * np.abs(v)


def _project(lons: list[float], lats: list[float]) -> tuple[np.ndarray, np.ndarray]:
    from rasterio.warp import transform

    xs, ys = transform("EPSG:4326", GRID_CRS, lons, lats)
    return np.array(xs), np.array(ys)


def plot_pixels(plot: dict) -> list[tuple[int, int]]:
    """Piksel grid global (kolom, baris) yang titik tengahnya berada di dalam kebun."""
    geom = plot["geometry"]
    if geom["type"] == "Point":
        (cx,), (cy,) = _project([geom["coordinates"][0]], [geom["coordinates"][1]])
        radius = plot.get("buffer_m") or 30.0
        rings = None
        x0, x1, y0, y1 = cx - radius, cx + radius, cy - radius, cy + radius
    else:
        rings = [_project([p[0] for p in r], [p[1] for p in r]) for r in geom["coordinates"]]
        ox, oy = rings[0]
        x0, x1, y0, y1 = ox.min(), ox.max(), oy.min(), oy.max()
        cx, cy = ox.mean(), oy.mean()

    cols = np.arange(math.floor(x0 / PIXEL_M), math.floor(x1 / PIXEL_M) + 1)
    rows = np.arange(math.floor(y0 / PIXEL_M), math.floor(y1 / PIXEL_M) + 1)
    c, r = (a.ravel() for a in np.meshgrid(cols, rows))
    px, py = (c + 0.5) * PIXEL_M, (r + 0.5) * PIXEL_M
    if rings is None:
        inside = (px - cx) ** 2 + (py - cy) ** 2 <= radius**2
    else:
        inside = np.zeros(len(px), dtype=bool)
        for xs, ys in rings:  # aturan ganjil-genap juga menangani lubang poligon
            for i in range(len(xs) - 1):
                crosses = (ys[i] > py) != (ys[i + 1] > py)
                if not crosses.any():
                    continue
                edge = xs[i] + (py - ys[i]) / (ys[i + 1] - ys[i]) * (xs[i + 1] - xs[i])
                inside ^= crosses & (px < edge)
    if not inside.any():  # kebun lebih kecil daripada satu piksel
        return [(math.floor(cx / PIXEL_M), math.floor(cy / PIXEL_M))]
    return list(zip(c[inside].tolist(), r[inside].tolist()))


def _read_block(url: str, bcol: int, brow: int, band_group: list[int]) -> tuple[list[int], np.ndarray]:
    import rasterio
    from rasterio.windows import Window

    with rasterio.open(url) as src:
        return band_group, src.read(band_group, window=Window(bcol, brow, BLOCK_PX, BLOCK_PX))


def _year_embeddings(pixels: dict[str, list[tuple[int, int]]], year: int) -> dict[str, np.ndarray]:
    """Rata-rata 64 band per kebun. Setiap blok COG dibaca satu kali."""
    tiles = [t for t in load_tiles() if t["year"] == year]
    wanted: dict[tuple, list] = defaultdict(list)
    for pid, pix in pixels.items():
        for col, row in pix:
            for t in tiles:
                c, r = col - round(t["west"] / PIXEL_M), row - round(t["south"] / PIXEL_M)
                if 0 <= c < t["size"] and 0 <= r < t["size"]:
                    key = (t["url"], c // BLOCK_PX * BLOCK_PX, r // BLOCK_PX * BLOCK_PX)
                    wanted[key].append((pid, c % BLOCK_PX, r % BLOCK_PX))
                    break

    samples: dict[str, list[np.ndarray]] = defaultdict(list)
    groups = [list(range(b, b + 4)) for b in range(1, 65, 4)]
    with ThreadPoolExecutor(THREADS) as pool:
        for n, ((url, bcol, brow), items) in enumerate(wanted.items(), 1):
            cs = np.array([i[1] for i in items])
            rs = np.array([i[2] for i in items])
            values = np.empty((64, len(items)), dtype=np.int8)
            for bands, data in pool.map(lambda g: _read_block(url, bcol, brow, g), groups):
                values[[b - 1 for b in bands]] = data[:, rs, cs]
            for k, (pid, _, _) in enumerate(items):
                if not (values[:, k] == NODATA).any():
                    samples[pid].append(dequantize(values[:, k]))
            logger.info("AlphaEarth %s: blok %s dari %s", year, n, len(wanted))
    return {pid: np.mean(v, axis=0) for pid, v in samples.items()}


def extract_features_open(
    plots: list[dict], baseline_year: int, embedding_year: int, _coffee_year: int
) -> dict[str, dict]:
    """Bentuk keluaran sama dengan gee_client.extract_features_gee."""
    pixels = {p["plot_id"]: plot_pixels(p) for p in plots}
    out: dict[str, dict] = {pid: {"coffee_p_base": None, "coffee_p_cur": None} for pid in pixels}
    for year, prefix in ((baseline_year, "e_base"), (embedding_year, "e_cur")):
        for pid, vector in _year_embeddings(pixels, year).items():
            out[pid] |= {f"{prefix}_{i:02d}": float(v) for i, v in enumerate(vector)}
    return out


def search_scenes(bbox: list[float], year: int) -> list[dict]:
    """Adegan Sentinel-2 paling sedikit awan pada satu tahun kalender."""
    resp = requests.post(
        STAC_URL,
        json={
            "collections": ["sentinel-2-l2a"],
            "bbox": bbox,
            "datetime": f"{year}-01-01T00:00:00Z/{year}-12-31T23:59:59Z",
            "query": {"eo:cloud_cover": {"lt": MAX_CLOUD_PCT}},
            "limit": 200,
        },
        timeout=60,
    )
    resp.raise_for_status()
    found = sorted(resp.json()["features"], key=lambda f: f["properties"]["eo:cloud_cover"])
    return found[:MAX_SCENES]


def _scene_rgb(scene: dict, bbox: list[float], size: int) -> np.ndarray | None:
    """Citra warna asli satu adegan pada bbox. Piksel berawan menjadi NaN."""
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.transform import from_bounds
    from rasterio.vrt import WarpedVRT

    grid = {"crs": "EPSG:4326", "transform": from_bounds(*bbox, size, size), "width": size, "height": size}
    try:
        with rasterio.open(scene["assets"]["scl"]["href"]) as src:
            with WarpedVRT(src, resampling=Resampling.nearest, **grid) as vrt:
                bad = np.isin(vrt.read(1), SCL_BAD)
        if bad.all():
            return None
        with rasterio.open(scene["assets"]["visual"]["href"]) as src:
            with WarpedVRT(src, resampling=Resampling.bilinear, **grid) as vrt:
                rgb = vrt.read([1, 2, 3]).astype(np.float32)
    except rasterio.errors.RasterioError as exc:
        logger.warning("Adegan %s dilewati: %s", scene["id"], type(exc).__name__)
        return None
    rgb[:, bad | (rgb.sum(axis=0) == 0)] = np.nan
    return rgb


def composite_png(scenes: list[np.ndarray], dimensions: int) -> bytes:
    """Median piksel bersih, lalu PNG persegi. Gagal bila terlalu banyak piksel selalu berawan."""
    stack = np.stack(scenes)
    if np.isnan(stack).all(axis=0).mean() > MAX_HOLE_SHARE:
        raise ValueError("NO_CLEAR_IMAGE")
    with np.errstate(all="ignore"):
        rgb = np.nan_to_num(np.nanmedian(stack, axis=0))
    rgb = np.clip((rgb / 255 * 1.35) ** 0.75 * 255, 0, 255).astype(np.uint8)
    img = Image.fromarray(rgb.transpose(1, 2, 0)).resize((dimensions, dimensions), Image.Resampling.BICUBIC)
    buf = io.BytesIO()
    img.save(buf, "PNG")
    return buf.getvalue()


def fetch_s2_rgb_thumb_open(bbox: list[float], year: int, dimensions: int = 256) -> bytes:
    scenes = search_scenes(bbox, year)
    size = max(16, round((bbox[3] - bbox[1]) * 111_320 / PIXEL_M))
    with ThreadPoolExecutor(THREADS) as pool:
        images = [a for a in pool.map(lambda s: _scene_rgb(s, bbox, size), scenes) if a is not None]
    if not images:
        raise ValueError("NO_CLEAR_IMAGE")
    return composite_png(images, dimensions)
