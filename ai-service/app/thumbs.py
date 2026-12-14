from pathlib import Path
import yaml
from .settings import settings


def load_visual_config() -> dict:
    p = settings.resolve_path(settings.CONFIG_YAML_PATH)
    if not p.exists():
        return {}
    return yaml.safe_load(p.read_text(encoding="utf-8")).get("visual", {})


def fetch_s2_rgb_thumb(
    geometry: dict, year: int
) -> tuple[bytes | None, list[float] | None]:
    """
    K-05: Komposit median Sentinel-2 SR Harmonized dengan masker awan Cloud Score+.
    TODO(JG-AI-003): Aktifkan & verifikasi getThumbURL saat kredensial GEE tersedia.
    """
    cfg = load_visual_config()
    _ = cfg
    return None, None
