from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.dependencies import get_fleet_service, require
from app.repositories.admins_repo import AdminRecord
from app.schemas.car import Car, CarActiveUpdate, CarIn, CarOptions
from app.services.fleet_service import FleetService

router = APIRouter(prefix="/admin/cars", tags=["admin: fleet"])

FleetDep = Annotated[FleetService, Depends(get_fleet_service)]


@router.get("", response_model=list[Car])
def list_cars(fleet: FleetDep, _: Annotated[AdminRecord, Depends(require("cars:read"))]):
    """Whole fleet, including cars that are out of service."""
    return fleet.list_all()


@router.get("/options", response_model=CarOptions)
def car_options(fleet: FleetDep, _: Annotated[AdminRecord, Depends(require("cars:read"))]):
    """The categories, fuels and transmissions staff can choose from."""
    return fleet.options()


@router.get("/{car_id}", response_model=Car)
def get_car(car_id: int, fleet: FleetDep, _: Annotated[AdminRecord, Depends(require("cars:read"))]):
    return fleet.get(car_id)


@router.post("", response_model=Car, status_code=status.HTTP_201_CREATED)
def create_car(data: CarIn, fleet: FleetDep, admin: Annotated[AdminRecord, Depends(require("cars:write"))]):
    return fleet.create(data, admin.username)


@router.put("/{car_id}", response_model=Car)
def update_car(
    car_id: int, data: CarIn, fleet: FleetDep, admin: Annotated[AdminRecord, Depends(require("cars:write"))]
):
    """Edit details and price. Existing bookings keep the price they were quoted."""
    return fleet.update(car_id, data, admin.username)


@router.patch("/{car_id}/active", response_model=Car)
def set_car_active(
    car_id: int,
    data: CarActiveUpdate,
    fleet: FleetDep,
    admin: Annotated[AdminRecord, Depends(require("cars:toggle"))],
):
    """Take a car out of service (hidden from the site) or put it back."""
    return fleet.set_active(car_id, data.active, admin.username)


@router.delete("/{car_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_car(car_id: int, fleet: FleetDep, admin: Annotated[AdminRecord, Depends(require("cars:delete"))]):
    """Refused while the car has upcoming bookings."""
    fleet.delete(car_id, admin.username)
