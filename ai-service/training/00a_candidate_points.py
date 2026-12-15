"""00a — Titik calon untuk dua pelabel dari peta kopi Zenodo 20509111 (JG-TRN-001).

Kelas peta hanya dipakai untuk MEMILIH lokasi. Kelas itu bukan label.
Butuh rasterio, yang tidak dipakai layanan: pip install rasterio==1.5.2
"""
import argparse
from pathlib import Path
from xml.sax.saxutils import escape

import numpy as np
import pandas as pd
from scipy.ndimage import label as components
from scipy.ndimage import minimum_filter

PIXEL_M = 30
BLOCK_M = 5000
# Kotak pencarian, BUKAN batas administrasi (lihat JG-GEO-001).
GAYO_BBOX = (96.45, 4.25, 97.35, 4.95)
MAX_COMPONENT_PX = 11_000  # sekitar 1.000 ha; mengeluarkan Danau Laut Tawar


def strata_masks(base: np.ndarray, cur: np.ndarray, max_component_px: int = MAX_COMPONENT_PX) -> dict:
    """Kelas peta: 0 nonvegetasi, 1 jarang, 2 sawah, 3 lebat, 4 kopi naungan, 5 kopi terbuka."""
    parts, _ = components(base == 0)
    small = np.bincount(parts.ravel()) <= max_component_px
    raw = {
        "HUTAN_ALAMI": (base == 3) & (cur == 3),
        "KOPI_BERPELINDUNG": (base == 4) & (cur == 4),
        "KOPI_TANPA_NAUNGAN": (base == 5) & (cur == 5),
        "LAHAN_BARU_DIBUKA": (base == 3) & np.isin(cur, [0, 1, 5]),
        "NON_VEGETASI": (base == 0) & (cur == 0) & small[parts],
    }
    # Jendela 3x3 piksel menutup radius 30 m yang dibaca model.
    return {
        k: minimum_filter(m.astype(np.uint8), 3, mode="constant").astype(bool) for k, m in raw.items()
    }


def sample_points(
    masks: dict, blocks: np.ndarray, per_class: int, per_block: int, spacing: int, seed: int
) -> pd.DataFrame:
    """Jumlah sama per kelas, dengan batas per blok. Blok dengan kelas terbanyak dipakai dahulu."""
    rng = np.random.default_rng(seed)
    cells = {k: rng.permutation(np.argwhere(m)) for k, m in masks.items()}
    owner = {k: blocks[c[:, 0], c[:, 1]] for k, c in cells.items()}
    richness: dict[int, int] = {}
    for o in owner.values():
        ids, n = np.unique(o, return_counts=True)
        for block in ids[n >= per_block]:
            richness[int(block)] = richness.get(int(block), 0) + 1
    order = sorted(rng.permutation(sorted(richness)).tolist(), key=lambda b: -richness[b])

    rows: list[dict] = []
    taken = np.empty((0, 2), dtype=int)
    # Kelas paling jarang lebih dahulu, agar jarak minimum tidak menghabiskan lokasinya.
    for stratum in sorted(cells, key=lambda k: len(cells[k])):
        total = 0
        for block in order:
            found = 0
            for p in cells[stratum][owner[stratum] == block]:
                if found == per_block or total == per_class:
                    break
                if (np.abs(taken - p).max(axis=1) < spacing).any():
                    continue
                taken = np.vstack([taken, p])
                rows.append({"row": p[0], "col": p[1], "block": block, "stratum": stratum, "round": found})
                found += 1
                total += 1
        if total < per_class:
            raise SystemExit(f"{stratum}: hanya {total} titik. Kurangi --per-class atau naikkan --per-block.")
    df = pd.DataFrame(rows)
    df["order"] = rng.random(len(df))
    return df.sort_values(["round", "order"]).drop(columns="order").reset_index(drop=True)


def kml(points: pd.DataFrame) -> str:
    """Lingkaran 30 m per titik untuk Google Earth Pro. Tanpa kelas peta."""
    angles = np.linspace(0, 2 * np.pi, 25)
    marks = []
    for p in points.itertuples():
        ring = " ".join(
            f"{p.lon + PIXEL_M * np.cos(t) / (111_320 * np.cos(np.radians(p.lat))):.7f},"
            f"{p.lat + PIXEL_M * np.sin(t) / 110_574:.7f},0"
            for t in angles
        )
        marks.append(
            f"<Placemark><name>{escape(p.id)}</name><styleUrl>#c</styleUrl><MultiGeometry>"
            f"<Point><coordinates>{p.lon:.6f},{p.lat:.6f},0</coordinates></Point>"
            f"<LinearRing><tessellate>1</tessellate><coordinates>{ring}</coordinates></LinearRing>"
            "</MultiGeometry></Placemark>"
        )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document>'
        "<name>JEJAK GAYO - titik calon</name>"
        '<Style id="c"><LineStyle><color>ff00ffff</color><width>2</width></LineStyle></Style>\n'
        + "\n".join(marks)
        + "\n</Document></kml>\n"
    )


def read_maps(folder: Path):
    """Kelas peta 2020 dan 2024, transformasi, CRS, dan nomor blok 5 km per piksel."""
    import rasterio
    from rasterio.warp import transform_bounds
    from rasterio.windows import from_bounds

    grids = []
    for year in (2020, 2024):
        with rasterio.open(folder / f"HLS_ID{year}_majority.tif") as src:
            box = transform_bounds("EPSG:4326", src.crs, *GAYO_BBOX)
            window = from_bounds(*box, src.transform).round_offsets().round_lengths()
            grids.append(src.read(1, window=window))
            origin, crs = src.window_transform(window), src.crs

    h, w = grids[0].shape
    bx = ((origin.c + (np.arange(w) + 0.5) * origin.a) // BLOCK_M).astype(int)
    by = ((origin.f + (np.arange(h) + 0.5) * origin.e) // BLOCK_M).astype(int)
    return grids, origin, crs, by[:, None] * 100_000 + bx[None, :]


def add_lonlat(pts: pd.DataFrame, origin, crs) -> pd.DataFrame:
    from rasterio.warp import transform

    xs = origin.c + (pts["col"] + 0.5) * origin.a
    ys = origin.f + (pts["row"] + 0.5) * origin.e
    lon, lat = transform(crs, "EPSG:4326", xs.tolist(), ys.tolist())
    return pts.assign(lon=np.round(lon, 6), lat=np.round(lat, 6))


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--maps", type=Path, required=True, help="folder berisi HLS_ID2020/2024_majority.tif")
    p.add_argument("--out", type=Path, default=Path(__file__).parent / "labels/candidates_v1")
    p.add_argument("--per-class", type=int, default=100)
    p.add_argument("--per-block", type=int, default=5)
    p.add_argument("--seed", type=int, default=42)
    args = p.parse_args(argv)
    if (args.out / "pelabel_a.csv").exists():
        raise SystemExit(f"{args.out} sudah berisi lembar label. Pakai --out lain agar tidak tertimpa.")

    grids, origin, crs, blocks = read_maps(args.maps)
    pts = sample_points(strata_masks(*grids), blocks, args.per_class, args.per_block, 5, args.seed)

    pts = add_lonlat(pts, origin, crs)
    pts["id"] = [f"GY{i:04d}" for i in range(1, len(pts) + 1)]
    names = {b: f"B{i:02d}" for i, b in enumerate(sorted(pts["block"].unique()), 1)}
    pts["block_id"] = pts["block"].map(names)

    args.out.mkdir(parents=True, exist_ok=True)
    sheet = pts[["id", "lat", "lon", "block_id"]].assign(
        google_maps=[f"https://www.google.com/maps/@{a:.6f},{o:.6f},150m/data=!3m1!1e3" for a, o in zip(pts.lat, pts.lon)],
        label="", tahun_citra_lama="", tahun_citra_baru="", catatan="",
    )
    for who in ("a", "b"):
        sheet.to_csv(args.out / f"pelabel_{who}.csv", index=False)
    (args.out / "titik_calon.kml").write_text(kml(pts), encoding="utf-8")
    pts[["id", "stratum"]].to_csv(args.out / "JANGAN_DIBUKA_kelas_peta.csv", index=False)
    print(f"{len(pts)} titik di {pts['block'].nunique()} blok disimpan ke {args.out}")
    print(pts["stratum"].value_counts().to_string())


if __name__ == "__main__":
    main()
