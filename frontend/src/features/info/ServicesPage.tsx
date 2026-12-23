import { Button } from "../../components/ui/Button";
import { ROUTES } from "../../config/routes";
import { SERVICES } from "./content";
import "./InfoPages.css";

export function ServicesPage() {
  return (
    <>
      <section className="info-hero">
        <div className="container">
          <span className="eyebrow">Our services</span>
          <h1>More than just a car</h1>
          <p>Everything you need for a stress-free trip, added in one click when you book.</p>
        </div>
      </section>
      <section className="page">
        <div className="container">
          <div className="grid grid-3">
            {SERVICES.map((s) => (
              <article key={s.title} className="info-card">
                <img src={s.image} alt="" />
                <div className="info-card-body">
                  <span className="eyebrow">{s.price}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </article>
            ))}
          </div>
          <div style={{ textAlign: "center", marginTop: 40 }}>
            <Button to={ROUTES.home} size="lg">
              Book your car
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
