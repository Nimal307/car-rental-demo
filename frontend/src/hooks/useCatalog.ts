// Shortcuts for reference data used on many pages.

import { carsApi } from "../api/carsApi";
import { catalogApi } from "../api/catalogApi";
import { useApi } from "./useApi";

export const useLocations = () => useApi(catalogApi.locations, []);
export const useExtras = () => useApi(catalogApi.extras, []);
export const useBookingRules = () => useApi(catalogApi.bookingRules, []);

export function useCar(carId: number | null) {
  return useApi(() => carsApi.get(carId as number), [carId], carId !== null);
}
