// Label + input + error message. Pass the input as children and give it id={id}.
//
//   <FormField id="email" label="Email" error={errors.email}>
//     <input id="email" className="input" ... />
//   </FormField>

import type { ReactNode } from "react";
import "./FormField.css";

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
}

export function FormField({ id, label, error, hint, optional, children }: FormFieldProps) {
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        {label}
        {optional && <span className="field-optional">optional</span>}
      </label>
      {children}
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      ) : (
        hint && <p className="field-hint">{hint}</p>
      )}
    </div>
  );
}
