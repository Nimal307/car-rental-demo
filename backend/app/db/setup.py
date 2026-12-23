"""Gets the database ready when the app (or the CLI) starts:

1. Alembic migrations up to the latest version (`alembic upgrade head`).
2. Locations and extras refreshed from data/locations.json and data/extras.json.
3. Car photos that were uploaded but never saved on a car (older than a day) removed.

Cars are not seeded: staff add them in the admin portal.
"""

import json
from datetime import timedelta

from alembic import command
from alembic.config import Config
from sqlalchemy import delete, exists, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.config import BACKEND_DIR, SEED_DIR, get_settings
from app.core.logging import get_logger
from app.db import models
from app.db.session import SessionLocal
from app.services.image_service import ImageService

logger = get_logger("database")

_prepared = False


def upgrade_to_head() -> None:
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    config.attributes["configure_logger"] = False  # keep the app's logging setup
    command.upgrade(config, "head")


def _load(name: str) -> list[dict]:
    return json.loads((SEED_DIR / name).read_text(encoding="utf-8"))


def sync_catalog(db: Session) -> None:
    """Insert or update every location and extra from the JSON files (JSON order = display order)."""
    locations = [{**loc, "position": i} for i, loc in enumerate(_load("locations.json"))]
    extras = [{**extra, "position": i} for i, extra in enumerate(_load("extras.json"))]

    for model, rows in ((models.Location, locations), (models.Extra, extras)):
        stmt = insert(model).values(rows)
        columns = {key: stmt.excluded[key] for key in rows[0] if key != "id"}
        db.execute(stmt.on_conflict_do_update(index_elements=["id"], set_=columns))

    # Extras removed from the JSON disappear (bookings keep their own copy in the quote).
    db.execute(delete(models.Extra).where(models.Extra.id.not_in([e["id"] for e in extras])))

    # Locations removed from the JSON disappear unless a booking still points to them.
    used_by_booking = exists().where(
        (models.Booking.pickup_location_id == models.Location.id) | (models.Booking.drop_location_id == models.Location.id)
    )
    db.execute(
        delete(models.Location).where(
            models.Location.id.not_in([loc["id"] for loc in locations]), ~used_by_booking
        )
    )
    leftover = db.scalars(
        select(models.Location.id).where(models.Location.id.not_in([loc["id"] for loc in locations]))
    ).all()
    if leftover:
        logger.warning("Locations %s are no longer in locations.json but old bookings use them", leftover)


def prepare_database(run_migrations: bool = True) -> None:
    """Runs once per process (the test suite starts the app many times)."""
    global _prepared
    if _prepared:
        return
    if run_migrations:
        upgrade_to_head()
        logger.info("Database schema is up to date")

    with SessionLocal() as db:
        sync_catalog(db)
        removed = ImageService(db, get_settings()).purge_orphans(older_than=timedelta(days=1))
        db.commit()
    if removed:
        logger.info("Removed %d car photo(s) that were uploaded but never used", removed)
    _prepared = True
