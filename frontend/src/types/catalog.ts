// Mirrors backend/app/schemas/catalog.py

export interface Location {
  id: string;
  name: string;
  type: string;
}

export interface Extra {
  id: string;
  name: string;
  description: string;
  price: number;
  pricing: "per_day" | "per_rental";
  category: string;
  category_label: string;
  exclusive_group: string | null;
  max_quantity: number;
  image: string | null;
}

export interface BookingRules {
  currency: string;
  deposit_rate: number;
  min_rental_days: number;
  max_rental_days: number;
  open_time: string; // "07:00:00"
  close_time: string;
  min_driver_age: number;
  free_cancellation_hours: number;
  late_cancellation_refund_rate: number;
}
