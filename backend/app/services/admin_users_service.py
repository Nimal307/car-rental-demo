"""Staff account management (super admins only, enforced by the router)."""

from datetime import datetime, timezone

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import Conflict, NotFound, ValidationFailed
from app.core.logging import get_logger
from app.db import models
from app.repositories.admins_repo import AdminRecord, AdminsRepository
from app.schemas.admin import AdminUser, AdminUserCreate, AdminUserUpdate
from app.services.auth_service import hash_password, set_password

logger = get_logger("admin-users")


def to_public(record: AdminRecord) -> AdminUser:
    return AdminUser.model_validate(record)


class AdminUsersService:
    def __init__(self, db: Session):
        self.db = db
        self.admins = AdminsRepository(db)

    def _get(self, admin_id: int, lock: bool = False) -> AdminRecord:
        record = self.admins.get(admin_id, for_update=lock)
        if record is None:
            raise NotFound(f"Staff account {admin_id} does not exist.")
        return record

    def list_all(self) -> list[AdminUser]:
        return [to_public(r) for r in self.admins.list_all()]

    def create(self, data: AdminUserCreate, actor: str | None = None) -> AdminUser:
        taken = Conflict(f"The username '{data.username}' is already taken.")
        if self.admins.find_by_username(data.username):
            raise taken
        now = datetime.now(timezone.utc)
        record = models.Admin(
            username=data.username,
            full_name=data.full_name,
            role=data.role,
            password_hash=hash_password(data.password),
            token_version=0,
            active=True,
            created_at=now,
            updated_at=now,
        )
        try:
            self.admins.add(record)
            self.db.commit()
        except IntegrityError as exc:  # same username created at the same moment
            self.db.rollback()
            raise taken from exc
        logger.info("%s created staff account %s (%s)", actor or "cli", record.username, record.role)
        return to_public(record)

    def update(self, admin_id: int, data: AdminUserUpdate, actor: AdminRecord) -> AdminUser:
        record = self._get(admin_id, lock=True)
        if record.id == actor.id and (data.role != record.role or not data.active):
            raise ValidationFailed("You cannot change your own role or disable your own account.")

        losing_super_admin = record.role == "super_admin" and record.active and (
            data.role != "super_admin" or not data.active
        )
        if losing_super_admin and len(self.admins.active_super_admin_ids(for_update=True)) <= 1:
            raise Conflict("There must always be at least one active super admin.")

        record.full_name = data.full_name
        record.role = data.role
        record.active = data.active
        if not data.active:
            record.token_version += 1  # sign them out now
        record.updated_at = datetime.now(timezone.utc)
        self.db.commit()
        logger.info("%s updated staff account %s", actor.username, record.username)
        return to_public(record)

    def reset_password(self, admin_id: int, new_password: str, actor: AdminRecord) -> AdminUser:
        record = self._get(admin_id, lock=True)
        set_password(record, new_password)
        self.db.commit()
        logger.info("%s reset the password of %s", actor.username, record.username)
        return to_public(record)
