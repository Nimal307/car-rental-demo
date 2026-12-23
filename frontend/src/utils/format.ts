import { APP_CONFIG } from "../config/app";
import { parseISODate } from "./date";

export function formatMoney(amount: number, currency = "EUR"): string {
  return new Intl.NumberFormat(APP_CONFIG.locale, { style: "currency", currency }).format(amount);
}

/** "2026-12-24" -> "Thu, 24 Dec 2026" */
export function formatDate(value: string): string {
  if (!value) return "";
  return parseISODate(value).toLocaleDateString(APP_CONFIG.locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** "14:30" or "14:30:00" -> "2:30 PM" */
export function formatTime(value: string): string {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(APP_CONFIG.locale, { dateStyle: "medium", timeStyle: "short" });
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}
