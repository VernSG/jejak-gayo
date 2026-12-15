import hashlib
from pathlib import Path
import joblib
from .features import FEATURE_NAMES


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
        # Tanpa hash, berkas pickle yang diubah dapat menjalankan kode apa pun saat dimuat.
        if not expected_sha256.strip():
            raise RuntimeError("MODEL_HASH_MISSING")
        if digest != expected_sha256.strip().lower():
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
        # Model boleh memakai sebagian fitur (mis. EXP-006); masukan selalu 196 fitur.
        self._columns = [FEATURE_NAMES.index(n) for n in self.feature_names]

    def predict(self, X) -> list[dict[str, float]]:
        proba = self.clf.predict_proba(X[:, self._columns])
        return [dict(zip(self.classes, map(float, row))) for row in proba]


def load_optional_model(
    path: str | Path,
    expected_sha256: str,
    expected_years: dict[str, int],
) -> GayoModel | None:
    """
    K-17: boleh start tanpa file model (return None -> model='missing'),
    tetapi berhenti (raise RuntimeError) bila file model ada dan hash kosong, hash salah, atau tahun tidak cocok.
    """
    p = Path(path)
    if not p.exists():
        return None
    return GayoModel(p, expected_sha256, expected_years)
