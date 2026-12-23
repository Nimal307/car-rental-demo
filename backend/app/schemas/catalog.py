from datetime import time
from typing import Literal

from pydantic import BaseModel, ConfigDict


class Location(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    type: str  # airport, jetty, hotel, town...


class Extra(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    description: str
    price: float
    pricing: Literal["per_day", "per_rental"]
    category: str
    category_label: str
    # Extras sharing the same exclusive_group cannot be combined (e.g. damage waivers).
    exclusive_group: str | None = None
    max_quantity: int = 1
    image: str | None = None


class BookingRules(BaseModel):
    """Business rules the frontend needs, so they are not duplicated in React."""

    currency: str
    deposit_rate: float
    min_rental_days: int
    max_rental_days: int
    open_time: time
    close_time: time
    min_driver_age: int
    free_cancellation_hours: int
    late_cancellation_refund_rate: float
