import { useState } from "react";
import { adminCarsApi } from "../../api/adminApi";
import { errorMessage } from "../../api/client";
import { Alert } from "../../components/ui/Alert";
import { AsyncState } from "../../components/ui/AsyncState";
import { Button } from "../../components/ui/Button";
import { ADMIN_ROUTES } from "../../config/routes";
import { useAdminAuth } from "../../context/AdminAuthContext";
import { useApi } from "../../hooks/useApi";
import { useBookingRules } from "../../hooks/useCatalog";
import type { Car } from "../../types/car";
import { formatMoney } from "../../utils/format";
import { filterCars, type StatusFilter } from "./fleetFilters";
import "./Fleet.css";

export function FleetListPage() {
  const { can } = useAdminAuth();
  const { data: rules } = useBookingRules();
  const currency = rules?.currency ?? "EUR";
  const { data: cars, loading, error, reload } = useApi(() => adminCarsApi.list(), []);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  async function run(car: Car, action: () => Promise<unknown>, success: string) {
    setBusyId(car.id);
    setNotice(null);
    try {
      await action();
      setNotice({ kind: "success", text: success });
      reload();
    } catch (err) {
      setNotice({ kind: "error", text: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  function toggle(car: Car) {
    const name = `${car.make} ${car.model}`;
    run(car, () => adminCarsApi.setActive(car.id, !car.active),
      car.active ? `${name} is now out of service and hidden from the website.` : `${name} is back in service.`);
  }

  function remove(car: Car) {
    const name = `${car.make} ${car.model}`;
    if (!window.confirm(`Delete the ${name} permanently? Past bookings keep their details.`)) return;
    run(car, () => adminCarsApi.remove(car.id), `${name} was deleted.`);
  }

  const visible = cars ? filterCars(cars, search, status) : [];
  const activeCount = cars?.filter((c) => c.active).length ?? 0;

  return (
    <>
      <header className="admin-page-header">
        <div>
          <h1>Fleet</h1>
          {cars && (
            <p>
              {cars.length} cars · {activeCount} in service · {cars.length - activeCount} out of service
            </p>
          )}
        </div>
        {can("cars:write") && <Button to={ADMIN_ROUTES.newCar}>Add car</Button>}
      </header>

      <div className="fleet-toolbar">
        <input className="input" type="search" placeholder="Search make, model or category" value={search}
          onChange={(e) => setSearch(e.target.value)} aria-label="Search cars" />
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}
          aria-label="Filter by status">
          <option value="all">All cars</option>
          <option value="active">In service</option>
          <option value="inactive">Out of service</option>
        </select>
      </div>

      {notice && (
        <div className="fleet-notice">
          <Alert variant={notice.kind}>{notice.text}</Alert>
        </div>
      )}

      <AsyncState loading={loading && !cars} error={error} onRetry={reload} loadingText="Loading fleet..." />

      {cars && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Car</th>
                <th>Category</th>
                <th>Specs</th>
                <th className="num">Price / day</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {visible.map((car) => (
                <tr key={car.id} className={car.active ? "" : "fleet-row-off"}>
                  <td>
                    <div className="fleet-car">
                      <img src={car.image} alt="" />
                      <div>
                        <strong>{car.make} {car.model}</strong>
                        <span className="muted">#{car.id}</span>
                      </div>
                    </div>
                  </td>
                  <td>{car.category}</td>
                  <td className="muted">
                    {car.seats} seats · {car.transmission} · {car.fuel}
                  </td>
                  <td className="num">
                    <strong>{formatMoney(car.price_per_day, currency)}</strong>
                  </td>
                  <td>
                    <span className={`status-pill ${car.active ? "on" : "off"}`}>
                      {car.active ? "In service" : "Out of service"}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      {can("cars:toggle") && (
                        <Button variant="secondary" loading={busyId === car.id} onClick={() => toggle(car)}>
                          {car.active ? "Take out" : "Put back"}
                        </Button>
                      )}
                      {can("cars:write") && (
                        <Button variant="ghost" to={ADMIN_ROUTES.editCar(car.id)}>
                          Edit
                        </Button>
                      )}
                      {can("cars:delete") && (
                        <Button variant="danger" disabled={busyId === car.id} onClick={() => remove(car)}>
                          Delete
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="muted" style={{ textAlign: "center", padding: 32 }}>
                    {cars && cars.length === 0
                      ? `No cars yet.${can("cars:write") ? " Use “Add car” to add the first one." : ""}`
                      : "No cars match your filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
