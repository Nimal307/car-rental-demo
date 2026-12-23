from app.core.config import get_settings
from app.main import app
from tests.conftest import TEST_PHOTO, make_booking
from tests.test_admin_cars import NEW_CAR

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
JPG = b"\xff\xd8\xff\xe0" + b"\x00" * 64


def upload(client, headers, data=PNG, name="car.png", content_type="image/png"):
    return client.post("/api/admin/uploads/car-image", files={"file": (name, data, content_type)}, headers=headers)


def test_upload_and_serve(client, auth):
    res = upload(client, auth["admin"])
    assert res.status_code == 200, res.text
    path = res.json()["path"]
    assert path.startswith("/api/uploads/cars/") and path.endswith(".png")

    served = client.get(path)
    assert served.status_code == 200
    assert served.headers["content-type"] == "image/png"
    assert served.content == PNG


def test_upload_permissions(client, auth):
    assert upload(client, {}).status_code == 401
    assert upload(client, auth["user"]).status_code == 403


def test_rejects_fake_empty_and_large_files(client, auth):
    h = auth["admin"]
    assert upload(client, h, data=b"<html>not an image</html>", name="evil.jpg", content_type="image/jpeg").status_code == 422
    assert upload(client, h, data=b"").status_code == 422

    small_limit = get_settings().model_copy(update={"max_image_upload_mb": 1})
    app.dependency_overrides[get_settings] = lambda: small_limit
    try:
        too_big = upload(client, h, data=JPG + b"\x00" * (1024 * 1024))
    finally:
        del app.dependency_overrides[get_settings]
    assert too_big.status_code == 422
    assert "1 MB" in too_big.json()["message"]


def test_serving_rejects_unknown_names(client):
    assert client.get("/api/uploads/cars/../../cars.json").status_code == 404
    assert client.get("/api/uploads/cars/" + "a" * 32 + ".png").status_code == 404


def test_car_with_uploaded_image_and_cleanup(client, auth):
    h = auth["admin"]
    first = upload(client, h).json()["path"]
    car = client.post("/api/admin/cars", json={**NEW_CAR, "image": first}, headers=h).json()
    assert client.get("/api/cars").status_code == 200

    # Replacing the photo deletes the old one
    second = upload(client, h, data=JPG, name="b.jpg", content_type="image/jpeg").json()["path"]
    assert client.put(f"/api/admin/cars/{car['id']}", json={**NEW_CAR, "image": second}, headers=h).status_code == 200
    assert client.get(first).status_code == 404
    assert client.get(second).status_code == 200

    # Deleting the car deletes its photo
    assert client.delete(f"/api/admin/cars/{car['id']}", headers=h).status_code == 204
    assert client.get(second).status_code == 404


def test_photo_kept_while_a_booking_shows_it(client, auth):
    h = auth["admin"]
    photo = upload(client, h).json()["path"]
    assert client.put("/api/admin/cars/1", json={**NEW_CAR, "image": photo}, headers=h).status_code == 200
    assert client.post("/api/bookings", json=make_booking(car_id=1)).status_code == 201
    assert client.put("/api/admin/cars/1", json={**NEW_CAR, "image": TEST_PHOTO}, headers=h).status_code == 200
    assert client.get(photo).status_code == 200  # the booking still shows it


def test_photo_kept_while_another_car_uses_it(client, auth):
    h = auth["admin"]
    created = client.post("/api/admin/cars", json=NEW_CAR, headers=h).json()  # shares TEST_PHOTO with cars 1-4
    assert client.delete(f"/api/admin/cars/{created['id']}", headers=h).status_code == 204
    assert client.get(TEST_PHOTO).status_code == 200


def test_abandoned_uploads_are_purged(client, auth, db):
    from datetime import timedelta

    from app.core.config import get_settings
    from app.services.image_service import ImageService

    orphan = upload(client, auth["admin"]).json()["path"]
    removed = ImageService(db, get_settings()).purge_orphans(older_than=timedelta(0))
    db.commit()
    assert removed == 1  # only the orphan: TEST_PHOTO is used by the test cars
    assert client.get(orphan).status_code == 404
    assert client.get(TEST_PHOTO).status_code == 200
