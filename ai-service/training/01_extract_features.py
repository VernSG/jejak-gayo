"""
01 — Ekstraksi fitur AlphaEarth + FDP Coffee untuk sampel berlabel.
TODO(JG-TRN-001): Jalankan setelah samples_v1.csv dan kredensial GEE siap.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))


def main() -> None:
    print("TODO(JG-TRN-001): Ekstrak 196 fitur netral tahun dari GEE ke Parquet/CSV.")


if __name__ == "__main__":
    main()
