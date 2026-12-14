import hashlib
from pathlib import Path
import joblib


class GayoModel:
    def __init__(
        self,
        path: str | Path,
        expected_sha256: str,
        expected_years: dict[str, int],
    ):
        p = Path(path)
        data = p.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if expected_sha256 and digest != expected_sha256.strip().lower():
            raise RuntimeError("MODEL_HASH_MISMATCH")

        art = joblib.load(p)
        model_years = art.get("years")
        if model_years != expected_years:
            raise RuntimeError("MODEL_YEARS_MISMATCH")

        self.clf = art["model"]
        self.feature_names: list[str] = art["feature_names"]
        self.classes: list[str] = art["classes"]
        self.version: str = art["version"]
        self.years: dict[str, int] = model_years

    def predict(self, X) -> list[dict[str, float]]:
        proba = self.clf.predict_proba(X)
        return [dict(zip(self.classes, map(float, row))) for row in proba]


def load_optional_model(
    path: str | Path,
    expected_sha256: str,
    expected_years: dict[str, int],
) -> GayoModel | None:
    """
    K-17: boleh start tanpa file model (return None -> model='missing'),
    tetapi berhenti (raise RuntimeError) bila file model ada dan hash/tahun tidak cocok.
    """
    p = Path(path)
    if not p.exists():
        return None
    return GayoModel(p, expected_sha256, expected_years)
