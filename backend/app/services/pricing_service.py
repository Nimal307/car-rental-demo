"""All price calculations. The browser only displays what this returns."""

from datetime import date

from app.core.config import Settings
from app.core.exceptions import ValidationFailed
from app.schemas.car import Car
from app.schemas.catalog import Extra
from app.schemas.quote import ExtraSelection, Quote, QuoteLine


def money(value: float) -> float:
    return round(value + 1e-9, 2)


def rental_days(pickup_date: date, drop_date: date) -> int:
    return (drop_date - pickup_date).days


def validate_extras(selections: list[ExtraSelection], extras_by_id: dict[str, Extra]) -> None:
    seen_ids: set[str] = set()
    seen_groups: set[str] = set()

    for selection in selections:
        extra = extras_by_id.get(selection.extra_id)
        if extra is None:
            raise ValidationFailed(f"Unknown extra '{selection.extra_id}'.", [{"field": "extras"}])
        if selection.extra_id in seen_ids:
            raise ValidationFailed(f"'{extra.name}' was selected twice.", [{"field": "extras"}])
        if selection.quantity > extra.max_quantity:
            raise ValidationFailed(
                f"You can add at most {extra.max_quantity} x {extra.name}.", [{"field": "extras"}]
            )
        if extra.exclusive_group:
            if extra.exclusive_group in seen_groups:
                raise ValidationFailed(
                    f"Only one {extra.category_label.lower()} option can be chosen.", [{"field": "extras"}]
                )
            seen_groups.add(extra.exclusive_group)
        seen_ids.add(selection.extra_id)


def extra_line(extra: Extra, quantity: int, days: int) -> QuoteLine:
    is_daily = extra.pricing == "per_day"
    amount = extra.price * quantity * (days if is_daily else 1)
    return QuoteLine(
        code=extra.id,
        label=extra.name,
        unit_price=extra.price,
        quantity=quantity,
        days=days if is_daily else None,
        amount=money(amount),
    )


def build_quote(
    car: Car,
    pickup_date: date,
    drop_date: date,
    selections: list[ExtraSelection],
    extras_by_id: dict[str, Extra],
    settings: Settings,
) -> Quote:
    validate_extras(selections, extras_by_id)
    days = rental_days(pickup_date, drop_date)

    car_line = QuoteLine(
        code=f"car-{car.id}",
        label=f"{car.make} {car.model}",
        unit_price=car.price_per_day,
        quantity=1,
        days=days,
        amount=money(car.price_per_day * days),
    )
    extra_lines = [extra_line(extras_by_id[s.extra_id], s.quantity, days) for s in selections]
    extras_total = money(sum(line.amount for line in extra_lines))
    total = money(car_line.amount + extras_total)
    deposit = money(total * settings.deposit_rate)

    return Quote(
        currency=settings.currency,
        rental_days=days,
        car_line=car_line,
        extra_lines=extra_lines,
        extras_total=extras_total,
        total=total,
        deposit=deposit,
        balance_due=money(total - deposit),
    )
