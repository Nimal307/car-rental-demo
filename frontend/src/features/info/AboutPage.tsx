import { Card } from "../../components/ui/Card";
import { BRAND } from "../../config/brand";
import { ABOUT } from "./content";
import "./InfoPages.css";

export function AboutPage() {
  return (
    <>
      <section className="info-hero">
        <div className="container">
          <span className="eyebrow">About us</span>
          <h1>{ABOUT.title}</h1>
          <p>{ABOUT.story}</p>
        </div>
      </section>

      <section className="page">
        <div className="container">
          <div className="grid grid-3">
            {ABOUT.values.map((v) => (
              <article key={v.title} className="value">
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </article>
            ))}
          </div>

          <div style={{ marginTop: 40 }}>
            <Card title="Get in touch" subtitle="We usually reply within a few hours.">
              <ul className="contact-list">
                <li>
                  <img src="/img/icons/phone.svg" alt="" />
                  <a href={`tel:${BRAND.phone.replace(/\s/g, "")}`}>{BRAND.phone}</a>
                </li>
                <li>
                  <img src="/img/icons/mail.svg" alt="" />
                  <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
                </li>
                <li>
                  <img src="/img/icons/whatsapp.svg" alt="" />
                  WhatsApp {BRAND.phone}
                </li>
                <li>
                  <span aria-hidden="true">📍</span>
                  {BRAND.address}
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}
