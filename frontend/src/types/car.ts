// Mirrors backend/app/schemas/car.py

export interface Car {
  id: number;
  make: string;
  model: string;
  category: string;
  fuel: string;
  seats: number;
  doors: number;
  transmission: string;
  luggage: number;
  air_conditioning: boolean;
  airbags: boolean;
  price_per_day: number;
  image: string;
  description: string;
  active: boolean; // false = out of service (hidden from the public site)
}
