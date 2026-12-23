import { useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { BRAND } from "../../config/brand";
import { ADMIN_ROUTES } from "../../config/routes";
import { useAdminAuth } from "../../context/AdminAuthContext";
import type { Permission } from "../../types/admin";
import { ROLE_LABELS } from "../admin/roles";
import { ErrorBoundary } from "./ErrorBoundary";
import "./AdminLayout.css";

const NAV: { to: string; label: string; permission?: Permission }[] = [
  { to: ADMIN_ROUTES.cars, label: "Fleet", permission: "cars:read" },
  { to: ADMIN_ROUTES.users, label: "Staff", permission: "users:manage" },
  { to: ADMIN_ROUTES.account, label: "My account" },
];

export function AdminLayout() {
  const { user, logout, can } = useAdminAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <img src={BRAND.logos.footer} alt="" />
          <div>
            <strong>{BRAND.name}</strong>
            <span>Staff portal</span>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Admin">
          {NAV.filter((item) => !item.permission || can(item.permission)).map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? "active" : "")}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {user && (
          <div className="admin-user">
            <div>
              <strong>{user.full_name}</strong>
              <span>
                {user.username} · {ROLE_LABELS[user.role]}
              </span>
            </div>
            <button type="button" className="admin-logout" onClick={logout}>
              Sign out
            </button>
          </div>
        )}
      </aside>

      <main className="admin-main">
        <ErrorBoundary resetKey={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}
