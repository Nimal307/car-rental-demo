import { Link } from "react-router-dom";
import { BRAND } from "../../config/brand";
import { ROUTES } from "../../config/routes";
import { SERVICES } from "../info/content";
import { SearchForm } from "./SearchForm";
import "./HomePage.css";

const HIGHLIGHTS = [
  { title: "Free delivery", text: "To selected locations, or anywhere on Mahé for rentals over 3 days." },
  { title: "Pay 50% now", text: "Secure your car with a deposit. Pay the rest at pickup." },
  { title: "Free cancellation", text: "Full refund of your deposit up to 24 hours before pickup." },
];

export function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <img src={BRAND.logos.animated} alt={BRAND.name} className="hero-logo" />
            <span className="eyebrow">Car rental · Mahé, Seychelles</span>
            <h1>{BRAND.tagline}</h1>
            <p className="hero-lead">
              Pick up at the airport, a jetty or your hotel. Book online in a couple of minutes and get your
              reference instantly.
            </p>
            <ul className="hero-highlights">
              {HIGHLIGHTS.map((h) => (
                <li key={h.title}>
                  <strong>{h.title}</strong>
                  <span>{h.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="hero-form" id="search">
            <h2>Find your car</h2>
            <SearchForm />
          </div>
        </div>
      </section>

      <section className="home-services">
        <div className="container">
          <div className="row-between home-services-head">
            <div>
              <span className="eyebrow">Why {BRAND.name}</span>
              <h2>Everything for a relaxed island trip</h2>
            </div>
            <Link to={ROUTES.services}>All services →</Link>
          </div>
          <div className="grid grid-3">
            {SERVICES.map((s) => (
              <article key={s.title} className="home-service">
                <span className="home-service-price">{s.price}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
