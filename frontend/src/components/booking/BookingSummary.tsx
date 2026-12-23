// Sidebar on every booking step: trip, chosen car and the live price from the server.

import { Link } from "react-router-dom";
import { ROUTES } from "../../config/routes";
import { useBooking } from "../../context/BookingContext";
import { useCar, useLocations } from "../../hooks/useCatalog";
import { useQuote } from "../../hooks/useQuote";
import type { ExtraSelection } from "../../types/booking";
import { Alert } from "../ui/Alert";
import { Spinner } from "../ui/Spinner";
import { PriceBreakdown } from "./PriceBreakdown";
import { TripInfo } from "./TripInfo";
import "./BookingSummary.css";

interface BookingSummaryProps {
  /** Use these extras instead of the saved ones (the Extras page shows changes live). */
  extrasOverride?: ExtraSelection[];
}

export function BookingSummary({ extrasOverride }: BookingSummaryProps) {
  const { trip, carId, extras } = useBooking();
  const { data: locations } = useLocations();
  const { data: car } = useCar(carId);
  const { quote, loading, error } = useQuote(trip, carId, extrasOverride ?? extras);

  if (!trip) return null;
  const nameOf = (id: string) => locations?.find((l) => l.id === id)?.name ?? "…";

  return (
    <aside className="summary">
      <div className="summary-section">
        <div className="row-between">
          <h3>Your trip</h3>
          <Link to={ROUTES.home} className="summary-edit">
            Change
          </Link>
        </div>
        <TripInfo
          pickupName={nameOf(trip.pickup_location_id)}
          dropName={nameOf(trip.drop_location_id)}
          pickupDate={trip.pickup_date}
          pickupTime={trip.pickup_time}
          dropDate={trip.drop_date}
          dropTime={trip.drop_time}
        />
      </div>

      {car && (
        <div className="summary-section summary-car">
          <img src={car.image} alt="" />
          <div>
            <strong>
              {car.make} {car.model}
            </strong>
            <span>
              {car.category} · {car.transmission}
            </span>
            <Link to={ROUTES.chooseCar} className="summary-edit">
              Change car
            </Link>
          </div>
        </div>
      )}

      {carId !== null && (
        <div className="summary-section">
          <div className="row-between">
            <h3>Price</h3>
            {loading && <Spinner size="sm" />}
          </div>
          {error && <Alert variant="error">{error}</Alert>}
          {quote && <PriceBreakdown quote={quote} />}
        </div>
      )}
    </aside>
  );
}
