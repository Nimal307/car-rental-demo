from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.clock import today_local
from app.core.exceptions import NotFound
from app.dependencies import SettingsDep, get_bookings_repo, get_cars_repo
from app.repositories.bookings_repo import BookingsRepository
from app.repositories.cars_repo import CarsRepository
from app.schemas.car import Car
from app.services import availability_service, validation_service

router = APIRouter(prefix="/cars", tags=["cars"])

CarsDep = Annotated[CarsRepository, Depends(get_cars_repo)]
BookingsDep = Annotated[BookingsRepository, Depends(get_bookings_repo)]


@router.get("", response_model=list[Car])
def list_cars(cars: CarsDep):
    """The fleet customers can book (for the 'Our Cars' page). Out-of-service cars are hidden."""
    return cars.list_active()


@router.get("/available", response_model=list[Car])
def list_available_cars(
    cars: CarsDep,
    bookings: BookingsDep,
    settings: SettingsDep,
    pickup_date: Annotated[date, Query(description="YYYY-MM-DD")],
    drop_date: Annotated[date, Query(description="YYYY-MM-DD")],
):
    """Cars with no confirmed booking overlapping the requested dates."""
    validation_service.validate_rental_period(pickup_date, drop_date, today_local(), settings)
    return availability_service.available_cars(cars.list_active(), pickup_date, drop_date, bookings)


@router.get("/{car_id}", response_model=Car)
def get_car(car_id: int, cars: CarsDep):
    car = cars.get_active(car_id)
    if car is None:
        raise NotFound(f"Car {car_id} does not exist.")
    return car
