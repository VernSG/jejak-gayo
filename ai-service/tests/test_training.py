"""Pipeline training dengan data sintetis di folder sementara. Angka di sini BUKAN hasil model nyata."""
import csv
import hashlib
import json
import runpy
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

import app.gee_client
from app.features import FEATURE_NAMES
from app.model import load_optional_model

TRAINING = Path(__file__).resolve().parent.parent / "training"
sys.path.insert(0, str(TRAINING))
import common  # noqa: E402

YEARS = {"baseline": 2020, "embedding": 2025, "coffee": 2024}


def run(script: str, *args: object) -> None:
    runpy.run_path(str(TRAINING / script))["main"]([str(a) for a in args])


def labels_frame() -> pd.DataFrame:
    rows = []
    for b in range(8):
        for k, label in enumerate(common.CLASSES):
            for i in range(4):
                rows.append(
                    {
                        "id": f"s{b}_{k}_{i}",
                        "lat": 4.5 + b * 0.05 + i * 0.001,
                        "lon": 96.8 + k * 0.001,
                        "label": label,
                        "labeler_a": label,
                        "labeler_b": label,
                        "block_id": f"B{b}",
                    }
                )
    return pd.DataFrame(rows)


def fake_gee(plots, *_years):
    """Embedding sintetis: kelas dikodekan pada bujur titik."""
    rng = np.random.default_rng(0)
    out = {}
    for p in plots:
        k = round((p["geometry"]["coordinates"][0] - 96.8) / 0.001)
        base = rng.normal(0, 0.05, 64)
        base[k] += 1
        cur = base + rng.normal(0, 0.02, 64)
        if k == 2:
            cur = np.roll(base, 7)
        props = {f"e_base_{i:02d}": v for i, v in enumerate(base)}
        props |= {f"e_cur_{i:02d}": v for i, v in enumerate(cur)}
        props |= {"coffee_p_base": 0.8 if k == 1 else 0.2, "coffee_p_cur": None}
        out[p["plot_id"]] = props
    return out


def test_labels_are_validated(tmp_path):
    p = tmp_path / "l.csv"
    labels_frame().assign(label="SALAH").to_csv(p, index=False)
    with pytest.raises(SystemExit, match="label"):
        common.load_labels(p)
    labels_frame().drop(columns="block_id").to_csv(p, index=False)
    with pytest.raises(SystemExit, match="block_id"):
        common.load_labels(p)


def test_metrics_definitions():
    y = ["KOPI_BERPELINDUNG"] * 4 + ["LAHAN_BARU_DIBUKA"] * 2
    pred = ["KOPI_BERPELINDUNG"] * 3 + ["LAHAN_BARU_DIBUKA"] * 2 + ["KOPI_BERPELINDUNG"]
    m = common.metrics(y, pred)
    assert m["fpr_shade_coffee"] == pytest.approx(1 / 4)
    assert m["recall_deforest"] == pytest.approx(1 / 2)
    assert m["accuracy"] == pytest.approx(4 / 6)


def test_pipeline_end_to_end(tmp_path, monkeypatch):
    try:
        import xgboost  # noqa: F401
    except Exception:
        pytest.skip("Pustaka OpenMP belum terpasang; lihat docs/runbook/troubleshooting.md")
    monkeypatch.setattr(app.gee_client, "extract_features_gee", fake_gee)
    labels, feats, exp = tmp_path / "labels.csv", tmp_path / "features.csv", tmp_path / "exp"
    labels_frame().to_csv(labels, index=False)

    run("01_extract_features.py", "--labels", labels, "--out", feats)
    df = pd.read_csv(feats)
    assert len(df) == 128
    assert set(FEATURE_NAMES) <= set(df.columns)

    common_args = ["--features", feats, "--experiments", exp, "--holdout", "B7"]
    run("02_spatial_cv.py", *common_args, "--quick")
    with (exp / "runs.csv").open() as f:
        runs = list(csv.DictReader(f))
    assert [r["run_id"] for r in runs] == [f"EXP-00{i}" for i in range(1, 8)]
    best = json.loads((exp / "EXP-007" / "metrics.json").read_text())
    assert 0 < best["cos_change_min"] <= 1
    assert best["n_samples"] == 112  # blok hold-out B7 tidak dipakai

    bench = tmp_path / "bench.csv"
    df[["id"]].assign(whisp_risk=1, global_map_risk=0).to_csv(bench, index=False)
    run("03_benchmark_whisp.py", *common_args, "--benchmark", bench)
    ho = json.loads((exp / "EXP-HO" / "metrics.json").read_text())
    assert ho["n_samples"] == 16
    assert ho["comparators"]["whisp"]["fpr_shade_coffee"] == 1.0
    assert ho["comparators"]["global_map"]["recall_deforest"] == 0.0
    with pytest.raises(SystemExit, match="sekali"):
        run("03_benchmark_whisp.py", *common_args)

    out = tmp_path / "model.pkl"
    run("04_train_final.py", *common_args, "--out", out, "--version", "uji")
    digest = hashlib.sha256(out.read_bytes()).hexdigest()
    model = load_optional_model(out, digest, YEARS)
    # Layanan selalu mengirim 196 fitur; model boleh memakai sebagian fitur.
    x = df[FEATURE_NAMES].iloc[[0]].to_numpy(dtype=np.float32)
    probs = model.predict(x)[0]
    assert set(probs) == set(common.CLASSES)
    assert sum(probs.values()) == pytest.approx(1, abs=1e-5)
    assert max(probs, key=probs.get) == df["label"].iloc[0]


def test_sumber_terbuka_tanpa_fdp_melewati_eksperimen_fdp(tmp_path, monkeypatch):
    """ADR-021: tanpa FDP Coffee, model hanya memakai embedding dan perubahan."""
    pytest.importorskip("xgboost", exc_type=Exception)
    import app.open_data

    def no_fdp(plots, *years):
        return {k: v | {"coffee_p_base": None, "coffee_p_cur": None} for k, v in fake_gee(plots, *years).items()}

    monkeypatch.setattr(app.open_data, "extract_features_open", no_fdp)
    labels, feats, exp = tmp_path / "l.csv", tmp_path / "f.csv", tmp_path / "exp"
    labels_frame().to_csv(labels, index=False)
    run("01_extract_features.py", "--labels", labels, "--out", feats, "--source", "open")
    run("02_spatial_cv.py", "--features", feats, "--experiments", exp, "--holdout", "B7", "--quick")
    with (exp / "runs.csv").open() as f:
        assert [r["run_id"] for r in csv.DictReader(f)] == ["EXP-002", "EXP-003", "EXP-004", "EXP-007"]
    best = json.loads((exp / "EXP-007" / "metrics.json").read_text())
    assert not set(common.FDP) & set(best["feature_names"])
