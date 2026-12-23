"""The fleet (cars table). Returns Pydantic `Car` objects, so services never touch ORM rows."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import models
from app.schemas.car import Car, CarIn


class CarsRepository:
    def __init__(self, db: Session):
        self.db = db

    def _row(self, car_id: int, for_update: bool = False) -> models.Car | None:
        stmt = select(models.Car).where(models.Car.id == car_id)
        if for_update:
            # Row lock until commit: bookings, edits and deletes of one car happen one at a time.
            stmt = stmt.with_for_update()
        return self.db.scalars(stmt).one_or_none()

    def list_all(self) -> list[Car]:
        """Every car, including ones taken out of service (admin view)."""
        rows = self.db.scalars(select(models.Car).order_by(models.Car.id))
        return [Car.model_validate(row) for row in rows]

    def list_active(self) -> list[Car]:
        """Cars customers can see and book."""
        rows = self.db.scalars(select(models.Car).where(models.Car.active).order_by(models.Car.id))
        return [Car.model_validate(row) for row in rows]

    def get(self, car_id: int, for_update: bool = False) -> Car | None:
        row = self._row(car_id, for_update)
        return Car.model_validate(row) if row else None

    def get_active(self, car_id: int, for_update: bool = False) -> Car | None:
        car = self.get(car_id, for_update)
        return car if car and car.active else None

    def add(self, data: CarIn) -> Car:
        row = models.Car(**data.model_dump())
        self.db.add(row)
        self.db.flush()  # assigns the id
        return Car.model_validate(row)

    def update(self, car_id: int, data: CarIn) -> Car:
        return self._set(car_id, **data.model_dump())

    def set_active(self, car_id: int, active: bool) -> Car:
        return self._set(car_id, active=active)

    def _set(self, car_id: int, **values) -> Car:
        row = self._row(car_id)
        if row is None:
            raise KeyError(car_id)
        for key, value in values.items():
            setattr(row, key, value)
        self.db.flush()
        return Car.model_validate(row)

    def delete(self, car_id: int) -> None:
        row = self._row(car_id)
        if row is None:
            raise KeyError(car_id)
        self.db.delete(row)
        self.db.flush()
