// "Cancel booking" button with an inline confirmation step and refund preview.

import { useState } from "react";
import { bookingsApi } from "../../api/bookingsApi";
import { errorMessage } from "../../api/client";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { useBookingRules } from "../../hooks/useCatalog";
import type { Booking } from "../../types/booking";
import { formatMoney } from "../../utils/format";
import { estimateRefund } from "./refundPolicy";

interface CancelPanelProps {
  booking: Booking;
  email: string;
  onCancelled: (booking: Booking) => void;
}

export function CancelPanel({ booking, email, onCancelled }: CancelPanelProps) {
  const { data: rules } = useBookingRules();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function cancel() {
    setLoading(true);
    setError("");
    try {
      onCancelled(await bookingsApi.cancel(booking.reference, email));
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  if (!confirming) {
    return (
      <Button variant="danger" onClick={() => setConfirming(true)}>
        Cancel booking
      </Button>
    );
  }

  const refund = rules ? estimateRefund(booking, rules) : null;

  return (
    <div className="cancel-panel">
      <p>
        <strong>Cancel this booking?</strong>{" "}
        {refund && (
          <>
            You'll get <strong>{formatMoney(refund.amount, booking.quote.currency)}</strong> back.{" "}
            <span className="muted">{refund.reason}</span>
          </>
        )}
      </p>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="cancel-actions">
        <Button variant="danger" loading={loading} onClick={cancel}>
          Yes, cancel booking
        </Button>
        <Button variant="ghost" onClick={() => setConfirming(false)} disabled={loading}>
          Keep booking
        </Button>
      </div>
    </div>
  );
}
