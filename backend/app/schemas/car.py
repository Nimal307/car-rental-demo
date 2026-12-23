from pydantic import BaseModel, ConfigDict, Field, field_validator


class Car(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    make: str
    model: str
    category: str
    fuel: str
    seats: int
    doors: int
    transmission: str
    luggage: int
    air_conditioning: bool
    airbags: bool
    price_per_day: float
    image: str
    description: str = ""
    # Out-of-service cars stay in the database (and in old bookings) but are hidden
    # from the public site and cannot be booked.
    active: bool = True


class CarIn(BaseModel):
    """What staff send when adding or editing a car in the admin portal."""

    make: str = Field(min_length=1, max_length=40)
    model: str = Field(min_length=1, max_length=40)
    category: str = Field(min_length=1, max_length=30)
    fuel: str = Field(min_length=1, max_length=20)
    seats: int = Field(ge=1, le=9)
    doors: int = Field(ge=2, le=5)
    transmission: str = Field(min_length=1, max_length=20)
    luggage: int = Field(ge=0, le=10)
    air_conditioning: bool = True
    airbags: bool = True
    price_per_day: float = Field(gt=0, le=10000)
    # A photo uploaded by staff first (POST /api/admin/uploads/car-image returns this path)
    image: str = Field(
        min_length=1,
        max_length=200,
        pattern=r"^/api/uploads/cars/[0-9a-f]{32}\.(jpg|png|webp)$",
    )
    description: str = Field(default="", max_length=300)
    active: bool = True

    @field_validator("make", "model", "category", "fuel", "transmission", "image", "description", mode="before")
    @classmethod
    def _strip(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("price_per_day")
    @classmethod
    def _round_price(cls, value: float) -> float:
        return round(value, 2)


class CarActiveUpdate(BaseModel):
    active: bool


class CarOptions(BaseModel):
    """The fixed choices for the admin car form (from config.py / .env)."""

    categories: list[str]
    fuels: list[str]
    transmissions: list[str]
