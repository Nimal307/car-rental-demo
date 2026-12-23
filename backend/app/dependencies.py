"""FastAPI dependencies: one database session per request, shared by every
repository and service that request uses. Services commit their own changes;
anything not committed is rolled back when the session closes."""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.exceptions import Forbidden, Unauthorized
from app.db.session import SessionLocal
from app.repositories.admins_repo import AdminRecord
from app.repositories.bookings_repo import BookingsRepository
from app.repositories.cars_repo import CarsRepository
from app.repositories.catalog_repo import CatalogRepository
from app.services.admin_users_service import AdminUsersService
from app.services.auth_service import AuthService, permissions_for
from app.services.booking_service import BookingService
from app.services.fleet_service import FleetService
from app.services.image_service import ImageService


def get_db() -> Iterator[Session]:
    with SessionLocal() as db:
        yield db


DbDep = Annotated[Session, Depends(get_db)]
SettingsDep = Annotated[Settings, Depends(get_settings)]


def get_cars_repo(db: DbDep) -> CarsRepository:
    return CarsRepository(db)


def get_catalog_repo(db: DbDep) -> CatalogRepository:
    return CatalogRepository(db)


def get_bookings_repo(db: DbDep) -> BookingsRepository:
    return BookingsRepository(db)


def get_booking_service(db: DbDep, settings: SettingsDep) -> BookingService:
    return BookingService(db, settings)


# ---------- admin portal ----------

def get_auth_service(db: DbDep, settings: SettingsDep) -> AuthService:
    return AuthService(db, settings)


def get_fleet_service(db: DbDep, settings: SettingsDep) -> FleetService:
    return FleetService(db, settings)


def get_image_service(db: DbDep, settings: SettingsDep) -> ImageService:
    return ImageService(db, settings)


def get_admin_users_service(db: DbDep) -> AdminUsersService:
    return AdminUsersService(db)


_bearer = HTTPBearer(auto_error=False)


def get_current_admin(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    auth: Annotated[AuthService, Depends(get_auth_service)],
) -> AdminRecord:
    """The signed-in staff account, from the `Authorization: Bearer <token>` header."""
    if credentials is None:
        raise Unauthorized("Please sign in to continue.")
    return auth.admin_from_token(credentials.credentials)


CurrentAdmin = Annotated[AdminRecord, Depends(get_current_admin)]


def require(permission: str):
    """Route dependency: the signed-in account's role must grant `permission`.

        @router.post("", dependencies=[Depends(require("cars:write"))])
    """

    def check(admin: CurrentAdmin) -> AdminRecord:
        if permission not in permissions_for(admin.role):
            raise Forbidden("You do not have permission to do this.")
        return admin

    return check
