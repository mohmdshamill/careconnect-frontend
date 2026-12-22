import type { ReactNode } from "react";
import { Alert } from "../../components/ui";
import type { VerifyStatus } from "../../lib/types";

export function VerificationNotice({ status }: { status?: VerifyStatus }) {
  if (!status) return <Alert tone="info">Add your details below to send them for verification.</Alert>;
  if (status === "PENDING") return <Alert tone="info">Waiting for admin verification. Patients can't see you yet.</Alert>;
  if (status === "REJECTED") return <Alert>Verification was rejected. Check your details and contact the administrator.</Alert>;
  return <Alert tone="success">Verified. Patients can find you.</Alert>;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel">
      <h2 className="mb-4 text-xl">{title}</h2>
      {children}
    </section>
  );
}

export const text = (f: FormData, key: string) => String(f.get(key) ?? "").trim();
