// Live price from the backend for the current booking. Re-fetched whenever
// the car, dates or extras change. The browser never calculates prices itself.

import { useEffect, useState } from "react";
import { bookingsApi } from "../api/bookingsApi";
import { errorMessage } from "../api/client";
import type { ExtraSelection, Quote, TripDetails } from "../types/booking";

export function useQuote(trip: TripDetails | null, carId: number | null, extras: ExtraSelection[]) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const key = JSON.stringify({ trip, carId, extras });

  useEffect(() => {
    if (!trip || carId === null) {
      setQuote(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    bookingsApi
      .quote({ car_id: carId, trip, extras }, controller.signal)
      .then(setQuote)
      .catch((err) => {
        if (err.name !== "AbortError") setError(errorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
    // `key` captures trip, carId and extras by value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { quote, loading, error };
}
