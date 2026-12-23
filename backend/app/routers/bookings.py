from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from pydantic import EmailStr

from app.dependencies import get_booking_service
from app.schemas.booking import BookingCreate, BookingOut, CancelRequest
from app.services.booking_service import BookingService

router = APIRouter(prefix="/bookings", tags=["bookings"])

ServiceDep = Annotated[BookingService, Depends(get_booking_service)]


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(payload: BookingCreate, service: ServiceDep):
    """Creates the customer (or updates them by email) and the booking in one step."""
    return service.create(payload)


@router.get("/{reference}", response_model=BookingOut)
def get_booking(reference: str, email: Annotated[EmailStr, Query()], service: ServiceDep):
    """Look up a booking. The email must match the one used when booking."""
    return service.get(reference, email)


@router.post("/{reference}/cancel", response_model=BookingOut)
def cancel_booking(reference: str, request: CancelRequest, service: ServiceDep):
    return service.cancel(reference, request.email)
