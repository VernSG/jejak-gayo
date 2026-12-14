from contextlib import asynccontextmanager
import time
from fastapi import Depends, FastAPI, HTTPException, Response
from .cache import (
    compute_cache_key,
    compute_thumb_key,
    read_cached_result,
    read_cached_thumb,
    write_cached_result,
)
from .features import build_vector
from .gee_client import GeeAuthError, extract_features_gee, init_gee
from .mock import run_mock_verify
from .model import GayoModel, load_optional_model
from .schemas import (
    VerifyFeatures,
    VerifyRequest,
    VerifyResponse,
    VerifyResult,
    VerifyThumbs,
)
from .security import verify_internal_key
from .settings import settings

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


@app.get("/health")
def health():
    model: GayoModel | None = app_state.get("model")
    return {
        "status": "ok",
        "gee": "ok" if app_state.get("gee_ok") else "error",
        "model": "loaded" if model else "missing",
        "model_version": model.version if model else None,
        "mode_default": settings.AI_MODE_DEFAULT,
        "years": settings.configured_years(),
        "datasets": {
            "embedding": settings.EMBEDDING_COLLECTION,
            "fdp_coffee": settings.FDP_COFFEE_ASSET,
            "s2": settings.S2_COLLECTION,
            "cloud_score": settings.CLOUD_SCORE_COLLECTION,
        },
    }


@app.post("/v1/verify", response_model=VerifyResponse, dependencies=[Depends(verify_internal_key)])
def verify(req: VerifyRequest):
    if req.mode == "mock":
        fixtures_path = settings.resolve_path(settings.FIXTURES_PATH)
        model_version, results = run_mock_verify(req.plots, fixtures_path)
        return VerifyResponse(
            request_id=req.request_id,
            model_version=model_version,
            results=results,
        )

    cache_dir = settings.resolve_path(settings.CACHE_DIR)
    model: GayoModel | None = app_state.get("model")
    if req.mode == "live" and model is None:
        raise HTTPException(
            status_code=503,
            detail={"code": "MODEL_NOT_LOADED", "message": "Model belum dimuat."},
        )

    model_version = model.version if model else "cache_only"
    results: list[VerifyResult] = []
    live_plots: list = []

    for p in req.plots:
        ckey = compute_cache_key(
            p.geom_hash,
            p.buffer_m,
            req.years.embedding,
            req.years.coffee,
            model_version,
        )
        cached = read_cached_result(cache_dir, ckey)
        if req.mode == "cache":
            if cached:
                results.append(
                    VerifyResult(
                        plot_id=p.plot_id,
                        geom_hash=p.geom_hash,
                        data_source="CACHE",
                        class_pred=cached.get("class_pred"),
                        probs=cached.get("probs"),
                        confidence=cached.get("confidence"),
                        features=VerifyFeatures(**cached["features"])
                        if cached.get("features")
                        else None,
                        thumbs=VerifyThumbs(**cached["thumbs"])
                        if cached.get("thumbs")
                        else None,
                        latency_ms=3,
                    )
                )
            else:
                results.append(
                    VerifyResult(
                        plot_id=p.plot_id,
                        geom_hash=p.geom_hash,
                        data_source="CACHE",
                        error="GEE_TIMEOUT",
                        latency_ms=2,
                    )
                )
        else:
            live_plots.append((p, ckey, cached))

    if req.mode == "live" and live_plots:
        t0 = time.perf_counter()
        try:
            extracted = extract_features_gee(
                [p.model_dump() for p, _, _ in live_plots],
                req.years.baseline,
                req.years.embedding,
                req.years.coffee,
            )
            for p, ckey, _ in live_plots:
                props = extracted.get(p.plot_id)
                if not props:
                    results.append(
                        VerifyResult(
                            plot_id=p.plot_id,
                            geom_hash=p.geom_hash,
                            data_source="LIVE",
                            error="NO_DATA_YEAR",
                        )
                    )
                    continue
                try:
                    x, feat_meta = build_vector(props)
                except ValueError:
                    results.append(
                        VerifyResult(
                            plot_id=p.plot_id,
                            geom_hash=p.geom_hash,
                            data_source="LIVE",
                            error="NO_DATA_YEAR",
                        )
                    )
                    continue

                probs = model.predict(x.reshape(1, -1))[0]  # type: ignore[union-attr]
                cls = max(probs, key=probs.get)  # type: ignore[arg-type]
                conf = probs[cls]
                t_base = compute_thumb_key(p.geom_hash, req.years.baseline)
                t_cur = compute_thumb_key(p.geom_hash, req.years.embedding)
                latency = int((time.perf_counter() - t0) * 1000)

                payload = {
                    "class_pred": cls,
                    "probs": probs,
                    "confidence": conf,
                    "features": feat_meta,
                    "thumbs": {"base_key": t_base, "cur_key": t_cur, "bbox": None},
                }
                write_cached_result(cache_dir, ckey, payload)
                results.append(
                    VerifyResult(
                        plot_id=p.plot_id,
                        geom_hash=p.geom_hash,
                        data_source="LIVE",
                        class_pred=cls,  # type: ignore[arg-type]
                        probs=probs,
                        confidence=conf,
                        features=VerifyFeatures(**feat_meta),
                        thumbs=VerifyThumbs(base_key=t_base, cur_key=t_cur),
                        latency_ms=latency,
                    )
                )
        except GeeAuthError:
            for p, _, cached in live_plots:
                if cached:
                    results.append(
                        VerifyResult(
                            plot_id=p.plot_id,
                            geom_hash=p.geom_hash,
                            data_source="CACHE",
                            class_pred=cached.get("class_pred"),
                            probs=cached.get("probs"),
                            confidence=cached.get("confidence"),
                            features=VerifyFeatures(**cached["features"])
                            if cached.get("features")
                            else None,
                            latency_ms=3,
                        )
                    )
                else:
                    results.append(
                        VerifyResult(
                            plot_id=p.plot_id,
                            geom_hash=p.geom_hash,
                            data_source="LIVE",
                            error="GEE_AUTH",
                        )
                    )

    return VerifyResponse(
        request_id=req.request_id,
        model_version=model_version,
        results=results,
    )


@app.get("/v1/thumbs/{key}", dependencies=[Depends(verify_internal_key)])
def get_thumb(key: str):
    cache_dir = settings.resolve_path(settings.CACHE_DIR)
    data = read_cached_thumb(cache_dir, key)
    if not data:
        raise HTTPException(status_code=404, detail="THUMB_NOT_FOUND")
    return Response(content=data, media_type="image/png")


@app.post("/v1/warmup", status_code=202, dependencies=[Depends(verify_internal_key)])
def warmup(req: VerifyRequest):
    """
    TODO(JG-AI-005): Jalankan warmup live + unduh thumbnail Sentinel-2 saat kredensial GEE ada.
    """
    return {"queued": len(req.plots), "mode": req.mode}
