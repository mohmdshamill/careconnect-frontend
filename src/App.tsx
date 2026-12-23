import type { ReactNode } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { DashShell } from "./components/DashShell";
import { Layout } from "./components/Layout";
import { buttonClass, Spinner } from "./components/ui";
import { useAuth } from "./lib/auth";
import type { Role } from "./lib/types";
import { Login, Register } from "./pages/Auth";
import { BookingDetail } from "./pages/BookingDetail";
import { Home } from "./pages/Home";
import { HomeCare } from "./pages/HomeCare";
import { HospitalDetail } from "./pages/HospitalDetail";
import { Hospitals } from "./pages/Hospitals";
import { Medicines } from "./pages/Medicines";
import { MyBookings } from "./pages/MyBookings";
import { Profile } from "./pages/Profile";
import { Partner } from "./pages/partner/Partner";

function Protected({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user, ready } = useAuth();
  const location = useLocation();
  if (!ready) return <Spinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="hospitals" element={<Hospitals />} />
        <Route path="hospitals/:id" element={<HospitalDetail />} />
        <Route path="medicines" element={<Medicines />} />
        <Route path="home-care" element={<HomeCare />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="bookings/:id" element={<Protected roles={["PATIENT", "HOSPITAL"]}><BookingDetail /></Protected>} />
        <Route element={<Protected roles={["PATIENT", "HOSPITAL", "PHARMACY", "PROVIDER", "DOCTOR"]}><DashShell /></Protected>}>
          <Route path="bookings" element={<Protected roles={["PATIENT"]}><MyBookings /></Protected>} />
          <Route path="partner" element={<Protected roles={["HOSPITAL", "PHARMACY", "PROVIDER", "DOCTOR"]}><Partner /></Protected>} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route
          path="*"
          element={
            <div className="shell py-24 text-center">
              <h1 className="text-3xl">Page not found</h1>
              <Link to="/" className={`${buttonClass()} mt-6`}>Go to home</Link>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
