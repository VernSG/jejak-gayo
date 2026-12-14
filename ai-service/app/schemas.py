from typing import Any, Literal
from pydantic import BaseModel, Field


class YearsConfig(BaseModel):
    baseline: int = 2020
    embedding: int = 2025
    coffee: int = 2024


class GeometryModel(BaseModel):
    type: Literal["Point", "Polygon"]
    coordinates: Any


class PlotItem(BaseModel):
    plot_id: str
    geom_hash: str = Field(pattern=r"^[a-f0-9]{64}$")
    input_mode: Literal["POINT", "POLYGON"]
    geometry: GeometryModel
    buffer_m: float = Field(default=30.0, ge=10.0, le=100.0)


class VerifyRequest(BaseModel):
    request_id: str
    mode: Literal["live", "cache", "mock"] = "mock"
    years: YearsConfig
    plots: list[PlotItem] = Field(min_length=1, max_length=50)


class VerifyFeatures(BaseModel):
    cos_sim: float | None = None
    euclid_dist: float | None = None
    coffee_p_base: float | None = None
    coffee_p_cur: float | None = None


class VerifyThumbs(BaseModel):
    base_key: str | None = None
    cur_key: str | None = None
    bbox: list[float] | None = None


class VerifyResult(BaseModel):
    plot_id: str
    geom_hash: str
    data_source: Literal["LIVE", "CACHE", "MOCK"]
    class_pred: Literal[
        "HUTAN_ALAMI",
        "KOPI_BERPELINDUNG",
        "LAHAN_BARU_DIBUKA",
        "NON_VEGETASI",
    ] | None = None
    probs: dict[str, float] | None = None
    confidence: float | None = None
    features: VerifyFeatures | None = None
    thumbs: VerifyThumbs | None = None
    latency_ms: int = 0
    error: Literal[
        "GEE_TIMEOUT",
        "GEE_AUTH",
        "NO_DATA_YEAR",
        "GEOMETRY_INVALID",
    ] | None = None


class VerifyResponse(BaseModel):
    request_id: str
    model_version: str
    results: list[VerifyResult]
