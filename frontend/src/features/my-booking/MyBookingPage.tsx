import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { bookingsApi } from "../../api/bookingsApi";
import { errorMessage } from "../../api/client";
import { BookingDetails } from "../../components/booking/BookingDetails";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FormField } from "../../components/ui/FormField";
import { useBooking } from "../../context/BookingContext";
import type { Booking } from "../../types/booking";
import { validateEmail } from "../../utils/validation";
import { CancelPanel } from "./CancelPanel";
import "./MyBookingPage.css";

export function MyBookingPage() {
  const [params] = useSearchParams();
  const { customer } = useBooking();

  const [reference, setReference] = useState(params.get("ref") ?? "");
  const [email, setEmail] = useState(customer?.email ?? "");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [notice, setNotice] = useState("");

  async function lookup(event: FormEvent) {
    event.preventDefault();
    const problem = !reference.trim() ? "Enter your booking reference" : validateEmail(email);
    setFormError(problem);
    if (problem) return;

    setLoading(true);
    setBooking(null);
    setNotice("");
    try {
      setBooking(await bookingsApi.find(reference, email));
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="container my-booking">
        <header className="page-header">
          <span className="eyebrow">Manage booking</span>
          <h1>My booking</h1>
          <p>Enter your booking reference and the email address you booked with.</p>
        </header>

        <Card>
          <form className="lookup-form" onSubmit={lookup} noValidate>
            <FormField id="reference" label="Booking reference">
              <input id="reference" className="input lookup-ref" value={reference} placeholder="BK-251219-ABCDE"
                onChange={(e) => setReference(e.target.value.toUpperCase())} />
            </FormField>
            <FormField id="lookup-email" label="Email">
              <input id="lookup-email" type="email" className="input" value={email}
                onChange={(e) => setEmail(e.target.value)} />
            </FormField>
            <Button type="submit" loading={loading}>
              Find booking
            </Button>
          </form>
          {formError && (
            <div style={{ marginTop: 16 }}>
              <Alert variant="error">{formError}</Alert>
            </div>
          )}
        </Card>

        {notice && (
          <div style={{ marginTop: 24 }}>
            <Alert variant="success">{notice}</Alert>
          </div>
        )}

        {booking && (
          <div style={{ marginTop: 24 }}>
            <BookingDetails
              booking={booking}
              actions={
                booking.status === "confirmed" ? (
                  <CancelPanel
                    booking={booking}
                    email={email}
                    onCancelled={(updated) => {
                      setBooking(updated);
                      setNotice("Your booking has been cancelled.");
                    }}
                  />
                ) : undefined
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
