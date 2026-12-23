import { Button } from "../../components/ui/Button";
import { ROUTES } from "../../config/routes";

export function NotFoundPage() {
  return (
    <div className="page">
      <div className="container" style={{ textAlign: "center", padding: "60px 20px" }}>
        <span className="eyebrow">404</span>
        <h1>This road leads nowhere</h1>
        <p className="muted">The page you are looking for does not exist or has moved.</p>
        <Button to={ROUTES.home}>Back to home</Button>
      </div>
    </div>
  );
}
