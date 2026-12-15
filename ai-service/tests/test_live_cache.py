"""Jalur live dan cache dengan model uji dan GEE tiruan (tanpa kredensial)."""
import io

import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

import app.main as main
from app.gee_client import GeeAuthError
from app.model import load_optional_model
from app.settings import settings
from app.thumbs import thumb_bbox

YEARS = {"baseline": 2020, "embedding": 2025, "coffee": 2024}
POINT = {"type": "Point", "coordinates": [96.8, 4.6]}
HEADERS = {"X-Internal-Key": settings.AI_INTERNAL_KEY}


class FakeModel:
    version = "uji_v1"

    def predict(self, X):
        assert X.shape == (1, 196)
        return [
            {
                "HUTAN_ALAMI": 0.05,
                "KOPI_BERPELINDUNG": 0.9,
                "LAHAN_BARU_DIBUKA": 0.03,
                "NON_VEGETASI": 0.02,
            }
        ]


def png() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (4, 4)).save(buf, "PNG")
    return buf.getvalue()


def props() -> dict:
    out = {f"e_base_{i:02d}": 0.1 for i in range(64)}
    out |= {f"e_cur_{i:02d}": 0.1 for i in range(64)}
    return out | {"coffee_p_base": 0.8, "coffee_p_cur": 0.9}


def body(mode: str, **over) -> dict:
    return {
        "request_id": "req_uji",
        "mode": mode,
        "years": YEARS,
        "plots": [
            {"plot_id": "p1", "geom_hash": "a" * 64, "input_mode": "POINT", "geometry": POINT}
        ],
    } | over


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "CACHE_DIR", str(tmp_path / "cache"))
    monkeypatch.setitem(main.app_state, "model", FakeModel())
    monkeypatch.setitem(main.app_state, "gee_ok", True)
    monkeypatch.setattr(main, "extract_features_gee", lambda *a: {"p1": props()})
    monkeypatch.setattr(main, "fetch_s2_rgb_thumb", lambda bbox, year: png())
    return TestClient(main.app, raise_server_exceptions=False)


def verify(client, mode="live", **over):
    return client.post("/v1/verify", headers=HEADERS, json=body(mode, **over))


def test_live_result_has_bbox_and_thumbs_are_served(client):
    r = verify(client).json()["results"][0]
    assert (r["data_source"], r["class_pred"], r["error"]) == ("LIVE", "KOPI_BERPELINDUNG", None)
    west, south, east, north = r["thumbs"]["bbox"]
    assert west < 96.8 < east and south < 4.6 < north
    for key in ("base_key", "cur_key"):
        img = client.get(f"/v1/thumbs/{r['thumbs'][key]}", headers=HEADERS)
        assert img.status_code == 200
        assert img.content.startswith(b"\x89PNG")


def test_thumb_failure_does_not_break_verify(client, monkeypatch):
    def boom(bbox, year):
        raise RuntimeError("awan")

    monkeypatch.setattr(main, "fetch_s2_rgb_thumb", boom)
    r = verify(client)
    assert r.status_code == 200
    key = r.json()["results"][0]["thumbs"]["base_key"]
    assert client.get(f"/v1/thumbs/{key}", headers=HEADERS).status_code == 404


@pytest.mark.parametrize(
    "exc,code", [(GeeAuthError("GEE_AUTH"), "GEE_AUTH"), (TimeoutError("45 s"), "GEE_TIMEOUT")]
)
def test_gee_error_uses_cache_then_error_code(client, monkeypatch, exc, code):
    def boom(*a):
        raise exc

    monkeypatch.setattr(main, "extract_features_gee", boom)
    r = verify(client).json()["results"][0]
    assert (r["data_source"], r["error"], r["class_pred"]) == ("LIVE", code, None)

    monkeypatch.setattr(main, "extract_features_gee", lambda *a: {"p1": props()})
    verify(client)
    monkeypatch.setattr(main, "extract_features_gee", boom)
    r = verify(client).json()["results"][0]
    assert (r["data_source"], r["class_pred"], r["error"]) == ("CACHE", "KOPI_BERPELINDUNG", None)
    assert r["thumbs"]["bbox"]


def test_cache_mode_works_without_model_file(client, monkeypatch):
    verify(client)
    monkeypatch.setitem(main.app_state, "model", None)
    resp = verify(client, "cache").json()
    assert resp["model_version"] == "uji_v1"
    assert resp["results"][0]["class_pred"] == "KOPI_BERPELINDUNG"


def test_missing_embedding_is_no_data_year(client, monkeypatch):
    monkeypatch.setattr(main, "extract_features_gee", lambda *a: {"p1": {"e_base_00": 0.1}})
    assert verify(client).json()["results"][0]["error"] == "NO_DATA_YEAR"


def test_live_without_model_is_503_error_response(client, monkeypatch):
    monkeypatch.setitem(main.app_state, "model", None)
    r = verify(client)
    assert r.status_code == 503
    assert r.json()["error"]["code"] == "MODEL_NOT_LOADED"
    assert r.json()["request_id"]


def test_years_mismatch_is_rejected(client):
    r = verify(client, years=YEARS | {"embedding": 2024})
    assert (r.status_code, r.json()["error"]["code"]) == (422, "YEARS_MISMATCH")


def test_error_shapes(client):
    bad_json = client.post("/v1/verify", headers=HEADERS, content=b"{")
    assert (bad_json.status_code, bad_json.json()["error"]["code"]) == (400, "BAD_JSON")
    invalid = verify(client, plots=[])
    assert (invalid.status_code, invalid.json()["error"]["code"]) == (422, "VALIDATION_ERROR")
    assert invalid.json()["error"]["details"][0]["field"] == "plots"
    no_key = client.post("/v1/verify", json=body("mock"))
    assert (no_key.status_code, no_key.json()["error"]["code"]) == (401, "UNAUTHORIZED")


def test_unexpected_error_hides_internal_detail(client, monkeypatch):
    class Broken(FakeModel):
        def predict(self, X):
            raise RuntimeError("rahasia internal")

    monkeypatch.setitem(main.app_state, "model", Broken())
    r = verify(client)
    assert (r.status_code, r.json()["error"]["code"]) == (500, "INTERNAL_ERROR")
    assert "rahasia" not in r.text


def test_warmup_fills_cache(client, monkeypatch):
    r = client.post("/v1/warmup", headers=HEADERS, json=body("live"))
    assert (r.status_code, r.json()["queued"]) == (202, 1)
    monkeypatch.setitem(main.app_state, "model", None)
    assert verify(client, "cache").json()["results"][0]["class_pred"] == "KOPI_BERPELINDUNG"


def test_warmup_needs_gee(client, monkeypatch):
    monkeypatch.setitem(main.app_state, "gee_ok", False)
    r = client.post("/v1/warmup", headers=HEADERS, json=body("live"))
    assert (r.status_code, r.json()["error"]["code"]) == (503, "GEE_NOT_READY")


def test_thumb_bbox_is_square_and_contains_polygon():
    ring = [[96.80, 4.60], [96.81, 4.60], [96.81, 4.602], [96.80, 4.602], [96.80, 4.60]]
    w, s, e, n = thumb_bbox({"type": "Polygon", "coordinates": [ring]}, 200)
    assert w < 96.80 and e > 96.81 and s < 4.60 and n > 4.602
    width_m = (e - w) * 111_320 * np.cos(np.radians((s + n) / 2))
    height_m = (n - s) * 111_320
    assert width_m == pytest.approx(height_m, rel=0.01)
    # 0,01 derajat bujur di lintang 4,6 = 1.109,6 m, ditambah 200 m di setiap sisi
    assert width_m == pytest.approx(1109.6 + 400, rel=0.01)


def test_model_without_hash_is_rejected(tmp_path):
    pkl = tmp_path / "model.pkl"
    pkl.write_bytes(b"x")
    with pytest.raises(RuntimeError, match="MODEL_HASH_MISSING"):
        load_optional_model(pkl, "", YEARS)


def test_open_source_serves_verify_and_warmup_without_gee(client, monkeypatch):
    """ADR-021: DATA_SOURCE=open bekerja tanpa Service Account."""
    def gee(*a):
        raise GeeAuthError("GEE_AUTH")

    monkeypatch.setattr(settings, "DATA_SOURCE", "open")
    monkeypatch.setitem(main.app_state, "gee_ok", False)
    monkeypatch.setattr(main, "extract_features_gee", gee)
    monkeypatch.setattr(main, "fetch_s2_rgb_thumb", gee)
    monkeypatch.setattr(main, "extract_features_open", lambda *a: {"p1": props()})
    monkeypatch.setattr(main, "fetch_s2_rgb_thumb_open", lambda bbox, year, dims: png())
    assert client.post("/v1/warmup", headers=HEADERS, json=body("live")).status_code == 202
    r = verify(client).json()["results"][0]
    assert (r["data_source"], r["error"]) == ("LIVE", None)
    assert client.get(f"/v1/thumbs/{r['thumbs']['cur_key']}", headers=HEADERS).status_code == 200
    assert client.get("/health").json()["data_source"] == "open"
