import "./Spinner.css";

interface SpinnerProps {
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
  label?: string;
}

export function Spinner({ size = "md", inverted = false, label }: SpinnerProps) {
  return (
    <span className="spinner-wrap" role="status">
      <span className={`spinner spinner-${size} ${inverted ? "spinner-inverted" : ""}`} aria-hidden="true" />
      {label ? <span className="spinner-label">{label}</span> : <span className="sr-only">Loading</span>}
    </span>
  );
}
