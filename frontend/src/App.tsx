// All routes in one place. Booking steps are wrapped in <RequireStep> so they
// can't be opened out of order.

import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { RequireAdmin } from "./components/admin/RequireAdmin";
import { RequireStep } from "./components/booking/RequireStep";
import { AdminLayout } from "./components/layout/AdminLayout";
import { Layout } from "./components/layout/Layout";
import { ADMIN_ROUTES, ROUTES } from "./config/routes";
import { AdminAuthProvider } from "./context/AdminAuthContext";
import { AccountPage } from "./features/admin-account/AccountPage";
import { CarFormPage } from "./features/admin-fleet/CarFormPage";
import { FleetListPage } from "./features/admin-fleet/FleetListPage";
import { AdminLoginPage } from "./features/admin-login/AdminLoginPage";
import { UsersPage } from "./features/admin-users/UsersPage";
import { CarSelectionPage } from "./features/cars/CarSelectionPage";
import { OurCarsPage } from "./features/cars/OurCarsPage";
import { ConfirmationPage } from "./features/confirmation/ConfirmationPage";
import { CustomerDetailsPage } from "./features/customer/CustomerDetailsPage";
import { ExtrasPage } from "./features/extras/ExtrasPage";
import { AboutPage } from "./features/info/AboutPage";
import { ServicesPage } from "./features/info/ServicesPage";
import { TermsPage } from "./features/info/TermsPage";
import { MyBookingPage } from "./features/my-booking/MyBookingPage";
import { NotFoundPage } from "./features/not-found/NotFoundPage";
import { PaymentPage } from "./features/payment/PaymentPage";
import { HomePage } from "./features/search/HomePage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path={ROUTES.home} element={<HomePage />} />
        <Route path={ROUTES.fleet} element={<OurCarsPage />} />
        <Route path={ROUTES.services} element={<ServicesPage />} />
        <Route path={ROUTES.about} element={<AboutPage />} />
        <Route path={ROUTES.terms} element={<TermsPage />} />
        <Route path={ROUTES.myBooking} element={<MyBookingPage />} />

        {/* Booking flow */}
        <Route
          path={ROUTES.chooseCar}
          element={<RequireStep needs={["trip"]}><CarSelectionPage /></RequireStep>}
        />
        <Route
          path={ROUTES.extras}
          element={<RequireStep needs={["trip", "car"]}><ExtrasPage /></RequireStep>}
        />
        <Route
          path={ROUTES.details}
          element={<RequireStep needs={["trip", "car"]}><CustomerDetailsPage /></RequireStep>}
        />
        <Route
          path={ROUTES.payment}
          element={<RequireStep needs={["trip", "car", "customer"]}><PaymentPage /></RequireStep>}
        />
        <Route
          path={ROUTES.confirmation}
          element={<RequireStep needs={["lastBooking"]}><ConfirmationPage /></RequireStep>}
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Staff portal: own layout, signed-in staff only. The backend checks every permission again. */}
      <Route path={ADMIN_ROUTES.root} element={<AdminAuthProvider><Outlet /></AdminAuthProvider>}>
        <Route path={ADMIN_ROUTES.login} element={<AdminLoginPage />} />
        <Route element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
          <Route index element={<Navigate to={ADMIN_ROUTES.cars} replace />} />
          <Route path={ADMIN_ROUTES.cars} element={<RequireAdmin permission="cars:read"><FleetListPage /></RequireAdmin>} />
          <Route path={ADMIN_ROUTES.newCar} element={<RequireAdmin permission="cars:write"><CarFormPage /></RequireAdmin>} />
          <Route path={`${ADMIN_ROUTES.cars}/:id`} element={<RequireAdmin permission="cars:write"><CarFormPage /></RequireAdmin>} />
          <Route path={ADMIN_ROUTES.users} element={<RequireAdmin permission="users:manage"><UsersPage /></RequireAdmin>} />
          <Route path={ADMIN_ROUTES.account} element={<AccountPage />} />
          <Route path="*" element={<Navigate to={ADMIN_ROUTES.cars} replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
