import { Link } from "react-router-dom";
import { BRAND } from "../../config/brand";
import { NAV_LINKS, ROUTES } from "../../config/routes";
import "./Footer.css";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer no-print">
      <div className="container footer-grid">
        <div>
          <img src={BRAND.logos.footer} alt={BRAND.name} className="footer-logo" />
          <p className="footer-tagline">{BRAND.tagline}</p>
        </div>

        <div>
          <h4>Explore</h4>
          <ul>
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
            <li>
              <Link to={ROUTES.terms}>Terms &amp; Conditions</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4>Contact</h4>
          <ul>
            <li>{BRAND.address}</li>
            <li>
              <a href={`tel:${BRAND.phone.replace(/\s/g, "")}`}>{BRAND.phone}</a>
            </li>
            <li>
              <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
            </li>
          </ul>
          <div className="footer-socials">
            {BRAND.socials.map((s) => (
              <a key={s.label} href={s.href} aria-label={s.label} target="_blank" rel="noreferrer">
                <img src={s.icon} alt="" />
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container row-between">
          <span>
            © {year} {BRAND.name}. All rights reserved.
          </span>
          <div className="footer-payments">
            {BRAND.paymentIcons.map((p) => (
              <img key={p.label} src={p.icon} alt={p.label} title={p.label} />
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
