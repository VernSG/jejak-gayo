"""Fungsi bersama pipeline training. Lihat docs/runbook/training-pipeline.md."""
import argparse
import csv
import datetime as dt
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score

TRAINING_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(TRAINING_DIR.parent))

from app.features import FEATURE_NAMES  # noqa: E402

CLASSES = ["HUTAN_ALAMI", "KOPI_BERPELINDUNG", "LAHAN_BARU_DIBUKA", "NON_VEGETASI"]
LABEL_COLUMNS = ["id", "lat", "lon", "label", "labeler_a", "labeler_b", "block_id"]
FDP = ["coffee_p_base", "coffee_p_cur"]
EMBEDDING = FEATURE_NAMES[:128]
CHANGE = FEATURE_NAMES[128:194]
FEATURE_SETS = {
    "fdp": FDP,
    "embedding": EMBEDDING,
    "embedding+perubahan": EMBEDDING + CHANGE,
    "semua": FEATURE_NAMES,
    "semua-tanpa-euclidean": [f for f in FEATURE_NAMES if f != "euclid_dist"],
}
RUN_COLUMNS = (
    "run_id,date,dataset_version,dataset_sha256,features,algorithm,hyperparams,cv_scheme,seed,"
    "accuracy,precision_macro,recall_deforest,f1_macro,fpr_shade_coffee,baseline_run,"
    "artifact_path,git_commit,decision"
).split(",")


def load_labels(path: Path) -> pd.DataFrame:
    df = pd.read_csv(path, dtype={"id": str, "block_id": str})
    missing = [c for c in LABEL_COLUMNS if c not in df.columns]
    if missing:
        raise SystemExit(f"Kolom wajib hilang: {', '.join(missing)}")
    wrong = sorted(set(df["label"]) - set(CLASSES))
    if wrong:
        raise SystemExit(f"Nilai label tidak dikenal: {wrong}. Gunakan {CLASSES}")
    if df["id"].duplicated().any():
        raise SystemExit("Kolom id memuat nilai ganda.")
    if df["block_id"].isna().any():
        raise SystemExit("Kolom block_id memuat nilai kosong.")
    return df


def pipeline_args(description: str) -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description=description)
    p.add_argument("--features", type=Path, default=TRAINING_DIR / "labels/features_v1.csv")
    p.add_argument("--experiments", type=Path, default=TRAINING_DIR / "experiments")
    p.add_argument("--holdout", nargs="+", required=True, help="block_id khusus EXP-HO")
    p.add_argument("--seed", type=int, default=42)
    return p


def split_holdout(features: Path, blocks: list[str]) -> tuple[pd.DataFrame, pd.DataFrame]:
    df = pd.read_csv(features, dtype={"id": str, "block_id": str})
    unknown = sorted(set(blocks) - set(df["block_id"]))
    if unknown:
        raise SystemExit(f"Blok hold-out tidak ada di data: {unknown}")
    is_holdout = df["block_id"].isin(blocks)
    return df[~is_holdout].reset_index(drop=True), df[is_holdout].reset_index(drop=True)


def encode(labels: pd.Series) -> np.ndarray:
    return labels.map(CLASSES.index).to_numpy()


def decode(pred: np.ndarray) -> list[str]:
    return [CLASSES[int(i)] for i in pred]


def make_classifier(algorithm: str, params: dict, seed: int):
    if algorithm == "random_forest":
        return RandomForestClassifier(random_state=seed, **params)
    from xgboost import XGBClassifier

    return XGBClassifier(random_state=seed, objective="multi:softprob", **params)


def recall_and_fpr(y_true: list[str], risky: np.ndarray) -> dict[str, float]:
    """
    Definisi File 05 §3.6. `risky` = kebun ditandai sebagai pembukaan lahan.
    Recall = pembukaan yang ditandai; FPR = kopi berpelindung yang ikut ditandai.
    """
    y = np.array(y_true)
    risky = np.asarray(risky, dtype=bool)

    def share(label: str) -> float:
        mask = y == label
        return float(risky[mask].mean()) if mask.any() else float("nan")

    return {
        "recall_deforest": share("LAHAN_BARU_DIBUKA"),
        "fpr_shade_coffee": share("KOPI_BERPELINDUNG"),
    }


def metrics(y_true: list[str], y_pred: list[str]) -> dict[str, float]:
    return {
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "precision_macro": float(
            precision_score(y_true, y_pred, labels=CLASSES, average="macro", zero_division=0)
        ),
        "f1_macro": float(
            f1_score(y_true, y_pred, labels=CLASSES, average="macro", zero_division=0)
        ),
        **recall_and_fpr(y_true, np.array(y_pred) == "LAHAN_BARU_DIBUKA"),
    }


def confusion(y_true: list[str], y_pred: list[str]) -> list[list[int]]:
    return confusion_matrix(y_true, y_pred, labels=CLASSES).tolist()


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def git_commit() -> str:
    out = subprocess.run(
        ["git", "rev-parse", "--short", "HEAD"], cwd=TRAINING_DIR, capture_output=True, text=True
    )
    return out.stdout.strip()


def record_run(experiments: Path, run_id: str, features: Path, details: dict, row: dict) -> None:
    """Menulis experiments/<run_id>/metrics.json dan satu baris runs.csv (skema File 08 §3)."""
    folder = experiments / run_id
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "metrics.json").write_text(json.dumps(details, indent=2), encoding="utf-8")

    runs = experiments / "runs.csv"
    is_new = not runs.exists()
    with runs.open("a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, RUN_COLUMNS)
        if is_new:
            writer.writeheader()
        writer.writerow(
            {
                "run_id": run_id,
                "date": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
                "dataset_version": features.stem,
                "dataset_sha256": sha256_file(features),
                "artifact_path": f"experiments/{run_id}/",
                "git_commit": git_commit(),
                **row,
            }
        )


def load_best(experiments: Path) -> dict:
    p = experiments / "EXP-007" / "metrics.json"
    if not p.exists():
        raise SystemExit("EXP-007 belum ada. Jalankan 02_spatial_cv.py dahulu.")
    return json.loads(p.read_text(encoding="utf-8"))


def fit_frozen(dev: pd.DataFrame, config: dict, seed: int):
    """Melatih ulang konfigurasi beku EXP-007 pada semua blok pengembangan."""
    clf = make_classifier(config["algorithm"], config["hyperparams"], seed)
    return clf.fit(dev[config["feature_names"]].to_numpy(dtype=np.float32), encode(dev["label"]))
