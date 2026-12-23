from pydantic import BaseModel, Field

from app.schemas.trip import TripDetails


class ExtraSelection(BaseModel):
    extra_id: str
    quantity: int = Field(default=1, ge=1)


class QuoteRequest(BaseModel):
    car_id: int
    trip: TripDetails
    extras: list[ExtraSelection] = []


class QuoteLine(BaseModel):
    code: str
    label: str
    unit_price: float
    quantity: int
    days: int | None  # None for one-off (per rental) charges
    amount: float


class Quote(BaseModel):
    """Price breakdown. Always calculated by the server, never by the browser."""

    currency: str
    rental_days: int
    car_line: QuoteLine
    extra_lines: list[QuoteLine]
    extras_total: float
    total: float
    deposit: float  # paid online now
    balance_due: float  # paid at pickup
