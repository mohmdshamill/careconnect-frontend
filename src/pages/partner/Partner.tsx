import { DashTitle } from "../../components/DashShell";
import { useAuth } from "../../lib/auth";
import { DoctorPanel } from "./DoctorPanel";
import { HospitalPanel } from "./HospitalPanel";
import { PharmacyPanel } from "./PharmacyPanel";
import { ProviderPanel } from "./ProviderPanel";

export function Partner() {
  const { user } = useAuth();
  const title = { HOSPITAL: "Hospital dashboard", PHARMACY: "Pharmacy dashboard", PROVIDER: "Home care dashboard", DOCTOR: "Doctor dashboard" }[
    user!.role as "HOSPITAL" | "PHARMACY" | "PROVIDER" | "DOCTOR"
  ];
  return (
    <>
      <DashTitle title={title}>Manage your listing, bookings and requests.</DashTitle>
      <div className="space-y-6">
        {user!.role === "HOSPITAL" && <HospitalPanel />}
        {user!.role === "PHARMACY" && <PharmacyPanel />}
        {user!.role === "PROVIDER" && <ProviderPanel />}
        {user!.role === "DOCTOR" && <DoctorPanel />}
      </div>
    </>
  );
}
