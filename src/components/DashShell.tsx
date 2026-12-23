import { CalendarCheck, LayoutDashboard, UserCog, type LucideIcon } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { label } from "../lib/format";

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

/** Sidebar layout shared by every signed-in area: patient bookings, partner dashboards and the profile. */
export function DashShell() {
  const { user } = useAuth();
  if (!user) return null;
  const items: { to: string; text: string; icon: LucideIcon }[] = [
    user.role === "PATIENT"
      ? { to: "/bookings", text: "My bookings", icon: CalendarCheck }
      : { to: "/partner", text: "Dashboard", icon: LayoutDashboard },
    { to: "/profile", text: "My profile", icon: UserCog },
  ];

  return (
    <div className="bg-pine-50/60">
      <div className="shell grid gap-6 py-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:py-10">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_8px_30px_-14px_rgba(15,35,40,.18)]">
            <div className="flex items-center gap-3.5">
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-pine-600 to-pine-900 font-display text-xl font-extrabold text-white">
                {initials(user.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-bold">{user.name}</p>
                <span className="mt-0.5 inline-block rounded-full bg-marigold-soft px-2.5 py-0.5 text-xs font-bold text-[#7a5105]">{label(user.role)}</span>
              </div>
            </div>
            <p className="mt-3 truncate text-sm text-muted">{user.email}</p>
            <nav className="mt-5 flex gap-1.5 border-t border-line pt-4 lg:flex-col" aria-label="Account">
              {items.map(({ to, text, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex flex-1 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[15px] font-semibold transition lg:flex-none ${isActive ? "bg-pine-800 text-white shadow-md shadow-pine-900/20" : "text-muted hover:bg-pine-50 hover:text-ink"}`
                  }
                >
                  <Icon className="size-4.5" aria-hidden />
                  {text}
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>
        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export function DashTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl sm:text-4xl">{title}</h1>
      {children && <p className="mt-1.5 text-muted">{children}</p>}
    </div>
  );
}
