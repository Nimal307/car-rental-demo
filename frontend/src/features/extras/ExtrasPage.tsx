import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookingLayout } from "../../components/booking/BookingLayout";
import { BookingSummary } from "../../components/booking/BookingSummary";
import { AsyncState } from "../../components/ui/AsyncState";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ROUTES } from "../../config/routes";
import { useBooking } from "../../context/BookingContext";
import { useBookingRules, useExtras } from "../../hooks/useCatalog";
import type { Extra } from "../../types/catalog";
import { formatMoney } from "../../utils/format";
import {
  chooseExclusive,
  groupExtras,
  setQuantity,
  toQuantities,
  toSelections,
  type Quantities,
} from "./extrasSelection";
import "./ExtrasPage.css";

export function ExtrasPage() {
  const navigate = useNavigate();
  const booking = useBooking();
  const extras = useExtras();
  const { data: rules } = useBookingRules();
  const [quantities, setQuantities] = useState<Quantities>(() => toQuantities(booking.extras));

  const selections = useMemo(() => toSelections(quantities), [quantities]);
  const categories = useMemo(() => groupExtras(extras.data ?? []), [extras.data]);
  const currency = rules?.currency ?? "EUR";

  const priceText = (extra: Extra) =>
    `${formatMoney(extra.price, currency)}${extra.pricing === "per_day" ? " / day" : ""}`;

  function next() {
    booking.setExtras(selections);
    navigate(ROUTES.details);
  }

  return (
    <BookingLayout
      step="extras"
      title="Add extras"
      subtitle="Optional. Prices update live in your summary."
      summary={<BookingSummary extrasOverride={selections} />}
    >
      <AsyncState loading={extras.loading} error={extras.error} onRetry={extras.reload} />

      {categories.map((category) => (
        <Card key={category.key} title={category.label}>
          {category.exclusiveGroup ? (
            // One choice only (e.g. damage waiver)
            <div className="extra-options" role="radiogroup" aria-label={category.label}>
              <label className={`extra-option ${!category.extras.some((e) => quantities[e.id]) ? "is-selected" : ""}`}>
                <input
                  type="radio"
                  name={category.key}
                  checked={!category.extras.some((e) => quantities[e.id])}
                  onChange={() => setQuantities((q) => chooseExclusive(q, category.extras, category.exclusiveGroup!, null))}
                />
                <div className="extra-text">
                  <strong>Basic cover</strong>
                  <span>Standard third-party insurance only.</span>
                </div>
                <span className="extra-price">Included</span>
              </label>

              {category.extras.map((extra) => (
                <label key={extra.id} className={`extra-option ${quantities[extra.id] ? "is-selected" : ""}`}>
                  <input
                    type="radio"
                    name={category.key}
                    checked={!!quantities[extra.id]}
                    onChange={() =>
                      setQuantities((q) => chooseExclusive(q, category.extras, category.exclusiveGroup!, extra.id))
                    }
                  />
                  <div className="extra-text">
                    <strong>{extra.name}</strong>
                    <span>{extra.description}</span>
                  </div>
                  <span className="extra-price">{priceText(extra)}</span>
                </label>
              ))}
            </div>
          ) : (
            // Quantity steppers (e.g. child seats)
            <div className="extra-options">
              {category.extras.map((extra) => {
                const qty = quantities[extra.id] ?? 0;
                return (
                  <div key={extra.id} className={`extra-option ${qty ? "is-selected" : ""}`}>
                    {extra.image && <img src={extra.image} alt="" className="extra-image" />}
                    <div className="extra-text">
                      <strong>{extra.name}</strong>
                      <span>{extra.description}</span>
                      <span className="extra-price-inline">{priceText(extra)}</span>
                    </div>
                    <div className="stepper" aria-label={`${extra.name} quantity`}>
                      <button type="button" onClick={() => setQuantities((q) => setQuantity(q, extra, qty - 1))}
                        disabled={qty === 0} aria-label="Remove one">−</button>
                      <span>{qty}</span>
                      <button type="button" onClick={() => setQuantities((q) => setQuantity(q, extra, qty + 1))}
                        disabled={qty >= extra.max_quantity} aria-label="Add one">+</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      ))}

      <div className="actions">
        <Button variant="ghost" to={ROUTES.chooseCar}>
          ← Back
        </Button>
        <Button onClick={next} size="lg">
          Continue to your details
        </Button>
      </div>
    </BookingLayout>
  );
}
