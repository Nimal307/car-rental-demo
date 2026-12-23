import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "../../components/admin/roles";
import type { Role } from "../../types/admin";

const ROLES: Role[] = ["user", "admin", "super_admin"];

interface RoleSelectProps {
  id: string;
  value: Role;
  disabled?: boolean;
  onChange: (role: Role) => void;
}

export function RoleSelect({ id, value, disabled, onChange }: RoleSelectProps) {
  return (
    <select id={id} className="input" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value as Role)}>
      {ROLES.map((role) => (
        <option key={role} value={role}>
          {ROLE_LABELS[role]} — {ROLE_DESCRIPTIONS[role]}
        </option>
      ))}
    </select>
  );
}
