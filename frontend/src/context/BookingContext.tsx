// Holds the booking in progress (search -> car -> extras -> details -> payment).
// Saved to sessionStorage so a page refresh doesn't lose it.
// Open React DevTools and look at "BookingProvider" to see the current state.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { APP_CONFIG } from "../config/app";
import type { Booking, CustomerDetails, ExtraSelection, TripDetails } from "../types/booking";

export interface BookingState {
  trip: TripDetails | null;
  carId: number | null;
  extras: ExtraSelection[];
  customer: CustomerDetails | null;
  acceptedTerms: boolean;
  lastBooking: Booking | null; // shown on the confirmation page
}

const EMPTY_STATE: BookingState = {
  trip: null,
  carId: null,
  extras: [],
  customer: null,
  acceptedTerms: false,
  lastBooking: null,
};

interface BookingContextValue extends BookingState {
  setTrip: (trip: TripDetails) => void;
  selectCar: (carId: number) => void;
  setExtras: (extras: ExtraSelection[]) => void;
  setCustomer: (customer: CustomerDetails, acceptedTerms: boolean) => void;
  completeBooking: (booking: Booking) => void;
  clearDraft: () => void;
  reset: () => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

function loadState(): BookingState {
  try {
    const saved = sessionStorage.getItem(APP_CONFIG.storageKey);
    return saved ? { ...EMPTY_STATE, ...JSON.parse(saved) } : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
}

export function BookingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BookingState>(loadState);

  useEffect(() => {
    sessionStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(state));
  }, [state]);

  const setTrip = useCallback((trip: TripDetails) => {
    setState((prev) => {
      const datesChanged = prev.trip?.pickup_date !== trip.pickup_date || prev.trip?.drop_date !== trip.drop_date;
      // New dates mean the chosen car may no longer be free.
      return datesChanged ? { ...prev, trip, carId: null, extras: [] } : { ...prev, trip };
    });
  }, []);

  const selectCar = useCallback((carId: number) => setState((prev) => ({ ...prev, carId })), []);

  const setExtras = useCallback((extras: ExtraSelection[]) => setState((prev) => ({ ...prev, extras })), []);

  const setCustomer = useCallback(
    (customer: CustomerDetails, acceptedTerms: boolean) =>
      setState((prev) => ({ ...prev, customer, acceptedTerms })),
    [],
  );

  // Booking saved. The draft is kept for now: clearing it here would make the
  // payment page's <RequireStep> redirect away before we reach the confirmation page.
  const completeBooking = useCallback(
    (booking: Booking) => setState((prev) => ({ ...prev, lastBooking: booking })),
    [],
  );

  // Called by the confirmation page: start fresh, but remember the customer for next time.
  const clearDraft = useCallback(
    () => setState((prev) => ({ ...EMPTY_STATE, customer: prev.customer, lastBooking: prev.lastBooking })),
    [],
  );

  const reset = useCallback(() => setState(EMPTY_STATE), []);

  const value = useMemo(
    () => ({ ...state, setTrip, selectCar, setExtras, setCustomer, completeBooking, clearDraft, reset }),
    [state, setTrip, selectCar, setExtras, setCustomer, completeBooking, clearDraft, reset],
  );

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBooking(): BookingContextValue {
  const context = useContext(BookingContext);
  if (!context) throw new Error("useBooking must be used inside <BookingProvider>");
  return context;
}
