// Preview of the refund shown before cancelling.
// The backend (booking_service.cancel) decides the real amount with the same rule.

import type { Booking } from "../../types/booking";
import type { BookingRules } from "../../types/catalog";

export function estimateRefund(booking: Booking, rules: BookingRules, now = new Date()) {
  const pickup = new Date(`${booking.trip.pickup_date}T${booking.trip.pickup_time}`);
  const hoursLeft = (pickup.getTime() - now.getTime()) / 3_600_000;
  const paid = booking.payment.amount_paid;

  if (hoursLeft >= rules.free_cancellation_hours) {
    return { amount: paid, reason: `Free cancellation more than ${rules.free_cancellation_hours}h before pickup.` };
  }
  const rate = rules.late_cancellation_refund_rate;
  return {
    amount: Math.round(paid * rate * 100) / 100,
    reason: `Less than ${rules.free_cancellation_hours}h before pickup: ${Math.round(rate * 100)}% refund.`,
  };
}
