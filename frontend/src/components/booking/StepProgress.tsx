import { Link } from "react-router-dom";
import { ROUTES } from "../../config/routes";
import "./StepProgress.css";

export const BOOKING_STEPS = [
  { key: "car", label: "Choose car", to: ROUTES.chooseCar },
  { key: "extras", label: "Extras", to: ROUTES.extras },
  { key: "details", label: "Your details", to: ROUTES.details },
  { key: "payment", label: "Payment", to: ROUTES.payment },
] as const;

export type BookingStepKey = (typeof BOOKING_STEPS)[number]["key"];

export function StepProgress({ current }: { current: BookingStepKey }) {
  const currentIndex = BOOKING_STEPS.findIndex((s) => s.key === current);

  return (
    <ol className="steps no-print" aria-label="Booking progress">
      {BOOKING_STEPS.map((step, index) => {
        const state = index < currentIndex ? "done" : index === currentIndex ? "current" : "todo";
        return (
          <li key={step.key} className={`step step-${state}`} aria-current={state === "current" ? "step" : undefined}>
            <span className="step-dot">{state === "done" ? "✓" : index + 1}</span>
            {state === "done" ? (
              <Link to={step.to} className="step-label">
                {step.label}
              </Link>
            ) : (
              <span className="step-label">{step.label}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
