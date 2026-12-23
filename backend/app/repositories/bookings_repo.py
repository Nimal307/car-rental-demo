"""Bookings (bookings table). Returns ORM `Booking` rows; booking_service turns them into `BookingOut`."""

from datetime import date

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db import models

BookingRecord = models.Booking


def _overlapping(pickup_date: date, drop_date: date):
    """Confirmed bookings sharing at least one day with the range (both ends included),
    the same rule as availability_service.periods_overlap and the bookings_no_overlap constraint."""
    return (
        models.Booking.status == "confirmed",
        models.Booking.pickup_date <= drop_date,
        models.Booking.drop_date >= pickup_date,
    )


class BookingsRepository:
    def __init__(self, db: Session):
        self.db = db

    def find_by_reference(self, reference: str, for_update: bool = False) -> BookingRecord | None:
        stmt = select(models.Booking).where(models.Booking.reference == reference.strip().upper())
        if for_update:
            stmt = stmt.with_for_update()
        return self.db.scalars(stmt).one_or_none()

    def reference_exists(self, reference: str) -> bool:
        return self.find_by_reference(reference) is not None

    def booked_car_ids(self, pickup_date: date, drop_date: date) -> set[int]:
        stmt = select(models.Booking.car_id).where(*_overlapping(pickup_date, drop_date)).distinct()
        return set(self.db.scalars(stmt))

    def car_is_booked(self, car_id: int, pickup_date: date, drop_date: date) -> bool:
        stmt = select(models.Booking.id).where(models.Booking.car_id == car_id, *_overlapping(pickup_date, drop_date))
        return self.db.scalars(stmt.limit(1)).first() is not None

    def count_upcoming_for_car(self, car_id: int, today: date) -> int:
        """Confirmed bookings of this car that have not ended yet."""
        stmt = select(func.count()).where(
            models.Booking.car_id == car_id,
            models.Booking.status == "confirmed",
            models.Booking.drop_date >= today,
        )
        return self.db.scalar(stmt) or 0

    def add(self, record: BookingRecord) -> BookingRecord:
        self.db.add(record)
        self.db.flush()
        return record
