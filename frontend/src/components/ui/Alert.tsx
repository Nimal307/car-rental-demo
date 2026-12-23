import type { ReactNode } from "react";
import "./Alert.css";

interface AlertProps {
  variant?: "info" | "success" | "error" | "warning";
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
}

const ICONS = { info: "i", success: "✓", error: "!", warning: "!" };

export function Alert({ variant = "info", title, children, action }: AlertProps) {
  return (
    <div className={`alert alert-${variant}`} role={variant === "error" ? "alert" : "status"}>
      <span className="alert-icon" aria-hidden="true">
        {ICONS[variant]}
      </span>
      <div className="alert-body">
        {title && <strong className="alert-title">{title}</strong>}
        {children && <div>{children}</div>}
      </div>
      {action && <div className="alert-action">{action}</div>}
    </div>
  );
}
