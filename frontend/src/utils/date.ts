// Date helpers that work in the user's LOCAL time.
// (The old app used toISOString(), which is UTC and could show the wrong "today".)

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Date -> "YYYY-MM-DD" in local time */
export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "YYYY-MM-DD" -> local Date at midnight */
export function parseISODate(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(value: string, days: number): string {
  const date = parseISODate(value);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function daysBetween(start: string, end: string): number {
  const ms = parseISODate(end).getTime() - parseISODate(start).getTime();
  return Math.round(ms / 86_400_000);
}

/** "07:00:00" -> "07:00" */
export function shortTime(value: string): string {
  return value.slice(0, 5);
}

export function ageOn(dateOfBirth: string, on: Date = new Date()): number {
  const dob = parseISODate(dateOfBirth);
  let age = on.getFullYear() - dob.getFullYear();
  const hadBirthday =
    on.getMonth() > dob.getMonth() || (on.getMonth() === dob.getMonth() && on.getDate() >= dob.getDate());
  if (!hadBirthday) age -= 1;
  return age;
}
