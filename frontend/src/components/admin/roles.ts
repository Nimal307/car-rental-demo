import type { Role } from "../../types/admin";

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  user: "Front desk",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  super_admin: "Everything, including staff accounts",
  admin: "Add and edit cars, change prices",
  user: "View the fleet, take cars in or out of service",
};
