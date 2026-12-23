// Standard loading / error display for data fetched with useApi.

import { Alert } from "./Alert";
import { Button } from "./Button";
import { Spinner } from "./Spinner";

interface AsyncStateProps {
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
  loadingText?: string;
}

/** Renders a spinner or an error, or nothing when the data is ready. */
export function AsyncState({ loading, error, onRetry, loadingText = "Loading..." }: AsyncStateProps) {
  if (loading) {
    return (
      <div style={{ padding: "48px 0", display: "grid", placeItems: "center" }}>
        <Spinner size="lg" label={loadingText} />
      </div>
    );
  }
  if (error) {
    return (
      <Alert
        variant="error"
        title="Could not load data"
        action={onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
      >
        {error}
      </Alert>
    );
  }
  return null;
}
