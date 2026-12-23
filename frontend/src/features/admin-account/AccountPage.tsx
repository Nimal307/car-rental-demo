import { useState, type FormEvent } from "react";
import { adminAuthApi } from "../../api/adminApi";
import { errorMessage } from "../../api/client";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "../../components/admin/roles";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FormField } from "../../components/ui/FormField";
import { useAdminAuth } from "../../context/AdminAuthContext";
import { validatePassword } from "../admin-users/staffValidation";
import "./AccountPage.css";

export function AccountPage() {
  const { user, startSession } = useAdminAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSuccess("");
    const passwordProblem = validatePassword(next);
    let problem = "";
    if (!current) problem = "Enter your current password.";
    else if (passwordProblem) problem = `New password: ${passwordProblem.toLowerCase()}.`;
    else if (next !== repeat) problem = "The new passwords do not match.";
    setError(problem);
    if (problem) return;

    setSaving(true);
    try {
      startSession(await adminAuthApi.changePassword(current, next));
      setCurrent("");
      setNext("");
      setRepeat("");
      setSuccess("Password changed. Any other sessions have been signed out.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className="admin-page-header">
        <div>
          <h1>My account</h1>
        </div>
      </header>

      <div className="account-grid">
        <Card title="Profile">
          <dl className="account-facts">
            <dt>Name</dt>
            <dd>{user.full_name}</dd>
            <dt>Username</dt>
            <dd>{user.username}</dd>
            <dt>Role</dt>
            <dd>
              {ROLE_LABELS[user.role]}
              <span className="muted"> — {ROLE_DESCRIPTIONS[user.role]}</span>
            </dd>
          </dl>
        </Card>

        <Card title="Change password">
          <form className="account-form" onSubmit={submit} noValidate>
            {error && <Alert variant="error">{error}</Alert>}
            {success && <Alert variant="success">{success}</Alert>}
            <FormField id="pw-current" label="Current password">
              <input id="pw-current" type="password" className="input" autoComplete="current-password"
                value={current} onChange={(e) => setCurrent(e.target.value)} />
            </FormField>
            <FormField id="pw-new" label="New password" hint="At least 8 characters">
              <input id="pw-new" type="password" className="input" autoComplete="new-password"
                value={next} onChange={(e) => setNext(e.target.value)} />
            </FormField>
            <FormField id="pw-repeat" label="Repeat new password">
              <input id="pw-repeat" type="password" className="input" autoComplete="new-password"
                value={repeat} onChange={(e) => setRepeat(e.target.value)} />
            </FormField>
            <Button type="submit" loading={saving}>Change password</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
