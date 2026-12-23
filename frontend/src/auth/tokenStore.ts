// Admin portal sign-in token. Kept in sessionStorage, so closing the browser tab signs staff out.
// api/client.ts reads it; AdminAuthContext listens for it being cleared (e.g. after a 401).

const KEY = "spring-car-hire:admin-token";

type Listener = (token: string | null) => void;
const listeners = new Set<Listener>();

export const tokenStore = {
  get(): string | null {
    return sessionStorage.getItem(KEY);
  },
  set(token: string) {
    sessionStorage.setItem(KEY, token);
    listeners.forEach((fn) => fn(token));
  },
  clear() {
    if (sessionStorage.getItem(KEY) === null) return;
    sessionStorage.removeItem(KEY);
    listeners.forEach((fn) => fn(null));
  },
  subscribe(fn: Listener): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};
