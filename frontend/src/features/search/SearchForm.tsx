import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AsyncState } from "../../components/ui/AsyncState";
import { Button } from "../../components/ui/Button";
import { FormField } from "../../components/ui/FormField";
import { APP_CONFIG } from "../../config/app";
import { ROUTES } from "../../config/routes";
import { useBooking } from "../../context/BookingContext";
import { useBookingRules, useLocations } from "../../hooks/useCatalog";
import type { TripDetails } from "../../types/booking";
import type { BookingRules, Location } from "../../types/catalog";
import { addDaysISO, daysBetween, shortTime, todayISO } from "../../utils/date";
import { hasErrors, type FormErrors } from "../../utils/validation";
import { validateSearch } from "./searchValidation";
import "./SearchForm.css";

function initialForm(saved: TripDetails | null, minDays: number): TripDetails {
  if (saved && saved.pickup_date >= todayISO()) return saved;
  const pickup = addDaysISO(todayISO(), 1);
  return {
    pickup_location_id: "",
    drop_location_id: "",
    pickup_date: pickup,
    pickup_time: APP_CONFIG.defaultPickupTime,
    drop_date: addDaysISO(pickup, minDays),
    drop_time: APP_CONFIG.defaultDropTime,
  };
}

export function SearchForm() {
  const navigate = useNavigate();
  const { trip, setTrip } = useBooking();
  const locations = useLocations();
  const rules = useBookingRules();

  if (locations.loading || rules.loading || locations.error || rules.error) {
    return (
      <AsyncState
        loading={locations.loading || rules.loading}
        error={locations.error || rules.error}
        onRetry={() => {
          locations.reload();
          rules.reload();
        }}
      />
    );
  }
  if (!locations.data || !rules.data) return null;

  return (
    <SearchFormFields
      locations={locations.data}
      rules={rules.data}
      initial={initialForm(trip, rules.data.min_rental_days)}
      onSubmit={(value) => {
        setTrip(value);
        navigate(ROUTES.chooseCar);
      }}
    />
  );
}

// ---------------------------------------------------------------------------

interface FieldsProps {
  locations: Location[];
  rules: BookingRules;
  initial: TripDetails;
  onSubmit: (trip: TripDetails) => void;
}

function SearchFormFields({ locations, rules, initial, onSubmit }: FieldsProps) {
  const [form, setForm] = useState<TripDetails>(initial);
  const [errors, setErrors] = useState<FormErrors<TripDetails>>({});

  const minDrop = form.pickup_date ? addDaysISO(form.pickup_date, rules.min_rental_days) : todayISO();
  const open = shortTime(rules.open_time);
  const close = shortTime(rules.close_time);

  function update(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      // Default drop-off to the pickup location
      if (name === "pickup_location_id" && !prev.drop_location_id) next.drop_location_id = value;
      // Keep the minimum rental length when the pickup date moves
      if (name === "pickup_date" && value && daysBetween(value, next.drop_date) < rules.min_rental_days) {
        next.drop_date = addDaysISO(value, rules.min_rental_days);
      }
      return next;
    });
    setErrors((prev) => ({ ...prev, [name]: "" }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateSearch(form, rules);
    setErrors(found);
    if (!hasErrors(found)) onSubmit(form);
  }

  const days = form.pickup_date && form.drop_date ? daysBetween(form.pickup_date, form.drop_date) : 0;

  return (
    <form className="search-form" onSubmit={submit} noValidate>
      <div className="search-grid">
        <FormField id="pickup_location_id" label="Pickup location" error={errors.pickup_location_id}>
          <select id="pickup_location_id" name="pickup_location_id" className="input" value={form.pickup_location_id}
            onChange={update} aria-invalid={!!errors.pickup_location_id}>
            <option value="">Select pickup location</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </FormField>

        <FormField id="drop_location_id" label="Drop-off location" error={errors.drop_location_id}>
          <select id="drop_location_id" name="drop_location_id" className="input" value={form.drop_location_id}
            onChange={update} aria-invalid={!!errors.drop_location_id}>
            <option value="">Select drop-off location</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </FormField>

        <FormField id="pickup_date" label="Pickup date" error={errors.pickup_date}>
          <input id="pickup_date" name="pickup_date" type="date" className="input" value={form.pickup_date}
            min={todayISO()} onChange={update} aria-invalid={!!errors.pickup_date} />
        </FormField>

        <FormField id="pickup_time" label="Pickup time" error={errors.pickup_time}>
          <input id="pickup_time" name="pickup_time" type="time" className="input" value={form.pickup_time}
            min={open} max={close} onChange={update} aria-invalid={!!errors.pickup_time} />
        </FormField>

        <FormField id="drop_date" label="Drop-off date" error={errors.drop_date}>
          <input id="drop_date" name="drop_date" type="date" className="input" value={form.drop_date}
            min={minDrop} onChange={update} aria-invalid={!!errors.drop_date} />
        </FormField>

        <FormField id="drop_time" label="Drop-off time" error={errors.drop_time}>
          <input id="drop_time" name="drop_time" type="time" className="input" value={form.drop_time}
            min={open} max={close} onChange={update} aria-invalid={!!errors.drop_time} />
        </FormField>
      </div>

      <div className="search-footer">
        <span className="muted">
          {days >= rules.min_rental_days ? `${days} days rental · ` : ""}
          Open daily {open} – {close} · Minimum {rules.min_rental_days} days
        </span>
        <Button type="submit" size="lg">
          Search cars
        </Button>
      </div>
    </form>
  );
}
