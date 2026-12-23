// Client-side checks for the car form. They match CarIn in backend/app/schemas/car.py,
// which stays the real rule: the server re-checks everything.

import type { CarInput, CarOptions } from "../../types/admin";
import type { Car } from "../../types/car";

export type CarFormValues = Record<
  "make" | "model" | "category" | "fuel" | "transmission" | "image" | "description" |
  "seats" | "doors" | "luggage" | "price_per_day",
  string
> & { air_conditioning: boolean; airbags: boolean; active: boolean };

export type CarFormErrors = Partial<Record<keyof CarFormValues, string>>;

export const EMPTY_CAR: CarFormValues = {
  make: "", model: "", category: "", fuel: "", transmission: "",
  image: "", description: "", seats: "5", doors: "5", luggage: "2", price_per_day: "",
  air_conditioning: true, airbags: true, active: true,
};

export function carToForm(car: Car): CarFormValues {
  return {
    ...car,
    seats: String(car.seats),
    doors: String(car.doors),
    luggage: String(car.luggage),
    price_per_day: String(car.price_per_day),
  };
}

/** A plain amount: digits, optionally with up to 2 decimals (75, 79.5, 79.50). */
export const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;

function intInRange(value: string, min: number, max: number): boolean {
  const n = Number(value);
  return value.trim() !== "" && Number.isInteger(n) && n >= min && n <= max;
}

export function validateCar(v: CarFormValues, options: CarOptions): CarFormErrors {
  const errors: CarFormErrors = {};
  for (const key of ["make", "model"] as const) {
    if (!v[key].trim()) errors[key] = "Required";
  }
  if (!options.categories.includes(v.category)) errors.category = "Choose a category";
  if (!options.fuels.includes(v.fuel)) errors.fuel = "Choose a fuel";
  if (!options.transmissions.includes(v.transmission)) errors.transmission = "Choose a transmission";
  if (!intInRange(v.seats, 1, 9)) errors.seats = "1 to 9";
  if (!intInRange(v.doors, 2, 5)) errors.doors = "2 to 5";
  if (!intInRange(v.luggage, 0, 10)) errors.luggage = "0 to 10";

  const priceText = v.price_per_day.trim();
  const price = Number(priceText);
  if (!PRICE_PATTERN.test(priceText) || price <= 0) errors.price_per_day = "Type a price, e.g. 75 or 79.50";
  else if (price > 10000) errors.price_per_day = "At most 10,000";

  if (!v.image.trim()) errors.image = "Add a photo of the car";
  if (v.description.length > 300) errors.description = "At most 300 characters";
  return errors;
}

export function formToCar(v: CarFormValues): CarInput {
  return {
    make: v.make.trim(),
    model: v.model.trim(),
    category: v.category.trim(),
    fuel: v.fuel.trim(),
    transmission: v.transmission.trim(),
    image: v.image.trim(),
    description: v.description.trim(),
    seats: Number(v.seats),
    doors: Number(v.doors),
    luggage: Number(v.luggage),
    price_per_day: Number(v.price_per_day.trim()),
    air_conditioning: v.air_conditioning,
    airbags: v.airbags,
    active: v.active,
  };
}
