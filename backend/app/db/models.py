"""Database tables (SQLAlchemy 2.0 models).

These are the storage layer only. The API contract stays in `app/schemas/`
(Pydantic); repositories translate between the two.

After changing a model, create a migration (from the backend folder):
    .\\.venv\\Scripts\\alembic revision --autogenerate -m "what changed"
then read the generated file in alembic/versions/ before committing it.
"""

from datetime import date, datetime, time, timezone
from typing import Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Identity,
    Integer,
    LargeBinary,
    MetaData,
    Numeric,
    SmallInteger,
    String,
    Text,
    Time,
    func,
    literal_column,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, ExcludeConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

# Predictable constraint names, so Alembic migrations can refer to them.
NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}

# Exact in the database (numeric), plain float in Python, like the Pydantic schemas.
Money = Numeric(10, 2, asdecimal=False)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING_CONVENTION)


class Car(Base):
    """The fleet. Added, edited and retired by staff in the admin portal."""

    __tablename__ = "cars"
    __table_args__ = (
        CheckConstraint("price_per_day > 0", name="price_positive"),
        CheckConstraint("seats BETWEEN 1 AND 9", name="seats_range"),
        CheckConstraint("doors BETWEEN 2 AND 5", name="doors_range"),
        CheckConstraint("luggage BETWEEN 0 AND 10", name="luggage_range"),
    )

    id: Mapped[int] = mapped_column(Integer, Identity(), primary_key=True)
    make: Mapped[str] = mapped_column(String(40))
    model: Mapped[str] = mapped_column(String(40))
    category: Mapped[str] = mapped_column(String(30))
    fuel: Mapped[str] = mapped_column(String(20))
    seats: Mapped[int] = mapped_column(SmallInteger)
    doors: Mapped[int] = mapped_column(SmallInteger)
    transmission: Mapped[str] = mapped_column(String(20))
    luggage: Mapped[int] = mapped_column(SmallInteger)
    air_conditioning: Mapped[bool] = mapped_column(Boolean, default=True)
    airbags: Mapped[bool] = mapped_column(Boolean, default=True)
    price_per_day: Mapped[float] = mapped_column(Money)
    # /api/uploads/cars/<name>: a row in car_images
    image: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(String(300), default="", server_default="")
    # Out-of-service cars stay in the table (and in old bookings) but cannot be booked.
    active: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))


class Location(Base):
    """Pickup / drop-off points. Seeded from data/locations.json on startup."""

    __tablename__ = "locations"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)  # e.g. 'sez-airport'
    name: Mapped[str] = mapped_column(String(100))
    type: Mapped[str] = mapped_column(String(20))  # airport, jetty, hotel, town...
    position: Mapped[int] = mapped_column(SmallInteger)  # display order (the JSON order)


class Extra(Base):
    """Optional add-ons (child seats, damage waivers). Seeded from data/extras.json on startup."""

    __tablename__ = "extras"
    __table_args__ = (CheckConstraint("pricing IN ('per_day', 'per_rental')", name="pricing_kind"),)

    id: Mapped[str] = mapped_column(String(40), primary_key=True)  # e.g. 'cdw-1500'
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str] = mapped_column(String(300))
    price: Mapped[float] = mapped_column(Money)
    pricing: Mapped[str] = mapped_column(String(20))
    category: Mapped[str] = mapped_column(String(40))
    category_label: Mapped[str] = mapped_column(String(60))
    # Extras in the same group cannot be combined (e.g. damage waivers).
    exclusive_group: Mapped[str | None] = mapped_column(String(40))
    max_quantity: Mapped[int] = mapped_column(SmallInteger, default=1)
    image: Mapped[str | None] = mapped_column(String(200))
    position: Mapped[int] = mapped_column(SmallInteger)


class Customer(Base):
    """One row per email address; details are updated by each new booking."""

    __tablename__ = "customers"

    id: Mapped[int] = mapped_column(Integer, Identity(), primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)  # stored lower-case
    first_name: Mapped[str] = mapped_column(String(50))
    last_name: Mapped[str] = mapped_column(String(50))
    phone: Mapped[str] = mapped_column(String(25))
    date_of_birth: Mapped[date] = mapped_column(Date)
    address: Mapped[str] = mapped_column(String(120))
    city: Mapped[str | None] = mapped_column(String(60))
    zip_code: Mapped[str | None] = mapped_column(String(12))
    country: Mapped[str] = mapped_column(String(2))
    flight_number: Mapped[str | None] = mapped_column(String(15))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Admin(Base):
    """Staff accounts for the admin portal. `password_hash` never leaves the services layer."""

    __tablename__ = "admins"
    __table_args__ = (CheckConstraint("role IN ('super_admin', 'admin', 'user')", name="role_kind"),)

    id: Mapped[int] = mapped_column(Integer, Identity(), primary_key=True)
    username: Mapped[str] = mapped_column(String(60), unique=True)  # stored lower-case
    full_name: Mapped[str] = mapped_column(String(80))
    role: Mapped[str] = mapped_column(String(20))
    password_hash: Mapped[str] = mapped_column(String(100))
    # Part of every login token. Bumped to sign the account out everywhere.
    token_version: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    active: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Booking(Base):
    """A confirmed (or cancelled) rental.

    Customer contact, car and location names are copied in at booking time, so a
    booking keeps showing what was agreed even if the car or customer changes later.
    """

    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint("status IN ('confirmed', 'cancelled')", name="status_kind"),
        CheckConstraint("drop_date > pickup_date", name="dates_order"),
        # The database itself refuses two confirmed bookings of one car on overlapping
        # dates. '[]' includes both end days, like availability_service.periods_overlap.
        # Needs the btree_gist extension (created in the first migration).
        ExcludeConstraint(
            (literal_column("car_id"), "="),
            (func.daterange(literal_column("pickup_date"), literal_column("drop_date"), literal_column("'[]'")), "&&"),
            name="bookings_no_overlap",
            using="gist",
            where=text("status = 'confirmed'"),
        ),
    )

    id: Mapped[int] = mapped_column(Integer, Identity(), primary_key=True)
    reference: Mapped[str] = mapped_column(String(20), unique=True)  # upper-case, e.g. BK-261221-QPXLG
    status: Mapped[str] = mapped_column(String(20), default="confirmed")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    customer_id: Mapped[int] = mapped_column(ForeignKey("customers.id"), index=True)
    # No foreign key on purpose: a car may be deleted once it has no upcoming bookings,
    # and its past bookings must survive (they keep their own copy of the car below).
    car_id: Mapped[int] = mapped_column(Integer, index=True)
    pickup_location_id: Mapped[str] = mapped_column(ForeignKey("locations.id"))
    drop_location_id: Mapped[str] = mapped_column(ForeignKey("locations.id"))

    # Copies taken at booking time
    customer_first_name: Mapped[str] = mapped_column(String(50))
    customer_last_name: Mapped[str] = mapped_column(String(50))
    customer_email: Mapped[str] = mapped_column(String(254))
    customer_phone: Mapped[str] = mapped_column(String(25))
    car_make: Mapped[str] = mapped_column(String(40))
    car_model: Mapped[str] = mapped_column(String(40))
    car_image: Mapped[str] = mapped_column(String(200))
    pickup_location_name: Mapped[str] = mapped_column(String(100))
    drop_location_name: Mapped[str] = mapped_column(String(100))

    # Trip
    pickup_date: Mapped[date] = mapped_column(Date)
    pickup_time: Mapped[time] = mapped_column(Time)
    drop_date: Mapped[date] = mapped_column(Date)
    drop_time: Mapped[time] = mapped_column(Time)

    # What was chosen and the server's price breakdown (a receipt, shown as a whole)
    extras: Mapped[list[dict[str, Any]]] = mapped_column(JSONB)
    quote: Mapped[dict[str, Any]] = mapped_column(JSONB)

    # Payment (simulated: only safe card details are kept)
    payment_method: Mapped[str] = mapped_column(String(60))
    cardholder_name: Mapped[str] = mapped_column(String(80))
    card_brand: Mapped[str] = mapped_column(String(20))
    card_last4: Mapped[str] = mapped_column(String(4))
    amount_paid: Mapped[float] = mapped_column(Money)
    paid_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    # Cancellation (both null while the booking is confirmed)
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    refund_amount: Mapped[float | None] = mapped_column(Money)


class CarImage(Base):
    """Car photos uploaded by staff, served at /api/uploads/cars/<name>."""

    __tablename__ = "car_images"

    name: Mapped[str] = mapped_column(String(40), primary_key=True)  # <32 hex>.<jpg|png|webp>
    content_type: Mapped[str] = mapped_column(String(20))
    data: Mapped[bytes] = mapped_column(LargeBinary)  # bytea
    size_bytes: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
