// Catches crashes inside a page so the user sees a friendly message instead of
// a blank screen. The real error is printed in the browser console.

import { Component, type ErrorInfo, type ReactNode } from "react";
import { Alert } from "../ui/Alert";
import { Button } from "../ui/Button";

interface Props {
  children: ReactNode;
  resetKey?: string; // change it (e.g. the URL) to clear the error
}

interface State {
  error: Error | null;
  key?: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, key: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey !== state.key ? { error: null, key: props.resetKey } : null;
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary] Page crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: 720 }}>
          <Alert
            variant="error"
            title="Something went wrong on this page"
            action={<Button variant="secondary" onClick={() => window.location.reload()}>Reload</Button>}
          >
            {import.meta.env.DEV ? this.state.error.message : "Please reload the page or try again later."}
          </Alert>
        </div>
      </div>
    );
  }
}
