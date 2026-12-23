import { useState, type FormEvent } from "react";
import { adminUsersApi } from "../../api/adminApi";
import { errorMessage } from "../../api/client";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FormField } from "../../components/ui/FormField";
import type { AdminUserCreate } from "../../types/admin";
import { RoleSelect } from "./RoleSelect";
import { validateNewStaff } from "./staffValidation";

interface NewStaffFormProps {
  onDone: (message: string) => void;
  onCancel: () => void;
}

export function NewStaffForm({ onDone, onCancel }: NewStaffFormProps) {
  const [values, setValues] = useState<AdminUserCreate>({ username: "", full_name: "", role: "user", password: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof AdminUserCreate, string>>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  function set<K extends keyof AdminUserCreate>(key: K, value: AdminUserCreate[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateNewStaff(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    setFormError("");
    try {
      const user = await adminUsersApi.create({ ...values, username: values.username.trim().toLowerCase() });
      onDone(`Account '${user.username}' created. Give them their password in person.`);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title="New staff account" className="staff-panel">
      <form onSubmit={submit} noValidate>
        {formError && <div style={{ marginBottom: 16 }}><Alert variant="error">{formError}</Alert></div>}
        <div className="staff-fields">
          <FormField id="new-full-name" label="Full name" error={errors.full_name}>
            <input id="new-full-name" className="input" value={values.full_name}
              onChange={(e) => set("full_name", e.target.value)} />
          </FormField>
          <FormField id="new-username" label="Username" error={errors.username} hint="Used to sign in">
            <input id="new-username" className="input" autoComplete="off" value={values.username}
              onChange={(e) => set("username", e.target.value)} />
          </FormField>
          <FormField id="new-role" label="Role">
            <RoleSelect id="new-role" value={values.role} onChange={(role) => set("role", role)} />
          </FormField>
          <FormField id="new-password" label="Temporary password" error={errors.password}
            hint="They can change it under My account">
            <input id="new-password" type="password" className="input" autoComplete="new-password"
              value={values.password} onChange={(e) => set("password", e.target.value)} />
          </FormField>
        </div>
        <div className="actions">
          <Button variant="ghost" type="button" onClick={onCancel}>Cancel</Button>
          <Button type="submit" loading={saving}>Create account</Button>
        </div>
      </form>
    </Card>
  );
}
