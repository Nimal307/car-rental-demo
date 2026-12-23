from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field

from app.schemas.customer import CustomerContact, CustomerIn
from app.schemas.quote import ExtraSelection, Quote
from app.schemas.trip import TripDetails, TripOut

BookingStatus = Literal["confirmed", "cancelled"]


class PaymentIn(BaseModel):
    """Only safe card info is sent. The full card number never leaves the browser."""

    cardholder_name: str = Field(min_length=2, max_length=80)
    card_brand: str = Field(max_length=20)
    card_last4: str = Field(pattern=r"^\d{4}$")


class BookingCreate(BaseModel):
    car_id: int
    trip: TripDetails
    extras: list[ExtraSelection] = []
    customer: CustomerIn
    payment: PaymentIn
    accepted_terms: bool


class CancelRequest(BaseModel):
    email: EmailStr


class CarSummary(BaseModel):
    id: int
    make: str
    model: str
    image: str


class PaymentOut(BaseModel):
    method: str
    cardholder_name: str
    card_brand: str
    card_last4: str
    amount_paid: float
    paid_at: datetime


class CancellationOut(BaseModel):
    cancelled_at: datetime
    refund_amount: float


class BookingOut(BaseModel):
    reference: str
    status: BookingStatus
    created_at: datetime
    car: CarSummary
    trip: TripOut
    customer: CustomerContact
    quote: Quote
    payment: PaymentOut
    cancellation: CancellationOut | None = None
