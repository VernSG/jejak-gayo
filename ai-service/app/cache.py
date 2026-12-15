import hashlib
import json
from pathlib import Path
from typing import Any


def compute_cache_key(
    geom_hash: str,
    buffer_m: float,
    embedding_year: int,
    coffee_year: int,
    model_version: str,
) -> str:
    raw = f"{geom_hash}|{int(buffer_m)}|{embedding_year}|{coffee_year}|{model_version}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def compute_thumb_key(geom_hash: str, year: int) -> str:
    raw = f"{geom_hash}|{year}|S2RGB|v1"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def read_cached_result(cache_dir: Path, cache_key: str) -> dict[str, Any] | None:
    p = cache_dir / f"{cache_key}.json"
    if not p.exists():
        return None
    return json.loads(p.read_text(encoding="utf-8"))


def write_cached_result(
    cache_dir: Path, cache_key: str, data: dict[str, Any]
) -> None:
    cache_dir.mkdir(parents=True, exist_ok=True)
    p = cache_dir / f"{cache_key}.json"
    p.write_text(json.dumps(data), encoding="utf-8")


def read_cache_model_version(cache_dir: Path) -> str | None:
    """Versi model yang mengisi cache, agar mode cache bekerja tanpa berkas model."""
    p = cache_dir / "manifest.json"
    if not p.exists():
        return None
    return json.loads(p.read_text(encoding="utf-8"))["model_version"]


def write_cache_model_version(cache_dir: Path, model_version: str) -> None:
    cache_dir.mkdir(parents=True, exist_ok=True)
    (cache_dir / "manifest.json").write_text(
        json.dumps({"model_version": model_version}), encoding="utf-8"
    )


def read_cached_thumb(cache_dir: Path, thumb_key: str) -> bytes | None:
    p = cache_dir / f"{thumb_key}.png"
    if not p.exists():
        return None
    return p.read_bytes()


def write_cached_thumb(cache_dir: Path, thumb_key: str, png_bytes: bytes) -> None:
    cache_dir.mkdir(parents=True, exist_ok=True)
    p = cache_dir / f"{thumb_key}.png"
    p.write_bytes(png_bytes)
