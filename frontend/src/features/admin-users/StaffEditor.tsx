import { useState, type FormEvent } from "react";
import { adminUsersApi } from "../../api/adminApi";
import { errorMessage } from "../../api/client";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FormField } from "../../components/ui/FormField";
import type { AdminUser, AdminUserUpdate } from "../../types/admin";
import { RoleSelect } from "./RoleSelect";
import { validatePassword } from "./staffValidation";

interface StaffEditorProps {
  user: AdminUser;
  isSelf: boolean; // you cannot change your own role or disable yourself
  onDone: (message: string) => void;
  onCancel: () => void;
}

export function StaffEditor({ user, isSelf, onDone, onCancel }: StaffEditorProps) {
  const [values, setValues] = useState<AdminUserUpdate>({
    full_name: user.full_name,
    role: user.role,
    active: user.active,
  });
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState<"details" | "password" | null>(null);

  async function saveDetails(event: FormEvent) {
    event.preventDefault();
    if (!values.full_name.trim()) {
      setError("Full name is required.");
      return;
    }
    setSaving("details");
    setError("");
    try {
      await adminUsersApi.update(user.id, values);
      onDone(`Saved changes to '${user.username}'.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(null);
    }
  }

  async function resetPassword() {
    const problem = validatePassword(newPassword);
    setPasswordError(problem);
    if (problem) return;
    setSaving("password");
    setError("");
    try {
      await adminUsersApi.resetPassword(user.id, newPassword);
      onDone(`Password for '${user.username}' was reset. They have been signed out everywhere.`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(null);
    }
  }

  return (
    <Card title={`Edit ${user.full_name}`} subtitle={`Username: ${user.username}`} className="staff-panel">
      {error && <div style={{ marginBottom: 16 }}><Alert variant="error">{error}</Alert></div>}

      <form onSubmit={saveDetails} noValidate>
        <div className="staff-fields">
          <FormField id="edit-full-name" label="Full name">
            <input id="edit-full-name" className="input" value={values.full_name}
              onChange={(e) => setValues((v) => ({ ...v, full_name: e.target.value }))} />
          </FormField>
          <FormField id="edit-role" label="Role" hint={isSelf ? "You cannot change your own role" : undefined}>
            <RoleSelect id="edit-role" value={values.role} disabled={isSelf}
              onChange={(role) => setValues((v) => ({ ...v, role }))} />
          </FormField>
        </div>
        <label className="checkbox" style={{ marginTop: 16 }}>
          <input type="checkbox" checked={values.active} disabled={isSelf}
            onChange={(e) => setValues((v) => ({ ...v, active: e.target.checked }))} />
          Account active (unticking signs them out immediately)
        </label>
        <div className="actions">
          <Button variant="ghost" type="button" onClick={onCancel}>Close</Button>
          <Button type="submit" loading={saving === "details"}>Save changes</Button>
        </div>
      </form>

      {!isSelf && (
        <div className="staff-reset">
          <FormField id="reset-password" label="Set a new password" error={passwordError}>
            <input id="reset-password" type="password" className="input" autoComplete="new-password"
              value={newPassword} onChange={(e) => { setNewPassword(e.target.value); setPasswordError(""); }} />
          </FormField>
          <Button variant="secondary" loading={saving === "password"} onClick={resetPassword}>
            Reset password
          </Button>
        </div>
      )}
    </Card>
  );
}
