import type { TripDetails } from "../../types/booking";
import type { BookingRules } from "../../types/catalog";
import { daysBetween, shortTime, todayISO } from "../../utils/date";
import type { FormErrors } from "../../utils/validation";

export function validateSearch(form: TripDetails, rules: BookingRules): FormErrors<TripDetails> {
  const errors: FormErrors<TripDetails> = {};
  const open = shortTime(rules.open_time);
  const close = shortTime(rules.close_time);

  if (!form.pickup_location_id) errors.pickup_location_id = "Choose a pickup location";
  if (!form.drop_location_id) errors.drop_location_id = "Choose a drop-off location";

  if (!form.pickup_date) errors.pickup_date = "Choose a pickup date";
  else if (form.pickup_date < todayISO()) errors.pickup_date = "Pickup date cannot be in the past";

  if (!form.drop_date) errors.drop_date = "Choose a drop-off date";
  else if (form.pickup_date) {
    const days = daysBetween(form.pickup_date, form.drop_date);
    if (days < rules.min_rental_days) errors.drop_date = `Minimum rental is ${rules.min_rental_days} days`;
    else if (days > rules.max_rental_days) errors.drop_date = `Maximum rental is ${rules.max_rental_days} days`;
  }

  // "HH:MM" strings compare correctly as text
  if (!form.pickup_time) errors.pickup_time = "Choose a pickup time";
  else if (form.pickup_time < open || form.pickup_time > close) errors.pickup_time = `Open ${open} – ${close}`;

  if (!form.drop_time) errors.drop_time = "Choose a drop-off time";
  else if (form.drop_time < open || form.drop_time > close) errors.drop_time = `Open ${open} – ${close}`;

  return errors;
}
