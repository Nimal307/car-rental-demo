import type { Booking, BookingCreateRequest, Quote, QuoteRequest } from "../types/booking";
import { apiRequest } from "./client";

export const bookingsApi = {
  quote: (request: QuoteRequest, signal?: AbortSignal) =>
    apiRequest<Quote>("/quotes", { method: "POST", body: request, signal }),

  create: (request: BookingCreateRequest) => apiRequest<Booking>("/bookings", { method: "POST", body: request }),

  find: (reference: string, email: string) =>
    apiRequest<Booking>(`/bookings/${encodeURIComponent(reference.trim())}`, { query: { email: email.trim() } }),

  cancel: (reference: string, email: string) =>
    apiRequest<Booking>(`/bookings/${encodeURIComponent(reference)}/cancel`, {
      method: "POST",
      body: { email: email.trim() },
    }),
};
