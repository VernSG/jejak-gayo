"""02 — Spatial CV 5-fold per blok, EXP-001..EXP-007 dan kalibrasi COS_CHANGE_MIN (JG-TRN-002)."""
import numpy as np
from sklearn.model_selection import GridSearchCV, GroupKFold, StratifiedGroupKFold
from sklearn.tree import DecisionTreeClassifier

from common import (
    CLASSES,
    FDP,
    FEATURE_SETS,
    confusion,
    decode,
    encode,
    make_classifier,
    metrics,
    pipeline_args,
    record_run,
    split_holdout,
)

GRIDS = {
    # Baseline: ambang probabilitas kopi FDP yang dipelajari dari data latih.
    "ambang_fdp": {"max_depth": [2, 3]},
    "random_forest": {"n_estimators": [300], "max_depth": [None, 8], "min_samples_leaf": [1, 3]},
    "xgboost": {
        "n_estimators": [200],
        "max_depth": [3, 5],
        "learning_rate": [0.05, 0.1],
        "subsample": [0.8],
    },
}
EXPERIMENTS = [
    ("EXP-001", "fdp", "ambang_fdp", ""),
    ("EXP-002", "embedding", "random_forest", "EXP-001"),
    ("EXP-003", "embedding", "xgboost", "EXP-002"),
    ("EXP-004", "embedding+perubahan", "xgboost", "EXP-003"),
    ("EXP-005", "semua", "xgboost", "EXP-004"),
    ("EXP-006", "semua-tanpa-euclidean", "xgboost", "EXP-005"),
]
# Ambang perubahan membuat paling banyak 5% kopi berpelindung stabil menjadi Kuning.
STABLE_COFFEE_QUANTILE = 0.05
CONFIDENCE_LEVELS = [0.7, 0.75, 0.8, 0.85, 0.9]


def classifier(algorithm: str, params: dict, seed: int):
    if algorithm == "ambang_fdp":
        return DecisionTreeClassifier(random_state=seed, **params)
    return make_classifier(algorithm, params, seed)


def nested_cv(dev, features: list[str], algorithm: str, grid: dict, folds: int, seed: int) -> dict:
    """CV luar menilai model; CV dalam memilih hiperparameter. Keduanya dibagi per blok."""
    X = dev[features].to_numpy(dtype=np.float32)
    y = encode(dev["label"])
    groups = dev["block_id"].to_numpy()
    proba = np.zeros((len(dev), len(CLASSES)))
    per_fold = []

    def search(idx: np.ndarray):
        inner = GroupKFold(min(3, len(set(groups[idx]))))
        gs = GridSearchCV(
            classifier(algorithm, {}, seed), grid, scoring="f1_macro", cv=inner, error_score="raise"
        )
        return gs.fit(X[idx], y[idx], groups=groups[idx])

    for train, test in StratifiedGroupKFold(folds, shuffle=True, random_state=seed).split(X, y, groups):
        if len(set(y[train])) < len(CLASSES):
            raise SystemExit("Satu fold tidak memuat semua kelas. Tambah blok atau sampel.")
        proba[test] = search(train).predict_proba(X[test])
        per_fold.append(metrics(decode(y[test]), decode(proba[test].argmax(axis=1))))

    pred = decode(proba.argmax(axis=1))
    return {
        "algorithm": algorithm,
        "hyperparams": search(np.arange(len(dev))).best_params_,
        "feature_names": features,
        "n_samples": len(dev),
        "mean": {k: float(np.nanmean([f[k] for f in per_fold])) for k in per_fold[0]},
        "std": {k: float(np.nanstd([f[k] for f in per_fold])) for k in per_fold[0]},
        "confusion": {"labels": CLASSES, "rows_true": confusion(list(dev["label"]), pred)},
        "proba": proba,
    }


def calibrate(dev, proba: np.ndarray) -> dict:
    """EXP-007: ambang perubahan dan ambang keyakinan dari prediksi luar-fold."""
    cos = dev["cos_sim"].to_numpy()
    label = dev["label"].to_numpy()
    threshold = float(np.quantile(cos[label == "KOPI_BERPELINDUNG"], STABLE_COFFEE_QUANTILE))
    confidence = proba.max(axis=1)
    correct = np.array(decode(proba.argmax(axis=1))) == label
    return {
        "cos_change_min": round(threshold, 4),
        "deforest_below_threshold": float((cos[label == "LAHAN_BARU_DIBUKA"] < threshold).mean()),
        "confidence_table": [
            {
                "confidence_min": c,
                "coverage": float((confidence >= c).mean()),
                "accuracy": float(correct[confidence >= c].mean()) if (confidence >= c).any() else None,
            }
            for c in CONFIDENCE_LEVELS
        ],
    }


def main(argv: list[str] | None = None) -> None:
    p = pipeline_args(__doc__)
    p.add_argument("--folds", type=int, default=5)
    p.add_argument("--quick", action="store_true", help="grid minimal, hanya untuk uji skrip")
    args = p.parse_args(argv)
    dev, holdout = split_holdout(args.features, args.holdout)
    print(f"Pengembangan: {len(dev)} sampel. Hold-out (tidak disentuh): {len(holdout)} sampel.")

    experiments = EXPERIMENTS
    if dev[FDP].isna().all(axis=None):
        # Sumber terbuka tidak memuat FDP Coffee, sehingga eksperimen dengan FDP tidak bermakna.
        experiments = [e for e in EXPERIMENTS if e[1] in ("embedding", "embedding+perubahan")]
        print("FDP Coffee tidak tersedia: EXP-001, EXP-005, dan EXP-006 dilewati.")

    common_row = {"cv_scheme": f"blok spasial {args.folds}-fold bersarang", "seed": args.seed}
    results = {}
    for run_id, feature_set, algorithm, baseline in experiments:
        grid = GRIDS[algorithm]
        if args.quick:
            grid = {k: [20 if k == "n_estimators" else v[0]] for k, v in grid.items()}
        res = nested_cv(dev, FEATURE_SETS[feature_set], algorithm, grid, args.folds, args.seed)
        results[run_id] = (feature_set, res)
        record_run(
            args.experiments,
            run_id,
            args.features,
            {k: v for k, v in res.items() if k != "proba"},
            {
                **common_row,
                **{k: round(v, 4) for k, v in res["mean"].items()},
                "features": feature_set,
                "algorithm": algorithm,
                "hyperparams": res["hyperparams"],
                "baseline_run": baseline,
                "decision": "Baseline" if not baseline else "Lanjut diuji",
            },
        )
        print(run_id, feature_set, algorithm, {k: round(v, 3) for k, v in res["mean"].items()})

    # Model utama adalah XGBoost (EXP-003..006); RF dan FDP hanya pembanding.
    best_id = max(
        (r for r, (_, res) in results.items() if res["algorithm"] == "xgboost"),
        key=lambda r: results[r][1]["mean"]["f1_macro"],
    )
    feature_set, best = results[best_id]
    final = {
        **{k: v for k, v in best.items() if k != "proba"},
        **calibrate(dev, best["proba"]),
        "selected_from": best_id,
        "random_forest_hyperparams": results["EXP-002"][1]["hyperparams"],
        "holdout_blocks": args.holdout,
    }
    record_run(
        args.experiments,
        "EXP-007",
        args.features,
        final,
        {
            **common_row,
            **{k: round(v, 4) for k, v in best["mean"].items()},
            "features": feature_set,
            "algorithm": "xgboost",
            "hyperparams": best["hyperparams"],
            "baseline_run": best_id,
            "decision": "Dipakai",
        },
    )
    print(f"Terpilih: {best_id}. Isi COS_CHANGE_MIN={final['cos_change_min']} di web/.env")


if __name__ == "__main__":
    main()
