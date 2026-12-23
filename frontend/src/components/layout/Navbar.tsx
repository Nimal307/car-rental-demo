import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { BRAND } from "../../config/brand";
import { NAV_LINKS, ROUTES } from "../../config/routes";
import "./Navbar.css";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the mobile menu after navigating
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <header className="navbar no-print">
      <div className="container navbar-inner">
        <Link to={ROUTES.home} className="navbar-brand" aria-label={`${BRAND.name} home`}>
          <img src={BRAND.logos.header} alt={BRAND.name} />
        </Link>

        <button
          className="navbar-toggle"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={`navbar-links ${open ? "is-open" : ""}`}>
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === ROUTES.home}>
              {link.label}
            </NavLink>
          ))}
          <Link to={ROUTES.home} className="navbar-cta">
            Book a car
          </Link>
        </nav>
      </div>
    </header>
  );
}
