import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { carsApi } from "../../api/carsApi";
import { BookingLayout } from "../../components/booking/BookingLayout";
import { CarCard } from "../../components/booking/CarCard";
import { Alert } from "../../components/ui/Alert";
import { AsyncState } from "../../components/ui/AsyncState";
import { Button } from "../../components/ui/Button";
import { ROUTES } from "../../config/routes";
import { useBooking } from "../../context/BookingContext";
import { useApi } from "../../hooks/useApi";
import { useBookingRules } from "../../hooks/useCatalog";
import { daysBetween } from "../../utils/date";
import { plural } from "../../utils/format";
import { sortCars, SORT_OPTIONS, type SortKey } from "./sortCars";
import "./Cars.css";

export function CarSelectionPage() {
  const navigate = useNavigate();
  const { trip, carId, selectCar } = useBooking();
  const { data: rules } = useBookingRules();
  const [sort, setSort] = useState<SortKey>("price-asc");

  // RequireStep guarantees trip is set
  const pickup = trip!.pickup_date;
  const drop = trip!.drop_date;
  const days = daysBetween(pickup, drop);

  const cars = useApi(() => carsApi.available(pickup, drop), [pickup, drop]);
  const sorted = useMemo(() => sortCars(cars.data ?? [], sort), [cars.data, sort]);

  function choose(id: number) {
    selectCar(id);
    navigate(ROUTES.extras);
  }

  return (
    <BookingLayout
      step="car"
      title="Choose your car"
      subtitle={cars.data ? `${plural(cars.data.length, "car")} available for your ${days}-day trip` : undefined}
    >
      <AsyncState loading={cars.loading} error={cars.error} onRetry={cars.reload} loadingText="Finding available cars..." />

      {cars.data && cars.data.length === 0 && (
        <Alert
          variant="warning"
          title="No cars available for these dates"
          action={<Button variant="secondary" to={ROUTES.home}>Change dates</Button>}
        >
          All our cars are booked for this period. Try different dates.
        </Alert>
      )}

      {sorted.length > 0 && (
        <>
          <div className="cars-toolbar">
            <label htmlFor="sort">Sort by</label>
            <select id="sort" className="input" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="cars-grid">
            {sorted.map((car) => (
              <CarCard
                key={car.id}
                car={car}
                currency={rules?.currency}
                totalPrice={{ amount: car.price_per_day * days, days }}
              >
                <Button variant={car.id === carId ? "secondary" : "primary"} onClick={() => choose(car.id)}>
                  {car.id === carId ? "Selected ✓" : "Select"}
                </Button>
              </CarCard>
            ))}
          </div>
        </>
      )}
    </BookingLayout>
  );
}
