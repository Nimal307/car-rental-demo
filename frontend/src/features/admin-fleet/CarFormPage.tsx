// Add a car (/admin/cars/new) or edit one (/admin/cars/:id), including its daily price.

import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { adminCarsApi } from "../../api/adminApi";
import { ApiError, errorMessage } from "../../api/client";
import { Alert } from "../../components/ui/Alert";
import { AsyncState } from "../../components/ui/AsyncState";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FormField } from "../../components/ui/FormField";
import { ImagePicker } from "../../components/admin/ImagePicker";
import { ADMIN_ROUTES } from "../../config/routes";
import { useApi } from "../../hooks/useApi";
import { useBookingRules } from "../../hooks/useCatalog";
import { formatMoney } from "../../utils/format";
import {
  carToForm, EMPTY_CAR, formToCar, validateCar,
  type CarFormErrors, type CarFormValues,
} from "./carFormValidation";
import "./Fleet.css";

type TextKey = Exclude<keyof CarFormValues, "air_conditioning" | "airbags" | "active">;
type ChoiceKey = "category" | "fuel" | "transmission";

export function CarFormPage() {
  const { id } = useParams();
  const carId = id ? Number(id) : null;
  const isEdit = carId !== null;
  const navigate = useNavigate();

  const { data: rules } = useBookingRules();
  const currency = rules?.currency ?? "EUR";
  const fleet = useApi(() => adminCarsApi.list(), []);
  const options = useApi(() => adminCarsApi.options(), []);
  const existing = fleet.data?.find((c) => c.id === carId) ?? null;

  const [values, setValues] = useState<CarFormValues>(EMPTY_CAR);
  const [errors, setErrors] = useState<CarFormErrors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Fill the form once the car to edit has loaded
  useEffect(() => {
    if (existing) {
      setValues(carToForm(existing));
    }
  }, [existing]);

  function set<K extends keyof CarFormValues>(key: K, value: CarFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!options.data) return;
    const found = validateCar(values, options.data);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const car = formToCar(values);
      if (isEdit) await adminCarsApi.update(carId, car);
      else await adminCarsApi.create(car);
      navigate(ADMIN_ROUTES.cars);
    } catch (err) {
      if (err instanceof ApiError && err.details.length) {
        const serverErrors: CarFormErrors = {};
        err.details.forEach((d) => {
          if (d.field && d.field in values) serverErrors[d.field as keyof CarFormValues] = d.message;
        });
        setErrors(serverErrors);
      }
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (isEdit && (fleet.loading || fleet.error)) {
    return <AsyncState loading={fleet.loading} error={fleet.error} onRetry={fleet.reload} />;
  }
  if (!options.data) {
    return <AsyncState loading={options.loading} error={options.error} onRetry={options.reload} />;
  }
  if (isEdit && !existing) {
    return <Alert variant="error" title="Car not found" action={<Button to={ADMIN_ROUTES.cars}>Back to fleet</Button>} />;
  }

  const choices: Record<ChoiceKey, string[]> = {
    category: options.data.categories,
    fuel: options.data.fuels,
    transmission: options.data.transmissions,
  };
  // Fixed lists from the backend config: staff pick one, they cannot type a new value.
  const choice = (key: ChoiceKey, label: string) => (
    <FormField id={`car-${key}`} label={label} error={errors[key]}>
      <select id={`car-${key}`} className="input" aria-invalid={!!errors[key]}
        value={choices[key].includes(values[key]) ? values[key] : ""}
        onChange={(e) => set(key, e.target.value)}>
        <option value="" disabled>Choose {label.toLowerCase()}…</option>
        {choices[key].map((v) => <option key={v} value={v}>{v}</option>)}
      </select>
    </FormField>
  );
  const text = (key: TextKey, label: string, props: Record<string, unknown> = {}) => (
    <FormField id={`car-${key}`} label={label} error={errors[key]}>
      <input id={`car-${key}`} className="input" value={values[key]} aria-invalid={!!errors[key]}
        onChange={(e) => set(key, e.target.value)} {...props} />
    </FormField>
  );
  const price = Number(values.price_per_day);

  return (
    <>
      <header className="admin-page-header">
        <div>
          <h1>{isEdit ? `Edit ${existing?.make} ${existing?.model}` : "Add a car"}</h1>
          <p>
            {isEdit
              ? "Price changes apply to new quotes only. Existing bookings keep the price they were given."
              : "The car appears on the website as soon as it is saved, if it is in service."}
          </p>
        </div>
      </header>

      <form className="car-form" onSubmit={submit} noValidate>
        <Card>
          {formError && (
            <div style={{ marginBottom: 18 }}>
              <Alert variant="error">{formError}</Alert>
            </div>
          )}

          <div className="car-form-fields">
            {text("make", "Make", { placeholder: "Toyota" })}
            {text("model", "Model", { placeholder: "Yaris" })}
            {choice("category", "Category")}
            {/* Plain text box (no number spinner or mouse-wheel changes): staff type the amount */}
            {text("price_per_day", `Price per day (${currency})`, {
              inputMode: "decimal", autoComplete: "off", placeholder: "e.g. 75.00", maxLength: 8,
            })}
            {choice("fuel", "Fuel")}
            {choice("transmission", "Transmission")}
            {text("seats", "Seats", { type: "number", min: 1, max: 9 })}
            {text("doors", "Doors", { type: "number", min: 2, max: 5 })}
            {text("luggage", "Bags", { type: "number", min: 0, max: 10 })}
            <div className="span-2">
              <ImagePicker value={values.image} error={errors.image} onChange={(path) => set("image", path)} />
            </div>
            <div className="span-2">
              <FormField id="car-description" label="Description" optional error={errors.description}>
                <textarea id="car-description" className="input" rows={3} maxLength={300} value={values.description}
                  onChange={(e) => set("description", e.target.value)} />
              </FormField>
            </div>
            <div className="span-2 car-form-checks">
              <label className="checkbox">
                <input type="checkbox" checked={values.air_conditioning}
                  onChange={(e) => set("air_conditioning", e.target.checked)} />
                Air conditioning
              </label>
              <label className="checkbox">
                <input type="checkbox" checked={values.airbags} onChange={(e) => set("airbags", e.target.checked)} />
                Airbags
              </label>
              <label className="checkbox">
                <input type="checkbox" checked={values.active} onChange={(e) => set("active", e.target.checked)} />
                In service (bookable on the website)
              </label>
            </div>
          </div>

          <div className="actions">
            <Button variant="ghost" to={ADMIN_ROUTES.cars}>Cancel</Button>
            <Button type="submit" loading={saving}>{isEdit ? "Save changes" : "Add car"}</Button>
          </div>
        </Card>

        <Card className="car-preview" title="Preview">
          <div className="car-preview-image">
            {values.image ? <img src={values.image} alt="" /> : "No photo yet"}
          </div>
          <h3>{values.make || "Make"} {values.model || "Model"}</h3>
          <p className="muted">{values.category || "Category"}</p>
          <div className="car-preview-price">
            {Number.isFinite(price) && price > 0 ? formatMoney(price, currency) : "—"} <small>/ day</small>
          </div>
          {isEdit && existing && price > 0 && price !== existing.price_per_day && (
            <p className="muted" style={{ marginTop: 8 }}>
              Was {formatMoney(existing.price_per_day, currency)}
            </p>
          )}
        </Card>
      </form>
    </>
  );
}
