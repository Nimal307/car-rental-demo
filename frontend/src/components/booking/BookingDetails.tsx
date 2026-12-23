// Full view of a saved booking. Used by the Confirmation and My Booking pages.

import type { ReactNode } from "react";
import type { Booking } from "../../types/booking";
import { formatDateTime, formatMoney } from "../../utils/format";
import { PriceBreakdown } from "./PriceBreakdown";
import { TripInfo } from "./TripInfo";
import "./BookingDetails.css";

interface BookingDetailsProps {
  booking: Booking;
  actions?: ReactNode;
}

export function BookingDetails({ booking, actions }: BookingDetailsProps) {
  const { car, trip, customer, quote, payment, cancellation } = booking;
  const c = quote.currency;

  return (
    <div className="booking-details">
      <header className="bd-header">
        <div>
          <span className="bd-ref-label">Booking reference</span>
          <span className="bd-ref">{booking.reference}</span>
        </div>
        <span className={`bd-status bd-status-${booking.status}`}>{booking.status}</span>
      </header>

      <div className="bd-grid">
        <section className="bd-section">
          <h3>Vehicle</h3>
          <div className="bd-car">
            <img src={car.image} alt="" />
            <strong>
              {car.make} {car.model}
            </strong>
          </div>
        </section>

        <section className="bd-section">
          <h3>Trip</h3>
          <TripInfo
            pickupName={trip.pickup_location_name}
            dropName={trip.drop_location_name}
            pickupDate={trip.pickup_date}
            pickupTime={trip.pickup_time}
            dropDate={trip.drop_date}
            dropTime={trip.drop_time}
          />
        </section>

        <section className="bd-section">
          <h3>Main driver</h3>
          <dl className="bd-list">
            <dt>Name</dt>
            <dd>
              {customer.first_name} {customer.last_name}
            </dd>
            <dt>Email</dt>
            <dd>{customer.email}</dd>
            <dt>Phone</dt>
            <dd>{customer.phone}</dd>
          </dl>
        </section>

        <section className="bd-section">
          <h3>Payment</h3>
          <dl className="bd-list">
            <dt>Paid</dt>
            <dd>{formatMoney(payment.amount_paid, c)}</dd>
            <dt>Card</dt>
            <dd>
              {payment.card_brand} •••• {payment.card_last4}
            </dd>
            <dt>Booked on</dt>
            <dd>{formatDateTime(booking.created_at)}</dd>
          </dl>
        </section>
      </div>

      <section className="bd-section bd-price">
        <h3>Price breakdown</h3>
        <PriceBreakdown quote={quote} depositLabel="Paid online (deposit)" />
      </section>

      {cancellation && (
        <section className="bd-section bd-cancelled">
          Cancelled on {formatDateTime(cancellation.cancelled_at)}. Refund of{" "}
          <strong>{formatMoney(cancellation.refund_amount, c)}</strong> will reach your card within 2 business days.
        </section>
      )}

      {actions && <footer className="bd-actions no-print">{actions}</footer>}
    </div>
  );
}
