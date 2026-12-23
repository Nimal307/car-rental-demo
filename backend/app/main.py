"""FastAPI entry point.

Run from the backend folder:
    uvicorn app.main:app --reload --port 8000
Interactive API docs: http://localhost:8000/docs
"""

import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import DEV_JWT_SECRET, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import get_logger, setup_logging
from app.db.session import engine
from app.db.setup import prepare_database
from app.routers import admin_auth, admin_cars, admin_users, bookings, cars, catalog, health, quotes, uploads

API_PREFIX = "/api"


def create_app() -> FastAPI:
    settings = get_settings()
    setup_logging(settings.log_level)
    logger = get_logger("http")

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        # Migrations (if AUTO_MIGRATE), then locations/extras from data/*.json.
        prepare_database(run_migrations=settings.auto_migrate)
        yield

    production = settings.environment == "production"
    if production and settings.jwt_secret == DEV_JWT_SECRET:
        raise RuntimeError("ENVIRONMENT=production needs a real JWT_SECRET (see backend/.env.example).")

    # Swagger docs only in development: the live API is not advertised.
    docs = {"docs_url": None, "redoc_url": None, "openapi_url": None} if production else {}
    app = FastAPI(title=settings.app_name, version="2.0.0", lifespan=lifespan, **docs)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def log_requests(request: Request, call_next):
        started = time.perf_counter()
        response = await call_next(request)
        elapsed_ms = (time.perf_counter() - started) * 1000
        logger.info("%s %s -> %s (%.0f ms)", request.method, request.url.path, response.status_code, elapsed_ms)
        return response

    register_exception_handlers(app)

    for module in (health, catalog, cars, quotes, bookings, admin_auth, admin_cars, admin_users, uploads):
        app.include_router(module.router, prefix=API_PREFIX)

    logger.info("Environment: %s", settings.environment)
    logger.info("Database: %s", engine.url.render_as_string(hide_password=True))
    if settings.jwt_secret == DEV_JWT_SECRET:
        logger.warning("JWT_SECRET is not set: using the insecure development secret. Set it in backend/.env.")
    return app


app = create_app()
