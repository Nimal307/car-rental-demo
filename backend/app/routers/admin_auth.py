from typing import Annotated

from fastapi import APIRouter, Depends

from app.dependencies import CurrentAdmin, get_auth_service
from app.schemas.admin import AdminMe, ChangePasswordRequest, LoginRequest, LoginResponse
from app.services.auth_service import AuthService, to_me

router = APIRouter(prefix="/admin", tags=["admin: auth"])

AuthDep = Annotated[AuthService, Depends(get_auth_service)]


@router.post("/login", response_model=LoginResponse)
def login(request: LoginRequest, auth: AuthDep):
    """Staff sign-in. Returns a bearer token to send as `Authorization: Bearer <token>`."""
    return auth.login(request.username, request.password)


@router.get("/me", response_model=AdminMe)
def me(admin: CurrentAdmin):
    """The signed-in account and what it is allowed to do."""
    return to_me(admin)


@router.post("/me/password", response_model=LoginResponse)
def change_password(request: ChangePasswordRequest, admin: CurrentAdmin, auth: AuthDep):
    """Changes your own password. Other sessions are signed out; a new token is returned."""
    return auth.change_own_password(admin, request.current_password, request.new_password)
