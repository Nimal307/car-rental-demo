from datetime import datetime, timezone

from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.db import models
from app.schemas.customer import Customer, CustomerIn


class CustomersRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, customer_id: int) -> Customer | None:
        row = self.db.get(models.Customer, customer_id)
        return Customer.model_validate(row) if row else None

    def upsert(self, data: CustomerIn) -> Customer:
        """One customer per email: update details if the email exists, otherwise create.

        A single INSERT ... ON CONFLICT (email) DO UPDATE, so two bookings with the same
        email at the same moment cannot create two customers.
        """
        now = datetime.now(timezone.utc)
        values = {**data.model_dump(), "updated_at": now}
        stmt = insert(models.Customer).values(**values, created_at=now)
        stmt = stmt.on_conflict_do_update(
            index_elements=[models.Customer.email],
            set_={key: stmt.excluded[key] for key in values},
        ).returning(models.Customer)
        row = self.db.scalars(stmt, execution_options={"populate_existing": True}).one()
        return Customer.model_validate(row)
