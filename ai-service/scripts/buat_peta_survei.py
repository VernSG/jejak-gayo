"""Membuat dua peta kontur: web/public/peta-gayo.svg untuk halaman depan, dan
web/assets/laporan/peta-dasar.json untuk peta kebun di laporan PDF.

Sumber: Copernicus DEM GLO-90 (AWS Open Data). Kontur dan tepi Danau Laut Tawar berasal dari
data elevasi nyata, bukan gambar acak. Cukup dijalankan sekali; hasilnya ikut di repo, sehingga
halaman depan dan ekspor PDF tidak butuh internet.

    python scripts/buat_peta_survei.py
"""

from __future__ import annotations

import json
import math
import os
from collections import defaultdict
from pathlib import Path

os.environ.setdefault("AWS_NO_SIGN_REQUEST", "YES")

import numpy as np
import rasterio
from rasterio.merge import merge
from scipy import ndimage

# Barat, selatan, timur, utara. Sama dengan BINGKAI di web/app/_depan/kebunContoh.ts.
BOUNDS = (96.577, 4.455, 97.177, 4.786)
WIDTH = 1600
INTERVAL_M = 100
INDEX_EVERY = 5
LAKE_LEVEL_M = 1231.0
OUT = Path(__file__).resolve().parents[2] / "web" / "public" / "peta-gayo.svg"
# Peta dasar laporan menutup seluruh wilayah kerja. x = (bujur - barat) * cos(lintang tengah),
# y = utara - lintang, keduanya dikali UNIT, sehingga skala mendatar dan tegak sama.
REPORT_BOUNDS = (96.1, 4.1, 97.7, 5.0)
REPORT_INTERVAL_M = 250
REPORT_INDEX_EVERY = 4
REPORT_UNIT = 1000
REPORT_OUT = OUT.parents[1] / "assets" / "laporan" / "peta-dasar.json"
TILE = (
    "/vsicurl/https://copernicus-dem-90m.s3.amazonaws.com/"
    "Copernicus_DSM_COG_30_N04_00_E{lon:03d}_00_DEM/Copernicus_DSM_COG_30_N04_00_E{lon:03d}_00_DEM.tif"
)


def load_dem(bounds: tuple = BOUNDS) -> np.ndarray:
    sources = [rasterio.open(TILE.format(lon=lon)) for lon in (96, 97)]
    grid = merge(sources, bounds=bounds)[0][0].astype(float)
    hole = grid <= 0  # satu kolom kosong di sambungan 97° BT
    if hole.any():
        nearest = ndimage.distance_transform_edt(hole, return_distances=False, return_indices=True)
        grid = grid[tuple(nearest)]
    return grid


def trace(grid: np.ndarray, level: float) -> list[np.ndarray]:
    """Marching squares, lalu ruas disambung menjadi garis. Titik dalam koordinat (kolom, baris)."""
    above = grid > level
    links: dict[tuple, list[tuple]] = defaultdict(list)
    points: dict[tuple, tuple[float, float]] = {}

    def cross(r: int, c: int, horizontal: bool) -> tuple:
        key = (r, c, horizontal)
        a = grid[r, c]
        b = grid[r, c + 1] if horizontal else grid[r + 1, c]
        t = (level - a) / (b - a)
        points[key] = (c + t, r) if horizontal else (c, r + t)
        return key

    mixed = ~(
        (above[:-1, :-1] == above[:-1, 1:])
        & (above[:-1, :-1] == above[1:, :-1])
        & (above[:-1, :-1] == above[1:, 1:])
    )
    for r, c in zip(*np.nonzero(mixed)):
        tl, tr, br, bl = above[r, c], above[r, c + 1], above[r + 1, c + 1], above[r + 1, c]
        edges = []
        if tl != tr:
            edges.append(cross(r, c, True))
        if tr != br:
            edges.append(cross(r, c + 1, False))
        if br != bl:
            edges.append(cross(r + 1, c, True))
        if bl != tl:
            edges.append(cross(r, c, False))
        if len(edges) == 4 and tl:  # pelana: pasangkan agar sisi tinggi tetap terpisah
            edges = [edges[0], edges[3], edges[1], edges[2]]
        for a, b in zip(edges[::2], edges[1::2]):
            links[a].append(b)
            links[b].append(a)

    lines = []
    ends = [k for k, v in links.items() if len(v) == 1]
    for start in ends + list(links):
        if not links[start]:
            continue
        path, cur = [start], start
        while links[cur]:
            nxt = links[cur].pop()
            links[nxt].remove(cur)
            path.append(nxt)
            cur = nxt
        lines.append(np.array([points[k] for k in path]))
    return lines


def simplify(line: np.ndarray, tol: float) -> np.ndarray:
    """Douglas-Peucker."""
    if len(line) < 3:
        return line
    a, b = line[0], line[-1]
    d = b - a
    norm = np.hypot(*d)
    rel = line - a
    dist = np.hypot(*rel.T) if norm < 1e-9 else np.abs(d[0] * rel[:, 1] - d[1] * rel[:, 0]) / norm
    i = int(dist.argmax())
    if dist[i] <= tol:
        return np.array([a, b])
    return np.vstack([simplify(line[: i + 1], tol)[:-1], simplify(line[i:], tol)])


def to_path(line: np.ndarray, scale: float, tol: float = 0.22) -> str:
    """Garis halus: titik sudut menjadi kendali kurva kuadrat, ujung kurva di tengah ruas."""
    closed = np.allclose(line[0], line[-1])
    pts = simplify(line, tol) * scale
    mids = (pts[:-1] + pts[1:]) / 2
    if closed:
        knots = [*zip(pts[1:-1], mids[1:]), (pts[0], mids[0])]
        start = mids[0]
    else:
        knots = [*zip(pts[1:-1], mids[1:])] or []
        start = pts[0]
    cur = np.round(start, 1)
    out = [f"M{cur[0]:g} {cur[1]:g}"]
    for ctrl, end in knots:
        end = np.round(end, 1)
        c, e = np.round(ctrl - cur, 1), np.round(end - cur, 1)
        out.append(f"q{c[0]:g} {c[1]:g} {e[0]:g} {e[1]:g}")
        cur = end
    if closed:
        out.append("z")
    else:
        out.append(f"L{pts[-1][0]:.1f} {pts[-1][1]:.1f}")
    return "".join(out)


def find_lake(grid: np.ndarray) -> np.ndarray:
    labels, n = ndimage.label(np.abs(grid - LAKE_LEVEL_M) < 0.6)
    sizes = ndimage.sum(np.ones_like(grid), labels, range(1, n + 1))
    return ndimage.binary_fill_holes(labels == 1 + int(np.argmax(sizes)))


def report_map() -> None:
    west, south, east, north = REPORT_BOUNDS
    grid = load_dem(REPORT_BOUNDS)
    kx = math.cos(math.radians((south + north) / 2))
    to_unit = np.array([(east - west) * kx, north - south]) * REPORT_UNIT
    smooth = ndimage.zoom(ndimage.gaussian_filter(grid, 3.2), 0.4, order=1)

    def paths(lines: list[np.ndarray], shape: tuple, least: int) -> str:
        unit = to_unit / (np.array(shape[::-1]) - 1)
        return "".join(to_path(x * unit, 1.0, 0.5 * unit[0]) for x in lines if len(x) >= least)

    thin, heavy = "", ""
    for k in range(1, int(smooth.max() // REPORT_INTERVAL_M) + 1):
        d = paths(trace(smooth, k * REPORT_INTERVAL_M), smooth.shape, 16)
        if k % REPORT_INDEX_EVERY == 0:
            heavy += d
        else:
            thin += d
    lake = paths(trace(ndimage.gaussian_filter(find_lake(grid).astype(float), 1.0), 0.5), grid.shape, 40)
    REPORT_OUT.write_text(
        json.dumps(
            {
                "sumber": "Copernicus DEM GLO-90",
                "west": west, "north": north, "kx": round(kx, 6), "unit": REPORT_UNIT,
                "kontur": thin, "konturIndeks": heavy, "danau": lake,
            }
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"{REPORT_OUT} {REPORT_OUT.stat().st_size / 1024:.0f} KB")


def main() -> None:
    report_map()
    grid = load_dem()
    lake = find_lake(grid)

    smooth = ndimage.zoom(ndimage.gaussian_filter(grid, 1.3), 0.8, order=1)
    lake_f = ndimage.gaussian_filter(lake.astype(float), 1.0)
    scale = WIDTH / (smooth.shape[1] - 1)
    height = round((smooth.shape[0] - 1) * scale)
    lake_scale = WIDTH / (grid.shape[1] - 1)

    thin, heavy = [], []
    lo = int(np.ceil(smooth.min() / INTERVAL_M))
    for k in range(lo, int(smooth.max() // INTERVAL_M) + 1):
        for line in trace(smooth, k * INTERVAL_M):
            if len(line) >= 14:
                (heavy if k % INDEX_EVERY == 0 else thin).append(to_path(line, scale))
    shore = [to_path(x, lake_scale) for x in trace(lake_f, 0.5) if len(x) > 40]

    OUT.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {height}" fill="none">'
        "<!-- Kontur 100 m. Sumber: Copernicus DEM GLO-90. Dibuat oleh ai-service/scripts/buat_peta_survei.py -->"
        f'<path stroke="#b98a6d" stroke-opacity=".55" stroke-width=".8" d="{"".join(thin)}"/>'
        f'<path stroke="#a4714f" stroke-opacity=".8" stroke-width="1.5" d="{"".join(heavy)}"/>'
        f'<path fill="#d3e2ea" stroke="#54889f" stroke-width="1.6" d="{"".join(shore)}"/>'
        "</svg>\n",
        encoding="utf-8",
    )
    print(f"{OUT} {OUT.stat().st_size / 1024:.0f} KB, {WIDTH}x{height}, elevasi {grid.min():.0f}-{grid.max():.0f} m")


if __name__ == "__main__":
    main()
