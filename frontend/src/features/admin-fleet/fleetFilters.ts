import type { Car } from "../../types/car";

export type StatusFilter = "all" | "active" | "inactive";

export function filterCars(cars: Car[], search: string, status: StatusFilter): Car[] {
  const q = search.trim().toLowerCase();
  return cars
    .filter((car) => status === "all" || (status === "active" ? car.active : !car.active))
    .filter((car) => !q || `${car.make} ${car.model} ${car.category}`.toLowerCase().includes(q))
    .sort((a, b) => a.make.localeCompare(b.make) || a.model.localeCompare(b.model));
}
