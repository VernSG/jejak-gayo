"""Uji tambahan model pra-rilis: SEMUA titik di blok hold-out (termasuk yang ditandai BUANG) terhadap kelas peta."""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
TRAINING = HERE.parents[1]
sys.path.insert(0, str(TRAINING))
import common  # noqa: E402

from app.features import FEATURE_NAMES, build_vector  # noqa: E402


def main(raw_json: str) -> None:
    best = common.load_best(HERE)
    dev, _ = common.split_holdout(TRAINING / "labels/pra_rilis_ai/features_ai_v1.csv", best["holdout_blocks"])
    clf = common.fit_frozen(dev, best, 42)
    labels = pd.read_csv(TRAINING / "labels/pra_rilis_ai/label_ai_500.csv")
    peta = pd.read_csv(TRAINING / "labels/candidates_v1/JANGAN_DIBUKA_kelas_peta.csv")
    d = labels[labels.block_id.isin(best["holdout_blocks"])].merge(peta, on="id")
    d["peta"] = d["stratum"].replace("KOPI_TANPA_NAUNGAN", "KOPI_BERPELINDUNG")
    raw = json.loads(Path(raw_json).read_text())
    X = np.array([build_vector(raw[i])[0] for i in d.id])
    cols = [FEATURE_NAMES.index(n) for n in best["feature_names"]]
    proba = clf.predict_proba(X[:, cols])
    d["pred"], d["conf"] = common.decode(proba.argmax(1)), proba.max(1)
    d["cos"] = X[:, FEATURE_NAMES.index("cos_sim")]
    d["hijau"] = (d.pred == "KOPI_BERPELINDUNG") & (d.conf >= 0.8) & (d.cos >= best["cos_change_min"])
    d["merah"] = (d.pred == "LAHAN_BARU_DIBUKA") & (d.conf >= 0.8)

    def ringkas(x: pd.DataFrame) -> dict:
        buka, kopi = x[x.peta == "LAHAN_BARU_DIBUKA"], x[x.peta == "KOPI_BERPELINDUNG"]
        return {
            "n": len(x), **common.metrics(list(x.peta), list(x.pred)),
            "pembukaan": len(buka), "pembukaan_jadi_hijau": int(buka.hijau.sum()), "pembukaan_jadi_merah": int(buka.merah.sum()),
            "kopi": len(kopi), "kopi_jadi_hijau": int(kopi.hijau.sum()), "kopi_jadi_merah": int(kopi.merah.sum()),
        }

    hasil = {"semua_titik": ringkas(d), "titik_jelas": ringkas(d[d.label != "BUANG"]), "titik_ragu": ringkas(d[d.label == "BUANG"])}
    (HERE / "uji_semua_titik.json").write_text(json.dumps(hasil, indent=2), encoding="utf-8")
    print(json.dumps(hasil, indent=1))
    print(d[(d.peta == "LAHAN_BARU_DIBUKA") & d.hijau][["id", "label", "conf", "cos"]])


if __name__ == "__main__":
    main(sys.argv[1])
