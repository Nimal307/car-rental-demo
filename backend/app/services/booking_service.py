"""Booking use-cases: quote, create, look up, cancel.

Routers stay thin and call these methods; all the rules live here.
"""

from datetime import datetime, timezone

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.clock import now_local
from app.core.config import Settings
from app.core.exceptions import Conflict, NotFound, ValidationFailed
from app.core.logging import get_logger
from app.db import models
from app.repositories.bookings_repo import BookingRecord, BookingsRepository
from app.repositories.cars_repo import CarsRepository
from app.repositories.catalog_repo import CatalogRepository
from app.repositories.customers_repo import CustomersRepository
from app.schemas.booking import BookingCreate, BookingOut
from app.schemas.car import Car
from app.schemas.quote import Quote, QuoteRequest
from app.services import availability_service, pricing_service, reference_service, validation_service

logger = get_logger("bookings")

# Same message for "wrong reference" and "wrong email", so nobody can guess references.
NOT_FOUND_MESSAGE = "No booking matches that reference and email address."

# Postgres error code for an exclusion constraint violation (bookings_no_overlap).
EXCLUSION_VIOLATION = "23P01"


def to_out(b: BookingRecord) -> BookingOut:
    """A booking row in the shape the API returns."""
    return BookingOut(
        reference=b.reference,
        status=b.status,
        created_at=b.created_at,
        car={"id": b.car_id, "make": b.car_make, "model": b.car_model, "image": b.car_image},
        trip={
            "pickup_location_id": b.pickup_location_id,
            "drop_location_id": b.drop_location_id,
            "pickup_date": b.pickup_date,
            "pickup_time": b.pickup_time,
            "drop_date": b.drop_date,
            "drop_time": b.drop_time,
            "pickup_location_name": b.pickup_location_name,
            "drop_location_name": b.drop_location_name,
        },
        customer={
            "first_name": b.customer_first_name,
            "last_name": b.customer_last_name,
            "email": b.customer_email,
            "phone": b.customer_phone,
        },
        quote=Quote(**b.quote),
        payment={
            "method": b.payment_method,
            "cardholder_name": b.cardholder_name,
            "card_brand": b.card_brand,
            "card_last4": b.card_last4,
            "amount_paid": b.amount_paid,
            "paid_at": b.paid_at,
        },
        cancellation=(
            {"cancelled_at": b.cancelled_at, "refund_amount": b.refund_amount} if b.cancelled_at else None
        ),
    )


class BookingService:
    def __init__(self, db: Session, settings: Settings):
        self.db = db
        self.settings = settings
        self.cars = CarsRepository(db)
        self.catalog = CatalogRepository(db)
        self.customers = CustomersRepository(db)
        self.bookings = BookingsRepository(db)

    # ---------- helpers ----------

    def _get_car(self, car_id: int, lock: bool = False) -> Car:
        car = self.cars.get_active(car_id, for_update=lock)  # out-of-service cars cannot be quoted or booked
        if car is None:
            raise NotFound(f"Car {car_id} does not exist.")
        return car

    def _find_for_customer(self, reference: str, email: str, lock: bool = False) -> BookingRecord:
        record = self.bookings.find_by_reference(reference, for_update=lock)
        if record is None or record.customer_email.lower() != email.strip().lower():
            raise NotFound(NOT_FOUND_MESSAGE)
        return record

    def _taken_message(self, car: Car) -> str:
        return f"Sorry, the {car.make} {car.model} was just booked for these dates. Please choose another car."

    # ---------- use-cases ----------

    def quote(self, request: QuoteRequest) -> Quote:
        validation_service.validate_trip(request.trip, now_local(), self.settings, self.catalog)
        car = self._get_car(request.car_id)
        return pricing_service.build_quote(
            car,
            request.trip.pickup_date,
            request.trip.drop_date,
            request.extras,
            self.catalog.extras_by_id(),
            self.settings,
        )

    def create(self, payload: BookingCreate) -> BookingOut:
        if not payload.accepted_terms:
            raise ValidationFailed("You must accept the terms and conditions.", [{"field": "accepted_terms"}])

        now = now_local()
        trip = payload.trip
        validation_service.validate_trip(trip, now, self.settings, self.catalog)
        validation_service.validate_driver_age(payload.customer.date_of_birth, now.date(), self.settings)

        # Locking the car's row makes bookings of the same car wait for each other, so the
        # availability check below always sees the latest bookings. The bookings_no_overlap
        # constraint is the database's own safety net on top of that.
        car = self._get_car(payload.car_id, lock=True)
        quote = pricing_service.build_quote(
            car, trip.pickup_date, trip.drop_date, payload.extras, self.catalog.extras_by_id(), self.settings
        )
        if not availability_service.is_car_available(car.id, trip.pickup_date, trip.drop_date, self.bookings):
            raise Conflict(self._taken_message(car))

        customer = self.customers.upsert(payload.customer)
        reference = reference_service.generate_reference(
            self.settings.booking_ref_prefix, now.date(), self.bookings.reference_exists
        )
        created_at = datetime.now(timezone.utc)

        record = models.Booking(
            reference=reference,
            status="confirmed",
            created_at=created_at,
            customer_id=customer.id,
            car_id=car.id,
            pickup_location_id=trip.pickup_location_id,
            drop_location_id=trip.drop_location_id,
            customer_first_name=customer.first_name,
            customer_last_name=customer.last_name,
            customer_email=customer.email,
            customer_phone=customer.phone,
            car_make=car.make,
            car_model=car.model,
            car_image=car.image,
            pickup_location_name=self.catalog.get_location(trip.pickup_location_id).name,
            drop_location_name=self.catalog.get_location(trip.drop_location_id).name,
            pickup_date=trip.pickup_date,
            pickup_time=trip.pickup_time,
            drop_date=trip.drop_date,
            drop_time=trip.drop_time,
            extras=[e.model_dump() for e in payload.extras],
            quote=quote.model_dump(mode="json"),
            payment_method="Card (demo - no real charge)",
            cardholder_name=payload.payment.cardholder_name,
            card_brand=payload.payment.card_brand,
            card_last4=payload.payment.card_last4,
            amount_paid=quote.deposit,
            paid_at=created_at,
        )
        try:
            self.bookings.add(record)
            self.db.commit()
        except IntegrityError as exc:
            self.db.rollback()
            if getattr(exc.orig, "sqlstate", None) == EXCLUSION_VIOLATION:
                raise Conflict(self._taken_message(car)) from exc
            raise

        logger.info("Booking %s created: car %s, %s -> %s, total %.2f", reference, car.id,
                    trip.pickup_date, trip.drop_date, quote.total)
        return to_out(record)

    def get(self, reference: str, email: str) -> BookingOut:
        return to_out(self._find_for_customer(reference, email))

    def cancel(self, reference: str, email: str) -> BookingOut:
        record = self._find_for_customer(reference, email, lock=True)
        if record.status == "cancelled":
            raise Conflict("This booking is already cancelled.")

        now = now_local()
        pickup_at = datetime.combine(record.pickup_date, record.pickup_time, tzinfo=now.tzinfo)
        if pickup_at <= now:
            raise Conflict("This rental has already started and can no longer be cancelled online.")

        hours_before_pickup = (pickup_at - now).total_seconds() / 3600
        refund_rate = (
            1.0
            if hours_before_pickup >= self.settings.free_cancellation_hours
            else self.settings.late_cancellation_refund_rate
        )

        record.status = "cancelled"
        record.cancelled_at = datetime.now(timezone.utc)
        record.refund_amount = pricing_service.money(record.amount_paid * refund_rate)
        self.db.commit()

        logger.info("Booking %s cancelled, refund %.2f", record.reference, record.refund_amount)
        return to_out(record)
