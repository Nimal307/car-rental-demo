// Matches AdminUserCreate in backend/app/schemas/admin.py (the server re-checks).

import type { AdminUserCreate } from "../../types/admin";

export const MIN_PASSWORD = 8;

export function validatePassword(password: string): string {
  if (password.length < MIN_PASSWORD) return `At least ${MIN_PASSWORD} characters`;
  if (new TextEncoder().encode(password).length > 72) return "Too long";
  return "";
}

export function validateNewStaff(v: AdminUserCreate): Partial<Record<keyof AdminUserCreate, string>> {
  const errors: Partial<Record<keyof AdminUserCreate, string>> = {};
  if (!/^[a-z0-9._@-]{3,60}$/.test(v.username.trim().toLowerCase())) {
    errors.username = "3–60 characters: letters, numbers, . _ - @";
  }
  if (!v.full_name.trim()) errors.full_name = "Required";
  const pw = validatePassword(v.password);
  if (pw) errors.password = pw;
  return errors;
}
