import hashlib
import joblib
import pytest
from fastapi.testclient import TestClient

from app.cache import compute_cache_key
from app.features import build_vector
from app.main import app
from app.model import load_optional_model
from app.settings import settings

client = TestClient(app)


def test_health_returns_years_and_model_missing():
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["model"] in ("missing", "loaded")
    assert data["years"]["baseline"] == 2020
    assert "embedding" in data["years"]
    assert "coffee" in data["years"]


def test_verify_requires_internal_key():
    resp = client.post(
        "/v1/verify",
        json={
            "request_id": "req_1",
            "mode": "mock",
            "years": {"baseline": 2020, "embedding": 2025, "coffee": 2024},
            "plots": [
                {
                    "plot_id": "p1",
                    "geom_hash": "a" * 64,
                    "input_mode": "POINT",
                    "geometry": {"type": "Point", "coordinates": [96.8, 4.6]},
                }
            ],
        },
    )
    assert resp.status_code == 401


def test_verify_mock_unknown_geom_hash_returns_no_data_year():
    resp = client.post(
        "/v1/verify",
        headers={"X-Internal-Key": settings.AI_INTERNAL_KEY},
        json={
            "request_id": "req_2",
            "mode": "mock",
            "years": {"baseline": 2020, "embedding": 2025, "coffee": 2024},
            "plots": [
                {
                    "plot_id": "p1",
                    "geom_hash": "b" * 64,
                    "input_mode": "POINT",
                    "geometry": {"type": "Point", "coordinates": [96.8, 4.6]},
                }
            ],
        },
    )
    assert resp.status_code == 200
    res = resp.json()["results"][0]
    assert res["data_source"] == "MOCK"
    assert res["error"] == "NO_DATA_YEAR"


def test_cache_key_deterministic():
    k1 = compute_cache_key("a" * 64, 30, 2025, 2024, "v1")
    k2 = compute_cache_key("a" * 64, 30, 2025, 2024, "v1")
    assert k1 == k2
    assert len(k1) == 64


def test_build_vector_missing_embedding_raises_no_data_year():
    with pytest.raises(ValueError, match="NO_DATA_YEAR"):
        build_vector({"e_base_00": 0.1})


def test_build_vector_missing_coffee_is_nan_not_keyerror():
    props = {f"e_base_{i:02d}": 0.5 for i in range(64)}
    props.update({f"e_cur_{i:02d}": 0.5 for i in range(64)})
    x, meta = build_vector(props)
    assert len(x) == 196
    assert meta["coffee_p_base"] is None
    assert meta["coffee_p_cur"] is None


def test_model_hash_mismatch_raises(tmp_path):
    pkl = tmp_path / "model.pkl"
    joblib.dump({"years": {"baseline": 2020, "embedding": 2025, "coffee": 2024}}, pkl)
    with pytest.raises(RuntimeError, match="MODEL_HASH_MISMATCH"):
        load_optional_model(
            pkl,
            "0" * 64,
            {"baseline": 2020, "embedding": 2025, "coffee": 2024},
        )


def test_model_years_mismatch_raises(tmp_path):
    pkl = tmp_path / "model.pkl"
    joblib.dump({"years": {"baseline": 2020, "embedding": 2024, "coffee": 2024}}, pkl)
    digest = hashlib.sha256(pkl.read_bytes()).hexdigest()
    with pytest.raises(RuntimeError, match="MODEL_YEARS_MISMATCH"):
        load_optional_model(
            pkl,
            digest,
            {"baseline": 2020, "embedding": 2025, "coffee": 2024},
        )
