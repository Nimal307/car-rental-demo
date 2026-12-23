import { useEffect, useState } from "react";
import { BookingDetails } from "../../components/booking/BookingDetails";
import { Button } from "../../components/ui/Button";
import { ROUTES } from "../../config/routes";
import { useBooking } from "../../context/BookingContext";
import "./ConfirmationPage.css";

export function ConfirmationPage() {
  const { lastBooking, clearDraft } = useBooking();
  const [copied, setCopied] = useState(false);

  // The booking is done: clear the draft so "Book a car" starts fresh.
  useEffect(() => {
    clearDraft();
  }, [clearDraft]);

  // RequireStep guarantees lastBooking is set
  const booking = lastBooking!;

  async function copyReference() {
    await navigator.clipboard?.writeText(booking.reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="page">
      <div className="container confirmation">
        <header className="confirmation-header">
          <span className="confirmation-icon" aria-hidden="true">✓</span>
          <h1>Your car is booked!</h1>
          <p className="muted">
            Thank you, {booking.customer.first_name}. Keep your booking reference: you'll need it with your email
            ({booking.customer.email}) to view or cancel your booking.
          </p>
        </header>

        <BookingDetails
          booking={booking}
          actions={
            <>
              <Button onClick={copyReference}>{copied ? "Copied ✓" : "Copy reference"}</Button>
              <Button variant="secondary" onClick={() => window.print()}>
                Print
              </Button>
              <Button variant="secondary" to={`${ROUTES.myBooking}?ref=${booking.reference}`}>
                Manage booking
              </Button>
              <Button variant="ghost" to={ROUTES.home}>
                Back to home
              </Button>
            </>
          }
        />

        <div className="confirmation-next no-print">
          <h2>What happens next?</h2>
          <ol>
            <li>Bring your driving licence and the card used for payment when you pick up the car.</li>
            <li>Pay the remaining balance at pickup.</li>
            <li>Need to cancel? Do it from "My Booking". Free cancellation up to 24 hours before pickup.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
