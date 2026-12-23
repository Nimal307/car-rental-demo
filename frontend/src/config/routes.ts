// All page URLs in one place, so links never go out of sync.

export const ROUTES = {
  home: "/",
  fleet: "/our-cars",
  services: "/services",
  about: "/about",
  terms: "/terms",
  myBooking: "/my-booking",
  chooseCar: "/book/car",
  extras: "/book/extras",
  details: "/book/details",
  payment: "/book/payment",
  confirmation: "/book/confirmation",
} as const;

export const NAV_LINKS = [
  { to: ROUTES.home, label: "Home" },
  { to: ROUTES.fleet, label: "Our Cars" },
  { to: ROUTES.services, label: "Services" },
  { to: ROUTES.about, label: "About Us" },
  { to: ROUTES.myBooking, label: "My Booking" },
] as const;

// Staff portal. Not linked from the public site: staff open /admin directly.
export const ADMIN_ROUTES = {
  root: "/admin",
  login: "/admin/login",
  cars: "/admin/cars",
  newCar: "/admin/cars/new",
  editCar: (id: number | string) => `/admin/cars/${id}`,
  users: "/admin/users",
  account: "/admin/account",
} as const;
