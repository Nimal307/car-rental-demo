import threading
from datetime import date, datetime, time, timezone

import pytest
from sqlalchemy.exc import IntegrityError

from app.core.config import get_settings
from app.core.exceptions import Conflict
from app.db import models
from app.db.session import SessionLocal
from app.repositories.bookings_repo import BookingsRepository
from app.schemas.booking import BookingCreate
from app.services.availability_service import is_car_available, periods_overlap
from app.services.booking_service import BookingService
from tests.conftest import make_booking


def booking_row(car_id, start, end, status="confirmed", reference="BK-TEST-00001", customer_id=1):
    now = datetime.now(timezone.utc)
    return models.Booking(
        reference=reference, status=status, created_at=now, customer_id=customer_id, car_id=car_id,
        pickup_location_id="sez-airport", drop_location_id="victoria",
        customer_first_name="A", customer_last_name="B", customer_email="a@b.c", customer_phone="123456",
        car_make="M", car_model="M", car_image="x", pickup_location_name="P", drop_location_name="D",
        pickup_date=start, pickup_time=time(10), drop_date=end, drop_time=time(10),
        extras=[], quote={}, payment_method="demo", cardholder_name="A B", card_brand="Visa",
        card_last4="4242", amount_paid=1, paid_at=now,
    )


@pytest.fixture
def customer_id(db) -> int:
    row = models.Customer(
        email="a@b.c", first_name="A", last_name="B", phone="123456", date_of_birth=date(1990, 1, 1),
        address="x", country="SC",
    )
    db.add(row)
    db.commit()
    return row.id


def test_overlap_rules():
    d = date
    assert periods_overlap(d(2030, 1, 1), d(2030, 1, 5), d(2030, 1, 4), d(2030, 1, 8))
    assert periods_overlap(d(2030, 1, 1), d(2030, 1, 5), d(2030, 1, 5), d(2030, 1, 8))  # same-day handover
    assert not periods_overlap(d(2030, 1, 1), d(2030, 1, 5), d(2030, 1, 6), d(2030, 1, 8))


def test_booked_car_is_unavailable(db, customer_id):
    db.add(booking_row(1, date(2030, 1, 3), date(2030, 1, 6), customer_id=customer_id))
    db.commit()
    repo = BookingsRepository(db)
    assert not is_car_available(1, date(2030, 1, 5), date(2030, 1, 8), repo)
    assert not is_car_available(1, date(2030, 1, 6), date(2030, 1, 8), repo)  # same-day handover
    assert is_car_available(1, date(2030, 1, 7), date(2030, 1, 9), repo)
    assert is_car_available(2, date(2030, 1, 5), date(2030, 1, 8), repo)


def test_cancelled_booking_frees_car(db, customer_id):
    db.add(booking_row(1, date(2030, 1, 3), date(2030, 1, 6), status="cancelled", customer_id=customer_id))
    db.commit()
    assert is_car_available(1, date(2030, 1, 5), date(2030, 1, 8), BookingsRepository(db))


def test_database_refuses_overlapping_bookings(db, customer_id):
    """The bookings_no_overlap constraint works even if the app's own check were skipped."""
    db.add(booking_row(1, date(2030, 1, 3), date(2030, 1, 6), customer_id=customer_id))
    db.commit()
    db.add(booking_row(1, date(2030, 1, 6), date(2030, 1, 9), reference="BK-TEST-00002", customer_id=customer_id))
    with pytest.raises(IntegrityError) as err:
        db.commit()
    assert err.value.orig.sqlstate == "23P01"  # exclusion violation
    db.rollback()

    # A cancelled booking, or another car, may use the same dates
    db.add(booking_row(1, date(2030, 1, 4), date(2030, 1, 7), status="cancelled", reference="BK-TEST-00003",
                       customer_id=customer_id))
    db.add(booking_row(2, date(2030, 1, 4), date(2030, 1, 7), reference="BK-TEST-00004", customer_id=customer_id))
    db.commit()


def test_simultaneous_bookings_of_one_car():
    """Six customers press "Book" for the same car at the same moment: exactly one wins."""
    settings = get_settings()
    start = threading.Barrier(6)
    results: list[str] = []

    def book(n: int) -> None:
        payload = BookingCreate(**make_booking(email=f"racer{n}@example.com"))
        with SessionLocal() as session:
            start.wait()
            try:
                BookingService(session, settings).create(payload)
                results.append("booked")
            except Conflict:
                results.append("conflict")

    threads = [threading.Thread(target=book, args=(n,)) for n in range(6)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert sorted(results) == ["booked"] + ["conflict"] * 5
