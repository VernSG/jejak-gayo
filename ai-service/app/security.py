import secrets
from fastapi import Header, HTTPException
from .settings import settings


def verify_internal_key(x_internal_key: str | None = Header(default=None)) -> None:
    if not x_internal_key or not secrets.compare_digest(
        x_internal_key, settings.AI_INTERNAL_KEY
    ):
        raise HTTPException(
            status_code=401,
            detail={"code": "UNAUTHORIZED", "message": "X-Internal-Key tidak valid."},
        )
