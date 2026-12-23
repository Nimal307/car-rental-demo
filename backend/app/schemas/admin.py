from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

Role = Literal["super_admin", "admin", "user"]

USERNAME_PATTERN = r"^[a-z0-9._@\-]{3,60}$"  # plain names or email addresses
MIN_PASSWORD = 8
MAX_PASSWORD = 72  # bcrypt only uses the first 72 bytes


class _CleanInput(BaseModel):
    """Lower-cases usernames and trims names before validation."""

    @field_validator("username", "full_name", mode="before", check_fields=False)
    @classmethod
    def _strip(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("username", mode="before", check_fields=False)
    @classmethod
    def _lower(cls, value):
        return value.lower() if isinstance(value, str) else value


class AdminUser(BaseModel):
    """A staff account as returned by the API (never includes the password hash)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    full_name: str
    role: Role
    active: bool
    created_at: datetime
    updated_at: datetime


class AdminMe(AdminUser):
    permissions: list[str]


class LoginRequest(_CleanInput):
    username: str = Field(min_length=1, max_length=60)
    password: str = Field(min_length=1, max_length=MAX_PASSWORD)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int  # seconds
    user: AdminMe


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=MAX_PASSWORD)
    new_password: str = Field(min_length=MIN_PASSWORD, max_length=MAX_PASSWORD)


class AdminUserCreate(_CleanInput):
    username: str = Field(pattern=USERNAME_PATTERN)
    full_name: str = Field(min_length=1, max_length=80)
    role: Role
    password: str = Field(min_length=MIN_PASSWORD, max_length=MAX_PASSWORD)


class AdminUserUpdate(_CleanInput):
    full_name: str = Field(min_length=1, max_length=80)
    role: Role
    active: bool


class ResetPasswordRequest(BaseModel):
    new_password: str = Field(min_length=MIN_PASSWORD, max_length=MAX_PASSWORD)
