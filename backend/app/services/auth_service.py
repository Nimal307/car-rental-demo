"""Admin portal sign-in: passwords, tokens and role permissions.

Routes check *permissions* (e.g. "cars:write"), never role names, so changing
what a role may do only means editing ROLE_PERMISSIONS below.
"""

from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.exceptions import Unauthorized, ValidationFailed
from app.core.logging import get_logger
from app.repositories.admins_repo import AdminRecord, AdminsRepository
from app.schemas.admin import AdminMe, AdminUser, LoginResponse

logger = get_logger("auth")

JWT_ALGORITHM = "HS256"

# One message for unknown user, wrong password and disabled account,
# so the login form does not reveal which usernames exist.
LOGIN_FAILED_MESSAGE = "Invalid username or password."
SESSION_EXPIRED_MESSAGE = "Your session has expired. Please sign in again."

# Read fleet / take a car in or out of service / add+edit+price / delete / staff accounts
ROLE_PERMISSIONS: dict[str, frozenset[str]] = {
    "super_admin": frozenset({"cars:read", "cars:toggle", "cars:write", "cars:delete", "users:manage"}),
    "admin": frozenset({"cars:read", "cars:toggle", "cars:write", "cars:delete"}),
    "user": frozenset({"cars:read", "cars:toggle"}),
}

# Used when the username does not exist, so a failed login takes as long as a real check.
_DUMMY_HASH = bcrypt.hashpw(b"not-a-real-password", bcrypt.gensalt()).decode()


def permissions_for(role: str) -> frozenset[str]:
    return ROLE_PERMISSIONS.get(role, frozenset())


def hash_password(password: str) -> str:
    raw = password.encode("utf-8")
    if len(raw) > 72:
        raise ValidationFailed("Password is too long.", [{"field": "password", "message": "At most 72 bytes"}])
    return bcrypt.hashpw(raw, bcrypt.gensalt()).decode()


def verify_password(password: str, password_hash: str) -> bool:
    raw = password.encode("utf-8")
    if len(raw) > 72:
        return False
    try:
        return bcrypt.checkpw(raw, password_hash.encode())
    except ValueError:
        return False


def to_me(record: AdminRecord) -> AdminMe:
    user = AdminUser.model_validate(record)
    return AdminMe(**user.model_dump(), permissions=sorted(permissions_for(record.role)))


class AuthService:
    def __init__(self, db: Session, settings: Settings):
        self.db = db
        self.settings = settings
        self.admins = AdminsRepository(db)

    # ---------- tokens ----------

    def _issue_token(self, record: AdminRecord) -> str:
        now = datetime.now(timezone.utc)
        payload = {
            "sub": str(record.id),
            # Bumped on every password change/reset, so older tokens stop working.
            "tv": record.token_version,
            "iat": now,
            "exp": now + timedelta(minutes=self.settings.jwt_expire_minutes),
        }
        return jwt.encode(payload, self.settings.jwt_secret, algorithm=JWT_ALGORITHM)

    def admin_from_token(self, token: str) -> AdminRecord:
        """Checks the token and returns the *current* account (role read fresh from the database)."""
        try:
            payload = jwt.decode(
                token, self.settings.jwt_secret, algorithms=[JWT_ALGORITHM], options={"require": ["sub", "exp"]}
            )
            admin_id = int(payload["sub"])
        except (jwt.PyJWTError, ValueError):
            raise Unauthorized(SESSION_EXPIRED_MESSAGE)

        record = self.admins.get(admin_id)
        if record is None or not record.active or payload.get("tv", 0) != record.token_version:
            raise Unauthorized(SESSION_EXPIRED_MESSAGE)
        return record

    # ---------- use-cases ----------

    def login(self, username: str, password: str) -> LoginResponse:
        record = self.admins.find_by_username(username)
        password_ok = verify_password(password, record.password_hash if record else _DUMMY_HASH)
        if record is None or not password_ok or not record.active:
            logger.warning("Failed admin login for %r", username)
            raise Unauthorized(LOGIN_FAILED_MESSAGE)

        logger.info("Admin %s signed in", record.username)
        return LoginResponse(
            access_token=self._issue_token(record),
            expires_in=self.settings.jwt_expire_minutes * 60,
            user=to_me(record),
        )

    def change_own_password(self, record: AdminRecord, current_password: str, new_password: str) -> LoginResponse:
        """Returns a fresh token, because the change invalidates the old one."""
        if not verify_password(current_password, record.password_hash):
            raise ValidationFailed(
                "Current password is incorrect.", [{"field": "current_password", "message": "Incorrect password"}]
            )
        record = self.admins.get(record.id, for_update=True)
        set_password(record, new_password)
        self.db.commit()
        logger.info("Admin %s changed their password", record.username)
        return LoginResponse(
            access_token=self._issue_token(record),
            expires_in=self.settings.jwt_expire_minutes * 60,
            user=to_me(record),
        )


def set_password(record: AdminRecord, new_password: str) -> None:
    """Sets a new hash and signs out every existing session of this account."""
    record.password_hash = hash_password(new_password)
    record.token_version += 1
    record.updated_at = datetime.now(timezone.utc)
