"""Staff accounts for the admin portal (admins table).

Returns ORM `Admin` rows: services change them and commit. The bcrypt
`password_hash` never leaves the services layer (the API returns `AdminUser`).
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import models

AdminRecord = models.Admin


class AdminsRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_all(self) -> list[AdminRecord]:
        return list(self.db.scalars(select(models.Admin).order_by(models.Admin.id)))

    def get(self, admin_id: int, for_update: bool = False) -> AdminRecord | None:
        if for_update:
            return self.db.get(models.Admin, admin_id, with_for_update=True, populate_existing=True)
        return self.db.get(models.Admin, admin_id)

    def find_by_username(self, username: str) -> AdminRecord | None:
        wanted = username.strip().lower()
        return self.db.scalars(select(models.Admin).where(models.Admin.username == wanted)).one_or_none()

    def active_super_admin_ids(self, for_update: bool = False) -> list[int]:
        stmt = select(models.Admin.id).where(models.Admin.role == "super_admin", models.Admin.active)
        if for_update:
            stmt = stmt.with_for_update()  # so two demotions at once cannot remove the last one
        return list(self.db.scalars(stmt))

    def add(self, record: AdminRecord) -> AdminRecord:
        self.db.add(record)
        self.db.flush()  # assigns the id; a duplicate username raises IntegrityError here
        return record
