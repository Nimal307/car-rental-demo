import type { ReactNode } from "react";
import type { Car } from "../../types/car";
import { formatMoney } from "../../utils/format";
import "./CarCard.css";

interface CarCardProps {
  car: Car;
  currency?: string;
  totalPrice?: { amount: number; days: number }; // shown when dates are known
  children?: ReactNode; // action buttons
}

export function CarCard({ car, currency = "EUR", totalPrice, children }: CarCardProps) {
  const specs = [
    { icon: "/img/icons/seat.png", text: `${car.seats} seats` },
    { icon: "/img/icons/gearbox.png", text: car.transmission },
    { icon: "/img/icons/fuel.webp", text: car.fuel },
    { icon: "/img/icons/luggage.png", text: `${car.luggage} bags` },
    ...(car.air_conditioning ? [{ icon: "/img/icons/ac.png", text: "A/C" }] : []),
    ...(car.airbags ? [{ icon: "/img/icons/airbag.png", text: "Airbags" }] : []),
  ];

  return (
    <article className="car-card">
      <div className="car-card-image">
        <span className="car-card-badge">{car.category}</span>
        <img src={car.image} alt={`${car.make} ${car.model}`} loading="lazy" />
      </div>

      <div className="car-card-body">
        <h3>
          {car.make} {car.model}
        </h3>
        {car.description && <p className="car-card-desc">{car.description}</p>}

        <ul className="car-card-specs">
          {specs.map((spec) => (
            <li key={spec.text}>
              <img src={spec.icon} alt="" />
              {spec.text}
            </li>
          ))}
        </ul>

        <div className="car-card-footer">
          <div className="car-card-price">
            <strong>{formatMoney(car.price_per_day, currency)}</strong>
            <span>/ day</span>
            {totalPrice && (
              <small>
                {formatMoney(totalPrice.amount, currency)} for {totalPrice.days} days
              </small>
            )}
          </div>
          {children}
        </div>
      </div>
    </article>
  );
}
