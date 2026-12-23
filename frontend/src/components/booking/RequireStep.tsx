// Sends the user back to the right step if they open a booking page directly
// (e.g. /book/payment without having chosen a car).

import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { ROUTES } from "../../config/routes";
import { useBooking } from "../../context/BookingContext";

type Requirement = "trip" | "car" | "customer" | "lastBooking";

interface RequireStepProps {
  needs: Requirement[];
  children: ReactNode;
}

export function RequireStep({ needs, children }: RequireStepProps) {
  const { trip, carId, customer, lastBooking } = useBooking();

  if (needs.includes("lastBooking") && !lastBooking) return <Navigate to={ROUTES.myBooking} replace />;
  if (needs.includes("trip") && !trip) return <Navigate to={ROUTES.home} replace />;
  if (needs.includes("car") && carId === null) return <Navigate to={ROUTES.chooseCar} replace />;
  if (needs.includes("customer") && !customer) return <Navigate to={ROUTES.details} replace />;

  return <>{children}</>;
}
