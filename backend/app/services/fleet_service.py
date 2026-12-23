"""Fleet management for the admin portal: add, edit, price, retire cars.

Each change runs in one transaction. Edits and deletes lock the car's row
(SELECT ... FOR UPDATE), the same lock a new booking takes, so a car cannot be
deleted while someone is booking it.
"""

from sqlalchemy.orm import Session

from app.core.clock import today_local
from app.core.config import Settings
from app.core.exceptions import Conflict, NotFound, ValidationFailed
from app.core.logging import get_logger
from app.repositories.bookings_repo import BookingsRepository
from app.repositories.cars_repo import CarsRepository
from app.schemas.car import Car, CarIn, CarOptions
from app.services.image_service import ImageService

logger = get_logger("fleet")


class FleetService:
    def __init__(self, db: Session, settings: Settings):
        self.db = db
        self.settings = settings
        self.images = ImageService(db, settings)
        self.cars = CarsRepository(db)
        self.bookings = BookingsRepository(db)

    def _get(self, car_id: int, lock: bool = False) -> Car:
        car = self.cars.get(car_id, for_update=lock)
        if car is None:
            raise NotFound(f"Car {car_id} does not exist.")
        return car

    def options(self) -> CarOptions:
        return CarOptions(
            categories=self.settings.car_categories,
            fuels=self.settings.car_fuels,
            transmissions=self.settings.car_transmissions,
        )

    def _check_options(self, data: CarIn) -> None:
        """Category, fuel and transmission must be one of the configured choices."""
        allowed = self.options()
        problems = [
            {"field": field, "message": f"Choose one of: {', '.join(choices)}"}
            for field, value, choices in (
                ("category", data.category, allowed.categories),
                ("fuel", data.fuel, allowed.fuels),
                ("transmission", data.transmission, allowed.transmissions),
            )
            if value not in choices
        ]
        if problems:
            raise ValidationFailed(f"{problems[0]['field'].capitalize()}: {problems[0]['message']}.", problems)

    def list_all(self) -> list[Car]:
        return self.cars.list_all()

    def get(self, car_id: int) -> Car:
        return self._get(car_id)

    def create(self, data: CarIn, actor: str) -> Car:
        self._check_options(data)
        self.images.require_exists(data.image)
        car = self.cars.add(data)
        self.db.commit()
        logger.info("%s added car %s (%s %s, %.2f/day)", actor, car.id, car.make, car.model, car.price_per_day)
        return car

    def update(self, car_id: int, data: CarIn, actor: str) -> Car:
        """Existing bookings keep the price they were quoted; only new quotes use the new price."""
        self._check_options(data)
        old = self._get(car_id, lock=True)
        if data.image != old.image:
            self.images.require_exists(data.image)
        car = self.cars.update(car_id, data)
        if old.image != car.image:
            self.images.delete_if_unused(old.image)
        self.db.commit()
        if old.price_per_day != car.price_per_day:
            logger.info("%s changed price of car %s: %.2f -> %.2f", actor, car_id, old.price_per_day, car.price_per_day)
        logger.info("%s updated car %s", actor, car_id)
        return car

    def set_active(self, car_id: int, active: bool, actor: str) -> Car:
        self._get(car_id, lock=True)
        car = self.cars.set_active(car_id, active)
        self.db.commit()
        logger.info("%s set car %s %s", actor, car_id, "in service" if active else "out of service")
        return car

    def delete(self, car_id: int, actor: str) -> None:
        car = self._get(car_id, lock=True)
        upcoming = self.bookings.count_upcoming_for_car(car_id, today_local())
        if upcoming:
            raise Conflict(
                f"The {car.make} {car.model} has {upcoming} upcoming booking(s) and cannot be deleted. "
                "Take it out of service instead."
            )
        self.cars.delete(car_id)
        self.images.delete_if_unused(car.image)
        self.db.commit()
        logger.info("%s deleted car %s (%s %s)", actor, car_id, car.make, car.model)
