"""
03 — EXP-HO: hold-out sekali pakai + benchmark vs peta hutan global dan FAO Whisp (JG-TRN-003).

Hasil Whisp dan peta global disiapkan di luar skrip ini, lalu dibaca dari CSV dengan kolom
`id, whisp_risk, global_map_risk` (1 = ditandai berisiko, 0 = tidak).
"""
from pathlib import Path

import numpy as np
import pandas as pd

from common import (
    confusion,
    decode,
    fit_frozen,
    load_best,
    metrics,
    pipeline_args,
    recall_and_fpr,
    record_run,
    split_holdout,
)


def main(argv: list[str] | None = None) -> None:
    p = pipeline_args(__doc__)
    p.add_argument("--benchmark", type=Path)
    args = p.parse_args(argv)
    if (args.experiments / "EXP-HO" / "metrics.json").exists():
        raise SystemExit("EXP-HO hanya boleh dijalankan sekali. Hasil sudah ada.")

    best = load_best(args.experiments)
    if best["holdout_blocks"] != args.holdout:
        raise SystemExit(f"Blok hold-out harus sama dengan EXP-007: {best['holdout_blocks']}")
    dev, holdout = split_holdout(args.features, args.holdout)
    y = list(holdout["label"])

    def evaluate(config: dict) -> tuple[dict, list[str]]:
        clf = fit_frozen(dev, config, args.seed)
        X = holdout[config["feature_names"]].to_numpy(dtype=np.float32)
        pred = decode(clf.predict_proba(X).argmax(axis=1))
        return metrics(y, pred), pred

    xgb, pred = evaluate(best)
    rf, _ = evaluate(
        {
            "algorithm": "random_forest",
            "hyperparams": best["random_forest_hyperparams"],
            "feature_names": best["feature_names"],
        }
    )
    comparators = {"random_forest": rf}
    if args.benchmark:
        merged = holdout.merge(pd.read_csv(args.benchmark, dtype={"id": str}), on="id", how="left")
        for name in ("whisp", "global_map"):
            risk = merged[f"{name}_risk"]
            if risk.isna().any():
                raise SystemExit(f"Kolom {name}_risk belum lengkap untuk semua titik hold-out.")
            comparators[name] = recall_and_fpr(y, risk.to_numpy() == 1)

    record_run(
        args.experiments,
        "EXP-HO",
        args.features,
        {
            "n_samples": len(holdout),
            "holdout_blocks": args.holdout,
            "xgboost": xgb,
            "comparators": comparators,
            "confusion": confusion(y, pred),
        },
        {
            **{k: round(v, 4) for k, v in xgb.items()},
            "features": f"beku dari {best['selected_from']}",
            "algorithm": "xgboost",
            "hyperparams": best["hyperparams"],
            "cv_scheme": f"hold-out {args.holdout}",
            "seed": args.seed,
            "baseline_run": "EXP-007",
            "decision": "Angka resmi Demo Day",
        },
    )
    print("XGBoost:", xgb)
    for name, m in comparators.items():
        print(f"{name}:", m)


if __name__ == "__main__":
    main()
