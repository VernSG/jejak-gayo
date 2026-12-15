"""00c — Titik latih berlabel PETA Zenodo 20509111 untuk model demo (ADR-021).

Label ini tebakan model lain (ketepatan dilaporkan >80%), bukan kebenaran lapangan.
Blok uji tidak pernah dipakai melatih model pra-rilis pertama, sehingga kedua model dapat dibandingkan.
"""
import argparse
import importlib
from pathlib import Path

import numpy as np
import pandas as pd

from common import TRAINING_DIR

candidates = importlib.import_module("00a_candidate_points")

# (jumlah titik, maksimum per blok). Nonvegetasi hanya ada di sedikit blok.
QUOTA = {
    "HUTAN_ALAMI": (500, 3),
    "KOPI_BERPELINDUNG": (600, 8),
    "LAHAN_BARU_DIBUKA": (600, 6),
    "NON_VEGETASI": (300, 12),
}
SPACING_PX = 5


def merge_coffee(masks: dict) -> dict:
    """Citra 10 m tidak dapat membedakan kopi dengan dan tanpa naungan."""
    out = dict(masks)
    out["KOPI_BERPELINDUNG"] = out["KOPI_BERPELINDUNG"] | out.pop("KOPI_TANPA_NAUNGAN")
    return out


def choose_test_blocks(all_blocks: list, old_dev: set, old_holdout: set, n_new: int, seed: int) -> set:
    """Blok hold-out lama ditambah blok acak yang belum pernah dipakai."""
    unused = sorted(set(all_blocks) - old_dev - old_holdout)
    picked = np.random.default_rng(seed).choice(unused, size=n_new, replace=False)
    return old_holdout | {int(b) for b in picked}


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--maps", type=Path, required=True, help="folder berisi HLS_ID2020/2024_majority.tif")
    p.add_argument("--old-points", type=Path, default=TRAINING_DIR / "labels/pra_rilis_ai/label_ai_500.csv")
    p.add_argument("--old-holdout", nargs="+", required=True, help="block_id hold-out model pertama")
    p.add_argument("--new-test-blocks", type=int, default=60)
    p.add_argument("--out", type=Path, default=TRAINING_DIR / "labels/demo_peta")
    p.add_argument("--seed", type=int, default=42)
    args = p.parse_args(argv)

    from rasterio.warp import transform

    grids, origin, crs, blocks = candidates.read_maps(args.maps)
    masks = merge_coffee(candidates.strata_masks(*grids))

    old = pd.read_csv(args.old_points)
    xs, ys = transform("EPSG:4326", crs, old["lon"].tolist(), old["lat"].tolist())
    old_block = (np.array(ys) // candidates.BLOCK_M).astype(int) * 100_000 + (
        np.array(xs) // candidates.BLOCK_M
    ).astype(int)
    is_holdout = old["block_id"].isin(args.old_holdout).to_numpy()
    test = choose_test_blocks(
        np.unique(blocks).tolist(), set(old_block[~is_holdout].tolist()),
        set(old_block[is_holdout].tolist()), args.new_test_blocks, args.seed,
    )

    parts = [
        candidates.sample_points({k: masks[k]}, blocks, total, cap, SPACING_PX, args.seed)
        for k, (total, cap) in QUOTA.items()
    ]
    pts = candidates.add_lonlat(pd.concat(parts, ignore_index=True), origin, crs)
    pts["id"] = [f"PT{i:04d}" for i in range(1, len(pts) + 1)]
    pts["split"] = np.where(pts["block"].isin(test), "U", "L")
    pts["block_id"] = pts["split"] + pts["block"].astype(str)
    out = pts[["id", "lat", "lon"]].assign(
        label=pts["stratum"], labeler_a="peta Zenodo 20509111", labeler_b="", block_id=pts["block_id"]
    )
    args.out.mkdir(parents=True, exist_ok=True)
    out.to_csv(args.out / "samples_peta_v1.csv", index=False)
    print(pd.crosstab(pts["stratum"], pts["split"]).to_string())
    print(pts.groupby("split")["block_id"].nunique().to_dict(), "blok (L = latih, U = uji)")


if __name__ == "__main__":
    main()
