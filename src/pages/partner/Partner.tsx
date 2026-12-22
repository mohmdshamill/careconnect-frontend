import { PageHeader } from "../../components/ui";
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
      <PageHeader title={title}>Signed in as {user!.name}.</PageHeader>
      <div className="shell space-y-6 py-8">
        {user!.role === "HOSPITAL" && <HospitalPanel />}
        {user!.role === "PHARMACY" && <PharmacyPanel />}
        {user!.role === "PROVIDER" && <ProviderPanel />}
        {user!.role === "DOCTOR" && <DoctorPanel />}
      </div>
    </>
  );
}
