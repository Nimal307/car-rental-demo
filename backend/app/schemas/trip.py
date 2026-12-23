from datetime import date, time

from pydantic import BaseModel


class TripDetails(BaseModel):
    """Where and when the customer collects and returns the car."""

    pickup_location_id: str
    drop_location_id: str
    pickup_date: date
    pickup_time: time
    drop_date: date
    drop_time: time


class TripOut(TripDetails):
    pickup_location_name: str
    drop_location_name: str
