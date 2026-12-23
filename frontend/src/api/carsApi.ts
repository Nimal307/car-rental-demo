import type { Car } from "../types/car";
import { apiRequest } from "./client";

export const carsApi = {
  list: () => apiRequest<Car[]>("/cars"),
  get: (carId: number) => apiRequest<Car>(`/cars/${carId}`),
  available: (pickupDate: string, dropDate: string) =>
    apiRequest<Car[]>("/cars/available", { query: { pickup_date: pickupDate, drop_date: dropDate } }),
};
