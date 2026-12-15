"""04 — Melatih model final beku dan menyimpan artefak + SHA-256 (JG-TRN-004)."""
import datetime as dt
import json
from pathlib import Path

import joblib

from common import CLASSES, fit_frozen, load_best, pipeline_args, sha256_file, split_holdout

from app.settings import settings


def main(argv: list[str] | None = None) -> None:
    p = pipeline_args(__doc__)
    p.add_argument("--out", type=Path, default=settings.resolve_path(settings.MODEL_PATH))
    p.add_argument("--version", default=f"xgb_gayo_{dt.date.today():%Y%m%d}")
    args = p.parse_args(argv)

    best = load_best(args.experiments)
    # Blok hold-out tetap tidak dipakai, sehingga angka EXP-HO berlaku untuk artefak ini.
    dev, _ = split_holdout(args.features, args.holdout)
    holdout = args.experiments / "EXP-HO" / "metrics.json"
    joblib.dump(
        {
            "model": fit_frozen(dev, best, args.seed),
            "feature_names": best["feature_names"],
            "classes": CLASSES,
            "version": args.version,
            "trained_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
            "metrics": json.loads(holdout.read_text())["xgboost"] if holdout.exists() else None,
            "years": settings.configured_years(),
        },
        args.out,
    )
    print(f"Artefak: {args.out}")
    print(f"MODEL_SHA256={sha256_file(args.out)}")
    print(f"COS_CHANGE_MIN={best['cos_change_min']}")


if __name__ == "__main__":
    main()
