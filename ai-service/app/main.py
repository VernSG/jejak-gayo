from contextlib import asynccontextmanager
import logging
from pathlib import Path as FsPath
import time
from typing import Annotated
from fastapi import BackgroundTasks, Depends, FastAPI, Path, Response
from .cache import (
    compute_cache_key,
    compute_thumb_key,
    read_cache_model_version,
    read_cached_result,
    read_cached_thumb,
    write_cache_model_version,
    write_cached_result,
    write_cached_thumb,
)
from .errors import api_error, register_error_handlers
from .features import build_vector
from .gee_client import GeeAuthError, extract_features_gee, init_gee
from .mock import run_mock_verify
from .model import GayoModel, load_optional_model
from .open_data import extract_features_open, fetch_s2_rgb_thumb_open
from .schemas import PlotItem, VerifyRequest, VerifyResponse, VerifyResult
from .security import verify_internal_key
from .settings import settings
from .thumbs import fetch_s2_rgb_thumb, load_visual_config, thumb_bbox

log = logging.getLogger("jejak_gayo")

app_state: dict = {
    "model": None,
    "gee_ok": False,
}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    model_path = settings.resolve_path(settings.MODEL_PATH)
    app_state["model"] = load_optional_model(
        model_path,
        settings.MODEL_SHA256,
        settings.configured_years(),
    )
    app_state["gee_ok"] = init_gee()
    yield


app = FastAPI(title="JEJAK GAYO AI Service", version="1.1.0", lifespan=lifespan)
register_error_handlers(app)


@app.get("/health")
def health():
    model: GayoModel | None = app_state.get("model")
    return {
        "status": "ok",
        "gee": "ok" if app_state.get("gee_ok") else "error",
        "model": "loaded" if model else "missing",
        "model_version": model.version if model else None,
        "data_source": settings.DATA_SOURCE,
        "mode_default": settings.AI_MODE_DEFAULT,
        "years": settings.configured_years(),
        "datasets": {
            "embedding": settings.EMBEDDING_COLLECTION,
            "fdp_coffee": settings.FDP_COFFEE_ASSET,
            "s2": settings.S2_COLLECTION,
            "cloud_score": settings.CLOUD_SCORE_COLLECTION,
        },
    }


def _extract_features(*args) -> dict[str, dict]:
    if settings.DATA_SOURCE == "open":
        return extract_features_open(*args)
    return extract_features_gee(*args)


def _fetch_thumb(bbox: list[float], year: int) -> bytes:
    if settings.DATA_SOURCE == "open":
        return fetch_s2_rgb_thumb_open(bbox, year, load_visual_config()["dimensions"])
    return fetch_s2_rgb_thumb(bbox, year)


def _cache_dir() -> FsPath:
    return settings.resolve_path(settings.CACHE_DIR)


def _cache_key(p: PlotItem, req: VerifyRequest, model_version: str) -> str:
    return compute_cache_key(
        p.geom_hash, p.buffer_m, req.years.embedding, req.years.coffee, model_version
    )


def _cached(p: PlotItem, req: VerifyRequest, model_version: str) -> VerifyResult | None:
    data = read_cached_result(_cache_dir(), _cache_key(p, req, model_version))
    if data is None:
        return None
    return VerifyResult(
        plot_id=p.plot_id, geom_hash=p.geom_hash, data_source="CACHE", latency_ms=3, **data
    )


def _live_error(p: PlotItem, code: str) -> VerifyResult:
    return VerifyResult(plot_id=p.plot_id, geom_hash=p.geom_hash, data_source="LIVE", error=code)


def _verify_live(req: VerifyRequest, model: GayoModel) -> list[VerifyResult]:
    t0 = time.perf_counter()
    try:
        extracted = _extract_features(
            [p.model_dump() for p in req.plots],
            req.years.baseline,
            req.years.embedding,
            req.years.coffee,
        )
    except Exception as exc:  # NFR-06: setiap galat GEE memakai cache, lalu kode galat
        code = "GEE_AUTH" if isinstance(exc, GeeAuthError) else "GEE_TIMEOUT"
        log.warning("Ekstraksi data satelit gagal (%s): %s", code, type(exc).__name__)
        return [_cached(p, req, model.version) or _live_error(p, code) for p in req.plots]

    buffer_m = load_visual_config()["buffer_m"]
    results: list[VerifyResult] = []
    for p in req.plots:
        try:
            x, features = build_vector(extracted.get(p.plot_id) or {})
        except ValueError:
            results.append(_live_error(p, "NO_DATA_YEAR"))
            continue
        probs = model.predict(x.reshape(1, -1))[0]
        cls = max(probs, key=lambda k: probs[k])
        data = {
            "class_pred": cls,
            "probs": probs,
            "confidence": probs[cls],
            "features": features,
            "thumbs": {
                "base_key": compute_thumb_key(p.geom_hash, req.years.baseline),
                "cur_key": compute_thumb_key(p.geom_hash, req.years.embedding),
                "bbox": thumb_bbox(p.geometry.model_dump(), buffer_m),
            },
        }
        write_cached_result(_cache_dir(), _cache_key(p, req, model.version), data)
        results.append(
            VerifyResult(
                plot_id=p.plot_id,
                geom_hash=p.geom_hash,
                data_source="LIVE",
                latency_ms=int((time.perf_counter() - t0) * 1000),
                **data,
            )
        )
    write_cache_model_version(_cache_dir(), model.version)
    return results


def _store_thumbs(req: VerifyRequest) -> None:
    """Berjalan setelah respons terkirim, agar citra tidak memperlambat pemeriksaan."""
    buffer_m = load_visual_config()["buffer_m"]
    for p in req.plots:
        bbox = thumb_bbox(p.geometry.model_dump(), buffer_m)
        for year in (req.years.baseline, req.years.embedding):
            key = compute_thumb_key(p.geom_hash, year)
            if read_cached_thumb(_cache_dir(), key):
                continue
            try:
                write_cached_thumb(_cache_dir(), key, _fetch_thumb(bbox, year))
            except Exception as exc:  # citra hanya pelengkap; UI menampilkan teks pengganti
                log.warning("Citra %s tahun %s gagal: %s", p.plot_id, year, type(exc).__name__)


def _require_matching_years(req: VerifyRequest) -> None:
    if req.years.model_dump() != settings.configured_years():
        raise api_error(422, "YEARS_MISMATCH", "Tahun data web dan ai-service berbeda.")


@app.post("/v1/verify", response_model=VerifyResponse, dependencies=[Depends(verify_internal_key)])
def verify(req: VerifyRequest, background: BackgroundTasks):
    _require_matching_years(req)
    model: GayoModel | None = app_state.get("model")

    if req.mode == "mock":
        model_version, results = run_mock_verify(
            req.plots, settings.resolve_path(settings.FIXTURES_PATH)
        )
    elif req.mode == "cache":
        model_version = (
            model.version if model else read_cache_model_version(_cache_dir())
        ) or "cache_kosong"
        results = [
            _cached(p, req, model_version)
            or VerifyResult(
                plot_id=p.plot_id,
                geom_hash=p.geom_hash,
                data_source="CACHE",
                error="GEE_TIMEOUT",
            )
            for p in req.plots
        ]
    else:
        if model is None:
            raise api_error(503, "MODEL_NOT_LOADED", "Model belum dimuat.")
        model_version = model.version
        results = _verify_live(req, model)
        if any(r.data_source == "LIVE" and r.error is None for r in results):
            background.add_task(_store_thumbs, req)

    return VerifyResponse(
        request_id=req.request_id, model_version=model_version, results=results
    )


@app.get("/v1/thumbs/{key}", dependencies=[Depends(verify_internal_key)])
def get_thumb(key: Annotated[str, Path(pattern=r"^[a-f0-9]{64}$")]):
    data = read_cached_thumb(_cache_dir(), key)
    if not data:
        raise api_error(404, "THUMB_NOT_FOUND", "Citra belum tersedia.")
    return Response(content=data, media_type="image/png")


@app.post("/v1/warmup", status_code=202, dependencies=[Depends(verify_internal_key)])
def warmup(req: VerifyRequest, background: BackgroundTasks):
    """JG-AI-005: mengisi cache hasil dan citra sebelum demo. Hasil mengikuti model bila ada."""
    _require_matching_years(req)
    if settings.DATA_SOURCE == "gee" and not app_state.get("gee_ok"):
        raise api_error(503, "GEE_NOT_READY", "Kredensial Earth Engine belum siap.")
    model: GayoModel | None = app_state.get("model")
    if model:
        background.add_task(_verify_live, req, model)
    background.add_task(_store_thumbs, req)
    return {"queued": len(req.plots), "model": model.version if model else None}
