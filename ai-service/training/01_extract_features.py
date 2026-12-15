"""01 — Ekstraksi 196 fitur AlphaEarth + FDP Coffee untuk sampel berlabel (JG-TRN-001)."""
import argparse
from pathlib import Path

import pandas as pd

from common import FEATURE_NAMES, TRAINING_DIR, load_labels

from app import gee_client, open_data
from app.features import build_vector
from app.settings import settings

BATCH = 50


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--labels", type=Path, default=TRAINING_DIR / "labels/samples_v1.csv")
    p.add_argument("--out", type=Path, default=TRAINING_DIR / "labels/features_v1.csv")
    p.add_argument("--buffer", type=float, default=settings.DEFAULT_BUFFER_M)
    p.add_argument("--source", choices=["gee", "open"], default=settings.DATA_SOURCE)
    args = p.parse_args(argv)
    extract = gee_client.extract_features_gee if args.source == "gee" else open_data.extract_features_open
    # Sumber terbuka membaca setiap blok satu kali, jadi semua titik dikirim sekaligus.
    size = BATCH if args.source == "gee" else 100_000

    df = load_labels(args.labels)
    print("Sampel per kelas:", df["label"].value_counts().to_dict())

    rows, skipped = [], []
    for start in range(0, len(df), size):
        batch = df.iloc[start : start + size]
        plots = [
            {
                "plot_id": r.id,
                "input_mode": "POINT",
                "geometry": {"type": "Point", "coordinates": [r.lon, r.lat]},
                "buffer_m": args.buffer,
            }
            for r in batch.itertuples()
        ]
        extracted = extract(
            plots, settings.BASELINE_YEAR, settings.EMBEDDING_YEAR, settings.COFFEE_YEAR
        )
        for r in batch.itertuples():
            try:
                x, _ = build_vector(extracted.get(r.id) or {})
            except ValueError:
                skipped.append(r.id)
                continue
            rows.append([r.id, r.label, r.block_id, *x.tolist()])

    if not rows:
        raise SystemExit("Tidak ada sampel dengan data satelit lengkap.")
    pd.DataFrame(rows, columns=["id", "label", "block_id", *FEATURE_NAMES]).to_csv(
        args.out, index=False
    )
    print(f"{len(rows)} sampel disimpan ke {args.out}. Tanpa data satelit: {skipped}")


if __name__ == "__main__":
    main()
