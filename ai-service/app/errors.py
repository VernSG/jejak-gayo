import logging
import uuid

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

log = logging.getLogger("jejak_gayo")


def api_error(status: int, code: str, message: str) -> HTTPException:
    return HTTPException(status_code=status, detail={"code": code, "message": message})


def _response(
    status: int, code: str, message: str, details: list[dict] | None = None
) -> JSONResponse:
    """Bentuk ErrorResponse di shared/contracts/openapi.yaml."""
    error: dict = {"code": code, "message": message}
    if details:
        error["details"] = details
    return JSONResponse(
        status_code=status,
        content={"request_id": f"req_{uuid.uuid4().hex[:12]}", "error": error},
    )


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(StarletteHTTPException)
    async def http_error(_req: Request, exc: StarletteHTTPException) -> JSONResponse:
        if isinstance(exc.detail, dict):
            return _response(exc.status_code, exc.detail["code"], exc.detail["message"])
        return _response(exc.status_code, f"HTTP_{exc.status_code}", str(exc.detail))

    @app.exception_handler(RequestValidationError)
    async def validation_error(_req: Request, exc: RequestValidationError) -> JSONResponse:
        errors = exc.errors()
        if any(e["type"] == "json_invalid" for e in errors):
            return _response(400, "BAD_JSON", "JSON tidak dapat diurai.")
        # Nilai masukan tidak disalin ke respons karena dapat memuat koordinat kebun.
        details = [
            {"field": ".".join(str(x) for x in e["loc"] if x != "body"), "issue": e["msg"]}
            for e in errors
        ]
        return _response(422, "VALIDATION_ERROR", "Permintaan tidak valid.", details)

    @app.exception_handler(Exception)
    async def unexpected_error(_req: Request, exc: Exception) -> JSONResponse:
        log.error("Galat tak terduga: %s", type(exc).__name__)
        return _response(500, "INTERNAL_ERROR", "Galat internal ai-service.")
