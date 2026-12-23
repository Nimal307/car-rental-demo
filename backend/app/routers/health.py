from fastapi import APIRouter
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.logging import get_logger
from app.dependencies import DbDep, SettingsDep

router = APIRouter(tags=["health"])
logger = get_logger("health")


@router.get("/health/live")
def live():
    """The process is up. Never touches the database, so the host's frequent health
    checks and keep-warm pings don't keep the (Neon) database awake."""
    return {"status": "ok"}


@router.get("/health")
def health(settings: SettingsDep, db: DbDep):
    """Full check: the API is up and can reach the database."""
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError:
        logger.exception("Health check: database unreachable")
        return JSONResponse(
            status_code=503, content={"status": "error", "app": settings.app_name, "database": "unreachable"}
        )
    return {"status": "ok", "app": settings.app_name, "database": "ok"}
