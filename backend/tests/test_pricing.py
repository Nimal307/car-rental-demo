from datetime import date

import pytest

from app.core.config import Settings
from app.core.exceptions import ValidationFailed
from app.repositories.cars_repo import CarsRepository
from app.repositories.catalog_repo import CatalogRepository
from app.schemas.quote import ExtraSelection
from app.services.pricing_service import build_quote

SETTINGS = Settings(deposit_rate=0.5)
PICKUP, DROP = date(2030, 1, 10), date(2030, 1, 13)  # 3 days


def quote(db, car_id=1, extras=()):
    car = CarsRepository(db).get(car_id)
    extras_by_id = CatalogRepository(db).extras_by_id()
    return build_quote(car, PICKUP, DROP, list(extras), extras_by_id, SETTINGS)


def test_car_only(db):
    q = quote(db)  # Swift, 100/day
    assert q.rental_days == 3
    assert q.car_line.amount == 300
    assert q.total == 300
    assert q.deposit == 150
    assert q.balance_due == 150


def test_daily_extras_multiply_by_days_and_quantity(db):
    q = quote(db, extras=[ExtraSelection(extra_id="baby-seat", quantity=2), ExtraSelection(extra_id="cdw-full")])
    # baby seats 6 * 2 * 3 = 36, full CDW 40 * 3 = 120
    assert q.extras_total == 156
    assert q.total == 456


def test_only_one_damage_waiver(db):
    with pytest.raises(ValidationFailed):
        quote(db, extras=[ExtraSelection(extra_id="cdw-1000"), ExtraSelection(extra_id="cdw-full")])


def test_unknown_extra_rejected(db):
    with pytest.raises(ValidationFailed):
        quote(db, extras=[ExtraSelection(extra_id="jetpack")])


def test_quantity_limit(db):
    with pytest.raises(ValidationFailed):
        quote(db, extras=[ExtraSelection(extra_id="booster-seat", quantity=9)])
