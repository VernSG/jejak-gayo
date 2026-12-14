import math
import numpy as np

BANDS = [f"A{i:02d}" for i in range(64)]

FEATURE_NAMES: list[str] = (
    [f"e_base_{i:02d}" for i in range(64)]
    + [f"e_cur_{i:02d}" for i in range(64)]
    + [f"d_{i:02d}" for i in range(64)]
    + ["cos_sim", "euclid_dist", "coffee_p_base", "coffee_p_cur"]
)


def _to_float_or_nan(val: object) -> float:
    if val is None:
        return float("nan")
    try:
        f = float(val)  # type: ignore[arg-type]
        return f
    except (TypeError, ValueError):
        return float("nan")


def build_vector(props: dict) -> tuple[np.ndarray, dict[str, float | None]]:
    """
    K-01 & K-16d:
    - 196 nilai berurutan sesuai FEATURE_NAMES netral tahun.
    - Properti yang hilang menghasilkan NaN (bukan KeyError).
    - Jika ada embedding e_base_* atau e_cur_* yang NaN -> ValueError('NO_DATA_YEAR').
    """
    e0 = np.array(
        [_to_float_or_nan(props.get(f"e_base_{i:02d}")) for i in range(64)],
        dtype=np.float32,
    )
    e1 = np.array(
        [_to_float_or_nan(props.get(f"e_cur_{i:02d}")) for i in range(64)],
        dtype=np.float32,
    )

    if np.isnan(e0).any() or np.isnan(e1).any():
        raise ValueError("NO_DATA_YEAR")

    d = e1 - e0
    cos = float(e0 @ e1 / (np.linalg.norm(e0) * np.linalg.norm(e1) + 1e-9))
    euc = float(np.linalg.norm(d))
    c_base = _to_float_or_nan(props.get("coffee_p_base"))
    c_cur = _to_float_or_nan(props.get("coffee_p_cur"))

    x = np.concatenate([e0, e1, d, [cos, euc, c_base, c_cur]]).astype(np.float32)
    return x, {
        "cos_sim": cos,
        "euclid_dist": euc,
        "coffee_p_base": None if math.isnan(c_base) else c_base,
        "coffee_p_cur": None if math.isnan(c_cur) else c_cur,
    }
