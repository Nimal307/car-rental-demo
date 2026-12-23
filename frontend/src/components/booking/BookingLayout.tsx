// Page frame for the booking steps: progress bar, content on the left, summary on the right.

import type { ReactNode } from "react";
import { BookingSummary } from "./BookingSummary";
import { StepProgress, type BookingStepKey } from "./StepProgress";
import "./BookingLayout.css";

interface BookingLayoutProps {
  step: BookingStepKey;
  title: string;
  subtitle?: string;
  summary?: ReactNode; // defaults to <BookingSummary />
  children: ReactNode;
}

export function BookingLayout({ step, title, subtitle, summary, children }: BookingLayoutProps) {
  return (
    <div className="page">
      <div className="container">
        <StepProgress current={step} />
        <div className="booking-layout">
          <div className="booking-main">
            <header className="page-header">
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </header>
            {children}
          </div>
          <div className="booking-side">{summary ?? <BookingSummary />}</div>
        </div>
      </div>
    </div>
  );
}
