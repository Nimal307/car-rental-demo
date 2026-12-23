// Form validation helpers. Each returns an error message, or "" when valid.
// The backend checks the same rules again, so these are only for a nice user experience.

import { ageOn } from "./date";

export type FormErrors<T> = Partial<Record<keyof T, string>>;

export function hasErrors<T>(errors: FormErrors<T>): boolean {
  return Object.values(errors).some(Boolean);
}

export function required(value: string, label: string): string {
  return value.trim() ? "" : `${label} is required`;
}

export function validateEmail(value: string): string {
  if (!value.trim()) return "Email is required";
  return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(value.trim()) ? "" : "Enter a valid email, e.g. name@example.com";
}

export function validatePhone(value: string): string {
  if (!value.trim()) return "Phone number is required";
  return /^\+?[0-9\s()-]{6,25}$/.test(value.trim()) ? "" : "Enter a valid phone number, e.g. +248 123 4567";
}

export function validateDriverAge(dateOfBirth: string, minAge: number): string {
  if (!dateOfBirth) return "Date of birth is required";
  return ageOn(dateOfBirth) >= minAge ? "" : `Drivers must be at least ${minAge} years old`;
}

// ---------- Card (demo payment) ----------

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/** "4242424242424242" -> "4242 4242 4242 4242" */
export function formatCardNumber(value: string): string {
  return digitsOnly(value).slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
}

export function detectCardBrand(value: string): string {
  const digits = digitsOnly(value);
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "American Express";
  return "Card";
}

/** Standard checksum used by all card numbers */
export function passesLuhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let n = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

export function validateCardNumber(value: string): string {
  const digits = digitsOnly(value);
  if (!digits) return "Card number is required";
  if (digits.length < 13 || digits.length > 19) return "Card number must be 13 to 19 digits";
  return passesLuhn(digits) ? "" : "This card number is not valid";
}

/** "MM/YY", not in the past */
export function validateExpiry(value: string, today = new Date()): string {
  const match = /^(\d{2})\/(\d{2})$/.exec(value.trim());
  if (!match) return "Use the format MM/YY";
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return "Month must be 01 to 12";
  const endOfMonth = new Date(year, month, 0, 23, 59, 59);
  return endOfMonth >= today ? "" : "This card has expired";
}

export function formatExpiry(value: string): string {
  const digits = digitsOnly(value).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export function validateCvv(value: string, brand: string): string {
  const length = brand === "American Express" ? 4 : 3;
  return new RegExp(`^\\d{${length}}$`).test(value) ? "" : `CVV must be ${length} digits`;
}
