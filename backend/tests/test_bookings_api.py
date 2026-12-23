"""End-to-end API tests, including the bugs fixed from the old version."""

from sqlalchemy import select

from app.db import models
from app.db.session import SessionLocal

from tests.conftest import count_rows, future, make_booking, make_trip


def test_catalog_endpoints(client):
    health = client.get("/api/health").json()
    assert health["status"] == "ok" and health["database"] == "ok"
    assert len(client.get("/api/cars").json()) == 4
    locations = client.get("/api/locations").json()
    assert len(locations) == 8
    assert locations[0]["id"] == "sez-airport"  # JSON order is kept
    assert [e["id"] for e in client.get("/api/extras").json()][:2] == ["booster-seat", "baby-seat"]
    assert client.get("/api/booking-rules").json()["min_rental_days"] == 2


def test_create_and_lookup_booking(client):
    res = client.post("/api/bookings", json=make_booking())
    assert res.status_code == 201, res.text
    booking = res.json()
    assert booking["status"] == "confirmed"
    assert booking["quote"]["total"] == 300
    assert booking["payment"]["amount_paid"] == 150
    assert booking["trip"]["pickup_location_name"] == "Seychelles International Airport"

    found = client.get(f"/api/bookings/{booking['reference']}", params={"email": "JANE@example.com"})
    assert found.status_code == 200
    assert found.json() == booking  # what is read back is exactly what was saved
    assert count_rows("bookings") == 1


def test_client_cannot_set_the_price(client):
    payload = make_booking()
    payload["total_amount"] = 1  # ignored: not part of the schema
    booking = client.post("/api/bookings", json=payload).json()
    assert booking["quote"]["total"] == 300


def test_double_booking_rejected(client):
    assert client.post("/api/bookings", json=make_booking()).status_code == 201
    second = client.post("/api/bookings", json=make_booking(email="other@example.com"))
    assert second.status_code == 409


def test_booked_car_hidden_from_availability(client):
    client.post("/api/bookings", json=make_booking(car_id=1))
    trip = make_trip()
    res = client.get("/api/cars/available", params={"pickup_date": trip["pickup_date"], "drop_date": trip["drop_date"]})
    assert 1 not in [car["id"] for car in res.json()]


def test_same_email_reuses_customer(client):
    client.post("/api/bookings", json=make_booking(car_id=1))
    second = make_booking(car_id=2)
    second["customer"]["phone"] = "+248 999 9999"
    client.post("/api/bookings", json=second)
    assert count_rows("customers") == 1
    with SessionLocal() as db:
        assert db.scalars(select(models.Customer)).one().phone == "+248 999 9999"


def test_wrong_email_cannot_view_or_cancel(client):
    ref = client.post("/api/bookings", json=make_booking()).json()["reference"]
    assert client.get(f"/api/bookings/{ref}", params={"email": "thief@example.com"}).status_code == 404
    assert client.post(f"/api/bookings/{ref}/cancel", json={"email": "thief@example.com"}).status_code == 404


def test_cancel_frees_car_and_refunds_deposit(client):
    ref = client.post("/api/bookings", json=make_booking()).json()["reference"]
    res = client.post(f"/api/bookings/{ref}/cancel", json={"email": "jane@example.com"})
    assert res.status_code == 200
    assert res.json()["status"] == "cancelled"
    assert res.json()["cancellation"]["refund_amount"] == 150  # > 24h before pickup: full refund
    assert client.post(f"/api/bookings/{ref}/cancel", json={"email": "jane@example.com"}).status_code == 409
    assert client.post("/api/bookings", json=make_booking(email="other@example.com")).status_code == 201


def test_validation_rules(client):
    too_young = make_booking()
    too_young["customer"]["date_of_birth"] = future(-365 * 10)
    assert client.post("/api/bookings", json=too_young).status_code == 422

    no_terms = make_booking(accepted_terms=False)
    assert client.post("/api/bookings", json=no_terms).status_code == 422

    too_short = make_booking(trip=make_trip(length=1))
    assert client.post("/api/bookings", json=too_short).status_code == 422

    past = make_booking(trip=make_trip(start_in=-5))
    assert client.post("/api/bookings", json=past).status_code == 422

    night = make_booking()
    night["trip"]["pickup_time"] = "23:00"
    assert client.post("/api/bookings", json=night).status_code == 422


def test_error_shape(client):
    body = client.get("/api/cars/999").json()
    assert body["error"] == "not_found"
    assert "message" in body
