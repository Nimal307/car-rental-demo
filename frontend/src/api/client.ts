// The only place that calls fetch(). Every API error becomes an ApiError
// with a readable message, and every call is logged in the console in dev mode.

import { tokenStore } from "../auth/tokenStore";
import { APP_CONFIG } from "../config/app";

export interface ApiErrorDetail {
  field?: string;
  message?: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details: ApiErrorDetail[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type QueryValue = string | number | boolean | undefined | null;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = `${APP_CONFIG.apiBaseUrl}${path}`;
  if (!query) return url;
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  });
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? "GET";
  const url = buildUrl(path, options.query);
  const started = performance.now();

  // Admin endpoints need the staff sign-in token; public endpoints never get it.
  const isAdminCall = path.startsWith("/admin/");
  const token = isAdminCall ? tokenStore.get() : null;
  // FormData (file uploads) is sent as-is: the browser sets the multipart Content-Type itself.
  const isForm = options.body instanceof FormData;
  const headers: Record<string, string> = {};
  if (options.body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: isForm ? (options.body as FormData) : options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    console.error(`[API] ${method} ${url} -> network error`, err);
    throw new ApiError(0, "network_error", "Cannot reach the server. Is the backend running?");
  }

  const data = await response.json().catch(() => null);

  if (APP_CONFIG.debugApi) {
    const ms = Math.round(performance.now() - started);
    console.debug(`[API] ${method} ${url} -> ${response.status} (${ms} ms)`, { request: options.body, response: data });
  }

  if (!response.ok) {
    // Expired or revoked admin session: forget the token so the portal shows the sign-in page.
    if (isAdminCall && response.status === 401 && token) tokenStore.clear();
    throw new ApiError(
      response.status,
      data?.error ?? "http_error",
      data?.message ?? `Request failed (${response.status})`,
      data?.details ?? [],
    );
  }
  return data as T;
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}
