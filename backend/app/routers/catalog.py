from typing import Annotated

from fastapi import APIRouter, Depends

from app.dependencies import SettingsDep, get_catalog_repo
from app.repositories.catalog_repo import CatalogRepository
from app.schemas.catalog import BookingRules, Extra, Location

router = APIRouter(tags=["catalog"])

CatalogDep = Annotated[CatalogRepository, Depends(get_catalog_repo)]


@router.get("/locations", response_model=list[Location])
def list_locations(catalog: CatalogDep):
    return catalog.list_locations()


@router.get("/extras", response_model=list[Extra])
def list_extras(catalog: CatalogDep):
    return catalog.list_extras()


@router.get("/booking-rules", response_model=BookingRules)
def booking_rules(settings: SettingsDep):
    return BookingRules(**settings.model_dump(include=set(BookingRules.model_fields)))
