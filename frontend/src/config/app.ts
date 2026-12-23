// Technical settings, read from .env (see .env.example).
// Business rules (min days, opening hours, deposit...) come from the backend: GET /api/booking-rules

export const APP_CONFIG = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || "/api",
  paymentDelayMs: Number(import.meta.env.VITE_PAYMENT_DELAY_MS ?? 1500),
  storageKey: "spring-car-hire:booking",
  locale: "en-IE",
  debugApi: import.meta.env.DEV, // log every API call in the browser console while developing
  defaultPickupTime: "10:00",
  defaultDropTime: "10:00",
  demoCardNumber: "4242 4242 4242 4242",
} as const;
