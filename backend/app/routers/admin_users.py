from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.dependencies import get_admin_users_service, require
from app.repositories.admins_repo import AdminRecord
from app.schemas.admin import AdminUser, AdminUserCreate, AdminUserUpdate, ResetPasswordRequest
from app.services.admin_users_service import AdminUsersService

router = APIRouter(prefix="/admin/users", tags=["admin: staff accounts"])

UsersDep = Annotated[AdminUsersService, Depends(get_admin_users_service)]
Manager = Annotated[AdminRecord, Depends(require("users:manage"))]


@router.get("", response_model=list[AdminUser])
def list_users(users: UsersDep, _: Manager):
    return users.list_all()


@router.post("", response_model=AdminUser, status_code=status.HTTP_201_CREATED)
def create_user(data: AdminUserCreate, users: UsersDep, admin: Manager):
    return users.create(data, admin.username)


@router.put("/{admin_id}", response_model=AdminUser)
def update_user(admin_id: int, data: AdminUserUpdate, users: UsersDep, admin: Manager):
    """Change name, role, or enable/disable. Disabling signs the account out."""
    return users.update(admin_id, data, admin)


@router.post("/{admin_id}/reset-password", response_model=AdminUser)
def reset_password(admin_id: int, data: ResetPasswordRequest, users: UsersDep, admin: Manager):
    return users.reset_password(admin_id, data.new_password, admin)
