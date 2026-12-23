// Reference data that rarely changes. Each request is made once and cached for the session.

import type { BookingRules, Extra, Location } from "../types/catalog";
import { apiRequest } from "./client";

const cache = new Map<string, Promise<unknown>>();

function cached<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    const request = apiRequest<T>(path).catch((err) => {
      cache.delete(path); // allow a retry after a failure
      throw err;
    });
    cache.set(path, request);
  }
  return cache.get(path) as Promise<T>;
}

export const catalogApi = {
  locations: () => cached<Location[]>("/locations"),
  extras: () => cached<Extra[]>("/extras"),
  bookingRules: () => cached<BookingRules>("/booking-rules"),
};
