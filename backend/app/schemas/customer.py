from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class CustomerIn(BaseModel):
    first_name: str = Field(min_length=1, max_length=50)
    last_name: str = Field(min_length=1, max_length=50)
    email: EmailStr
    phone: str = Field(min_length=6, max_length=25, pattern=r"^\+?[0-9\s()\-]+$")
    date_of_birth: date
    address: str = Field(min_length=1, max_length=120)
    city: str | None = Field(default=None, max_length=60)
    zip_code: str | None = Field(default=None, max_length=12)
    country: str = Field(min_length=2, max_length=2, description="ISO country code, e.g. SC")
    flight_number: str | None = Field(default=None, max_length=15)

    @field_validator("first_name", "last_name", "address", "phone", mode="before")
    @classmethod
    def _strip(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("city", "zip_code", "flight_number", mode="before")
    @classmethod
    def _empty_to_none(cls, value):
        if isinstance(value, str):
            value = value.strip()
            return value or None
        return value

    @field_validator("email", mode="after")
    @classmethod
    def _lower_email(cls, value: str) -> str:
        return value.lower()

    @field_validator("country", mode="before")
    @classmethod
    def _upper_country(cls, value):
        return value.strip().upper() if isinstance(value, str) else value


class Customer(CustomerIn):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class CustomerContact(BaseModel):
    """The part of a customer shown on a booking."""

    first_name: str
    last_name: str
    email: str
    phone: str
