import { KeyRound, Mail, ShieldCheck, UserRound } from "lucide-react";
import { DashTitle, initials } from "../components/DashShell";
import { PasswordInput } from "../components/PasswordInput";
import { Alert, Button, Field, useSubmit } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { label } from "../lib/format";
import type { User } from "../lib/types";

export function Profile() {
  const { user, setUser } = useAuth();
  const details = useSubmit(async (f) => {
    setUser(await api<User>("/auth/me", { method: "PUT", body: { name: String(f.get("name")).trim(), phone: String(f.get("phone")).trim() } }));
  });
  const password = useSubmit(async (f, el) => {
    await api("/auth/password", { method: "PUT", body: { currentPassword: f.get("currentPassword"), newPassword: f.get("newPassword") } });
    el.reset();
  });
  if (!user) return null;

  return (
    <>
      <DashTitle title="My profile">Update how you appear to hospitals, pharmacies and care teams.</DashTitle>

      <div className="mb-6 flex items-center gap-5 rounded-3xl bg-linear-to-br from-pine-800 to-pine-900 p-6 text-white shadow-lg shadow-pine-900/20">
        <span className="grid size-20 shrink-0 place-items-center rounded-3xl bg-white/15 font-display text-3xl font-extrabold ring-1 ring-white/25">{initials(user.name)}</span>
        <div className="min-w-0">
          <p className="truncate font-display text-2xl font-bold">{user.name}</p>
          <p className="mt-1 flex items-center gap-2 truncate text-pine-100"><Mail className="size-4 shrink-0" aria-hidden />{user.email}</p>
          <p className="mt-1 flex items-center gap-2 text-sm text-pine-200"><ShieldCheck className="size-4 shrink-0 text-marigold" aria-hidden />{label(user.role)} account</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <form onSubmit={details.onSubmit} className="panel space-y-4">
          <h2 className="flex items-center gap-2 text-xl"><UserRound className="size-5 text-pine-600" aria-hidden />Personal details</h2>
          {details.error && <Alert>{details.error}</Alert>}
          {details.done && <Alert tone="success">Profile saved.</Alert>}
          <Field label="Full name"><input name="name" required maxLength={80} defaultValue={user.name} autoComplete="name" className="field" /></Field>
          <Field label="Phone number"><input name="phone" required defaultValue={user.phone ?? ""} autoComplete="tel" inputMode="tel" className="field" /></Field>
          <Field label="Email" hint="Your email is your login and can't be changed here."><input value={user.email} disabled className="field bg-pine-50 text-muted" /></Field>
          <Button type="submit" busy={details.busy}>Save changes</Button>
        </form>

        <form onSubmit={password.onSubmit} className="panel space-y-4 self-start">
          <h2 className="flex items-center gap-2 text-xl"><KeyRound className="size-5 text-pine-600" aria-hidden />Change password</h2>
          {password.error && <Alert>{password.error}</Alert>}
          {password.done && <Alert tone="success">Password updated.</Alert>}
          <Field label="Current password"><PasswordInput name="currentPassword" required autoComplete="current-password" /></Field>
          <Field label="New password" hint="At least 8 characters."><PasswordInput name="newPassword" required minLength={8} autoComplete="new-password" /></Field>
          <Button type="submit" variant="secondary" busy={password.busy}>Update password</Button>
        </form>
      </div>
    </>
  );
}
