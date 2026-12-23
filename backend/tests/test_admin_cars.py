from tests.conftest import TEST_PHOTO, make_booking

NEW_CAR = {
    "make": "Kia",
    "model": "Picanto",
    "category": "City car",
    "fuel": "Unleaded",
    "seats": 4,
    "doors": 5,
    "transmission": "Automatic",
    "luggage": 1,
    "air_conditioning": True,
    "airbags": True,
    "price_per_day": 79.5,
    "image": TEST_PHOTO,
    "description": "Tiny and thrifty.",
}


def test_fleet_requires_sign_in(client):
    assert client.get("/api/admin/cars").status_code == 401
    assert client.post("/api/admin/cars", json=NEW_CAR).status_code == 401


def test_user_role_can_read_and_toggle_but_not_edit(client, auth):
    h = auth["user"]
    assert client.get("/api/admin/cars", headers=h).status_code == 200
    assert client.post("/api/admin/cars", json=NEW_CAR, headers=h).status_code == 403
    assert client.put("/api/admin/cars/1", json=NEW_CAR, headers=h).status_code == 403
    assert client.delete("/api/admin/cars/1", headers=h).status_code == 403
    assert client.patch("/api/admin/cars/1/active", json={"active": False}, headers=h).status_code == 200


def test_admin_adds_car_and_changes_price(client, auth):
    h = auth["admin"]
    created = client.post("/api/admin/cars", json=NEW_CAR, headers=h)
    assert created.status_code == 201, created.text
    car = created.json()
    assert car["id"] == 5 and car["active"] is True
    assert car["id"] in [c["id"] for c in client.get("/api/cars").json()]

    res = client.put(f"/api/admin/cars/1", json={**NEW_CAR, "price_per_day": 150}, headers=h)
    assert res.status_code == 200
    booking = client.post("/api/bookings", json=make_booking(car_id=1)).json()
    assert booking["quote"]["total"] == 450  # 3 days at the new price


def test_price_change_does_not_touch_existing_bookings(client, auth):
    ref = client.post("/api/bookings", json=make_booking(car_id=1)).json()["reference"]
    client.put("/api/admin/cars/1", json={**NEW_CAR, "price_per_day": 999}, headers=auth["admin"])
    booking = client.get(f"/api/bookings/{ref}", params={"email": "jane@example.com"}).json()
    assert booking["quote"]["total"] == 300


def test_car_validation(client, auth):
    h = auth["admin"]
    assert client.post("/api/admin/cars", json={**NEW_CAR, "price_per_day": 0}, headers=h).status_code == 422
    assert client.post("/api/admin/cars", json={**NEW_CAR, "seats": 20}, headers=h).status_code == 422
    assert client.post("/api/admin/cars", json={**NEW_CAR, "image": "https://evil.example/x.png"}, headers=h).status_code == 422
    # Old seed-photo paths are no longer accepted: every car photo is uploaded
    assert client.post("/api/admin/cars", json={**NEW_CAR, "image": "/img/cars/suzuki-swift.jpg"}, headers=h).status_code == 422
    # The path must point at a photo that was really uploaded
    missing = "/api/uploads/cars/" + "c" * 32 + ".jpg"
    res = client.post("/api/admin/cars", json={**NEW_CAR, "image": missing}, headers=h)
    assert res.status_code == 422 and "upload it again" in res.json()["message"]
    assert client.put("/api/admin/cars/999", json=NEW_CAR, headers=h).status_code == 404


def test_car_options_are_fixed(client, auth):
    h = auth["user"]
    options = client.get("/api/admin/cars/options", headers=h).json()
    assert options == {
        "categories": ["City car", "Compact", "Sedan", "SUV"],
        "fuels": ["Unleaded", "Diesel", "Hybrid", "Electric"],
        "transmissions": ["Automatic", "Manual"],
    }
    assert client.get("/api/admin/cars/options").status_code == 401

    a = auth["admin"]
    for field, bad in (("category", "Spaceship"), ("fuel", "Coal"), ("transmission", "CVT")):
        res = client.post("/api/admin/cars", json={**NEW_CAR, field: bad}, headers=a)
        assert res.status_code == 422, field
        assert res.json()["details"][0]["field"] == field
    assert client.put("/api/admin/cars/1", json={**NEW_CAR, "fuel": "Coal"}, headers=a).status_code == 422


def test_out_of_service_car_hidden_and_unbookable(client, auth):
    client.patch("/api/admin/cars/1/active", json={"active": False}, headers=auth["admin"])
    assert 1 not in [c["id"] for c in client.get("/api/cars").json()]
    assert client.get("/api/cars/1").status_code == 404
    assert client.post("/api/bookings", json=make_booking(car_id=1)).status_code == 404
    # ...but staff still see it
    admin_ids = [c["id"] for c in client.get("/api/admin/cars", headers=auth["user"]).json()]
    assert 1 in admin_ids


def test_delete_blocked_by_upcoming_booking(client, auth):
    h = auth["admin"]
    client.post("/api/bookings", json=make_booking(car_id=1))
    assert client.delete("/api/admin/cars/1", headers=h).status_code == 409
    assert client.delete("/api/admin/cars/2", headers=h).status_code == 204
    assert 2 not in [c["id"] for c in client.get("/api/admin/cars", headers=h).json()]
