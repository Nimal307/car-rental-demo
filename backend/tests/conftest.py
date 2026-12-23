"""Shared test fixtures.

Tests run against a real Postgres: the `car_rental_test` database on the docker-compose
`postgres` service (start it with `docker compose up -d postgres`). It is created if
missing and migrated with Alembic once per run; every test then starts from empty
tables plus four test cars. Set TEST_DATABASE_URL to use another server.
"""

import os

TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL", "postgresql+psycopg://carhire:carhire@localhost:5433/car_rental_test"
)
# Must be set before the app is imported: the engine is created from it.
os.environ["DATABASE_URL"] = TEST_DATABASE_URL

from datetime import date, timedelta  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine, make_url, text  # noqa: E402

from app.db import models  # noqa: E402
from app.db.session import SessionLocal  # noqa: E402
from app.db.setup import prepare_database  # noqa: E402
from app.main import app  # noqa: E402

# Tables emptied before every test. Locations and extras keep their seed rows.
RUNTIME_TABLES = "bookings, customers, admins, cars, car_images"

# A tiny "photo" every test car uses.
TEST_PHOTO_NAME = "b" * 32 + ".png"
TEST_PHOTO = "/api/uploads/cars/" + TEST_PHOTO_NAME
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64

# (make, model, category, price per day): ids 1-4 in this order
TEST_CARS = [
    ("Suzuki", "Swift", "Compact", 100),
    ("Hyundai", "Elantra", "Sedan", 80),
    ("Hyundai", "i10", "City car", 90),
    ("Toyota", "RAV4", "SUV", 120),
]


def _create_database_if_missing(url: str) -> None:
    target = make_url(url)
    admin_engine = create_engine(target.set(database="postgres"), isolation_level="AUTOCOMMIT")
    try:
        with admin_engine.connect() as conn:
            found = conn.scalar(text("SELECT 1 FROM pg_database WHERE datname = :n"), {"n": target.database})
            if not found:
                conn.execute(text(f'CREATE DATABASE "{target.database}"'))
    finally:
        admin_engine.dispose()


@pytest.fixture(scope="session", autouse=True)
def database():
    """Creates and migrates the test database once per test run."""
    _create_database_if_missing(TEST_DATABASE_URL)
    prepare_database()


@pytest.fixture(autouse=True)
def fleet(database) -> list[int]:
    """Empty runtime tables (ids restart at 1), then four cars sharing one photo."""
    with SessionLocal() as db:
        db.execute(text(f"TRUNCATE {RUNTIME_TABLES} RESTART IDENTITY CASCADE"))
        db.add(models.CarImage(name=TEST_PHOTO_NAME, content_type="image/png", data=PNG, size_bytes=len(PNG)))
        for make, model, category, price in TEST_CARS:
            db.add(
                models.Car(
                    make=make, model=model, category=category, fuel="Unleaded", seats=5, doors=5,
                    transmission="Manual", luggage=2, air_conditioning=True, airbags=True,
                    price_per_day=price, image=TEST_PHOTO, description="Test car", active=True,
                )
            )
            db.flush()  # keeps ids in list order
        db.commit()
    return [1, 2, 3, 4]


@pytest.fixture
def db():
    """A database session for service-level tests."""
    with SessionLocal() as session:
        yield session


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def count_rows(table: str) -> int:
    with SessionLocal() as session:
        return session.scalar(text(f"SELECT count(*) FROM {table}"))


def future(days: int) -> str:
    return (date.today() + timedelta(days=days)).isoformat()


def make_trip(start_in: int = 10, length: int = 3) -> dict:
    return {
        "pickup_location_id": "sez-airport",
        "drop_location_id": "victoria",
        "pickup_date": future(start_in),
        "pickup_time": "10:00",
        "drop_date": future(start_in + length),
        "drop_time": "10:00",
    }


def make_booking(car_id: int = 1, email: str = "jane@example.com", **overrides) -> dict:
    payload = {
        "car_id": car_id,
        "trip": make_trip(),
        "extras": [],
        "customer": {
            "first_name": "Jane",
            "last_name": "Doe",
            "email": email,
            "phone": "+248 123 4567",
            "date_of_birth": "1990-05-01",
            "address": "Beau Vallon",
            "country": "sc",
        },
        "payment": {"cardholder_name": "Jane Doe", "card_brand": "Visa", "card_last4": "4242"},
        "accepted_terms": True,
    }
    payload.update(overrides)
    return payload


# ---------- admin portal ----------

ADMIN_PASSWORD = "correct-horse-1"


@pytest.fixture(autouse=True)
def fast_bcrypt(monkeypatch):
    """Cheapest bcrypt cost in tests (the real default is deliberately slow)."""
    import bcrypt

    real_gensalt = bcrypt.gensalt
    monkeypatch.setattr(bcrypt, "gensalt", lambda rounds=4, prefix=b"2b": real_gensalt(4, prefix))


ROLES = ("super_admin", "admin", "user")


@pytest.fixture
def staff(db) -> dict[str, dict]:
    """One account per role, created straight in the database: {role: {"id", "username"}}."""
    from app.schemas.admin import AdminUserCreate
    from app.services.admin_users_service import AdminUsersService

    service = AdminUsersService(db)
    accounts = {}
    for role in ROLES:
        username = role.replace("_", "")
        user = service.create(
            AdminUserCreate(username=username, full_name=role.title(), role=role, password=ADMIN_PASSWORD)
        )
        accounts[role] = {"id": user.id, "username": username}
    return accounts


def login(client, username: str, password: str = ADMIN_PASSWORD):
    return client.post("/api/admin/login", json={"username": username, "password": password})


@pytest.fixture
def auth(client, staff) -> dict[str, dict]:
    """Authorization headers per role: auth["admin"] -> {"Authorization": "Bearer ..."}."""
    headers = {}
    for role, account in staff.items():
        token = login(client, account["username"]).json()["access_token"]
        headers[role] = {"Authorization": f"Bearer {token}"}
    return headers
