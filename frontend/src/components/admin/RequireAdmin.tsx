// Guards admin pages: sends signed-out staff to the login page, and shows a
// notice when the signed-in role lacks `permission`.

import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { ADMIN_ROUTES } from "../../config/routes";
import { useAdminAuth } from "../../context/AdminAuthContext";
import type { Permission } from "../../types/admin";
import { Alert } from "../ui/Alert";
import { Spinner } from "../ui/Spinner";

interface RequireAdminProps {
  permission?: Permission;
  children: ReactNode;
}

export function RequireAdmin({ permission, children }: RequireAdminProps) {
  const { user, loading, can } = useAdminAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ minHeight: "60vh", display: "grid", placeItems: "center" }}>
        <Spinner size="lg" label="Checking your session..." />
      </div>
    );
  }
  if (!user) return <Navigate to={ADMIN_ROUTES.login} replace state={{ from: location.pathname }} />;
  if (permission && !can(permission)) {
    return (
      <Alert variant="warning" title="No access">
        Your account cannot open this page. Ask a super admin if you need access.
      </Alert>
    );
  }
  return <>{children}</>;
}
