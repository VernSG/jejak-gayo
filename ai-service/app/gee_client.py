import logging
from pathlib import Path
from .features import BANDS
from .settings import settings

logger = logging.getLogger(__name__)


class GeeAuthError(RuntimeError):
    pass


def init_gee() -> bool:
    """
    TODO(JG-AI-001): Uji inisialisasi GEE dengan Service Account JSON nyata.
    Tanpa kredensial -> mengembalikan False (gee='error').
    """
    key_path = settings.resolve_path(settings.GEE_KEY_FILE)
    if not settings.GEE_SERVICE_ACCOUNT or not key_path.exists():
        return False
    try:
        import ee  # type: ignore

        creds = ee.ServiceAccountCredentials(
            settings.GEE_SERVICE_ACCOUNT, str(key_path)
        )
        ee.Initialize(credentials=creds, project=settings.GEE_PROJECT or None)
        ee.data.setDeadline(settings.GEE_TIMEOUT_S * 1000)
        return True
    except Exception as exc:
        logger.warning("Inisialisasi GEE gagal: %s", exc)
        return False


def extract_features_gee(
    plots: list[dict], baseline_year: int, embedding_year: int, coffee_year: int
) -> dict[str, dict]:
    """
    Kerangka ekstraksi fitur AlphaEarth + FDP Coffee via satu reduceRegions per batch.
    K-16d: Properti yang hilang dikembalikan sebagai None/NaN oleh pemanggil.
    TODO(JG-AI-002): Verifikasi nama band FDP Coffee dan cakupan tahun di GEE.
    """
    if not init_gee():
        raise GeeAuthError("GEE_AUTH")

    import ee  # type: ignore

    def embedding(year: int, prefix: str):
        col = ee.ImageCollection(settings.EMBEDDING_COLLECTION)
        return (
            col.filterDate(f"{year}-01-01", f"{year + 1}-01-01")
            .mosaic()
            .select(BANDS)
            .rename([f"{prefix}_{i:02d}" for i in range(64)])
        )

    def coffee_prob(year: int, out_name: str):
        col = ee.ImageCollection(settings.FDP_COFFEE_ASSET)
        img = col.filterDate(f"{year}-01-01", f"{year + 1}-01-01").mosaic()
        return img.select([settings.FDP_COFFEE_BAND]).rename(out_name)

    feats = []
    for p in plots:
        geom = ee.Geometry(p["geometry"])
        if p["input_mode"] == "POINT":
            geom = geom.buffer(p.get("buffer_m", settings.DEFAULT_BUFFER_M))
        feats.append(ee.Feature(geom, {"plot_id": p["plot_id"]}))

    stack = (
        embedding(baseline_year, "e_base")
        .addBands(embedding(embedding_year, "e_cur"))
        .addBands(coffee_prob(baseline_year, "coffee_p_base"))
        .addBands(coffee_prob(coffee_year, "coffee_p_cur"))
    )
    fc = stack.reduceRegions(
        ee.FeatureCollection(feats), ee.Reducer.mean(), scale=10, tileScale=4
    )
    out = fc.getInfo()
    return {
        f["properties"]["plot_id"]: f["properties"] for f in out.get("features", [])
    }
