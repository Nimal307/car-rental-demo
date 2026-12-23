"""Read-only reference data: pickup/drop locations and optional extras.

Both tables are refreshed from data/*.json on startup (app/db/setup.py).
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import models
from app.schemas.catalog import Extra, Location


class CatalogRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_locations(self) -> list[Location]:
        rows = self.db.scalars(select(models.Location).order_by(models.Location.position))
        return [Location.model_validate(row) for row in rows]

    def get_location(self, location_id: str) -> Location | None:
        row = self.db.get(models.Location, location_id)
        return Location.model_validate(row) if row else None

    def list_extras(self) -> list[Extra]:
        rows = self.db.scalars(select(models.Extra).order_by(models.Extra.position))
        return [Extra.model_validate(row) for row in rows]

    def extras_by_id(self) -> dict[str, Extra]:
        return {extra.id: extra for extra in self.list_extras()}
