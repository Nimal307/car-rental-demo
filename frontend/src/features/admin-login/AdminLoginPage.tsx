import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { errorMessage } from "../../api/client";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { FormField } from "../../components/ui/FormField";
import { BRAND } from "../../config/brand";
import { ADMIN_ROUTES } from "../../config/routes";
import { useAdminAuth } from "../../context/AdminAuthContext";
import "./AdminLoginPage.css";

export function AdminLoginPage() {
  const { user, loading: checking, login } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? ADMIN_ROUTES.root;

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!checking && user) return <Navigate to={from} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError("Enter your username and password.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await login(username, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setPassword("");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-login">
      <form className="admin-login-card" onSubmit={submit} noValidate>
        <img src={BRAND.logos.header} alt={BRAND.name} className="admin-login-logo" />
        <span className="eyebrow">Staff portal</span>
        <h1>Sign in</h1>

        {error && <Alert variant="error">{error}</Alert>}

        <FormField id="admin-username" label="Username">
          <input id="admin-username" className="input" autoComplete="username" autoFocus value={username}
            onChange={(e) => setUsername(e.target.value)} />
        </FormField>
        <FormField id="admin-password" label="Password">
          <input id="admin-password" type="password" className="input" autoComplete="current-password"
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </FormField>

        <Button type="submit" loading={loading} fullWidth>
          Sign in
        </Button>
      </form>
    </div>
  );
}
