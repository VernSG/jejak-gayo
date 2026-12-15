from pathlib import Path
from typing import Literal
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    AI_INTERNAL_KEY: str = "dev-internal-key-ganti-di-produksi"
    AI_MODE_DEFAULT: str = "mock"
    # gee = Earth Engine (resmi); open = salinan terbuka tanpa Service Account (ADR-021)
    DATA_SOURCE: Literal["gee", "open"] = "gee"

    GEE_SERVICE_ACCOUNT: str = ""
    GEE_KEY_FILE: str = "./secrets/gee-key.json"
    GEE_PROJECT: str = ""
    GEE_TIMEOUT_S: int = 45

    EMBEDDING_COLLECTION: str = "GOOGLE/SATELLITE_EMBEDDING/V1/ANNUAL"
    FDP_COFFEE_ASSET: str = "projects/forestdatapartnership/assets/coffee/model_2026a"
    FDP_COFFEE_BAND: str = "probability"
    S2_COLLECTION: str = "COPERNICUS/S2_SR_HARMONIZED"
    CLOUD_SCORE_COLLECTION: str = "GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED"

    BASELINE_YEAR: int = 2020
    EMBEDDING_YEAR: int = 2025
    COFFEE_YEAR: int = 2024
    DEFAULT_BUFFER_M: float = 30.0

    MODEL_PATH: str = "./models/xgboost_gayo.pkl"
    MODEL_SHA256: str = ""

    CACHE_DIR: str = "./cache"
    FIXTURES_PATH: str = "../shared/fixtures/demo_results.json"
    CONFIG_YAML_PATH: str = "./config.yaml"
    LOG_LEVEL: str = "info"

    def configured_years(self) -> dict[str, int]:
        return {
            "baseline": self.BASELINE_YEAR,
            "embedding": self.EMBEDDING_YEAR,
            "coffee": self.COFFEE_YEAR,
        }

    def resolve_path(self, raw: str) -> Path:
        p = Path(raw)
        if p.is_absolute():
            return p
        return (Path(__file__).resolve().parent.parent / p).resolve()


settings = Settings()
