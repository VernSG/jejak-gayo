"""05 — Membandingkan artefak model pada blok uji yang tidak dipakai keduanya (ADR-021).

Acuan = label pada berkas fitur. Untuk data `demo_peta`, acuan itu PETA, bukan kebenaran lapangan.
"""
import argparse
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from common import CLASSES, confusion, metrics


def evaluate(artifact: dict, df: pd.DataFrame, cos_min: float, confidence_min: float = 0.8) -> dict:
    proba = artifact["model"].predict_proba(df[artifact["feature_names"]].to_numpy(dtype=np.float32))
    pred = np.array([artifact["classes"][i] for i in proba.argmax(axis=1)])
    sure = proba.max(axis=1) >= confidence_min
    truth = df["label"].to_numpy()
    green = (pred == "KOPI_BERPELINDUNG") & sure & (df["cos_sim"].to_numpy() >= cos_min)
    red = (pred == "LAHAN_BARU_DIBUKA") & sure
    opened, coffee = truth == "LAHAN_BARU_DIBUKA", truth == "KOPI_BERPELINDUNG"
    return {
        "version": artifact["version"],
        "n": len(df),
        **metrics(list(truth), list(pred)),
        "pembukaan": {"n": int(opened.sum()), "merah": int(red[opened].sum()), "hijau_keliru": int(green[opened].sum())},
        "kopi": {"n": int(coffee.sum()), "hijau": int(green[coffee].sum()), "merah_keliru": int(red[coffee].sum())},
        "confusion": {"labels": CLASSES, "rows_true": confusion(list(truth), list(pred))},
    }


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--features", type=Path, required=True)
    p.add_argument("--model", nargs=2, action="append", required=True, metavar=("PKL", "COS_CHANGE_MIN"))
    p.add_argument("--out", type=Path, required=True)
    args = p.parse_args(argv)
    df = pd.read_csv(args.features, dtype={"block_id": str})
    test = df[df["block_id"].str.startswith("U")]
    result = [evaluate(joblib.load(path), test, float(cos)) for path, cos in args.model]
    args.out.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps(result, indent=1))


if __name__ == "__main__":
    main()
