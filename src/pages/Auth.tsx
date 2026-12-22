import { Building2, HeartHandshake, Pill, User as UserIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { PasswordInput } from "../components/PasswordInput";
import { Alert, Button, Field, useSubmit } from "../components/ui";
import { useAuth } from "../lib/auth";
import { images } from "../lib/images";
import type { Role } from "../lib/types";

/** Where to go once signed in. */
function Redirect() {
  const { user } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const home = user!.role === "PATIENT" ? (from ?? "/hospitals") : user!.role === "ADMIN" ? "/" : "/partner";
  return <Navigate to={home} replace />;
}

function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="shell grid gap-10 py-10 lg:grid-cols-2 lg:py-16">
      <img src={images.lobby} alt="" className="hidden h-full max-h-[40rem] w-full rounded-3xl object-cover lg:block" />
      <div className="mx-auto w-full max-w-md self-center">
        <h1 className="mb-6 text-3xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function Login() {
  const { user, login } = useAuth();
  const form = useSubmit((f) => login(String(f.get("email")), String(f.get("password"))));
  if (user) return <Redirect />;
  return (
    <Frame title="Log in">
      <form onSubmit={form.onSubmit} className="space-y-4">
        {form.error && <Alert>{form.error}</Alert>}
        <Field label="Email"><input name="email" type="email" required autoComplete="email" className="field" /></Field>
        <Field label="Password"><PasswordInput name="password" required autoComplete="current-password" /></Field>
        <Button type="submit" busy={form.busy} className="w-full">Log in</Button>
      </form>
      <p className="mt-5 text-sm text-muted">New here? <Link to="/register" className="font-bold text-pine-700">Create an account</Link></p>
    </Frame>
  );
}

const ROLES: { value: Role; title: string; icon: typeof UserIcon }[] = [
  { value: "PATIENT", title: "Patient", icon: UserIcon },
  { value: "HOSPITAL", title: "Hospital", icon: Building2 },
  { value: "PHARMACY", title: "Pharmacy", icon: Pill },
  { value: "PROVIDER", title: "Home care", icon: HeartHandshake },
];

export function Register() {
  const { user, register } = useAuth();
  const [role, setRole] = useState<Role>("PATIENT");
  const form = useSubmit((f) =>
    register({
      role,
      name: String(f.get("name")),
      email: String(f.get("email")),
      phone: String(f.get("phone")),
      password: String(f.get("password")),
    }),
  );
  if (user) return <Redirect />;
  return (
    <Frame title="Create your account">
      <form onSubmit={form.onSubmit} className="space-y-4">
        {form.error && <Alert>{form.error}</Alert>}
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">I am registering as</legend>
          <div className="grid grid-cols-4 gap-2">
            {ROLES.map(({ value, title, icon: Icon }) => (
              <label key={value} className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border p-3 text-center text-xs font-bold transition has-focus-visible:outline-3 has-focus-visible:outline-marigold ${role === value ? "border-pine-700 bg-pine-50 text-pine-900" : "border-line text-muted"}`}>
                <input type="radio" name="role" className="sr-only" checked={role === value} onChange={() => setRole(value)} />
                <Icon className="size-5" aria-hidden />
                {title}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label={role === "PATIENT" ? "Full name" : "Contact person's name"}><input name="name" required maxLength={80} autoComplete="name" className="field" /></Field>
        <Field label="Email"><input name="email" type="email" required autoComplete="email" className="field" /></Field>
        <Field label="Phone"><input name="phone" type="tel" required autoComplete="tel" className="field" /></Field>
        <Field label="Password" hint="At least 8 characters"><PasswordInput name="password" required minLength={8} maxLength={72} autoComplete="new-password" /></Field>
        {role !== "PATIENT" && <Alert tone="info">After signing up, add your details. An admin verifies them before patients can see you.</Alert>}
        <Button type="submit" busy={form.busy} className="w-full">Create account</Button>
      </form>
      <p className="mt-5 text-sm text-muted">Already registered? <Link to="/login" className="font-bold text-pine-700">Log in</Link></p>
    </Frame>
  );
}
