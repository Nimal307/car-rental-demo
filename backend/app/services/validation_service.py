"""Business-rule checks that Pydantic types alone cannot express.

Each function raises ValidationFailed with a clear message, so the frontend
can show exactly what is wrong.
"""

from datetime import date, datetime

from app.core.config import Settings
from app.core.exceptions import ValidationFailed
from app.repositories.catalog_repo import CatalogRepository
from app.schemas.trip import TripDetails


def validate_rental_period(pickup_date: date, drop_date: date, today: date, settings: Settings) -> None:
    if pickup_date < today:
        raise ValidationFailed("Pickup date cannot be in the past.", [{"field": "pickup_date"}])

    days = (drop_date - pickup_date).days
    if days < settings.min_rental_days:
        raise ValidationFailed(
            f"Minimum rental is {settings.min_rental_days} days. Please choose a later drop-off date.",
            [{"field": "drop_date"}],
        )
    if days > settings.max_rental_days:
        raise ValidationFailed(
            f"Maximum rental is {settings.max_rental_days} days.", [{"field": "drop_date"}]
        )


def validate_trip(trip: TripDetails, now: datetime, settings: Settings, catalog: CatalogRepository) -> None:
    for field in ("pickup_location_id", "drop_location_id"):
        if catalog.get_location(getattr(trip, field)) is None:
            raise ValidationFailed("Unknown location selected.", [{"field": field}])

    validate_rental_period(trip.pickup_date, trip.drop_date, now.date(), settings)

    hours = f"{settings.open_time:%H:%M} and {settings.close_time:%H:%M}"
    for field in ("pickup_time", "drop_time"):
        value = getattr(trip, field)
        if not settings.open_time <= value <= settings.close_time:
            raise ValidationFailed(f"We operate between {hours}.", [{"field": field}])

    pickup_at = datetime.combine(trip.pickup_date, trip.pickup_time, tzinfo=now.tzinfo)
    if pickup_at <= now:
        raise ValidationFailed("Pickup time has already passed.", [{"field": "pickup_time"}])


def calculate_age(date_of_birth: date, on: date) -> int:
    had_birthday = (on.month, on.day) >= (date_of_birth.month, date_of_birth.day)
    return on.year - date_of_birth.year - (0 if had_birthday else 1)


def validate_driver_age(date_of_birth: date, today: date, settings: Settings) -> None:
    if calculate_age(date_of_birth, today) < settings.min_driver_age:
        raise ValidationFailed(
            f"Drivers must be at least {settings.min_driver_age} years old.",
            [{"field": "customer.date_of_birth"}],
        )
