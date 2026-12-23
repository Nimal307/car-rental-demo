// Mirrors backend/app/schemas/admin.py and CarIn in backend/app/schemas/car.py

import type { Car } from "./car";

export type Role = "super_admin" | "admin" | "user";

/** Permission names checked by the backend (see ROLE_PERMISSIONS in auth_service.py). */
export type Permission = "cars:read" | "cars:toggle" | "cars:write" | "cars:delete" | "users:manage";

export interface AdminUser {
  id: number;
  username: string;
  full_name: string;
  role: Role;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminMe extends AdminUser {
  permissions: Permission[];
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: AdminMe;
}

export interface AdminUserCreate {
  username: string;
  full_name: string;
  role: Role;
  password: string;
}

export interface AdminUserUpdate {
  full_name: string;
  role: Role;
  active: boolean;
}

export type CarInput = Omit<Car, "id">;

/** Mirrors CarOptions (backend/app/schemas/car.py): the only values the car form offers. */
export interface CarOptions {
  categories: string[];
  fuels: string[];
  transmissions: string[];
}
