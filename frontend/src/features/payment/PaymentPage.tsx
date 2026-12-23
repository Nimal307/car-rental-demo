import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { bookingsApi } from "../../api/bookingsApi";
import { ApiError, errorMessage } from "../../api/client";
import { BookingLayout } from "../../components/booking/BookingLayout";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FormField } from "../../components/ui/FormField";
import { APP_CONFIG } from "../../config/app";
import { ROUTES } from "../../config/routes";
import { useBooking } from "../../context/BookingContext";
import { useQuote } from "../../hooks/useQuote";
import { formatMoney } from "../../utils/format";
import { detectCardBrand, digitsOnly, formatCardNumber, formatExpiry, hasErrors, type FormErrors } from "../../utils/validation";
import { EMPTY_CARD, toPaymentDetails, validateCard, type CardForm } from "./paymentForm";
import "./PaymentPage.css";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function PaymentPage() {
  const navigate = useNavigate();
  const booking = useBooking();
  const { quote } = useQuote(booking.trip, booking.carId, booking.extras);

  const [card, setCard] = useState<CardForm>(EMPTY_CARD);
  const [errors, setErrors] = useState<FormErrors<CardForm>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<{ message: string; carTaken: boolean } | null>(null);

  const brand = detectCardBrand(card.card_number);

  function update(event: ChangeEvent<HTMLInputElement>) {
    const { name } = event.target;
    let { value } = event.target;
    if (name === "card_number") value = formatCardNumber(value);
    if (name === "expiry") value = formatExpiry(value);
    if (name === "cvv") value = digitsOnly(value).slice(0, 4);
    setCard((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  }

  function fillDemoCard() {
    const name = booking.customer ? `${booking.customer.first_name} ${booking.customer.last_name}` : "Demo User";
    setCard({ cardholder_name: name, card_number: APP_CONFIG.demoCardNumber, expiry: "12/30", cvv: "123" });
    setErrors({});
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateCard(card);
    setErrors(found);
    if (hasErrors(found)) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      await wait(APP_CONFIG.paymentDelayMs); // pretend to talk to a payment provider
      const created = await bookingsApi.create({
        car_id: booking.carId!,
        trip: booking.trip!,
        extras: booking.extras,
        customer: booking.customer!,
        payment: toPaymentDetails(card),
        accepted_terms: booking.acceptedTerms,
      });
      booking.completeBooking(created);
      navigate(ROUTES.confirmation);
    } catch (err) {
      setSubmitError({
        message: errorMessage(err),
        carTaken: err instanceof ApiError && err.status === 409,
      });
      setSubmitting(false);
    }
  }

  return (
    <BookingLayout step="payment" title="Payment" subtitle="Pay the deposit now and the rest when you pick up the car.">
      <Alert
        variant="info"
        title="Demo mode: no real payment is taken"
        action={<Button variant="secondary" type="button" onClick={fillDemoCard}>Use demo card</Button>}
      >
        Use the test card {APP_CONFIG.demoCardNumber}, any future expiry date and any CVV.
      </Alert>

      <form onSubmit={submit} noValidate style={{ marginTop: 20 }}>
        <Card title="Card details" actions={<span className="card-brand">{brand}</span>}>
          <div className="payment-grid">
            <div className="payment-full">
              <FormField id="cardholder_name" label="Name on card" error={errors.cardholder_name}>
                <input id="cardholder_name" name="cardholder_name" className="input" value={card.cardholder_name}
                  onChange={update} autoComplete="cc-name" aria-invalid={!!errors.cardholder_name} />
              </FormField>
            </div>
            <div className="payment-full">
              <FormField id="card_number" label="Card number" error={errors.card_number}>
                <input id="card_number" name="card_number" className="input" value={card.card_number}
                  onChange={update} inputMode="numeric" autoComplete="cc-number" placeholder="1234 5678 9012 3456"
                  aria-invalid={!!errors.card_number} />
              </FormField>
            </div>
            <FormField id="expiry" label="Expiry date" error={errors.expiry}>
              <input id="expiry" name="expiry" className="input" value={card.expiry} onChange={update}
                inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" aria-invalid={!!errors.expiry} />
            </FormField>
            <FormField id="cvv" label="CVV" error={errors.cvv}>
              <input id="cvv" name="cvv" className="input" value={card.cvv} onChange={update} inputMode="numeric"
                autoComplete="cc-csc" placeholder="123" aria-invalid={!!errors.cvv} />
            </FormField>
          </div>
          <p className="payment-secure">🔒 Only the last 4 digits of your card are stored.</p>
        </Card>

        {submitError && (
          <div style={{ marginTop: 20 }}>
            <Alert
              variant="error"
              title="Booking not completed"
              action={submitError.carTaken && <Button variant="secondary" to={ROUTES.chooseCar}>Choose another car</Button>}
            >
              {submitError.message}
            </Alert>
          </div>
        )}

        <div className="actions">
          <Button variant="ghost" to={ROUTES.details} disabled={submitting}>← Back</Button>
          <Button type="submit" size="lg" loading={submitting}>
            {submitting ? "Processing..." : quote ? `Pay ${formatMoney(quote.deposit, quote.currency)}` : "Pay deposit"}
          </Button>
        </div>
      </form>
    </BookingLayout>
  );
}
