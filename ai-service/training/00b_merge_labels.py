"""00b — Menggabungkan label dua pelabel menjadi samples_v1.csv (JG-TRN-001)."""
import argparse
from pathlib import Path

import pandas as pd
from sklearn.metrics import cohen_kappa_score

from common import CLASSES, LABEL_COLUMNS, TRAINING_DIR

SUN = "KOPI_TANPA_NAUNGAN"
DISCARD = "BUANG"


def read_sheet(path: Path) -> pd.DataFrame:
    # sep=None: Excel Indonesia sering menyimpan CSV dengan titik koma.
    return pd.read_csv(path, dtype={"id": str, "block_id": str, "label": str}, sep=None, engine="python")


def clean(df: pd.DataFrame, who: str) -> pd.Series:
    s = df.set_index("id")["label"].fillna("").str.strip().str.upper()
    wrong = sorted(set(s) - {*CLASSES, SUN, DISCARD, ""})
    if wrong:
        raise SystemExit(f"Pelabel {who}: label tidak dikenal {wrong}")
    return s


def merge(
    a: pd.DataFrame, b: pd.DataFrame, c: pd.DataFrame | None, gabung_kopi: bool
) -> tuple[pd.DataFrame, float]:
    la, lb = clean(a, "A"), clean(b, "B")
    if set(la.index) != set(lb.index) or la.index.has_duplicates or lb.index.has_duplicates:
        raise SystemExit("Daftar titik pelabel A dan B berbeda atau memuat id ganda.")
    lb = lb.reindex(la.index)
    for col in ("lat", "lon"):
        # Excel dapat mengubah titik desimal; koordinat A dan B harus tetap sama.
        x, y = (pd.to_numeric(d.set_index("id")[col], errors="coerce") for d in (a, b))
        if not ((x - y.reindex(x.index)).abs() < 1e-6).all():
            raise SystemExit(f"Kolom {col} berubah pada salah satu lembar. Salin ulang dari berkas asli.")
    lc = clean(c, "C").reindex(la.index).fillna("") if c is not None else pd.Series("", index=la.index)

    done = (la != "") & (lb != "")
    if not done.any():
        raise SystemExit("Belum ada titik yang dilabeli oleh kedua pelabel.")
    # Kappa memakai semua titik, termasuk yang berbeda dan dibuang.
    kappa = float(cohen_kappa_score(la[done], lb[done]))

    final = la.where(la == lb, lc.where((lc == la) | (lc == lb), ""))[done]
    if gabung_kopi:
        final = final.replace(SUN, "KOPI_BERPELINDUNG")
    final = final[final.isin(CLASSES)]
    out = a.set_index("id").loc[final.index, ["lat", "lon", "block_id"]].assign(
        label=final, labeler_a=la, labeler_b=lb
    )
    return out.reset_index()[LABEL_COLUMNS], kappa


def main(argv: list[str] | None = None) -> None:
    folder = TRAINING_DIR / "labels/candidates_v1"
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--a", type=Path, default=folder / "pelabel_a.csv")
    p.add_argument("--b", type=Path, default=folder / "pelabel_b.csv")
    p.add_argument("--c", type=Path, help="pelabel ketiga, hanya untuk titik yang berbeda")
    p.add_argument("--out", type=Path, default=TRAINING_DIR / "labels/samples_v1.csv")
    p.add_argument("--gabung-kopi", action="store_true", help=f"{SUN} masuk kelas KOPI_BERPELINDUNG")
    args = p.parse_args(argv)

    a = read_sheet(args.a)
    out, kappa = merge(a, read_sheet(args.b), read_sheet(args.c) if args.c else None, args.gabung_kopi)
    out.to_csv(args.out, index=False)
    print(f"{len(out)} dari {len(a)} titik disimpan ke {args.out}")
    print(f"Cohen's kappa (semua titik yang dilabeli): {kappa:.3f}")
    print(pd.crosstab(out["block_id"], out["label"]).to_string())


if __name__ == "__main__":
    main()
