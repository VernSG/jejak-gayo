"""Titik calon dan penggabungan label. Semua raster dan label di sini SINTETIS."""
import importlib.util
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

TRAINING = Path(__file__).resolve().parent.parent / "training"
sys.path.insert(0, str(TRAINING))


def load(name: str):
    spec = importlib.util.spec_from_file_location(name, TRAINING / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


candidates = load("00a_candidate_points")
merge = load("00b_merge_labels")


def test_strata_murni_dan_tanpa_danau():
    base = np.full((60, 60), 3)
    cur = base.copy()
    base[0:40, 0:40] = cur[0:40, 0:40] = 0  # danau
    base[50:55, 50:55] = cur[50:55, 50:55] = 0  # permukiman kecil
    cur[45:50, 5:10] = 1  # pembukaan
    s = candidates.strata_masks(base, cur, max_component_px=1000)
    assert not s["NON_VEGETASI"][0:40, 0:40].any()
    assert s["NON_VEGETASI"].sum() == 9  # 5x5 dikurangi tepi
    assert s["LAHAN_BARU_DIBUKA"].sum() == 9
    assert not s["HUTAN_ALAMI"][44, 5]  # bertetangga dengan kelas lain


def test_titik_seimbang_per_kelas_dan_dibatasi_per_blok():
    rng = np.random.default_rng(0)
    masks = {k: rng.random((200, 400)) < 0.2 for k in ("a", "b")}
    masks["b"][:, 200:] = False  # kelas b hanya ada di separuh blok
    row, col = np.indices((200, 400)) // 100
    pts = candidates.sample_points(masks, row * 10 + col, per_class=12, per_block=4, spacing=5, seed=1)
    assert pts["stratum"].value_counts().to_dict() == {"a": 12, "b": 12}
    assert pts.groupby(["block", "stratum"]).size().max() == 4
    # Blok yang memuat kedua kelas dipakai lebih dahulu.
    assert set(pts["block"]) == set(pts.loc[pts["stratum"] == "b", "block"])
    # Putaran pertama sudah memuat semua kelas.
    assert set(pts.iloc[:6]["stratum"]) == {"a", "b"}
    xy = pts[["row", "col"]].to_numpy()
    d = np.abs(xy[:, None] - xy[None]).max(-1)
    assert d[~np.eye(len(xy), dtype=bool)].min() >= 5


def test_kelas_yang_kurang_dilaporkan():
    masks = {"a": np.eye(50, dtype=bool)}
    with pytest.raises(SystemExit, match="a: hanya"):
        candidates.sample_points(masks, np.zeros((50, 50), int), 100, 4, 5, 1)


def frame(labels: list[str]) -> pd.DataFrame:
    n = len(labels)
    return pd.DataFrame(
        {"id": [f"P{i}" for i in range(n)], "lat": 4.6, "lon": 96.8, "block_id": "B1", "label": labels}
    )


def test_gabung_label_dan_kappa_dari_semua_titik():
    a = frame(["HUTAN_ALAMI", "KOPI_BERPELINDUNG", "NON_VEGETASI", "BUANG", "KOPI_TANPA_NAUNGAN", ""])
    b = frame(["HUTAN_ALAMI", "HUTAN_ALAMI", "LAHAN_BARU_DIBUKA", "BUANG", "KOPI_TANPA_NAUNGAN", ""])
    c = frame(["", "KOPI_BERPELINDUNG", "", "", "", ""])
    out, kappa = merge.merge(a, b, c, gabung_kopi=False)
    assert out["id"].tolist() == ["P0", "P1"]
    assert out["label"].tolist() == ["HUTAN_ALAMI", "KOPI_BERPELINDUNG"]
    assert kappa < 1
    out, _ = merge.merge(a, b, c, gabung_kopi=True)
    assert out["id"].tolist() == ["P0", "P1", "P4"]
    assert out["label"].iloc[-1] == "KOPI_BERPELINDUNG"


def test_label_salah_ketik_dan_titik_berbeda_ditolak():
    with pytest.raises(SystemExit, match="HUTAN"):
        merge.merge(frame(["HUTAN"]), frame(["HUTAN_ALAMI"]), None, False)
    with pytest.raises(SystemExit, match="berbeda"):
        merge.merge(frame(["BUANG"]), frame(["BUANG", "BUANG"]), None, False)


def test_koordinat_yang_berubah_ditolak():
    b = frame(["BUANG"]).assign(lat="4,6")
    with pytest.raises(SystemExit, match="lat"):
        merge.merge(frame(["BUANG"]), b, None, False)


def test_blok_uji_tidak_pernah_dipakai_model_lama():
    maps = load("00c_map_labels")
    test = maps.choose_test_blocks(
        all_blocks=list(range(50)), old_dev=set(range(10)), old_holdout={10, 11}, n_new=8, seed=1
    )
    assert {10, 11} <= test
    assert not test & set(range(10))
    assert len(test) == 10
    assert test == maps.choose_test_blocks(list(range(50)), set(range(10)), {10, 11}, 8, 1)


def test_dua_jenis_kopi_digabung_dan_label_sesuai_kelas_model():
    maps = load("00c_map_labels")
    a, b = np.eye(2, dtype=bool), np.eye(2, dtype=bool)[::-1]
    merged = maps.merge_coffee({"KOPI_BERPELINDUNG": a, "KOPI_TANPA_NAUNGAN": b, "HUTAN_ALAMI": a})
    assert merged["KOPI_BERPELINDUNG"].all()
    assert set(merged) == {"KOPI_BERPELINDUNG", "HUTAN_ALAMI"}
