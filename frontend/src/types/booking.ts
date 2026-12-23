// Mirrors backend/app/schemas/{trip,quote,customer,booking}.py

export interface TripDetails {
  pickup_location_id: string;
  drop_location_id: string;
  pickup_date: string; // YYYY-MM-DD
  pickup_time: string; // HH:MM
  drop_date: string;
  drop_time: string;
}

export interface TripOut extends TripDetails {
  pickup_location_name: string;
  drop_location_name: string;
}

export interface ExtraSelection {
  extra_id: string;
  quantity: number;
}

export interface QuoteRequest {
  car_id: number;
  trip: TripDetails;
  extras: ExtraSelection[];
}

export interface QuoteLine {
  code: string;
  label: string;
  unit_price: number;
  quantity: number;
  days: number | null;
  amount: number;
}

export interface Quote {
  currency: string;
  rental_days: number;
  car_line: QuoteLine;
  extra_lines: QuoteLine[];
  extras_total: number;
  total: number;
  deposit: number;
  balance_due: number;
}

export interface CustomerDetails {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  address: string;
  city: string;
  zip_code: string;
  country: string; // ISO code, e.g. "SC"
  flight_number: string;
}

export interface PaymentDetails {
  cardholder_name: string;
  card_brand: string;
  card_last4: string;
}

export interface BookingCreateRequest extends QuoteRequest {
  customer: CustomerDetails;
  payment: PaymentDetails;
  accepted_terms: boolean;
}

export type BookingStatus = "confirmed" | "cancelled";

export interface Booking {
  reference: string;
  status: BookingStatus;
  created_at: string;
  car: { id: number; make: string; model: string; image: string };
  trip: TripOut;
  customer: { first_name: string; last_name: string; email: string; phone: string };
  quote: Quote;
  payment: {
    method: string;
    cardholder_name: string;
    card_brand: string;
    card_last4: string;
    amount_paid: number;
    paid_at: string;
  };
  cancellation: { cancelled_at: string; refund_amount: number } | null;
}
