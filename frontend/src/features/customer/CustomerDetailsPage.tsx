import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookingLayout } from "../../components/booking/BookingLayout";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FormField } from "../../components/ui/FormField";
import { ROUTES } from "../../config/routes";
import { useBooking } from "../../context/BookingContext";
import { useBookingRules } from "../../hooks/useCatalog";
import type { CustomerDetails } from "../../types/booking";
import { getCountries } from "../../utils/countries";
import { hasErrors } from "../../utils/validation";
import { EMPTY_CUSTOMER, validateCustomer, type CustomerFormErrors } from "./customerValidation";

export function CustomerDetailsPage() {
  const navigate = useNavigate();
  const booking = useBooking();
  const { data: rules } = useBookingRules();
  const minAge = rules?.min_driver_age ?? 18;
  const countries = useMemo(() => getCountries(), []);

  const [form, setForm] = useState<CustomerDetails>(booking.customer ?? EMPTY_CUSTOMER);
  const [accepted, setAccepted] = useState(booking.acceptedTerms);
  const [errors, setErrors] = useState<CustomerFormErrors>({});

  function update(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateCustomer(form, accepted, minAge);
    setErrors(found);
    if (hasErrors(found)) {
      document.querySelector("[aria-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    booking.setCustomer(form, accepted);
    navigate(ROUTES.payment);
  }

  // Small helper so every text input is wired the same way
  const input = (name: keyof CustomerDetails, type = "text", extra: Record<string, string> = {}) => (
    <input id={name} name={name} type={type} className="input" value={form[name]} onChange={update}
      aria-invalid={!!errors[name]} {...extra} />
  );

  return (
    <BookingLayout step="details" title="Your details" subtitle="Who will be driving? We only use this for your booking.">
      <form onSubmit={submit} noValidate>
        <Card title="Main driver">
          <div className="grid grid-2" style={{ gap: 18 }}>
            <FormField id="first_name" label="First name" error={errors.first_name}>
              {input("first_name", "text", { autoComplete: "given-name" })}
            </FormField>
            <FormField id="last_name" label="Last name" error={errors.last_name}>
              {input("last_name", "text", { autoComplete: "family-name" })}
            </FormField>
            <FormField id="email" label="Email" error={errors.email} hint="You'll need it to manage your booking">
              {input("email", "email", { autoComplete: "email" })}
            </FormField>
            <FormField id="phone" label="Phone" error={errors.phone}>
              {input("phone", "tel", { autoComplete: "tel", placeholder: "+248 123 4567" })}
            </FormField>
            <FormField id="date_of_birth" label="Date of birth" error={errors.date_of_birth}
              hint={`Drivers must be ${minAge} or older`}>
              {input("date_of_birth", "date", { autoComplete: "bday" })}
            </FormField>
            <FormField id="flight_number" label="Flight number" optional hint="Helps us if your flight is late">
              {input("flight_number", "text", { placeholder: "e.g. EK705" })}
            </FormField>
          </div>
        </Card>

        <Card title="Address">
          <div className="grid grid-2" style={{ gap: 18 }}>
            <div style={{ gridColumn: "1 / -1" }}>
              <FormField id="address" label="Street address" error={errors.address}>
                {input("address", "text", { autoComplete: "street-address" })}
              </FormField>
            </div>
            <FormField id="city" label="City" optional>
              {input("city", "text", { autoComplete: "address-level2" })}
            </FormField>
            <FormField id="zip_code" label="Postcode" optional>
              {input("zip_code", "text", { autoComplete: "postal-code" })}
            </FormField>
            <FormField id="country" label="Country" error={errors.country}>
              <select id="country" name="country" className="input" value={form.country} onChange={update}
                aria-invalid={!!errors.country} autoComplete="country">
                <option value="">Select country</option>
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </FormField>
          </div>
        </Card>

        <Card title="Terms">
          <label className="checkbox">
            <input type="checkbox" checked={accepted} aria-invalid={!!errors.accepted_terms}
              onChange={(e) => {
                setAccepted(e.target.checked);
                setErrors((prev) => ({ ...prev, accepted_terms: "" }));
              }} />
            <span>
              I have read and accept the{" "}
              <Link to={ROUTES.terms} target="_blank">terms &amp; conditions</Link> and privacy policy.
            </span>
          </label>
          {errors.accepted_terms && (
            <div style={{ marginTop: 12 }}>
              <Alert variant="error">{errors.accepted_terms}</Alert>
            </div>
          )}
        </Card>

        <div className="actions">
          <Button variant="ghost" to={ROUTES.extras}>← Back</Button>
          <Button type="submit" size="lg">Continue to payment</Button>
        </div>
      </form>
    </BookingLayout>
  );
}
