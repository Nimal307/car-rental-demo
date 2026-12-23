import { carsApi } from "../../api/carsApi";
import { CarCard } from "../../components/booking/CarCard";
import { AsyncState } from "../../components/ui/AsyncState";
import { Button } from "../../components/ui/Button";
import { ROUTES } from "../../config/routes";
import { useApi } from "../../hooks/useApi";
import { useBookingRules } from "../../hooks/useCatalog";
import "./Cars.css";

export function OurCarsPage() {
  const cars = useApi(carsApi.list, []);
  const { data: rules } = useBookingRules();

  return (
    <div className="page">
      <div className="container">
        <header className="page-header">
          <span className="eyebrow">Our fleet</span>
          <h1>Well-kept cars for every trip</h1>
          <p>All cars come with air conditioning and airbags. Prices are per day.</p>
        </header>

        <AsyncState loading={cars.loading} error={cars.error} onRetry={cars.reload} />

        <div className="cars-grid cars-grid-wide">
          {cars.data?.map((car) => (
            <CarCard key={car.id} car={car} currency={rules?.currency}>
              <Button variant="secondary" to={ROUTES.home}>
                Book
              </Button>
            </CarCard>
          ))}
        </div>
      </div>
    </div>
  );
}
