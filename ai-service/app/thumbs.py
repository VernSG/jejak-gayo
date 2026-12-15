import math

import requests
import yaml

from .gee_client import GeeAuthError, init_gee
from .settings import settings

METERS_PER_DEGREE = 111_320


def load_visual_config() -> dict:
    p = settings.resolve_path(settings.CONFIG_YAML_PATH)
    return yaml.safe_load(p.read_text(encoding="utf-8"))["visual"]


def thumb_bbox(geometry: dict, buffer_m: float) -> list[float]:
    """
    Area citra [barat, selatan, timur, utara] berbentuk persegi dalam meter,
    sehingga gambar persegi tidak tertarik. UI memakai bbox ini untuk garis batas (ADR-011).
    """
    coords = geometry["coordinates"]
    pts = [coords] if geometry["type"] == "Point" else coords[0]
    lons = [p[0] for p in pts]
    lats = [p[1] for p in pts]
    lon_c = (min(lons) + max(lons)) / 2
    lat_c = (min(lats) + max(lats)) / 2
    m_per_lon = METERS_PER_DEGREE * math.cos(math.radians(lat_c))
    half_m = (
        max((max(lons) - min(lons)) * m_per_lon, (max(lats) - min(lats)) * METERS_PER_DEGREE) / 2
        + buffer_m
    )
    dlon, dlat = half_m / m_per_lon, half_m / METERS_PER_DEGREE
    return [round(v, 6) for v in (lon_c - dlon, lat_c - dlat, lon_c + dlon, lat_c + dlat)]


def fetch_s2_rgb_thumb(bbox: list[float], year: int) -> bytes:
    """
    K-05: Komposit median Sentinel-2 SR Harmonized dengan masker awan Cloud Score+.
    JG-AI-003: kode lengkap, tetapi belum diuji terhadap GEE nyata (butuh kredensial).
    """
    if not init_gee():
        raise GeeAuthError("GEE_AUTH")
    import ee  # type: ignore

    cfg = load_visual_config()
    band = cfg["cloud_score_band"]
    region = ee.Geometry.Rectangle(bbox)
    composite = (
        ee.ImageCollection(cfg["s2_collection"])
        .filterBounds(region)
        .filter(ee.Filter.calendarRange(year, year, "year"))
        .filter(ee.Filter.calendarRange(cfg["months_start"], cfg["months_end"], "month"))
        .linkCollection(ee.ImageCollection(cfg["cloud_score_collection"]), [band])
        .map(lambda img: img.updateMask(img.select(band).gte(cfg["cloud_clear_threshold"])))
        .median()
    )
    url = composite.getThumbURL(
        {
            "region": region,
            "dimensions": f"{cfg['dimensions']}x{cfg['dimensions']}",
            "format": "png",
            "bands": cfg["bands"],
            "min": cfg["vis_min"],
            "max": cfg["vis_max"],
            "gamma": cfg["gamma"],
        }
    )
    resp = requests.get(url, timeout=settings.GEE_TIMEOUT_S)
    resp.raise_for_status()
    return resp.content
