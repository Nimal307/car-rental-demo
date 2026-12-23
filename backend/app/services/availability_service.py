"""Decides which cars are free for a date range.

The overlap rule is written three times and must stay the same in all three places:
here (periods_overlap), in BookingsRepository (the SQL query) and in the
bookings_no_overlap constraint in app/db/models.py (the database's guarantee).
"""

from datetime import date

from app.repositories.bookings_repo import BookingsRepository
from app.schemas.car import Car


def periods_overlap(start_a: date, end_a: date, start_b: date, end_b: date) -> bool:
    # Inclusive: a car returned on the 10th is not offered for a pickup on the 10th.
    return start_a <= end_b and start_b <= end_a


def is_car_available(car_id: int, pickup_date: date, drop_date: date, bookings: BookingsRepository) -> bool:
    return not bookings.car_is_booked(car_id, pickup_date, drop_date)


def available_cars(cars: list[Car], pickup_date: date, drop_date: date, bookings: BookingsRepository) -> list[Car]:
    booked = bookings.booked_car_ids(pickup_date, drop_date)
    return [car for car in cars if car.id not in booked]
