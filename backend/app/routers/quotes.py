from typing import Annotated

from fastapi import APIRouter, Depends

from app.dependencies import get_booking_service
from app.schemas.quote import Quote, QuoteRequest
from app.services.booking_service import BookingService

router = APIRouter(tags=["quotes"])


@router.post("/quotes", response_model=Quote)
def create_quote(request: QuoteRequest, service: Annotated[BookingService, Depends(get_booking_service)]):
    """Price breakdown for a car + dates + extras. Nothing is saved."""
    return service.quote(request)
