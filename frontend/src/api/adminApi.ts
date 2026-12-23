import type {
  AdminMe, AdminUser, AdminUserCreate, AdminUserUpdate, CarInput, CarOptions, LoginResponse,
} from "../types/admin";
import type { Car } from "../types/car";
import { apiRequest } from "./client";

export const adminAuthApi = {
  login: (username: string, password: string) =>
    apiRequest<LoginResponse>("/admin/login", { method: "POST", body: { username, password } }),
  me: () => apiRequest<AdminMe>("/admin/me"),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<LoginResponse>("/admin/me/password", {
      method: "POST",
      body: { current_password: currentPassword, new_password: newPassword },
    }),
};

export const adminCarsApi = {
  list: () => apiRequest<Car[]>("/admin/cars"),
  get: (carId: number) => apiRequest<Car>(`/admin/cars/${carId}`),
  /** Categories, fuels and transmissions staff can choose from (set in the backend config). */
  options: () => apiRequest<CarOptions>("/admin/cars/options"),
  create: (car: CarInput) => apiRequest<Car>("/admin/cars", { method: "POST", body: car }),
  update: (carId: number, car: CarInput) => apiRequest<Car>(`/admin/cars/${carId}`, { method: "PUT", body: car }),
  setActive: (carId: number, active: boolean) =>
    apiRequest<Car>(`/admin/cars/${carId}/active`, { method: "PATCH", body: { active } }),
  remove: (carId: number) => apiRequest<null>(`/admin/cars/${carId}`, { method: "DELETE" }),
};

export const adminUsersApi = {
  list: () => apiRequest<AdminUser[]>("/admin/users"),
  create: (user: AdminUserCreate) => apiRequest<AdminUser>("/admin/users", { method: "POST", body: user }),
  update: (id: number, user: AdminUserUpdate) =>
    apiRequest<AdminUser>(`/admin/users/${id}`, { method: "PUT", body: user }),
  resetPassword: (id: number, newPassword: string) =>
    apiRequest<AdminUser>(`/admin/users/${id}/reset-password`, { method: "POST", body: { new_password: newPassword } }),
};

export const adminUploadsApi = {
  /** Uploads a car photo; returns the path to store in the car's `image` field. */
  carImage: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiRequest<{ path: string }>("/admin/uploads/car-image", { method: "POST", body: form });
  },
};
