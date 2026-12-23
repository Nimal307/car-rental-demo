import type { Car } from "../../types/car";

export const SORT_OPTIONS = [
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "seats-desc", label: "Most seats" },
  { value: "name", label: "Name" },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]["value"];

export function sortCars(cars: Car[], key: SortKey): Car[] {
  const list = [...cars];
  switch (key) {
    case "price-asc":
      return list.sort((a, b) => a.price_per_day - b.price_per_day);
    case "price-desc":
      return list.sort((a, b) => b.price_per_day - a.price_per_day);
    case "seats-desc":
      return list.sort((a, b) => b.seats - a.seats || a.price_per_day - b.price_per_day);
    case "name":
      return list.sort((a, b) => `${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`));
  }
}
