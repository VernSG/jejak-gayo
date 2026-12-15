import secrets
from fastapi import Header
from .errors import api_error
from .settings import settings


def verify_internal_key(x_internal_key: str | None = Header(default=None)) -> None:
    if not x_internal_key or not secrets.compare_digest(
        x_internal_key, settings.AI_INTERNAL_KEY
    ):
        raise api_error(401, "UNAUTHORIZED", "X-Internal-Key tidak valid.")
