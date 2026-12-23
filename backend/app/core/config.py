"""Application settings.

Every value can be overridden in `backend/.env` (see `.env.example`).
Nothing business-related is hardcoded elsewhere: services read from here.
"""

from datetime import time
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/ folder (this file is backend/app/core/config.py)
BACKEND_DIR = Path(__file__).resolve().parents[2]
# Seed files (locations.json, extras.json) loaded into the database on startup.
SEED_DIR = BACKEND_DIR / "data"

# Only for local development. main.py logs a warning when it is still in use.
DEV_JWT_SECRET = "dev-only-insecure-jwt-secret-change-me"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # --- App ---
    app_name: str = "Spring Car Hire API"
    # "production" on the live server: refuses the dev JWT secret and hides /docs.
    environment: Literal["development", "production"] = "development"
    log_level: str = "INFO"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # --- Database ---
    # Local: the `postgres` service from docker-compose.yml (published on port 5433).
    # Live: the Neon connection string. Plain postgres:// URLs are accepted too.
    database_url: str = "postgresql+psycopg://carhire:carhire@localhost:5433/car_rental"
    # Run Alembic migrations and refresh locations/extras when the app starts.
    auto_migrate: bool = True

    # --- Business rules ---
    currency: str = "EUR"
    timezone: str = "Indian/Mahe"  # Seychelles; used to decide what "today" is
    deposit_rate: float = 0.5  # share of the total paid online
    min_rental_days: int = 2
    max_rental_days: int = 90
    open_time: time = time(7, 0)
    close_time: time = time(19, 0)
    min_driver_age: int = 18
    free_cancellation_hours: int = 24  # cancel earlier than this -> full refund
    late_cancellation_refund_rate: float = 0.5  # otherwise this share is refunded
    booking_ref_prefix: str = "BK"

    # --- Fleet ---
    # The only values staff can pick in the admin car form (the server rejects others).
    # In .env as JSON lists, e.g. CAR_CATEGORIES=["City car","Compact","Sedan","SUV","Minivan"]
    car_categories: list[str] = ["City car", "Compact", "Sedan", "SUV"]
    car_fuels: list[str] = ["Unleaded", "Diesel", "Hybrid", "Electric"]
    car_transmissions: list[str] = ["Automatic", "Manual"]

    # --- Admin portal ---
    # Signs admin login tokens. Set a long random value in .env (see .env.example).
    jwt_secret: str = DEV_JWT_SECRET
    jwt_expire_minutes: int = 480  # one working day
    max_image_upload_mb: int = 5  # car photos uploaded by staff (nginx.conf allows 6 MB bodies)

    @field_validator("jwt_secret")
    @classmethod
    def _default_jwt_secret(cls, value: str) -> str:
        # An empty JWT_SECRET= line in .env falls back to the dev secret (with a warning).
        return value.strip() or DEV_JWT_SECRET

    @field_validator("database_url")
    @classmethod
    def _use_psycopg_driver(cls, value: str) -> str:
        # Neon and most hosts hand out postgres:// or postgresql:// URLs; SQLAlchemy
        # needs to be told to use the psycopg (v3) driver.
        value = value.strip()
        for prefix in ("postgres://", "postgresql://"):
            if value.startswith(prefix):
                return "postgresql+psycopg://" + value.removeprefix(prefix)
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
